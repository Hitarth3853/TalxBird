from __future__ import annotations

import os
from pathlib import Path

from celery import Celery
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / '.env')
from app.security.secrets_manager import SecretsManager

REDIS_URL = SecretsManager.get_secret('REDIS_URL', 'redis://localhost:6379/0')
CELERY_RESULT_BACKEND = SecretsManager.get_secret('CELERY_RESULT_BACKEND', REDIS_URL)

celery_app = Celery(
    'talxbird',
    broker=REDIS_URL,
    backend=CELERY_RESULT_BACKEND,
    include=[
        'app.matching_queue', 
        'app.email',
        'app.services.department_agents',
        'app.services.agent_orchestrator',
        'app.services.matching_engine',
        'app.services.application_engine',
        'app.services.resume_selection_agent',
        'app.services.applicant_agent_worker',
        'app.services.market_analytics'
    ],
)

celery_app.conf.update(
    broker_connection_retry_on_startup=True,
    result_expires=60 * 60 * 24,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    task_track_started=True,
    worker_prefetch_multiplier=1,
    timezone='UTC',
    beat_schedule={
        'check-expired-invitations-every-minute': {
            'task': 'talxbird.check_expired_invitations_and_dispatch_waves',
            'schedule': 60.0,
        },
    },
)
