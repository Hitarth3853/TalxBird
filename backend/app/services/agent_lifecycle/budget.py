from uuid import UUID
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ...models import AITokenBudget

class AIBudgetManager:
    """
    Centralized resource controller for all AI agents.
    Tracks executions, token consumption, specific actions (resumes, cover letters),
    and enforces monthly limits.
    """
    
    @staticmethod
    async def get_or_create_budget(db: AsyncSession, target_id: str, target_type: str = 'user') -> AITokenBudget:
        result = await db.execute(select(AITokenBudget).where(AITokenBudget.target_id == UUID(target_id)))
        budget = result.scalar_one_or_none()
        if not budget:
            budget = AITokenBudget(
                target_id=UUID(target_id),
                target_type=target_type,
                reset_date=datetime.now(timezone.utc) # Simplified, should be end of month
            )
            db.add(budget)
            await db.commit()
            await db.refresh(budget)
        return budget

    @staticmethod
    async def can_execute(db: AsyncSession, target_id: str, estimated_tokens: int = 0) -> bool:
        budget = await AIBudgetManager.get_or_create_budget(db, target_id)
        # Verify if they have enough monthly tokens
        if budget.monthly_tokens_used + estimated_tokens > budget.monthly_limit:
            return False
        return True

    @staticmethod
    async def record_execution(db: AsyncSession, target_id: str, tokens_used: int, action_type: str = None, cost: float = 0.0):
        budget = await AIBudgetManager.get_or_create_budget(db, target_id)
        budget.daily_executions += 1
        budget.monthly_tokens_used += tokens_used
        budget.cost_estimate += cost
        
        if action_type == 'resume_optimization':
            budget.resume_optimizations_count += 1
        elif action_type == 'cover_letter':
            budget.cover_letters_generated_count += 1
        elif action_type == 'application_preparation':
            budget.applications_prepared_count += 1
            
        await db.commit()
