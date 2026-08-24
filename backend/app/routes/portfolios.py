from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from ..database import get_db
from ..dependencies import get_current_user
from ..models import User, ApplicantPortfolio
from ..schemas import ApplicantPortfolioResponse

router = APIRouter(prefix='/portfolios', tags=['portfolios'])

@router.get('/me', response_model=ApplicantPortfolioResponse)
async def get_my_active_portfolio(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail="Only applicants have portfolios")
        
    result = await db.execute(
        select(ApplicantPortfolio)
        .where(ApplicantPortfolio.user_id == current_user.id, ApplicantPortfolio.is_active == True)
    )
    portfolio = result.scalar_one_or_none()
    
    if not portfolio:
        raise HTTPException(status_code=404, detail="No active portfolio found")
        
    return portfolio

@router.get('/me/history', response_model=List[ApplicantPortfolioResponse])
async def get_my_portfolio_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail="Only applicants have portfolios")
        
    result = await db.execute(
        select(ApplicantPortfolio)
        .where(ApplicantPortfolio.user_id == current_user.id)
        .order_by(ApplicantPortfolio.version.desc())
    )
    return result.scalars().all()

@router.post('/me/regenerate')
async def regenerate_my_portfolio(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail="Only applicants can regenerate portfolios")
        
    from ..services.applicant_portfolio_agent import generate_applicant_portfolio
    generate_applicant_portfolio.delay(str(current_user.id))
    
    return {"message": "Portfolio regeneration queued. You will be notified when it is ready."}
