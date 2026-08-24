from celery import shared_task

@shared_task(name="talxbird.department_agents.publish_new_job_event")
def publish_new_job_event(job_id: str):
    """
    Called when a new job is created.
    Publishes an event to the orchestrator to check for matching applicants.
    """
    from .agent_orchestrator import handle_new_job_event
    handle_new_job_event.delay(job_id)
