"""
Phase 8: Seed AI Model Registry with Production Pricing and Routing Metadata.
Resolves CE-09 from the AI Cost & Engine Audit and Advanced Routing metadata.
"""
import asyncio
from typing import Dict, Any, List
import uuid

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models import AIModelRegistry

_PRODUCTION_PRICING: List[Dict[str, Any]] = [
    {
        "provider": "openai",
        "model_id": "gpt-4o",
        "input_price_per_1k": 0.0025,
        "output_price_per_1k": 0.0100,
        "context_window": 128000,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 1,
        "capability_tags": ["vision", "reasoning", "general", "structured"],
        "latency_classification": "STANDARD",
        "cost_classification": "PREMIUM",
        "deprecation_flags": {}
    },
    {
        "provider": "openai",
        "model_id": "gpt-4o-mini",
        "input_price_per_1k": 0.00015,
        "output_price_per_1k": 0.0006,
        "context_window": 128000,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 1,
        "capability_tags": ["general", "structured", "fast"],
        "latency_classification": "ULTRA_LOW",
        "cost_classification": "MICRO",
        "deprecation_flags": {}
    },
    {
        "provider": "openai",
        "model_id": "gpt-4o-mini-2024-07-18",
        "input_price_per_1k": 0.00015,
        "output_price_per_1k": 0.0006,
        "context_window": 128000,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 2,
        "capability_tags": ["general", "structured", "fast"],
        "latency_classification": "ULTRA_LOW",
        "cost_classification": "MICRO",
        "deprecation_flags": {}
    },
    {
        "provider": "openai",
        "model_id": "text-embedding-3-small",
        "input_price_per_1k": 0.00002,
        "output_price_per_1k": 0.0,
        "context_window": 8191,
        "supports_structured_json": False,
        "supports_embedding": True,
        "supports_streaming": False,
        "availability_status": "AVAILABLE",
        "routing_priority": 1,
        "capability_tags": ["embedding", "fast"],
        "latency_classification": "ULTRA_LOW",
        "cost_classification": "MICRO",
        "deprecation_flags": {}
    },
    {
        "provider": "openai",
        "model_id": "text-embedding-3-large",
        "input_price_per_1k": 0.00013,
        "output_price_per_1k": 0.0,
        "context_window": 8191,
        "supports_structured_json": False,
        "supports_embedding": True,
        "supports_streaming": False,
        "availability_status": "AVAILABLE",
        "routing_priority": 1,
        "capability_tags": ["embedding", "high_precision"],
        "latency_classification": "LOW",
        "cost_classification": "ECONOMY",
        "deprecation_flags": {}
    },
    {
        "provider": "anthropic",
        "model_id": "claude-3-5-sonnet-20241022",
        "input_price_per_1k": 0.003,
        "output_price_per_1k": 0.015,
        "context_window": 200000,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 1,
        "capability_tags": ["reasoning", "coding", "vision", "structured"],
        "latency_classification": "STANDARD",
        "cost_classification": "PREMIUM",
        "deprecation_flags": {}
    },
    {
        "provider": "anthropic",
        "model_id": "claude-3-haiku-20240307",
        "input_price_per_1k": 0.00025,
        "output_price_per_1k": 0.00125,
        "context_window": 200000,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 2,
        "capability_tags": ["fast", "structured"],
        "latency_classification": "ULTRA_LOW",
        "cost_classification": "ECONOMY",
        "deprecation_flags": {}
    },
    {
        "provider": "anthropic",
        "model_id": "claude-3-opus-20240229",
        "input_price_per_1k": 0.015,
        "output_price_per_1k": 0.075,
        "context_window": 200000,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 3,
        "capability_tags": ["deep_reasoning"],
        "latency_classification": "HIGH",
        "cost_classification": "ULTRA_PREMIUM",
        "deprecation_flags": {}
    },
    {
        "provider": "gemini",
        "model_id": "gemini-1.5-flash",
        "input_price_per_1k": 0.000075,
        "output_price_per_1k": 0.0003,
        "context_window": 1000000,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 1,
        "capability_tags": ["fast", "large_context", "vision"],
        "latency_classification": "ULTRA_LOW",
        "cost_classification": "MICRO",
        "deprecation_flags": {}
    },
    {
        "provider": "gemini",
        "model_id": "gemini-1.5-pro",
        "input_price_per_1k": 0.00125,
        "output_price_per_1k": 0.005,
        "context_window": 2000000,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 1,
        "capability_tags": ["large_context", "reasoning", "vision"],
        "latency_classification": "STANDARD",
        "cost_classification": "ECONOMY",
        "deprecation_flags": {}
    },
    {
        "provider": "gemini",
        "model_id": "gemini-2.0-flash",
        "input_price_per_1k": 0.0001,
        "output_price_per_1k": 0.0004,
        "context_window": 1048576,
        "supports_structured_json": True,
        "supports_embedding": False,
        "supports_streaming": True,
        "availability_status": "AVAILABLE",
        "routing_priority": 1,
        "capability_tags": ["fast", "large_context", "vision"],
        "latency_classification": "ULTRA_LOW",
        "cost_classification": "MICRO",
        "deprecation_flags": {}
    },
]

async def seed_models():
    async with AsyncSessionLocal() as session:
        async with session.begin():
            for record in _PRODUCTION_PRICING:
                # Check if exists
                res = await session.execute(
                    select(AIModelRegistry).where(
                        AIModelRegistry.provider == record["provider"],
                        AIModelRegistry.model_id == record["model_id"]
                    )
                )
                existing = res.scalar_one_or_none()
                if existing:
                    existing.cost_per_1k_in = record["input_price_per_1k"]
                    existing.cost_per_1k_out = record["output_price_per_1k"]
                    existing.context_window = record["context_window"]
                    existing.supports_structured_json = record["supports_structured_json"]
                    existing.supports_embedding = record["supports_embedding"]
                    existing.supports_streaming = record["supports_streaming"]
                    existing.availability_status = record["availability_status"]
                    existing.routing_priority = record["routing_priority"]
                    existing.capability_tags = record["capability_tags"]
                    existing.latency_classification = record["latency_classification"]
                    existing.cost_classification = record["cost_classification"]
                    existing.deprecation_flags = record["deprecation_flags"]
                    existing.is_active = True
                else:
                    new_model = AIModelRegistry(
                        id=uuid.uuid4(),
                        provider=record["provider"],
                        model_id=record["model_id"],
                        cost_per_1k_in=record["input_price_per_1k"],
                        cost_per_1k_out=record["output_price_per_1k"],
                        context_window=record["context_window"],
                        supports_structured_json=record["supports_structured_json"],
                        supports_embedding=record["supports_embedding"],
                        supports_streaming=record["supports_streaming"],
                        availability_status=record["availability_status"],
                        routing_priority=record["routing_priority"],
                        capability_tags=record["capability_tags"],
                        latency_classification=record["latency_classification"],
                        cost_classification=record["cost_classification"],
                        deprecation_flags=record["deprecation_flags"],
                        is_active=True
                    )
                    session.add(new_model)
                    
            # Deactivate any models not in the production list
            production_model_ids = [r["model_id"] for r in _PRODUCTION_PRICING]
            result = await session.execute(select(AIModelRegistry))
            all_models = result.scalars().all()
            for m in all_models:
                if m.model_id not in production_model_ids:
                    m.is_active = False
    print("AI Model Registry seeded successfully.")

if __name__ == "__main__":
    asyncio.run(seed_models())
