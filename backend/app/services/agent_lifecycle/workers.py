import asyncio
import logging
from celery import shared_task
from sqlalchemy import select
from ...database import async_session_maker
from ...models import EventQueue

logger = logging.getLogger(__name__)

@shared_task(name="talxbird.agent_lifecycle.process_event", bind=True, max_retries=3)
def process_event_task(self, event_id: str):
    """
    Celery worker that pulls the event from the database, transitions its status,
    and hands it off to the Agent Orchestrator.
    """
    async def _process():
        async with async_session_maker() as db:
            result = await db.execute(select(EventQueue).where(EventQueue.id == event_id))
            event = result.scalar_one_or_none()
            
            if not event:
                logger.error(f"Event {event_id} not found.")
                return
                
            if event.status in ['Completed', 'Processing']:
                return
                
            event.status = 'Processing'
            await db.commit()
            
            try:
                # Import orchestrator inside to avoid circular imports
                from .orchestrator import AgentOrchestrator
                
                # The Orchestrator figures out which agents care about this event
                # and transitions them through their state machine via Fast Matcher.
                await AgentOrchestrator.dispatch_event(db, event)
                
                event.status = 'Completed'
                await db.commit()
                
            except Exception as e:
                logger.error(f"Failed to process event {event_id}: {str(e)}")
                event.status = 'Failed'
                event.retries += 1
                await db.commit()
                
                # Resolve retry policy from registry
                from app.ai.retry_policy import resolve_retry_count, log_retry
                max_retries = resolve_retry_count("applicant_portfolio_agent")
                max_attempts = max_retries + 1
                
                if event.retries >= max_attempts:
                    log_retry(
                        agent_name="applicant_portfolio_agent",
                        attempt_num=event.retries,
                        max_attempts=max_attempts,
                        delay=0.0,
                        reason=str(e),
                        outcome="FAILED"
                    )
                    raise e
                    
                delay = 2.0 * (2 ** (event.retries - 1))
                log_retry(
                    agent_name="applicant_portfolio_agent",
                    attempt_num=event.retries,
                    max_attempts=max_attempts,
                    delay=delay,
                    reason=str(e),
                    outcome="RETRYING"
                )
                raise self.retry(exc=e, countdown=int(delay))

    asyncio.run(_process())
