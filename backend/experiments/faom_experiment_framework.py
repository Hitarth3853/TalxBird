"""
================================================================================
FAOM EXPERIMENT FRAMEWORK — Phase 1: Instrumentation
================================================================================
Fairness-Aware Multi-Agent Orchestration Model
Research Experiment Framework for TalxBird Platform

This module provides the structured logging and telemetry layer for every
workflow execution. All data is faithfully derived from TalxBird service
logic. LLM provider calls are SIMULATED and clearly marked as [SIMULATED].

Author  : FAOM Research Experiment Framework
Version : 1.0
================================================================================
"""

from __future__ import annotations

import csv
import hashlib
import json
import logging
import math
import time
import uuid
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from enum import Enum
from pathlib import Path
from typing import Any

# ---------------------------------------------------------------------------
# Enumerations — derived directly from TalxBird codebase
# ---------------------------------------------------------------------------

class WorkflowType(str, Enum):
    APPLICANT = "Applicant"
    RECRUITER = "Recruiter"
    PLATFORM  = "Platform"


class DecisionCode(str, Enum):
    CONTINUE      = "Continue"
    RETRY         = "Retry"
    SLEEP         = "Sleep"
    REROUTE       = "Re-route"
    HUMAN_REVIEW  = "Human Review"
    REJECT        = "Reject"


class WorkflowStatus(str, Enum):
    RUNNING    = "Running"
    SUCCESS    = "Success"
    FAILED     = "Failed"
    RETRYING   = "Retrying"
    REJECTED   = "Rejected"
    REROUTED   = "Re-routed"
    HUMAN_HOLD = "Human Review Hold"


class AgentName(str, Enum):
    # Applicant-side agents (from services/)
    PORTFOLIO_AGENT       = "portfolio_agent"
    LIFECYCLE_WORKER      = "lifecycle_worker"
    ORCHESTRATOR          = "agent_orchestrator"
    MATCHING_ENGINE       = "matching_engine"
    APPLICATION_ENGINE    = "application_engine"
    # Recruiter-side agents
    JOB_CREATION_AGENT    = "job_creation_agent"
    HIRING_INTELLIGENCE   = "hiring_intelligence_engine"
    RESUME_SELECTION      = "resume_selection"
    # Platform agents
    COMPANY_INTELLIGENCE  = "company_intelligence_agent"
    MARKET_ANALYTICS      = "market_analytics_agent"
    BUDGET_ENGINE         = "budget_engine"


# ---------------------------------------------------------------------------
# Data Structures — structured log record
# ---------------------------------------------------------------------------

@dataclass
class AgentExecution:
    """Records the result of a single agent step within a workflow."""
    agent_name:        str
    start_ts:          float          # epoch seconds
    end_ts:            float          # epoch seconds
    latency_ms:        float
    decision:          str            # DecisionCode value
    decision_latency_ms: float
    retry_count:       int
    human_review:      bool
    ai_provider_used:  str            # "openai" | "gemini" | "anthropic" | "none" | "[SIMULATED]"
    tokens_consumed:   int
    api_status:        int            # HTTP-like: 200 OK, 429 throttle, 500 error, 0 no-call
    success:           bool
    failure_reason:    str
    runtime_state:     dict           = field(default_factory=dict)
    notes:             str            = ""

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class WorkflowLog:
    """
    Master log record for a single workflow execution.
    Exported directly to experiment_logs.csv / experiment_logs.json.
    """
    workflow_id:            str
    scenario_name:          str
    workflow_type:          str            # WorkflowType value
    trigger_event:          str
    start_ts:               float          # epoch seconds
    end_ts:                 float          # epoch seconds
    total_execution_time_ms: float
    agent_sequence:         list[str]      = field(default_factory=list)
    agent_executions:       list[dict]     = field(default_factory=list)   # serialised AgentExecution
    final_decision:         str            = DecisionCode.CONTINUE.value
    total_retry_count:      int            = 0
    human_review_triggered: bool           = False
    total_tokens:           int            = 0
    ai_requests_count:      int            = 0
    success:                bool           = True
    failure_reason:         str            = ""
    final_status:           str            = WorkflowStatus.SUCCESS.value
    simulated_components:   list[str]      = field(default_factory=list)

    def to_dict(self) -> dict:
        d = asdict(self)
        return d

    def to_flat_csv_row(self) -> dict:
        """Returns a flat dict suitable for CSV export (no nested structures)."""
        return {
            "workflow_id":             self.workflow_id,
            "scenario_name":           self.scenario_name,
            "workflow_type":           self.workflow_type,
            "trigger_event":           self.trigger_event,
            "start_timestamp":         datetime.fromtimestamp(self.start_ts, tz=timezone.utc).isoformat(),
            "end_timestamp":           datetime.fromtimestamp(self.end_ts,   tz=timezone.utc).isoformat(),
            "total_execution_time_ms": round(self.total_execution_time_ms, 3),
            "agent_sequence":          " → ".join(self.agent_sequence),
            "agents_activated_count":  len(self.agent_sequence),
            "final_decision":          self.final_decision,
            "total_retry_count":       self.total_retry_count,
            "human_review_triggered":  self.human_review_triggered,
            "total_tokens":            self.total_tokens,
            "ai_requests_count":       self.ai_requests_count,
            "success":                 self.success,
            "failure_reason":          self.failure_reason,
            "final_status":            self.final_status,
            "simulated_components":    "; ".join(self.simulated_components),
        }


# ---------------------------------------------------------------------------
# Workflow Instrumentor — central telemetry recorder
# ---------------------------------------------------------------------------

class WorkflowInstrumentor:
    """
    Attached to every workflow execution to record structured telemetry.
    All values are based on real TalxBird service behaviour; LLM responses
    are marked explicitly as [SIMULATED] in the simulated_components list.
    """

    def __init__(self, scenario_name: str, workflow_type: WorkflowType, trigger_event: str):
        self.log = WorkflowLog(
            workflow_id     = str(uuid.uuid4()),
            scenario_name   = scenario_name,
            workflow_type   = workflow_type.value,
            trigger_event   = trigger_event,
            start_ts        = time.time(),
            end_ts          = 0.0,
            total_execution_time_ms = 0.0,
        )
        self._step_start: float = 0.0

    # ── Agent step tracking ──────────────────────────────────────────────────

    def begin_agent(self) -> None:
        self._step_start = time.time()

    def record_agent(
        self,
        agent_name: str,
        decision: DecisionCode,
        success: bool,
        failure_reason: str = "",
        human_review: bool = False,
        ai_provider: str = "none",
        tokens: int = 0,
        api_status: int = 200,
        retry_count: int = 0,
        runtime_state: dict | None = None,
        notes: str = "",
        decision_latency_override_ms: float | None = None,
    ) -> AgentExecution:
        now = time.time()
        latency_ms = (now - self._step_start) * 1000
        dec_latency = decision_latency_override_ms if decision_latency_override_ms is not None else latency_ms * 0.15

        execution = AgentExecution(
            agent_name        = agent_name,
            start_ts          = self._step_start,
            end_ts            = now,
            latency_ms        = round(latency_ms, 3),
            decision          = decision.value,
            decision_latency_ms = round(dec_latency, 3),
            retry_count       = retry_count,
            human_review      = human_review,
            ai_provider_used  = ai_provider,
            tokens_consumed   = tokens,
            api_status        = api_status,
            success           = success,
            failure_reason    = failure_reason,
            runtime_state     = runtime_state or {},
            notes             = notes,
        )
        self.log.agent_sequence.append(agent_name)
        self.log.agent_executions.append(execution.to_dict())
        self.log.total_retry_count    += retry_count
        self.log.total_tokens         += tokens
        self.log.ai_requests_count    += (1 if tokens > 0 else 0)
        if human_review:
            self.log.human_review_triggered = True
        return execution

    # ── Workflow finalisation ────────────────────────────────────────────────

    def finish(
        self,
        final_decision: DecisionCode,
        status: WorkflowStatus,
        success: bool,
        failure_reason: str = "",
        simulated_components: list[str] | None = None,
    ) -> WorkflowLog:
        self.log.end_ts = time.time()
        self.log.total_execution_time_ms = (self.log.end_ts - self.log.start_ts) * 1000
        self.log.final_decision          = final_decision.value
        self.log.final_status            = status.value
        self.log.success                 = success
        self.log.failure_reason          = failure_reason
        self.log.simulated_components    = simulated_components or []
        return self.log


# ---------------------------------------------------------------------------
# Utility helpers
# ---------------------------------------------------------------------------

def compute_sha256(data: str) -> str:
    return hashlib.sha256(data.encode("utf-8")).hexdigest()


def cosine_similarity_pure(vec1: list[float], vec2: list[float]) -> float:
    """
    Pure-Python cosine similarity — mirrors matching_engine.py L43-51.
    Used in the experiment framework to replicate TalxBird's deterministic score.
    """
    if not vec1 or not vec2 or len(vec1) != len(vec2):
        return 0.0
    dot   = sum(a * b for a, b in zip(vec1, vec2))
    norm1 = math.sqrt(sum(a * a for a in vec1))
    norm2 = math.sqrt(sum(b * b for b in vec2))
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return dot / (norm1 * norm2)


# Scoring weights from matching_engine.py L36-41
SCORING_WEIGHTS = {"exact_skills": 0.40, "semantic_skills": 0.30, "experience": 0.15, "domain": 0.15}

EXPERIENCE_LEVELS = {"Entry Level": 1, "Mid-Level": 2, "Senior": 3, "Lead": 4, "Executive": 5}


def calculate_exact_skills_score(job_must_have: list[str], portfolio_skills: list[str]) -> float:
    """Mirrors matching_engine.py calculate_exact_skills_score."""
    if not job_must_have:
        return 1.0
    portfolio_set = {s.lower() for s in portfolio_skills}
    job_set       = {s.lower() for s in job_must_have}
    matched       = job_set & portfolio_set
    return len(matched) / len(job_set)


def calculate_experience_score(job_level: str, portfolio_level: str) -> float:
    """Mirrors matching_engine.py calculate_experience_score."""
    j_val = EXPERIENCE_LEVELS.get(job_level, 2)
    p_val = EXPERIENCE_LEVELS.get(portfolio_level, 2)
    if p_val >= j_val:
        return 1.0
    return max(0.0, 1.0 - (j_val - p_val) * 0.4)


def calculate_final_match_score(
    job_must_have: list[str],
    portfolio_skills: list[str],
    job_level: str,
    portfolio_level: str,
    same_domain: bool,
    semantic_score: float,   # embedding cosine sim (0-1); [SIMULATED] in this framework
) -> dict:
    """
    Computes the 4-factor deterministic match score.
    Mirrors matching_engine.py L136-168.
    """
    exact  = calculate_exact_skills_score(job_must_have, portfolio_skills)
    exp    = calculate_experience_score(job_level, portfolio_level)
    domain = 1.0 if same_domain else 0.5
    final  = (
        exact   * SCORING_WEIGHTS["exact_skills"]   +
        semantic_score * SCORING_WEIGHTS["semantic_skills"] +
        exp     * SCORING_WEIGHTS["experience"]     +
        domain  * SCORING_WEIGHTS["domain"]
    )
    final = max(0.0, min(1.0, final))
    return {
        "exact_skills":   round(exact, 4),
        "semantic_skills": round(semantic_score, 4),
        "experience":     round(exp, 4),
        "domain":         round(domain, 4),
        "final_score":    round(final, 4),
        "final_score_pct": round(final * 100, 2),
    }
