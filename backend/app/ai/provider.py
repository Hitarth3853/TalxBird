from abc import ABC, abstractmethod
from typing import Any, Dict

class BaseLLMProvider(ABC):
    @abstractmethod
    async def generate_json(
        self,
        prompt: str,
        schema: dict | None = None,
        model: str | None = None,
        system_prompt: str | None = None,
        max_output_tokens: int | None = None,
        timeout: float | None = None
    ) -> tuple[Dict[str, Any], Dict[str, int]]:
        """Generate a JSON response from the LLM based on the prompt."""
        pass
        
    @abstractmethod
    async def generate_text(
        self,
        prompt: str,
        model: str | None = None,
        system_prompt: str | None = None,
        max_output_tokens: int | None = None,
        timeout: float | None = None
    ) -> tuple[str, Dict[str, int]]:
        """Generate plain text from the LLM and return usage."""
        pass

