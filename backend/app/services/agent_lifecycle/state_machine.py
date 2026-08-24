from sqlalchemy.ext.asyncio import AsyncSession
from ...models import AgentLifecycleState, AgentEventLog, EventQueue
from uuid import uuid4
import datetime

class LifecycleStateMachine:
    """
    Standardized state machine for all agents.
    States: Sleeping, Event Received, Filtering, Analyzing, Preparing Response, 
    Waiting for Approval, Executing Action, Completed, Failed, Returning to Sleep
    """
    VALID_STATES = [
        'Sleeping', 'Event Received', 'Filtering', 'Analyzing', 
        'Preparing Response', 'Waiting for Approval', 'Executing Action', 
        'Completed', 'Failed', 'Returning to Sleep', 'Disabled', 'Paused'
    ]

    @staticmethod
    async def transition(
        db: AsyncSession, 
        state_record: AgentLifecycleState, 
        new_state: str, 
        event: EventQueue = None,
        trigger_source: str = 'system',
        confidence_score: float = None,
        duration_ms: int = None,
        actions_performed: dict = None
    ):
        if new_state not in LifecycleStateMachine.VALID_STATES:
            raise ValueError(f"Invalid state: {new_state}")

        previous_state = state_record.current_state
        state_record.current_state = new_state
        
        if new_state != 'Sleeping' and previous_state == 'Sleeping':
            state_record.last_wake_time = datetime.datetime.now(datetime.timezone.utc)
            
        if new_state == 'Sleeping' and previous_state != 'Sleeping':
            state_record.last_sleep_time = datetime.datetime.now(datetime.timezone.utc)
            
        if event:
            state_record.last_processed_event_id = event.id

        db.add(state_record)

        # Log transition
        log = AgentEventLog(
            id=uuid4(),
            state_id=state_record.id,
            event_id=event.id if event else None,
            event_type=event.event_type if event else 'system',
            trigger_source=trigger_source,
            confidence_score=confidence_score,
            previous_state=previous_state,
            new_state=new_state,
            execution_duration_ms=duration_ms,
            actions_performed=actions_performed
        )
        db.add(log)
        
        await db.commit()
        return log
