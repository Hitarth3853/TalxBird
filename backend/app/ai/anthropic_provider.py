import os
import json
import logging
from typing import Any, Dict
import anthropic
from .provider import BaseLLMProvider

logger = logging.getLogger(__name__)

class AnthropicProvider(BaseLLMProvider):
    def __init__(self, api_key: str | None = None):
        from app.security.secrets_manager import SecretsManager
        self.api_key = api_key or SecretsManager.get_secret("ANTHROPIC_API_KEY")
        if self.api_key and self.api_key != 'your-api-key-here':
            self.client = anthropic.AsyncAnthropic(api_key=self.api_key)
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
            raise ValueError("ANTHROPIC_API_KEY is not configured.")

        model_name = model or "claude-3-5-sonnet-20241022"
        sys_msg = (system_prompt or "You are a helpful assistant.") + "\nOutput exactly valid JSON."
        if schema:
            sys_msg += f"\nConform strictly to the following JSON schema: {json.dumps(schema)}"

        kwargs = {
            "model": model_name,
            "max_tokens": max_output_tokens or 1024,
            "system": sys_msg,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.2
        }
        if timeout:
            kwargs["timeout"] = timeout

        response = await self.client.messages.create(**kwargs)
        content = response.content[0].text
        if not content:
            raise ValueError("Anthropic returned empty response")

        actual_output = response.usage.output_tokens if response.usage else 0
        input_tokens = response.usage.input_tokens if response.usage else 0

        logger.info(
            f"[ANTHROPIC_OUTPUT_METRICS]\n"
            f"  Configured Output Limit: {max_output_tokens}\n"
            f"  Actual Output Tokens: {actual_output}\n"
        )

        usage = {
            'input_tokens': input_tokens,
            'output_tokens': actual_output
        }

        cleaned_content = content.strip()
        if cleaned_content.startswith("```json"):
            cleaned_content = cleaned_content[7:]
        if cleaned_content.endswith("```"):
            cleaned_content = cleaned_content[:-3]
        cleaned_content = cleaned_content.strip()

        parsed = json.loads(cleaned_content)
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
            raise ValueError("ANTHROPIC_API_KEY is not configured.")

        model_name = model or "claude-3-5-sonnet-20241022"
        sys_msg = system_prompt or "You are a helpful assistant."

        kwargs = {
            "model": model_name,
            "max_tokens": max_output_tokens or 1024,
            "system": sys_msg,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.5
        }
        if timeout:
            kwargs["timeout"] = timeout

        response = await self.client.messages.create(**kwargs)
        content = response.content[0].text or ""

        actual_output = response.usage.output_tokens if response.usage else 0
        input_tokens = response.usage.input_tokens if response.usage else 0

        logger.info(
            f"[ANTHROPIC_OUTPUT_METRICS]\n"
            f"  Configured Output Limit: {max_output_tokens}\n"
            f"  Actual Output Tokens: {actual_output}\n"
        )

        usage = {
            'input_tokens': input_tokens,
            'output_tokens': actual_output
        }

        return content, usage
