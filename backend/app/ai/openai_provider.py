import os
import json
import logging
from typing import Any, Dict
from .provider import BaseLLMProvider

logger = logging.getLogger(__name__)

class OpenAIProvider(BaseLLMProvider):
    def __init__(self, api_key: str | None = None):
        from app.security.secrets_manager import SecretsManager
        self.api_key = api_key or SecretsManager.get_secret("OPENAI_API_KEY")
        if self.api_key and self.api_key != 'your-api-key-here':
            import openai
            self.client = openai.AsyncOpenAI(api_key=self.api_key)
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
            raise ValueError("OPENAI_API_KEY is not configured.")

        sys_msg = system_prompt or "You are a helpful AI assistant. Output exactly valid JSON and nothing else."
        model_name = model
        if not model_name:
            raise ValueError('Model name must be explicitly provided by the governance layer.')

        # Use response_format for strict json schema if provided, else json_object
        response_format = {"type": "json_object"}
        if schema:
            response_format = {
                "type": "json_schema",
                "json_schema": {
                    "name": schema.get('name', 'response'),
                    "strict": schema.get('strict', True),
                    "schema": schema.get('schema', schema)
                }
            }

        kwargs = {
            "model": model_name,
            "messages": [
                {"role": "system", "content": sys_msg},
                {"role": "user", "content": prompt}
            ],
            "response_format": response_format,
            "temperature": 0.2
        }
        if max_output_tokens:
            kwargs["max_tokens"] = max_output_tokens
        if timeout:
            kwargs["timeout"] = timeout

        response = await self.client.chat.completions.create(**kwargs)
        
        content = response.choices[0].message.content
        if not content:
            raise ValueError("LLM returned empty response")
            
        actual_output = response.usage.completion_tokens if response.usage else 0
        finish_reason = response.choices[0].finish_reason
        truncated = finish_reason == "length"
        
        logger.info(
            f"[OPENAI_OUTPUT_METRICS]\n"
            f"  Configured Output Limit: {max_output_tokens}\n"
            f"  Actual Output Tokens: {actual_output}\n"
            f"  Completion Reason: {finish_reason}\n"
            f"  Truncation Occurred: {truncated}"
        )
        
        usage = {
            'input_tokens': response.usage.prompt_tokens if response.usage else 0,
            'output_tokens': actual_output
        }
            
        return json.loads(content), usage
        
    async def generate_text(
        self,
        prompt: str,
        model: str | None = None,
        system_prompt: str | None = None,
        max_output_tokens: int | None = None,
        timeout: float | None = None
    ) -> tuple[str, Dict[str, int]]:
        if not self.client:
            raise ValueError("OPENAI_API_KEY is not configured.")

        sys_msg = system_prompt or "You are a helpful AI assistant."
        model_name = model
        if not model_name:
            raise ValueError('Model name must be explicitly provided by the governance layer.')

        kwargs = {
            "model": model_name,
            "messages": [
                {"role": "system", "content": sys_msg},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.5
        }
        if max_output_tokens:
            kwargs["max_tokens"] = max_output_tokens
        if timeout:
            kwargs["timeout"] = timeout

        response = await self.client.chat.completions.create(**kwargs)
        
        actual_output = response.usage.completion_tokens if response.usage else 0
        finish_reason = response.choices[0].finish_reason
        truncated = finish_reason == "length"
        
        logger.info(
            f"[OPENAI_OUTPUT_METRICS]\n"
            f"  Configured Output Limit: {max_output_tokens}\n"
            f"  Actual Output Tokens: {actual_output}\n"
            f"  Completion Reason: {finish_reason}\n"
            f"  Truncation Occurred: {truncated}"
        )
        
        usage = {
            'input_tokens': response.usage.prompt_tokens if response.usage else 0,
            'output_tokens': actual_output
        }
        
        return response.choices[0].message.content or "", usage

