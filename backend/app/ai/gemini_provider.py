import os
import json
import logging
from typing import Any, Dict
from google import genai
from google.genai import types
from .provider import BaseLLMProvider

logger = logging.getLogger(__name__)

class GeminiProvider(BaseLLMProvider):
    def __init__(self, api_key: str | None = None):
        from app.security.secrets_manager import SecretsManager
        self.api_key = api_key or SecretsManager.get_secret("GEMINI_API_KEY")
        if self.api_key and self.api_key != 'your-api-key-here':
            self.client = genai.Client(api_key=self.api_key)
        else:
            self.client = None

    async def generate_json(
        self,
        prompt: str,
        schema: dict | None = None,
        model: str | None = None,
        system_prompt: str | None = None,
        max_output_tokens: int | None = None,
        timeout: float | None = None
    ) -> tuple[Dict[str, Any], Dict[str, int]]:
        if not self.client:
            raise ValueError("GEMINI_API_KEY is not configured.")

        model_name = model or "gemini-1.5-flash"
        sys_msg = system_prompt or "You are a helpful AI assistant. Output exactly valid JSON conforming to schema."

        config_args = {
            "system_instruction": sys_msg,
            "response_mime_type": "application/json",
            "temperature": 0.2
        }
        if max_output_tokens:
            config_args["max_output_tokens"] = max_output_tokens
        if schema:
            config_args["response_schema"] = schema

        config = types.GenerateContentConfig(**config_args)
        
        # Invoke asynchronously using client.aio
        response = await self.client.aio.models.generate_content(
            model=model_name,
            contents=prompt,
            config=config
        )

        content = response.text
        if not content:
            raise ValueError("Gemini returned empty response")

        # Parse token metrics
        actual_output = response.usage_metadata.candidates_token_count if response.usage_metadata else 0
        input_tokens = response.usage_metadata.prompt_token_count if response.usage_metadata else 0

        logger.info(
            f"[GEMINI_OUTPUT_METRICS]\n"
            f"  Configured Output Limit: {max_output_tokens}\n"
            f"  Actual Output Tokens: {actual_output}\n"
        )

        usage = {
            'input_tokens': input_tokens,
            'output_tokens': actual_output
        }

        # Parse text into JSON dict
        parsed = json.loads(content)
        return parsed, usage

    async def generate_text(
        self,
        prompt: str,
        model: str | None = None,
        system_prompt: str | None = None,
        max_output_tokens: int | None = None,
        timeout: float | None = None
    ) -> tuple[str, Dict[str, int]]:
        if not self.client:
            raise ValueError("GEMINI_API_KEY is not configured.")

        model_name = model or "gemini-1.5-flash"
        sys_msg = system_prompt or "You are a helpful AI assistant."

        config_args = {
            "system_instruction": sys_msg,
            "temperature": 0.5
        }
        if max_output_tokens:
            config_args["max_output_tokens"] = max_output_tokens

        config = types.GenerateContentConfig(**config_args)

        # Invoke asynchronously using client.aio
        response = await self.client.aio.models.generate_content(
            model=model_name,
            contents=prompt,
            config=config
        )

        content = response.text or ""
        actual_output = response.usage_metadata.candidates_token_count if response.usage_metadata else 0
        input_tokens = response.usage_metadata.prompt_token_count if response.usage_metadata else 0

        logger.info(
            f"[GEMINI_OUTPUT_METRICS]\n"
            f"  Configured Output Limit: {max_output_tokens}\n"
            f"  Actual Output Tokens: {actual_output}\n"
        )

        usage = {
            'input_tokens': input_tokens,
            'output_tokens': actual_output
        }

        return content, usage
