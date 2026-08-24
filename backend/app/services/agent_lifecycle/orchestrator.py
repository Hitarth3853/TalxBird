from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ...models import EventQueue, AgentLifecycleState
from .fast_matcher import FastMatchingEngine
from .state_machine import LifecycleStateMachine
from .budget import AIBudgetManager
import logging

logger = logging.getLogger(__name__)

class AgentOrchestrator:
    """
    Registration hub and execution framework for specialized agents.
    Every new agent registers here rather than implementing its own lifecycle.
    """
    
    # In a real system, this would be a dynamic registry mapping event_types 
    # to the agents that care about them.
    EVENT_AGENT_MAP = {
        'job_posted': ['ApplicantCareerAgent'],
        'job_updated': ['ApplicantCareerAgent'],
        'company_update': ['CompanyIntelligenceAgent', 'ApplicantCareerAgent'],
        'company_watchlist_event': ['ApplicantCareerAgent'],
        'resume_updated': ['ResumeOptimizationAgent', 'ApplicantCareerAgent']
    }

    @staticmethod
    async def dispatch_event(db: AsyncSession, event: EventQueue):
        """
        Dispatches an event from the Event Queue to the interested agents.
        Applies the standard lifecycle states.
        """
        interested_agents = AgentOrchestrator.EVENT_AGENT_MAP.get(event.event_type, [])
        
        for agent_type in interested_agents:
            # 1. Find active lifecycle states for this agent type that might care about this event.
            # (In production, you'd filter this heavily based on the event payload, e.g. finding 
            # ApplicantCareerAgents for users in the same location as the job).
            # For simplicity, we just fetch a subset or dummy states.
            
            result = await db.execute(
                select(AgentLifecycleState).where(AgentLifecycleState.agent_type == agent_type).limit(100)
            )
            states = result.scalars().all()
            
            for state in states:
                # 2. State Machine: Event Received
                await LifecycleStateMachine.transition(db, state, 'Event Received', event)
                
                # 3. State Machine: Filtering & Fast Match
                await LifecycleStateMachine.transition(db, state, 'Filtering', event)
                score = await FastMatchingEngine.evaluate_event(db, event, state)
                
                threshold = state.config.get('wake_up_threshold', 0.7)
                if score < threshold:
                    # Ignore and go back to sleep
                    await LifecycleStateMachine.transition(
                        db, state, 'Returning to Sleep', event, 
                        confidence_score=score, 
                        actions_performed={'reason': 'below_threshold'}
                    )
                    await LifecycleStateMachine.transition(db, state, 'Sleeping')
                    continue
                
                # 4. Check Budget before analyzing
                can_execute = await AIBudgetManager.can_execute(db, str(state.target_id), estimated_tokens=1000)
                if not can_execute:
                    await LifecycleStateMachine.transition(
                        db, state, 'Failed', event, 
                        actions_performed={'reason': 'budget_exceeded'}
                    )
                    await LifecycleStateMachine.transition(db, state, 'Sleeping')
                    continue

                # 5. State Machine: Analyzing (This is where the specialized agent runs)
                await LifecycleStateMachine.transition(db, state, 'Analyzing', event, confidence_score=score)
                
                # Mock execution of the specialized agent
                # specialized_agent.analyze(event.payload, state)
                await AIBudgetManager.record_execution(db, str(state.target_id), tokens_used=850, cost=0.01)
                
                # 6. State Machine: Completed
                await LifecycleStateMachine.transition(
                    db, state, 'Completed', event, 
                    actions_performed={'action': 'analyzed_successfully'}
                )
                
                # 7. State Machine: Returning to Sleep
                await LifecycleStateMachine.transition(db, state, 'Sleeping')
