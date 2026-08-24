from fastapi import APIRouter, Depends, HTTPException, status
from ..services.market_analytics import get_market_intelligence

router = APIRouter()

@router.get("/market-trends", response_model=dict)
async def get_market_trends():
    """
    Fetch platform-wide market analytics and AI insights.
    Cached backend-driven endpoint returning:
    { "analytics": {...}, "ai_insights": {...}, "metadata": {...} }
    """
    try:
        data = await get_market_intelligence()
        return data
    except Exception as e:
        print(f"[Market Analytics Router] Error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve market analytics."
        )
