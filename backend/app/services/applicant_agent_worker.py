from celery import shared_task
from sqlalchemy.orm import Session
from ..database import get_db, AsyncSessionLocal
from ..models import AgentLifecycleState, ApplicantMemory, EventQueue, CareerDNA, User, Resume
from ..services.agent_lifecycle.state_machine import LifecycleStateMachine
import uuid
import datetime
import asyncio
import json

async def _process_event(target_id: str, event_type: str):
    async with AsyncSessionLocal() as db:
        # Get or create AgentLifecycleState
        from sqlalchemy import select
        from uuid import UUID
        
        result = await db.execute(
            select(AgentLifecycleState)
            .where(AgentLifecycleState.target_id == UUID(target_id), AgentLifecycleState.agent_type == 'ApplicantCareerAgent')
        )
        state = result.scalar_one_or_none()
        if not state:
            state = AgentLifecycleState(
                id=uuid.uuid4(),
                target_id=UUID(target_id),
                target_type="user",
                agent_type='ApplicantCareerAgent',
                current_state="Disabled",
                config={"monitored_events": ["Jobs", "Recruiter Activity", "Organizations"]},
                last_wake_time=datetime.datetime.now(datetime.timezone.utc)
            )
            db.add(state)
            await db.commit()
            await db.refresh(state)

        # Create an EventQueue record for audit
        event = EventQueue(
            id=uuid.uuid4(),
            target_id=UUID(target_id),
            event_type=event_type,
            payload={"source": "system_trigger"},
            status="Processing"
        )
        db.add(event)
        await db.commit()
        await db.refresh(event)

        # Transition to Analyzing
        await LifecycleStateMachine.transition(
            db=db,
            state_record=state,
            new_state="Analyzing",
            event=event,
            trigger_source="background_worker"
        )
        
        # Here we would normally call an LLM to recalculate DNA, profile health, missing skills, etc.
        # For demonstration, we'll update ApplicantMemory and CareerDNA directly with some dynamic insights
        
        # 1. Update Career DNA if it exists (simulating an LLM processing the new resume/skills)
        res_dna = await db.execute(select(CareerDNA).where(CareerDNA.user_id == UUID(target_id)))
        dna = res_dna.scalar_one_or_none()
        if dna:
            if not dna.traits:
                dna.traits = []
            if "Adaptable" not in dna.traits:
                dna.traits.append("Adaptable")
            db.add(dna)
            
        # 2. Update memory
        res_mem = await db.execute(select(ApplicantMemory).where(ApplicantMemory.user_id == UUID(target_id)))
        mem = res_mem.scalar_one_or_none()
        if not mem:
            mem = ApplicantMemory(
                id=uuid.uuid4(),
                user_id=UUID(target_id),
                long_term_memory={},
                short_term_context={}
            )
            db.add(mem)
        
        # Add a short term context item
        mem.short_term_context["last_event"] = event_type
        mem.short_term_context["last_event_time"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        db.add(mem)
        
        # Complete Event
        event.status = "Completed"
        db.add(event)
        
        # Transition back to Sleeping
        await LifecycleStateMachine.transition(
            db=db,
            state_record=state,
            new_state="Sleeping",
            event=event,
            trigger_source="background_worker",
            actions_performed={"insights_updated": True}
        )
        
        await db.commit()

@shared_task(name='talxbird.process_applicant_agent_event')
def process_applicant_agent_event(target_id: str, event_type: str):
    asyncio.run(_process_event(target_id, event_type))
