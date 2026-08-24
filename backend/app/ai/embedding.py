from abc import ABC, abstractmethod
from typing import List
import os

class BaseEmbeddingProvider(ABC):
    @abstractmethod
    async def generate_embedding(self, text: str, timeout: float | None = None) -> List[float]:
        """Generate a vector embedding for the given text."""
        pass

class OpenAIEmbeddingProvider(BaseEmbeddingProvider):
    def __init__(self, api_key: str | None = None):
        from app.security.secrets_manager import SecretsManager
        self.api_key = api_key or SecretsManager.get_secret("OPENAI_API_KEY")
        if self.api_key and self.api_key != 'your-api-key-here':
            import openai
            self.client = openai.AsyncOpenAI(api_key=self.api_key)
        else:
            self.client = None

    async def generate_embedding(self, text: str, timeout: float | None = None) -> List[float]:
        if not self.client:
            raise ValueError("OPENAI_API_KEY is not configured.")
        
        # text-embedding-3-small is cheap and very effective
        kwargs = {
            "model": "text-embedding-3-small",
            "input": text,
            "encoding_format": "float"
        }
        if timeout:
            kwargs["timeout"] = timeout

        response = await self.client.embeddings.create(**kwargs)
        return response.data[0].embedding

