import pytest
import os
import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import AIModelRegistry

async def _run_tests():
    # Ensure all targeted models exist in the database with non-null capability tags and accurate latency classifications.
    expected_models = [
        "gpt-4o", "gpt-4o-mini", "gpt-4o-mini-2024-07-18",
        "text-embedding-3-small", "text-embedding-3-large",
        "claude-3-5-sonnet-20241022", "claude-3-haiku-20240307", "claude-3-opus-20240229",
        "gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.0-flash"
    ]
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(AIModelRegistry).where(AIModelRegistry.is_active == True))
        records = result.scalars().all()
        model_ids = [r.model_id for r in records]
        
        for em in expected_models:
            assert em in model_ids, f"Model {em} is missing from registry."
            
        for r in records:
            assert r.capability_tags is not None, f"capability_tags missing for {r.model_id}"
            assert r.latency_classification in ["ULTRA_LOW", "LOW", "STANDARD", "HIGH"], f"invalid latency for {r.model_id}"
            assert r.cost_classification in ["MICRO", "ECONOMY", "STANDARD", "PREMIUM", "ULTRA_PREMIUM"], f"invalid cost classification for {r.model_id}"

    # Verify input/output cost profiles match the documented production rates.
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(AIModelRegistry).where(AIModelRegistry.model_id == "gpt-4o"))
        gpt4o = result.scalar_one_or_none()
        assert gpt4o is not None
        assert abs(gpt4o.cost_per_1k_in - 0.0025) < 1e-6
        assert abs(gpt4o.cost_per_1k_out - 0.0100) < 1e-6

    async with AsyncSessionLocal() as session:
        result = await session.execute(select(AIModelRegistry).where(AIModelRegistry.model_id == "text-embedding-3-small"))
        emb = result.scalar_one_or_none()
        assert emb is not None
        assert emb.supports_embedding == True
        assert emb.supports_structured_json == False
        assert emb.supports_streaming == False
        
        result2 = await session.execute(select(AIModelRegistry).where(AIModelRegistry.model_id == "gpt-4o-mini"))
        gpt_mini = result2.scalar_one_or_none()
        assert gpt_mini is not None
        assert gpt_mini.supports_embedding == False
        assert gpt_mini.supports_structured_json == True
        assert gpt_mini.supports_streaming == True

def test_all():
    asyncio.run(_run_tests())
