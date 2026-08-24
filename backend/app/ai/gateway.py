import json
import time
from typing import Any, Dict, List
from .provider import BaseLLMProvider
from .openai_provider import OpenAIProvider
from .gemini_provider import GeminiProvider
from .anthropic_provider import AnthropicProvider
from .embedding import BaseEmbeddingProvider, OpenAIEmbeddingProvider
from .json_parser import JSONParser
from .fallback import FallbackEngine
from .metrics import AIMetrics
from .cost_manager import CostManager
from .security import SecurityLayer
from app.security.ai_firewall import AIInputFirewall, AIContextSanitizer, AIOutputFirewall
from app.security.ai_abuse_engine import AIAabuseEngine
import logging

logger = logging.getLogger(__name__)

class AIGateway:
    """
    Central AI Executor.
    This class is now DUMB. All routing, caching, budget checks, and wallet reservations
    must occur upstream in the TokenOptimizer.
    """

    @staticmethod
    def _get_llm_provider(provider_name: str) -> BaseLLMProvider:
        if provider_name == "openai":
            return OpenAIProvider()
        elif provider_name == "gemini":
            return GeminiProvider()
        elif provider_name == "anthropic":
            return AnthropicProvider()
        else:
            return OpenAIProvider()

    @staticmethod
    def _get_embedding_provider(provider_name: str) -> BaseEmbeddingProvider:
        if provider_name == "openai":
            return OpenAIEmbeddingProvider()
        else:
            return OpenAIEmbeddingProvider()


    # -------------------------------------------------------------------------
    # Public Entrypoints (Route immediately to TokenOptimizer)
    # -------------------------------------------------------------------------

    @staticmethod
    async def generate_structured_json(
        agent_name: str,
        context: dict,
        schema: dict | None = None,
        feature_name: str = "general",
        user_id: str = "system",
        force_ai: bool = False
    ) -> dict:
        from app.database import AsyncSessionLocal
        from app.ai.token_optimizer import TokenOptimizer
        async with AsyncSessionLocal() as db:
            return await TokenOptimizer.optimize_and_execute(
                db=db, user_id=user_id, feature_name=feature_name, agent_name=agent_name,
                context=context, schema=schema, force_ai=force_ai, action_type="json"
            )

    @staticmethod
    async def generate_text(
        agent_name: str,
        context: dict,
        feature_name: str = "general",
        user_id: str = "system",
        force_ai: bool = False
    ) -> str:
        from app.database import AsyncSessionLocal
        from app.ai.token_optimizer import TokenOptimizer
        async with AsyncSessionLocal() as db:
            return await TokenOptimizer.optimize_and_execute(
                db=db, user_id=user_id, feature_name=feature_name, agent_name=agent_name,
                context=context, schema=None, force_ai=force_ai, action_type="text"
            )

    @staticmethod
    async def generate_embedding(
        text: str,
        feature_name: str = "general",
        user_id: str = "system"
    ) -> List[float]:
        from app.database import AsyncSessionLocal
        from app.ai.token_optimizer import TokenOptimizer
        async with AsyncSessionLocal() as db:
            return await TokenOptimizer.optimize_and_execute(
                db=db, user_id=user_id, feature_name=feature_name, agent_name="embedding_agent",
                context={"text": text}, schema=None, force_ai=False, action_type="embedding"
            )


    # -------------------------------------------------------------------------
    # Internal Execution Paths (Only called by TokenOptimizer)
    # -------------------------------------------------------------------------

    @staticmethod
    async def _internal_generate_structured_json(
        agent_name: str,
        context: Dict[str, Any],
        schema: dict | None,
        model: str,
        provider_name: str = "openai",
        system_prompt: str | None = None,
        max_output_tokens: int | None = None,
        timeout: float | None = None
    ) -> Dict[str, Any]:
        """Executes structured JSON generation strictly."""
        # Security Check
        SecurityLayer.validate_request(agent_name, "pro")
        
        # We could use PromptManager.render_prompt but for now we just dump JSON
        # The prompt composition layer (Phase 0.5) handles advanced merging
        raw_prompt = json.dumps(context, indent=2)
        
        # AI Input Firewall (Phase 4)
        is_safe, reason = AIInputFirewall.scan_input(raw_prompt)
        if not is_safe:
            # Trigger Abuse Engine
            # Note: We need a user_id here. For now we assume 'user_id' is passed in context or we skip if system
            user_id = context.get('user_id') if isinstance(context, dict) else None
            if user_id:
                AIAabuseEngine.record_violation(user_id, "PROMPT_INJECTION")
            raise Exception(f"AI Security Violation: {reason}")
            
        prompt = AIContextSanitizer.sanitize(raw_prompt)
        prompt = SecurityLayer.redact_pii(prompt)

        provider = AIGateway._get_llm_provider(provider_name)
        start_time = time.time()
        success = False
        result = None
        usage = {}

        try:
            raw_result, usage = await provider.generate_json(
                prompt=prompt,
                schema=schema,
                model=model,
                system_prompt=system_prompt,
                max_output_tokens=max_output_tokens,
                timeout=timeout
            )

            # AI Output Firewall (Phase 4)
            is_valid, validation_msg = AIOutputFirewall.validate_json(json.dumps(raw_result), schema)
            if not is_valid:
                raise Exception(f"AI Output Validation Failed: {validation_msg}")
                
            result = JSONParser.parse_and_validate(json.dumps(raw_result), schema)
            success = True

        except Exception as e:
            if agent_name == "resume_selection":
                return FallbackEngine.get_fallback_hiring_sheet(
                    applicant_name="Fallback Candidate",
                    score=0.5,
                    reasons=["Fallback generation used due to AI timeout/error"],
                    risks=[str(e)],
                    details={}
                ), {}
            raise e
        finally:
            duration_ms = int((time.time() - start_time) * 1000)
            AIMetrics.record_request(provider_name, model, duration_ms, success)

        return result, usage

    @staticmethod
    async def _internal_generate_text(
        agent_name: str,
        context: Dict[str, Any],
        model: str,
        provider_name: str = "openai",
        system_prompt: str | None = None,
        max_output_tokens: int | None = None,
        timeout: float | None = None
    ) -> tuple[str, Dict[str, int]]:
        raw_prompt = json.dumps(context, indent=2)
        
        # AI Input Firewall
        is_safe, reason = AIInputFirewall.scan_input(raw_prompt)
        if not is_safe:
            user_id = context.get('user_id') if isinstance(context, dict) else None
            if user_id:
                AIAabuseEngine.record_violation(user_id, "PROMPT_INJECTION")
            raise Exception(f"AI Security Violation: {reason}")
            
        prompt = AIContextSanitizer.sanitize(raw_prompt)
        prompt = SecurityLayer.redact_pii(prompt)
        
        provider = AIGateway._get_llm_provider(provider_name)
        return await provider.generate_text(
            prompt=prompt,
            model=model,
            system_prompt=system_prompt,
            max_output_tokens=max_output_tokens,
            timeout=timeout
        )

    @staticmethod
    async def _internal_generate_embedding(
        text: str,
        model: str,
        provider_name: str = "openai",
        timeout: float | None = None
    ) -> tuple[List[float], Dict[str, int]]:
        provider = AIGateway._get_embedding_provider(provider_name)
        embedding = await provider.generate_embedding(text, timeout=timeout)
        # Standardize empty/estimated usage dictionary for embeddings
        return embedding, {}
