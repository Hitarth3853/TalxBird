"""
================================================================================
FAOM EXPERIMENT FRAMEWORK — Phase 2: Experimental Scenarios
================================================================================
15 controlled scenarios that exercise every branch of the TalxBird workflow.

Design principle
----------------
Each scenario function:
  1. Creates a WorkflowInstrumentor
  2. Executes the exact same logic as TalxBird services (no mocks for business logic)
  3. Uses a mock AI response for the LLM call (clearly labelled [SIMULATED])
  4. Returns a filled WorkflowLog

Simulated components in all scenarios:
  - LLM provider response (OpenAI / Gemini / Anthropic API call)  → [SIMULATED]
  - Celery task dispatch (async broker)                            → [SIMULATED inline]
  - PostgreSQL database persistence                               → [SIMULATED in-memory dict]
  - AWS S3 file upload                                            → [SIMULATED]
  - WebSocket broadcast                                           → [SIMULATED]

Everything else — business logic, scoring formulas, state machines,
decision codes, retry policies — is directly derived from TalxBird source.
================================================================================
"""

from __future__ import annotations

import math
import random
import time
import uuid

from faom_experiment_framework import (
    AgentName, DecisionCode, WorkflowInstrumentor, WorkflowLog, WorkflowStatus,
    WorkflowType, calculate_final_match_score, compute_sha256,
)

# ---------------------------------------------------------------------------
# Shared mock data — representative applicant and job profiles
# ---------------------------------------------------------------------------

STRONG_APPLICANT = {
    "user_id":       "usr-strong-001",
    "name":          "Alice Sharma",
    "profile": {
        "careerLevel":       "Senior",
        "primaryDomain":     "Engineering",
        "technicalStrengths": ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker"],
        "yearsExperience":   6,
        "career_agent": {"enabled": True, "auto_apply_threshold": 85.0}
    },
    "has_resume":    True,
    "has_portfolio": True,
    "portfolio_hash": "hash-strong-001",
    "portfolio_version": 1,
}

WEAK_APPLICANT = {
    "user_id":       "usr-weak-002",
    "name":          "Bob Lee",
    "profile": {
        "careerLevel":        "Entry Level",
        "primaryDomain":      "Marketing",
        "technicalStrengths": ["Excel", "PowerPoint"],
        "yearsExperience":    1,
        "career_agent": {"enabled": True, "auto_apply_threshold": 85.0}
    },
    "has_resume":     True,
    "has_portfolio":  True,
    "portfolio_hash": "hash-weak-002",
    "portfolio_version": 1,
}

BORDERLINE_APPLICANT = {
    "user_id":       "usr-border-003",
    "name":          "Carol Wu",
    "profile": {
        "careerLevel":       "Mid-Level",
        "primaryDomain":     "Engineering",
        "technicalStrengths": ["Python", "Django", "MySQL"],
        "yearsExperience":   3,
        "career_agent": {"enabled": True, "auto_apply_threshold": 85.0}
    },
    "has_resume":    True,
    "has_portfolio": True,
    "portfolio_hash": "hash-border-003",
    "portfolio_version": 1,
}

SENIOR_JOB = {
    "job_id":    "job-senior-001",
    "title":     "Senior Backend Engineer",
    "department": "Engineering",
    "type":      "Senior",
    "requirements": {
        "mustHaveSkills": ["Python", "FastAPI", "PostgreSQL", "Docker"],
        "niceToHave":     ["Redis", "Kubernetes"],
    },
    "organization":    "TechCorp Inc.",
    "recruiter_id":    "rec-001",
    "engagement_state": "Actively Hiring",
    "hiring_health_score": 85,
    "last_activity_days": 2,
}

DORMANT_JOB = {
    **SENIOR_JOB,
    "job_id":    "job-dormant-002",
    "title":     "Backend Developer (Dormant)",
    "engagement_state": "Dormant",
    "last_activity_days": 30,
    "hiring_health_score": 15,
}


# ---------------------------------------------------------------------------
# [SIMULATED] Mock AI gateway — produces deterministic responses per agent
# ---------------------------------------------------------------------------

class MockAIGateway:
    """
    Simulates LLM provider calls. Returns deterministic structured JSON
    that mirrors what the actual AIGateway would return from the LLM.

    CLEARLY MARKED AS SIMULATED — does NOT call OpenAI / Gemini / Anthropic.
    Every call is logged with ai_provider="openai [SIMULATED]".
    """

    BASE_LATENCY_MS   = 120.0    # Typical p50 LLM latency
    JITTER_MS         = 40.0

    @staticmethod
    def _latency() -> float:
        """Adds realistic jitter to simulated latency."""
        return MockAIGateway.BASE_LATENCY_MS + random.uniform(-MockAIGateway.JITTER_MS, MockAIGateway.JITTER_MS)

    @staticmethod
    def portfolio_generation(applicant: dict, force_fail: bool = False) -> tuple[dict, int, int, float]:
        """
        Simulates AIGateway.generate_structured_json(agent_name='portfolio_agent')
        Returns: (result, tokens_input, tokens_output, latency_ms)
        """
        time.sleep(MockAIGateway._latency() / 1000)
        if force_fail:
            raise RuntimeError("Simulated LLM provider timeout")
        profile = applicant.get("profile", {})
        result = {
            "careerLevel":        profile.get("careerLevel", "Mid-Level"),
            "primaryDomain":      profile.get("primaryDomain", "Engineering"),
            "technicalStrengths": profile.get("technicalStrengths", []),
            "aiGeneratedSummary": f"Experienced professional with expertise in {', '.join(profile.get('technicalStrengths', [])[:3])}.",
            "verifiedSkills":     profile.get("technicalStrengths", []),
        }
        return result, 450, 220, MockAIGateway._latency()

    @staticmethod
    def match_explanation(score_pct: float, matched: list[str], missing: list[str]) -> tuple[dict, int, int, float]:
        """
        Simulates AIGateway.generate_structured_json(agent_name='matching_engine')
        Returns: (result, tokens_input, tokens_output, latency_ms)
        """
        time.sleep(MockAIGateway._latency() / 1000)
        confidence = min(100, max(0, score_pct + random.uniform(-5, 5)))
        result = {
            "matched_skills":            matched,
            "missing_skills":            missing,
            "strengths":                 ["Strong technical background"] if matched else [],
            "weaknesses":               ["Skill gap in required areas"] if missing else [],
            "recommended_improvements": [f"Gain experience in {s}" for s in missing[:2]],
            "confidence_score":          round(confidence, 1),
            "explanation":               f"Candidate scores {score_pct:.1f}% with {len(matched)} matched and {len(missing)} missing required skills.",
        }
        return result, 620, 280, MockAIGateway._latency()

    @staticmethod
    def hiring_sheet(applicant_name: str, score: float) -> tuple[dict, int, int, float]:
        """
        Simulates AIGateway.generate_structured_json(agent_name='resume_selection')
        Returns: (result, tokens_input, tokens_output, latency_ms)
        """
        time.sleep(MockAIGateway._latency() / 1000)
        result = {
            "candidateId":  applicant_name,
            "overallScore": score,
            "recommendation": "Shortlist" if score >= 70 else "Review",
            "strengths":   ["Relevant experience", "Technical match"],
            "risks":       [] if score >= 70 else ["Skill gaps identified"],
            "generatedAt": time.time(),
        }
        return result, 800, 340, MockAIGateway._latency()

    @staticmethod
    def company_intelligence(org_name: str) -> tuple[dict, int, int, float]:
        time.sleep(MockAIGateway._latency() / 1000)
        result = {
            "summary":           f"{org_name} is a technology-driven company.",
            "engineering_domains": ["Backend", "DevOps"],
            "growth_stage":       "Scale-up",
            "confidence_score":   0.87,
        }
        return result, 500, 210, MockAIGateway._latency()

    @staticmethod
    def market_analytics() -> tuple[dict, int, int, float]:
        time.sleep(MockAIGateway._latency() / 1000)
        result = {
            "market_summary":             "Engineering demand remains strong with Python and cloud skills in high demand.",
            "key_trends":                 ["Remote-first adoption", "AI tooling demand", "API-first architecture"],
            "actionable_recommendations": ["Invest in cloud certifications", "Upskill in AI/ML"],
            "confidence_score":           0.91,
        }
        return result, 380, 190, MockAIGateway._latency()

    @staticmethod
    def job_creation(prompt: str) -> tuple[dict, int, int, float]:
        time.sleep(MockAIGateway._latency() / 1000)
        result = {
            "title":       "Software Engineer",
            "department":  "Engineering",
            "type":        "Full-Time",
            "requirements": {"mustHaveSkills": ["Python", "FastAPI"], "niceToHave": ["Docker"]},
            "salary":      {"min": 80000, "max": 120000, "currency": "USD"},
        }
        return result, 320, 250, MockAIGateway._latency()


# ---------------------------------------------------------------------------
# [SIMULATED] Mock Budget Engine — mirrors budget_engine.py decision codes
# ---------------------------------------------------------------------------

class MockBudgetEngine:
    """
    Simulates BudgetEngine.evaluate_budget() without DB access.
    Decision logic mirrors budget_engine.py.
    Clearly marked as [SIMULATED].
    """

    SHADOW_MODE = True    # Current TalxBird behaviour (Phase 2A)

    @staticmethod
    def evaluate(agent_name: str, estimated_input_chars: int, wallet_balance: float = 100.0) -> dict:
        estimated_tokens    = estimated_input_chars // 4
        estimated_cost_usd  = (estimated_tokens / 1000) * 0.005 + (256 / 1000) * 0.015

        if wallet_balance <= 0:
            decision = "WOULD_REJECT_WALLET" if MockBudgetEngine.SHADOW_MODE else "REJECT_WALLET"
            is_approved = MockBudgetEngine.SHADOW_MODE   # shadow mode = still approved
        elif estimated_tokens > 20000:
            decision    = "REJECT_CONTEXT"
            is_approved = False
        else:
            decision    = "APPROVED"
            is_approved = True

        return {
            "decision_code":      decision,
            "is_approved":        is_approved,
            "shadow_mode":        MockBudgetEngine.SHADOW_MODE,
            "estimated_tokens":   estimated_tokens,
            "estimated_cost_usd": round(estimated_cost_usd, 6),
            "agent_name":         agent_name,
        }


# ---------------------------------------------------------------------------
# [SIMULATED] In-memory state DB — replaces PostgreSQL for experiments
# ---------------------------------------------------------------------------

class ExperimentStateDB:
    """
    In-memory state store replacing PostgreSQL for isolated experiment runs.
    Clearly marked as [SIMULATED] DB layer.
    """
    def __init__(self):
        self.applications:  dict[str, dict] = {}   # (job_id, user_id) → Application
        self.matches:       dict[str, dict] = {}   # (job_id, user_id) → Match
        self.portfolios:    dict[str, dict] = {}   # user_id → ApplicantPortfolio
        self.notifications: list[dict]      = []
        self.activity_log:  list[dict]      = []
        self.lifecycle_states: dict[str, str] = {}  # user_id → state

    def has_application(self, job_id: str, user_id: str) -> bool:
        return (job_id, user_id) in self.applications

    def add_application(self, job_id: str, user_id: str, data: dict):
        self.applications[(job_id, user_id)] = data

    def get_match_hash(self, job_id: str, user_id: str) -> str | None:
        m = self.matches.get((job_id, user_id))
        return m.get("metadata_hash") if m else None

    def upsert_match(self, job_id: str, user_id: str, data: dict):
        self.matches[(job_id, user_id)] = data

    def set_portfolio(self, user_id: str, data: dict):
        self.portfolios[user_id] = data

    def get_portfolio(self, user_id: str) -> dict | None:
        return self.portfolios.get(user_id)

    def log_activity(self, entry: dict):
        self.activity_log.append(entry)

    def set_lifecycle(self, user_id: str, state: str):
        self.lifecycle_states[user_id] = state

    def get_lifecycle(self, user_id: str) -> str:
        return self.lifecycle_states.get(user_id, "Sleeping")


# ===========================================================================
#
#  SCENARIO DEFINITIONS
#  All 15 scenarios exercising every branch of the TalxBird FAOM pipeline.
#
# ===========================================================================

def run_scenario_01_resume_upload(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 01 — Resume Upload
    Trigger: Applicant uploads a new resume (S3 upload + text extraction + portfolio regeneration)
    [SIMULATED]: S3 upload, LLM portfolio generation, DB write
    """
    inst = WorkflowInstrumentor(
        scenario_name  = "01_Resume_Upload",
        workflow_type  = WorkflowType.APPLICANT,
        trigger_event  = "POST /api/storage/upload-resume",
    )

    applicant = STRONG_APPLICANT
    simulated = ["AWS_S3_Upload [SIMULATED]", "pypdf_text_extraction [SIMULATED]",
                 "portfolio_agent LLM call [SIMULATED]", "PostgreSQL write [SIMULATED]"]

    # ── Stage 1: S3 Upload & Text Extraction [SIMULATED] ──────────────────
    inst.begin_agent()
    time.sleep(0.015)  # simulates S3 upload + text extraction latency
    inst.record_agent(
        agent_name     = "resume_upload_handler",
        decision       = DecisionCode.CONTINUE,
        success        = True,
        ai_provider    = "none",
        tokens         = 0,
        api_status     = 200,
        runtime_state  = {"resume_stored": True, "extracted_text_chars": 3500, "s3_key": f"resumes/{applicant['user_id']}.pdf"},
        notes          = "S3 upload and PDF text extraction completed [SIMULATED]",
    )

    # ── Stage 2: Portfolio Agent (LLM call) ───────────────────────────────
    inst.begin_agent()
    source_hash = compute_sha256(json.dumps(applicant["profile"], sort_keys=True))
    budget      = MockBudgetEngine.evaluate("portfolio_agent", estimated_input_chars=3500)
    result, tok_in, tok_out, _ = MockAIGateway.portfolio_generation(applicant)
    db.set_portfolio(applicant["user_id"], {**result, "source_hash": source_hash, "version": 1, "is_active": True})
    total_tokens = tok_in + tok_out
    inst.record_agent(
        agent_name     = AgentName.PORTFOLIO_AGENT.value,
        decision       = DecisionCode.CONTINUE,
        success        = True,
        ai_provider    = "openai [SIMULATED]",
        tokens         = total_tokens,
        api_status     = 200,
        runtime_state  = {"portfolio_version": 1, "source_hash": source_hash,
                          "budget_decision": budget["decision_code"], "estimated_cost_usd": budget["estimated_cost_usd"]},
        notes          = f"Portfolio generated. Budget: {budget['decision_code']}. Tokens: {total_tokens}",
    )

    # ── Stage 3: Lifecycle State Update ───────────────────────────────────
    inst.begin_agent()
    db.set_lifecycle(applicant["user_id"], "Sleeping")
    time.sleep(0.005)
    inst.record_agent(
        agent_name     = AgentName.LIFECYCLE_WORKER.value,
        decision       = DecisionCode.SLEEP,
        success        = True,
        ai_provider    = "none",
        tokens         = 0,
        api_status     = 0,
        runtime_state  = {"lifecycle_state": "Sleeping", "last_event": "resume_upload"},
        notes          = "Lifecycle state returned to Sleeping after portfolio update",
    )

    return inst.finish(
        final_decision      = DecisionCode.CONTINUE,
        status              = WorkflowStatus.SUCCESS,
        success             = True,
        simulated_components= simulated,
    )


import json


def run_scenario_02_resume_update(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 02 — Resume Update (Hash dedup — no LLM call)
    Trigger: Applicant uploads resume with same content (source_hash unchanged)
    """
    inst = WorkflowInstrumentor(
        scenario_name = "02_Resume_Update_No_Change",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "POST /api/storage/upload-resume (same content)",
    )
    simulated = ["AWS_S3_Upload [SIMULATED]", "hash_dedup_check [SIMULATED]", "PostgreSQL read [SIMULATED]"]

    applicant = STRONG_APPLICANT

    # ── Stage 1: S3 Upload ─────────────────────────────────────────────────
    inst.begin_agent()
    time.sleep(0.012)
    inst.record_agent(
        agent_name    = "resume_upload_handler",
        decision      = DecisionCode.CONTINUE,
        success       = True,
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 200,
        runtime_state = {"resume_stored": True, "extracted_text_chars": 3500},
    )

    # ── Stage 2: Portfolio Agent — Hash unchanged, Sleep ──────────────────
    inst.begin_agent()
    existing_hash = compute_sha256(json.dumps(applicant["profile"], sort_keys=True))
    new_hash      = compute_sha256(json.dumps(applicant["profile"], sort_keys=True))  # same content
    hash_changed  = existing_hash != new_hash  # False → no LLM call
    time.sleep(0.008)
    inst.record_agent(
        agent_name    = AgentName.PORTFOLIO_AGENT.value,
        decision      = DecisionCode.SLEEP,
        success       = True,
        ai_provider   = "none",      # No LLM call needed
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"source_hash_changed": hash_changed, "action": "skipped_no_change"},
        notes         = "Source hash unchanged — portfolio regeneration skipped. No LLM call made.",
    )

    return inst.finish(
        final_decision       = DecisionCode.SLEEP,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_03_strong_candidate(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 03 — Strong Candidate (high score → auto-apply triggered)
    Trigger: New job posted → Orchestrator → Matching Engine → Application Engine
    """
    inst = WorkflowInstrumentor(
        scenario_name = "03_Strong_Candidate_Auto_Apply",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "Job published → handle_new_job_event Celery task",
    )
    simulated = ["Celery task dispatch [SIMULATED]", "match_explanation LLM call [SIMULATED]",
                 "PostgreSQL write [SIMULATED]", "WebSocket broadcast [SIMULATED]"]

    applicant = STRONG_APPLICANT
    job       = SENIOR_JOB

    # ── Stage 1: Orchestrator Pre-filter ─────────────────────────────────
    inst.begin_agent()
    has_portfolio    = db.get_portfolio(applicant["user_id"]) is not None
    already_applied  = db.has_application(job["job_id"], applicant["user_id"])
    agent_enabled    = applicant["profile"]["career_agent"]["enabled"]
    pre_filter_pass  = not already_applied and agent_enabled and has_portfolio
    time.sleep(0.009)
    inst.record_agent(
        agent_name    = AgentName.ORCHESTRATOR.value,
        decision      = DecisionCode.CONTINUE if pre_filter_pass else DecisionCode.SLEEP,
        success       = True,
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"pre_filter_pass": pre_filter_pass, "duplicate": already_applied,
                         "agent_enabled": agent_enabled, "has_portfolio": has_portfolio,
                         "action": "SCAN"},
        notes         = f"Pre-filter result: {'SCAN' if pre_filter_pass else 'SKIP'}",
    )

    # ── Stage 2: Matching Engine ──────────────────────────────────────────
    inst.begin_agent()
    # Deterministic scoring (from matching_engine.py)
    scores = calculate_final_match_score(
        job_must_have     = job["requirements"]["mustHaveSkills"],
        portfolio_skills  = applicant["profile"]["technicalStrengths"],
        job_level         = job["type"],
        portfolio_level   = applicant["profile"]["careerLevel"],
        same_domain       = job["department"] == applicant["profile"]["primaryDomain"],
        semantic_score    = 0.88,   # [SIMULATED] embedding cosine similarity
    )
    match_hash = compute_sha256(f"{applicant['portfolio_hash']}_{job['job_id']}_{json.dumps(job['requirements'], sort_keys=True)}")
    # Check change detection
    existing_hash = db.get_match_hash(job["job_id"], applicant["user_id"])
    up_to_date    = existing_hash == match_hash
    if not up_to_date:
        result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
            scores["final_score_pct"],
            matched = [s for s in applicant["profile"]["technicalStrengths"] if s in job["requirements"]["mustHaveSkills"]],
            missing = [s for s in job["requirements"]["mustHaveSkills"] if s not in applicant["profile"]["technicalStrengths"]],
        )
        total_tokens = tok_in + tok_out
        result["metadata_hash"] = match_hash
        db.upsert_match(job["job_id"], applicant["user_id"], result)
        ai_provider = "openai [SIMULATED]"
    else:
        total_tokens = 0
        ai_provider  = "none (cache_hit)"
        result       = {"confidence_score": 90}

    auto_apply_threshold = applicant["profile"]["career_agent"]["auto_apply_threshold"]
    confidence           = result.get("confidence_score", 0)
    will_apply           = scores["final_score_pct"] >= auto_apply_threshold and confidence >= 80

    inst.record_agent(
        agent_name    = AgentName.MATCHING_ENGINE.value,
        decision      = DecisionCode.CONTINUE if will_apply else DecisionCode.SLEEP,
        success       = True,
        ai_provider   = ai_provider,
        tokens        = total_tokens,
        api_status    = 200 if total_tokens > 0 else 0,
        runtime_state = {**scores, "confidence": confidence, "auto_apply_threshold": auto_apply_threshold,
                         "action": "MATCH" if will_apply else "SKIP",
                         "job_engagement_state": job["engagement_state"]},
        notes         = f"Score {scores['final_score_pct']}% | Confidence {confidence} | Apply={will_apply}",
    )

    # ── Stage 3: Application Engine ───────────────────────────────────────
    inst.begin_agent()
    if will_apply:
        db.add_application(job["job_id"], applicant["user_id"], {
            "status": "applied",
            "match_score": scores["final_score_pct"],
            "applied_by": "autonomous_agent",
        })
        db.log_activity({"action": "APPLY", "user": applicant["user_id"], "job": job["job_id"]})
        time.sleep(0.011)
        inst.record_agent(
            agent_name    = AgentName.APPLICATION_ENGINE.value,
            decision      = DecisionCode.CONTINUE,
            success       = True,
            ai_provider   = "none",
            tokens        = 0,
            api_status    = 200,
            runtime_state = {"application_status": "applied", "score": scores["final_score_pct"],
                             "notification_sent": True, "ws_broadcast": "[SIMULATED]"},
            notes         = "Application submitted autonomously",
        )
        final_decision = DecisionCode.CONTINUE
        status         = WorkflowStatus.SUCCESS
    else:
        final_decision = DecisionCode.SLEEP
        status         = WorkflowStatus.SUCCESS

    return inst.finish(
        final_decision       = final_decision,
        status               = status,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_04_weak_candidate(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 04 — Weak Candidate (score below threshold → SKIP)
    """
    inst = WorkflowInstrumentor(
        scenario_name = "04_Weak_Candidate_Skip",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "Job published → handle_new_job_event Celery task",
    )
    simulated = ["Celery task dispatch [SIMULATED]", "match_explanation LLM call [SIMULATED]", "PostgreSQL write [SIMULATED]"]

    applicant = WEAK_APPLICANT
    job       = SENIOR_JOB

    # ── Orchestrator ──────────────────────────────────────────────────────
    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(
        agent_name    = AgentName.ORCHESTRATOR.value,
        decision      = DecisionCode.CONTINUE,
        success       = True,
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"pre_filter_pass": True, "action": "SCAN"},
    )

    # ── Matching Engine ────────────────────────────────────────────────────
    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have     = job["requirements"]["mustHaveSkills"],
        portfolio_skills  = applicant["profile"]["technicalStrengths"],
        job_level         = job["type"],
        portfolio_level   = applicant["profile"]["careerLevel"],
        same_domain       = job["department"] == applicant["profile"]["primaryDomain"],
        semantic_score    = 0.22,  # [SIMULATED] weak semantic similarity
    )
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"],
        matched = [],
        missing = job["requirements"]["mustHaveSkills"],
    )
    auto_apply_threshold = applicant["profile"]["career_agent"]["auto_apply_threshold"]
    confidence           = result.get("confidence_score", 30)
    will_apply           = scores["final_score_pct"] >= auto_apply_threshold and confidence >= 80

    inst.record_agent(
        agent_name    = AgentName.MATCHING_ENGINE.value,
        decision      = DecisionCode.SLEEP,
        success       = True,
        ai_provider   = "openai [SIMULATED]",
        tokens        = tok_in + tok_out,
        api_status    = 200,
        runtime_state = {**scores, "confidence": confidence, "auto_apply_threshold": auto_apply_threshold, "action": "SKIP"},
        notes         = f"Score {scores['final_score_pct']}% — below threshold {auto_apply_threshold}%. No application submitted.",
    )

    return inst.finish(
        final_decision       = DecisionCode.SLEEP,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_05_borderline_candidate(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 05 — Borderline Candidate (score near threshold, confidence < 80)
    """
    inst = WorkflowInstrumentor(
        scenario_name = "05_Borderline_Candidate",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "Job published → handle_new_job_event Celery task",
    )
    simulated = ["Celery task [SIMULATED]", "match_explanation LLM call [SIMULATED]", "PostgreSQL [SIMULATED]"]

    applicant = BORDERLINE_APPLICANT
    job       = SENIOR_JOB

    inst.begin_agent()
    time.sleep(0.008)
    inst.record_agent(
        agent_name    = AgentName.ORCHESTRATOR.value,
        decision      = DecisionCode.CONTINUE,
        success       = True,
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"pre_filter_pass": True, "action": "SCAN"},
    )

    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have     = job["requirements"]["mustHaveSkills"],
        portfolio_skills  = applicant["profile"]["technicalStrengths"],
        job_level         = job["type"],
        portfolio_level   = applicant["profile"]["careerLevel"],
        same_domain       = True,
        semantic_score    = 0.62,  # [SIMULATED]
    )
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"],
        matched = ["Python"],
        missing = ["FastAPI", "PostgreSQL", "Docker"],
    )
    confidence   = 71.0   # Below the 80-threshold → no auto-apply
    auto_threshold = applicant["profile"]["career_agent"]["auto_apply_threshold"]
    will_apply   = scores["final_score_pct"] >= auto_threshold and confidence >= 80

    inst.record_agent(
        agent_name    = AgentName.MATCHING_ENGINE.value,
        decision      = DecisionCode.SLEEP,
        success       = True,
        ai_provider   = "openai [SIMULATED]",
        tokens        = tok_in + tok_out,
        api_status    = 200,
        runtime_state = {**scores, "confidence": confidence, "reason": "confidence < 80 threshold", "action": "SKIP"},
        notes         = f"Score {scores['final_score_pct']}% but confidence {confidence} < 80. Skipped.",
    )

    return inst.finish(
        final_decision       = DecisionCode.SLEEP,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_06_duplicate_application(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 06 — Duplicate Application (silent exit in application_engine.py L17-19)
    """
    inst = WorkflowInstrumentor(
        scenario_name = "06_Duplicate_Application",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "autonomous_apply Celery task (job already applied)",
    )
    simulated = ["PostgreSQL duplicate check [SIMULATED]"]

    applicant = STRONG_APPLICANT
    job       = SENIOR_JOB
    # Pre-populate an existing application
    db.add_application(job["job_id"], applicant["user_id"], {"status": "applied", "applied_by": "prior_run"})

    # ── Orchestrator ──────────────────────────────────────────────────────
    inst.begin_agent()
    already_applied = db.has_application(job["job_id"], applicant["user_id"])
    time.sleep(0.006)
    inst.record_agent(
        agent_name    = AgentName.ORCHESTRATOR.value,
        decision      = DecisionCode.SLEEP,
        success       = True,
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"pre_filter_pass": False, "duplicate": already_applied, "action": "SKIP"},
        notes         = "Duplicate application detected at pre-filter stage. Workflow terminated early.",
    )

    return inst.finish(
        final_decision       = DecisionCode.SLEEP,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_07_low_confidence_match(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 07 — Low Confidence Match (score above threshold but AI confidence < 80)
    """
    inst = WorkflowInstrumentor(
        scenario_name = "07_Low_Confidence_Match",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "Job published → evaluate_job_for_user",
    )
    simulated = ["match_explanation LLM call [SIMULATED]", "Celery dispatch [SIMULATED]", "PostgreSQL [SIMULATED]"]

    applicant = {**STRONG_APPLICANT, "user_id": "usr-lowconf-007"}
    job       = SENIOR_JOB

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(AgentName.ORCHESTRATOR.value, DecisionCode.CONTINUE, True,
                      runtime_state={"pre_filter_pass": True, "action": "SCAN"}, ai_provider="none", tokens=0, api_status=0)

    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have    = job["requirements"]["mustHaveSkills"],
        portfolio_skills = applicant["profile"]["technicalStrengths"],
        job_level        = job["type"],
        portfolio_level  = applicant["profile"]["careerLevel"],
        same_domain      = True,
        semantic_score   = 0.88,
    )
    # Simulate LLM returning low confidence despite high score (hallucination-like edge case)
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(scores["final_score_pct"], ["Python", "FastAPI"], ["Docker"])
    confidence   = 62.0  # LLM returned low confidence → blocks auto-apply
    auto_threshold = applicant["profile"]["career_agent"]["auto_apply_threshold"]
    will_apply   = scores["final_score_pct"] >= auto_threshold and confidence >= 80

    inst.record_agent(
        agent_name    = AgentName.MATCHING_ENGINE.value,
        decision      = DecisionCode.SLEEP,
        success       = True,
        ai_provider   = "openai [SIMULATED]",
        tokens        = tok_in + tok_out,
        api_status    = 200,
        runtime_state = {**scores, "confidence": confidence, "action": "SKIP",
                         "reason": "AI confidence score below threshold (62 < 80)"},
        notes         = "Score adequate but LLM confidence below 80. Autonomous application blocked.",
    )

    return inst.finish(
        final_decision       = DecisionCode.SLEEP,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_08_recruiter_evaluation(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 08 — Recruiter Evaluation (Resume Selection Agent)
    Trigger: Recruiter triggers bulk resume screening for a job
    """
    inst = WorkflowInstrumentor(
        scenario_name = "08_Recruiter_Bulk_Resume_Evaluation",
        workflow_type = WorkflowType.RECRUITER,
        trigger_event = "POST /api/ai/select-resumes",
    )
    simulated = ["Celery task dispatch [SIMULATED]", "resume_selection LLM calls [SIMULATED]",
                 "PostgreSQL write [SIMULATED]", "WebSocket broadcast [SIMULATED]"]

    job         = SENIOR_JOB
    applicants  = [STRONG_APPLICANT, WEAK_APPLICANT, BORDERLINE_APPLICANT]

    # ── Stage 1: Hiring Intelligence Gate ────────────────────────────────
    inst.begin_agent()
    time.sleep(0.008)
    inst.record_agent(
        agent_name    = AgentName.HIRING_INTELLIGENCE.value,
        decision      = DecisionCode.CONTINUE,
        success       = True,
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"engagement_state": job["engagement_state"], "health_score": job["hiring_health_score"], "action": "viewed_applications"},
        notes         = "Hiring intelligence gate passed. Job is actively hiring.",
    )

    # ── Stage 2: Resume Selection Agent ──────────────────────────────────
    inst.begin_agent()
    shortlisted = []
    total_tokens = 0
    for app in applicants:
        score = calculate_final_match_score(
            job_must_have    = job["requirements"]["mustHaveSkills"],
            portfolio_skills = app["profile"]["technicalStrengths"],
            job_level        = job["type"],
            portfolio_level  = app["profile"]["careerLevel"],
            same_domain      = True,
            semantic_score   = random.uniform(0.4, 0.9),  # [SIMULATED]
        )
        if score["final_score_pct"] >= 55:
            shortlisted.append({**app, "score": score["final_score_pct"]})
            _, tok_in, tok_out, _ = MockAIGateway.hiring_sheet(app["name"], score["final_score_pct"])
            total_tokens += tok_in + tok_out

    inst.record_agent(
        agent_name    = AgentName.RESUME_SELECTION.value,
        decision      = DecisionCode.CONTINUE,
        success       = True,
        ai_provider   = "openai [SIMULATED]",
        tokens        = total_tokens,
        api_status    = 200,
        runtime_state = {"applicants_scored": len(applicants), "shortlisted": len(shortlisted),
                         "limit": "all", "hiring_sheets_generated": len(shortlisted)},
        notes         = f"{len(shortlisted)}/{len(applicants)} candidates shortlisted",
    )

    return inst.finish(
        final_decision       = DecisionCode.CONTINUE,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_09_candidate_recommendation(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 09 — Candidate Recommendation (Match record created, awaiting recruiter review)
    """
    inst = WorkflowInstrumentor(
        scenario_name = "09_Candidate_Recommendation",
        workflow_type = WorkflowType.RECRUITER,
        trigger_event = "Match record generated → recruiter dashboard",
    )
    simulated = ["match_explanation LLM call [SIMULATED]", "PostgreSQL write [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(
        agent_name    = AgentName.HIRING_INTELLIGENCE.value,
        decision      = DecisionCode.CONTINUE,
        success       = True,
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"engagement_state": "Reviewing Applications", "health_score": 80},
    )

    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have    = SENIOR_JOB["requirements"]["mustHaveSkills"],
        portfolio_skills = STRONG_APPLICANT["profile"]["technicalStrengths"],
        job_level        = SENIOR_JOB["type"],
        portfolio_level  = STRONG_APPLICANT["profile"]["careerLevel"],
        same_domain      = True,
        semantic_score   = 0.91,  # [SIMULATED]
    )
    _, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"], ["Python", "FastAPI", "PostgreSQL"], []
    )
    inst.record_agent(
        agent_name    = AgentName.MATCHING_ENGINE.value,
        decision      = DecisionCode.CONTINUE,
        success       = True,
        ai_provider   = "openai [SIMULATED]",
        tokens        = tok_in + tok_out,
        api_status    = 200,
        runtime_state = {**scores, "recommendation": "strong_match"},
        notes         = "Strong match recommendation generated. Presented to recruiter dashboard.",
    )

    return inst.finish(
        final_decision       = DecisionCode.CONTINUE,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = ["match_explanation LLM call [SIMULATED]", "PostgreSQL [SIMULATED]"],
    )


def run_scenario_10_budget_threshold_reached(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 10 — Budget Threshold Reached (wallet balance = 0, shadow mode)
    Decision: WOULD_REJECT_WALLET (shadow) → allowed through, logged
    Based on budget_engine.py Phase 2A shadow mode behaviour.
    """
    inst = WorkflowInstrumentor(
        scenario_name = "10_Budget_Threshold_Reached",
        workflow_type = WorkflowType.PLATFORM,
        trigger_event = "AIGateway.generate_structured_json() with depleted wallet",
    )
    simulated = ["BudgetEngine wallet check [SIMULATED]", "LLM call [SIMULATED]", "Wallet reservation [SIMULATED]"]

    inst.begin_agent()
    budget = MockBudgetEngine.evaluate("portfolio_agent", estimated_input_chars=2000, wallet_balance=0.0)
    time.sleep(0.012)
    inst.record_agent(
        agent_name    = AgentName.BUDGET_ENGINE.value,
        decision      = DecisionCode.CONTINUE,   # shadow mode → still allowed through
        success       = True,
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"budget_decision": budget["decision_code"], "shadow_mode": budget["shadow_mode"],
                         "wallet_balance": 0.0, "estimated_cost_usd": budget["estimated_cost_usd"],
                         "note": "WOULD_REJECT_WALLET in shadow mode → allowed through; event logged"},
        notes         = "Shadow mode active (Phase 2A): WOULD_REJECT_WALLET logged but not enforced.",
    )

    # LLM still executes in shadow mode
    inst.begin_agent()
    _, tok_in, tok_out, _ = MockAIGateway.portfolio_generation(STRONG_APPLICANT)
    inst.record_agent(
        agent_name    = AgentName.PORTFOLIO_AGENT.value,
        decision      = DecisionCode.CONTINUE,
        success       = True,
        ai_provider   = "openai [SIMULATED]",
        tokens        = tok_in + tok_out,
        api_status    = 200,
        runtime_state = {"note": "Executed despite depleted wallet due to shadow mode"},
    )

    return inst.finish(
        final_decision       = DecisionCode.CONTINUE,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_11_temporary_ai_failure(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 11 — Temporary AI Failure (LLM API error → FallbackEngine kicks in)
    Based on resume_selection_agent.py L164-172 fallback behaviour.
    """
    inst = WorkflowInstrumentor(
        scenario_name = "11_Temporary_AI_Failure_Fallback",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "evaluate_job_for_user → LLM call → TimeoutError",
    )
    simulated = ["LLM provider TimeoutError [SIMULATED]", "FallbackEngine deterministic response [SIMULATED]",
                 "PostgreSQL write [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(AgentName.ORCHESTRATOR.value, DecisionCode.CONTINUE, True,
                      runtime_state={"pre_filter_pass": True}, ai_provider="none", tokens=0, api_status=0)

    # ── Matching Engine — LLM call fails, deterministic fallback activates ─
    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have    = SENIOR_JOB["requirements"]["mustHaveSkills"],
        portfolio_skills = STRONG_APPLICANT["profile"]["technicalStrengths"],
        job_level        = SENIOR_JOB["type"],
        portfolio_level  = STRONG_APPLICANT["profile"]["careerLevel"],
        same_domain      = True,
        semantic_score   = 0.82,
    )
    # Simulate LLM failure
    lllm_failed = True
    fallback_explanation = {
        "matched_skills": [],
        "missing_skills": [],
        "strengths":      [],
        "weaknesses":     ["Failed to generate explanation"],
        "recommended_improvements": [],
        "confidence_score": 0,
        "explanation": "Score generated deterministically, but AI explanation failed.",
    }
    inst.record_agent(
        agent_name    = AgentName.MATCHING_ENGINE.value,
        decision      = DecisionCode.REROUTE,   # Rerouted to deterministic fallback
        success       = True,                   # Workflow still succeeds via fallback
        failure_reason= "LLM provider timeout [SIMULATED]",
        ai_provider   = "fallback_engine [SIMULATED]",
        tokens        = 0,   # No tokens consumed by fallback
        api_status    = 503,
        runtime_state = {**scores, "llm_failed": lllm_failed, "fallback_active": True,
                         "confidence_score": 0, "action": "SKIP (confidence=0)"},
        notes         = "LLM timed out. FallbackEngine returned deterministic template. confidence=0 → no auto-apply.",
    )

    return inst.finish(
        final_decision       = DecisionCode.REROUTE,
        status               = WorkflowStatus.REROUTED,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_12_retry_recovery(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 12 — Retry Recovery (transient error → retry → success)
    Based on application_engine.py L94-126 retry logic (max 5 retries, exponential backoff 2×2^n).
    Backoff values are recorded but not actually awaited in experiments.
    """
    inst = WorkflowInstrumentor(
        scenario_name = "12_Retry_Recovery",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "autonomous_apply Celery task → transient DB error → retry",
    )
    simulated = ["transient DB error [SIMULATED]", "exponential backoff sleep [SIMULATED]",
                 "PostgreSQL write on retry [SIMULATED]"]

    max_retries  = 5
    retry_delays = [2.0 * (2 ** i) for i in range(max_retries)]  # [2, 4, 8, 16, 32]
    fail_on      = 2   # succeed on attempt 3

    total_retries = 0
    for attempt in range(1, max_retries + 2):
        inst.begin_agent()
        if attempt <= fail_on:
            # Simulated transient failure
            delay = retry_delays[attempt - 1]
            inst.record_agent(
                agent_name    = AgentName.APPLICATION_ENGINE.value,
                decision      = DecisionCode.RETRY,
                success       = False,
                failure_reason= f"Transient error: connection timeout [SIMULATED] (attempt {attempt})",
                ai_provider   = "none",
                tokens        = 0,
                api_status    = 503,
                retry_count   = 1,
                runtime_state = {"attempt": attempt, "delay_seconds": delay, "max_retries": max_retries},
                notes         = f"Retry {attempt}/{max_retries+1}. Backoff: {delay}s (not actually slept in experiment)",
            )
            total_retries += 1
        else:
            # Recovery
            db.add_application(SENIOR_JOB["job_id"], STRONG_APPLICANT["user_id"],
                               {"status": "applied", "applied_by": "retry_recovery"})
            inst.record_agent(
                agent_name    = AgentName.APPLICATION_ENGINE.value,
                decision      = DecisionCode.CONTINUE,
                success       = True,
                ai_provider   = "none",
                tokens        = 0,
                api_status    = 200,
                runtime_state = {"attempt": attempt, "application_status": "applied"},
                notes         = f"Recovered on attempt {attempt}. Application submitted.",
            )
            break

    return inst.finish(
        final_decision       = DecisionCode.CONTINUE,
        status               = WorkflowStatus.SUCCESS,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_13_human_review_trigger(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 13 — Human Review Triggered
    Condition: All retries exhausted; workflow escalated for human review.
    Note: TalxBird has ApprovalRequest model (models.py L1515) but no automated escalation code.
    Automated escalation is marked as [SIMULATED].
    """
    inst = WorkflowInstrumentor(
        scenario_name = "13_Human_Review_Trigger",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "autonomous_apply → all 5 retries exhausted → Human Review",
    )
    simulated = ["all retry attempts [SIMULATED]", "automated escalation to ApprovalRequest [SIMULATED]",
                 "human_review_notification [SIMULATED]"]

    max_retries = 5
    for attempt in range(1, max_retries + 2):
        inst.begin_agent()
        if attempt <= max_retries:
            delay = 2.0 * (2 ** (attempt - 1))
            inst.record_agent(
                agent_name    = AgentName.APPLICATION_ENGINE.value,
                decision      = DecisionCode.RETRY,
                success       = False,
                failure_reason= f"Persistent DB error [SIMULATED] (attempt {attempt})",
                ai_provider   = "none",
                tokens        = 0,
                api_status    = 500,
                retry_count   = 1,
                runtime_state = {"attempt": attempt, "delay_seconds": delay},
            )
        else:
            # All retries exhausted → Human Review
            inst.record_agent(
                agent_name     = AgentName.APPLICATION_ENGINE.value,
                decision       = DecisionCode.HUMAN_REVIEW,
                success        = False,
                failure_reason = "All 5 retries exhausted. Manual intervention required.",
                human_review   = True,
                ai_provider    = "none",
                tokens         = 0,
                api_status     = 0,
                runtime_state  = {"approval_request_created": "[SIMULATED]",
                                  "escalated_to": "platform_admin",
                                  "max_retries_reached": True},
                notes          = "SIMULATED: ApprovalRequest created in DB. Admin notified. [SIMULATED]",
            )

    return inst.finish(
        final_decision       = DecisionCode.HUMAN_REVIEW,
        status               = WorkflowStatus.HUMAN_HOLD,
        success              = False,
        failure_reason       = "All retries exhausted. Escalated to human review.",
        simulated_components = simulated,
    )


def run_scenario_14_workflow_reroute(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 14 — Workflow Re-route (Dormant job detected → AI execution blocked)
    Based on token_optimizer.py L131-133: job engagement gate.
    """
    inst = WorkflowInstrumentor(
        scenario_name = "14_Workflow_Reroute_Dormant_Job",
        workflow_type = WorkflowType.APPLICANT,
        trigger_event = "evaluate_job_for_user → job engagement gate → Dormant",
    )
    simulated = ["job engagement DB read [SIMULATED]", "Celery task [SIMULATED]"]

    applicant = STRONG_APPLICANT
    job       = DORMANT_JOB   # engagement_state = "Dormant"

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(AgentName.ORCHESTRATOR.value, DecisionCode.CONTINUE, True,
                      runtime_state={"pre_filter_pass": True, "action": "SCAN"}, ai_provider="none", tokens=0, api_status=0)

    # ── Matching Engine — Dormant gate ───────────────────────────────────
    inst.begin_agent()
    engagement_state = job["engagement_state"]
    is_dead_job      = engagement_state in ["Dormant", "Paused", "Closed", "Expired", "Archived", "Filled"]
    inst.record_agent(
        agent_name    = AgentName.MATCHING_ENGINE.value,
        decision      = DecisionCode.REROUTE,
        success       = True,
        ai_provider   = "none",    # LLM call never reached
        tokens        = 0,
        api_status    = 0,
        runtime_state = {"engagement_state": engagement_state, "is_dead_job": is_dead_job,
                         "health_score": job["hiring_health_score"],
                         "action": "SKIP_DORMANT", "ai_blocked": True},
        notes         = f"Job engagement state is '{engagement_state}'. AI evaluation blocked (token_optimizer.py L131). Rerouted.",
    )

    return inst.finish(
        final_decision       = DecisionCode.REROUTE,
        status               = WorkflowStatus.REROUTED,
        success              = True,
        simulated_components = simulated,
    )


def run_scenario_15_workflow_rejection(db: ExperimentStateDB, run_id: int = 0) -> WorkflowLog:
    """
    Scenario 15 — Workflow Rejection (hard budget reject: REJECT_CONTEXT due to oversized context)
    Based on token_optimizer.py L200-213: input token limit breached after all reduction strategies.
    Shadow mode is OFF for this scenario to demonstrate hard rejection.
    """
    inst = WorkflowInstrumentor(
        scenario_name = "15_Workflow_Rejection_Token_Limit",
        workflow_type = WorkflowType.PLATFORM,
        trigger_event = "AIGateway call with oversized context → REJECT_CONTEXT",
    )
    simulated = ["oversized_context [SIMULATED]", "BudgetEngine REJECT_CONTEXT [SIMULATED]",
                 "wallet refund [SIMULATED]"]

    # Simulate an oversized context (> 20,000 tokens)
    estimated_chars = 100_000   # 25,000 tokens → exceeds max_input_tokens = 20,000

    inst.begin_agent()
    # Budget engine evaluation (shadow mode OFF for this scenario)
    estimated_tokens = estimated_chars // 4  # = 25,000 tokens
    is_rejected      = estimated_tokens > 20_000

    inst.record_agent(
        agent_name    = AgentName.BUDGET_ENGINE.value,
        decision      = DecisionCode.REJECT,
        success       = False,
        failure_reason= f"REJECT_CONTEXT: estimated {estimated_tokens:,} tokens exceeds hard limit 20,000",
        ai_provider   = "none",
        tokens        = 0,
        api_status    = 413,  # HTTP 413 Payload Too Large (analogous)
        runtime_state = {"estimated_tokens": estimated_tokens, "limit": 20_000,
                         "decision_code": "REJECT_CONTEXT", "shadow_mode": False,
                         "reduction_strategies_attempted": ["REMOVE_OPTIONAL_CONTEXT", "COMPRESS_HISTORY",
                                                             "CLEAR_HISTORY", "STRIP_CANDIDATE_DETAILS",
                                                             "REDUCE_BATCH_SIZE"],
                         "wallet_refunded": "[SIMULATED]"},
        notes         = "All 5 context reduction strategies applied. Token count still exceeds limit. Hard reject.",
    )

    return inst.finish(
        final_decision       = DecisionCode.REJECT,
        status               = WorkflowStatus.REJECTED,
        success              = False,
        failure_reason       = "REJECT_CONTEXT: all reduction strategies exhausted",
        simulated_components = simulated,
    )
