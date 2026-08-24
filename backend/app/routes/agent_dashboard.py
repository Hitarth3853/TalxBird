from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ..database import get_db
from ..dependencies import get_current_user
from ..models import User, CareerAgentActivity
from ..schemas import CareerAgentActivityResponse
from datetime import datetime, timezone, timedelta

router = APIRouter(prefix='/agent', tags=['agent'])

@router.get('/activity', response_model=list[CareerAgentActivityResponse])
async def get_activity_timeline(limit: int = 50, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(CareerAgentActivity)
        .where(CareerAgentActivity.user_id == current_user.id)
        .order_by(CareerAgentActivity.created_at.desc())
        .limit(limit)
    )
    return result.scalars().all()

@router.get('/summary')
async def get_daily_summary(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    since = datetime.now(timezone.utc) - timedelta(days=1)
    
    result = await db.execute(
        select(CareerAgentActivity)
        .where(CareerAgentActivity.user_id == current_user.id, CareerAgentActivity.created_at >= since)
    )
    activities = result.scalars().all()
    
    scanned = sum(1 for a in activities if a.action_type == 'SCAN')
    skipped = sum(1 for a in activities if a.action_type == 'SKIP')
    matched = sum(1 for a in activities if a.action_type == 'MATCH')
    applied = sum(1 for a in activities if a.action_type == 'APPLY')
    
    match_scores = [a.details.get('score', 0) for a in activities if a.action_type == 'MATCH' and a.details]
    avg_score = sum(match_scores) / len(match_scores) if match_scores else 0
    
    skip_reasons = {}
    for a in activities:
        if a.action_type == 'SKIP' and a.details and 'reason' in a.details:
            reason = a.details['reason']
            skip_reasons[reason] = skip_reasons.get(reason, 0) + 1
            
    top_skip_reason = max(skip_reasons, key=skip_reasons.get) if skip_reasons else None
    
    return {
        "scanned": scanned,
        "skipped": skipped,
        "matched": matched,
        "applied": applied,
        "average_match_score": round(avg_score, 1),
        "top_skip_reason": top_skip_reason
    }
