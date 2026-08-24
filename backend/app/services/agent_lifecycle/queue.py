import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from ...models import EventQueue

class EventQueueManager:
    @staticmethod
    async def push_event(db: AsyncSession, event_type: str, payload: dict, priority: str = 'Medium') -> str:
        """
        Pushes an event into the persistent EventQueue and schedules it for processing.
        Priorities: Critical, High, Medium, Low
        """
        event = EventQueue(
            id=uuid.uuid4(),
            event_type=event_type,
            priority=priority,
            payload=payload,
            status='Pending'
        )
        db.add(event)
        await db.commit()
        await db.refresh(event)
        
        # Trigger Celery worker (async dispatch)
        from .workers import process_event_task
        
        # In Celery, higher priority numbers execute first in some configurations, 
        # or we map 'Critical' to a specific queue. For now, we just dispatch it.
        # Ideally, we route to different queues based on priority (e.g. queue='critical_events')
        queue_name = 'celery'
        if priority == 'Critical':
            queue_name = 'critical_events'
            
        process_event_task.apply_async(args=[str(event.id)], queue=queue_name)
        
        return str(event.id)
