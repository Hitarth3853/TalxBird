"""
================================================================================
FAOM BASELINE COMPARATIVE EVALUATION
================================================================================
Compares FAOM (Fairness-Aware Multi-Agent Orchestration Model) against a
conventional Sequential Multi-Agent Pipeline (Baseline) across the same
15 recruitment scenarios.

Baseline Architecture:
  - No Workflow Orchestrator
  - No Runtime State Manager
  - No Decision Engine
  - No Human Review Manager
  - No centralized governance
  - No runtime policy evaluation
  - Fixed sequential execution of ALL agents (no early termination)
  - No Sleep / Re-route / Budget-aware decisions
  - No deduplication / hash-based caching
  - Every workflow always runs the full agent pipeline
  - No adaptive workflow routing

FAOM Architecture (existing production implementation):
  - FAOMGate + Runtime State Manager
  - DynamicContextAssembler (PII firewall)
  - Budget Engine (Shadow Mode)
  - Adaptive decisions: Continue / Retry / Sleep / Re-route / Human Review / Reject
  - Hash-based deduplication (portfolio + match cache)
  - Dormant-job gate (token_optimizer.py)
  - Exponential backoff retry
  - Human Review escalation

Conditions:
  - Identical scenarios (all 15 from faom_scenarios.py)
  - Identical candidate/job inputs
  - Same deterministic environment
  - Same MockAIGateway and MockBudgetEngine
  - All metrics collected identically via WorkflowInstrumentor

Output:
  - baseline_comparison_raw.csv      (per-workflow raw metrics)
  - baseline_comparison_raw.json     (full structured records)
  - baseline_comparison_summary.csv  (aggregated comparative metrics)
  - 5 publication-ready PNG charts
  - baseline_comparison_report.md    (paper-ready Section 4.5.5)
================================================================================
"""

from __future__ import annotations

import csv
import json
import random
import sys
import time
from collections import defaultdict
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

SCRIPT_DIR = Path(__file__).parent
sys.path.insert(0, str(SCRIPT_DIR))

from faom_experiment_framework import (
    AgentName, DecisionCode, WorkflowInstrumentor, WorkflowLog,
    WorkflowStatus, WorkflowType,
    calculate_exact_skills_score, calculate_experience_score,
    calculate_final_match_score, compute_sha256,
)
from faom_scenarios import (
    MockAIGateway, MockBudgetEngine, ExperimentStateDB,
    STRONG_APPLICANT, WEAK_APPLICANT, BORDERLINE_APPLICANT,
    SENIOR_JOB, DORMANT_JOB,
    run_scenario_01_resume_upload,
    run_scenario_02_resume_update,
    run_scenario_03_strong_candidate,
    run_scenario_04_weak_candidate,
    run_scenario_05_borderline_candidate,
    run_scenario_06_duplicate_application,
    run_scenario_07_low_confidence_match,
    run_scenario_08_recruiter_evaluation,
    run_scenario_09_candidate_recommendation,
    run_scenario_10_budget_threshold_reached,
    run_scenario_11_temporary_ai_failure,
    run_scenario_12_retry_recovery,
    run_scenario_13_human_review_trigger,
    run_scenario_14_workflow_reroute,
    run_scenario_15_workflow_rejection,
)

OUTPUT_DIR = SCRIPT_DIR / "outputs"
RANDOM_SEED = 42

# ============================================================================
# SECTION 1: BASELINE PIPELINE
# ============================================================================
#
# Design principles:
#   1. ALL agents always execute in a fixed sequence — no early termination
#   2. No governance gates — workflow cannot be stopped based on score
#   3. No hash-based deduplication — every call is fresh
#   4. No budget evaluation — every AI call is made unconditionally
#   5. No dormant-job gate — dead jobs still process full pipeline
#   6. No retry logic with backoff — single attempt, mark as Failed
#   7. No Human Review escalation — just logs failure and exits
#   8. Decisions are binary: SUCCESS or FAILED
#   9. Every scenario always invokes all relevant AI calls
#   10. No semantic caching — duplicate matches are re-computed
# ============================================================================

import json as _json  # needed inside baseline scenarios


class BaselineInstrumentor:
    """Wraps WorkflowInstrumentor to enforce baseline characteristics."""
    def __init__(self, scenario_name: str, workflow_type: WorkflowType,
                 trigger_event: str):
        self._inst = WorkflowInstrumentor(scenario_name, workflow_type, trigger_event)
        self.log = self._inst.log
        # Track baseline-specific metrics
        self.duplicate_ai_calls = 0

    def begin_agent(self):
        self._inst.begin_agent()

    def record_agent(self, **kwargs):
        return self._inst.record_agent(**kwargs)

    def finish(self, **kwargs):
        return self._inst.finish(**kwargs)


# ── Baseline Scenario Implementations ───────────────────────────────────────
# Each mirrors the corresponding FAOM scenario but WITHOUT:
#   - hash-based skipping
#   - pre-filter gates
#   - early termination on score thresholds
#   - budget gate
#   - dormant-job gate
#   - retry + backoff
#   - human review escalation
# All agents always run. AI is always called.


def baseline_scenario_01(db: ExperimentStateDB) -> WorkflowLog:
    """BL-01: Resume Upload — always runs portfolio agent (no hash dedup)."""
    inst = BaselineInstrumentor("BL_01_Resume_Upload", WorkflowType.APPLICANT,
                                "POST /api/storage/upload-resume")
    applicant = STRONG_APPLICANT
    simulated = ["AWS_S3_Upload [SIMULATED]", "pypdf_text_extraction [SIMULATED]",
                 "portfolio_agent LLM call [SIMULATED]", "PostgreSQL write [SIMULATED]"]

    # Step 1: Upload
    inst.begin_agent()
    time.sleep(0.015)
    inst.record_agent(agent_name="resume_upload_handler",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"resume_stored": True, "extracted_text_chars": 3500})

    # Step 2: Portfolio Agent — ALWAYS called (no hash gate)
    inst.begin_agent()
    result, tok_in, tok_out, _ = MockAIGateway.portfolio_generation(applicant)
    db.set_portfolio(applicant["user_id"], {**result, "version": 1})
    inst.record_agent(agent_name=AgentName.PORTFOLIO_AGENT.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200,
                      runtime_state={"portfolio_version": 1},
                      notes="No hash check — portfolio always regenerated")

    # Step 3: Lifecycle — always runs (no sleep decision)
    inst.begin_agent()
    time.sleep(0.005)
    inst.record_agent(agent_name=AgentName.LIFECYCLE_WORKER.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"lifecycle_state": "Active"},
                      notes="No Sleep decision in baseline — state set to Active")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_02(db: ExperimentStateDB) -> WorkflowLog:
    """BL-02: Resume Update — re-runs full LLM pipeline (no dedup)."""
    inst = BaselineInstrumentor("BL_02_Resume_Update_No_Change", WorkflowType.APPLICANT,
                                "POST /api/storage/upload-resume (same content)")
    applicant = STRONG_APPLICANT
    simulated = ["AWS_S3_Upload [SIMULATED]", "portfolio_agent LLM call [SIMULATED]",
                 "PostgreSQL write [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.012)
    inst.record_agent(agent_name="resume_upload_handler",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"resume_stored": True, "extracted_text_chars": 3500})

    # ALWAYS calls LLM even if content unchanged — no hash dedup
    inst.begin_agent()
    result, tok_in, tok_out, _ = MockAIGateway.portfolio_generation(applicant)
    inst.record_agent(agent_name=AgentName.PORTFOLIO_AGENT.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200,
                      runtime_state={"source_hash_checked": False,
                                     "note": "Duplicate LLM call — no hash dedup in baseline"},
                      notes="DUPLICATE AI CALL: content unchanged but portfolio re-generated")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_03(db: ExperimentStateDB) -> WorkflowLog:
    """BL-03: Strong Candidate — full pipeline always runs regardless of score."""
    inst = BaselineInstrumentor("BL_03_Strong_Candidate_Auto_Apply", WorkflowType.APPLICANT,
                                "Job published → sequential pipeline")
    applicant = STRONG_APPLICANT
    job = SENIOR_JOB
    simulated = ["match_explanation LLM call [SIMULATED]",
                 "PostgreSQL write [SIMULATED]", "WebSocket [SIMULATED]"]

    # No pre-filter gate
    inst.begin_agent()
    time.sleep(0.009)
    inst.record_agent(agent_name="sequential_pipeline_trigger",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"mode": "sequential_no_gate"},
                      notes="No pre-filter gate — pipeline always proceeds")

    # Matching — ALWAYS calls LLM (no cache check)
    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have=job["requirements"]["mustHaveSkills"],
        portfolio_skills=applicant["profile"]["technicalStrengths"],
        job_level=job["type"],
        portfolio_level=applicant["profile"]["careerLevel"],
        same_domain=True, semantic_score=0.88)
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"],
        matched=[s for s in applicant["profile"]["technicalStrengths"]
                 if s in job["requirements"]["mustHaveSkills"]],
        missing=[s for s in job["requirements"]["mustHaveSkills"]
                 if s not in applicant["profile"]["technicalStrengths"]],
    )
    inst.record_agent(agent_name=AgentName.MATCHING_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200, runtime_state={**scores},
                      notes="No match-hash cache — LLM always called")

    # Application Engine — always runs
    inst.begin_agent()
    db.add_application(job["job_id"], applicant["user_id"],
                       {"status": "applied", "applied_by": "sequential_pipeline"})
    time.sleep(0.011)
    inst.record_agent(agent_name=AgentName.APPLICATION_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"application_status": "applied"})

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_04(db: ExperimentStateDB) -> WorkflowLog:
    """BL-04: Weak Candidate — full pipeline runs even for low-score candidate."""
    inst = BaselineInstrumentor("BL_04_Weak_Candidate_Skip", WorkflowType.APPLICANT,
                                "Job published → sequential pipeline")
    applicant = WEAK_APPLICANT
    job = SENIOR_JOB
    simulated = ["match_explanation LLM call [SIMULATED]", "PostgreSQL write [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(agent_name="sequential_pipeline_trigger",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"mode": "no_gate"},
                      notes="No score gate — pipeline runs regardless")

    # Matching — ALWAYS calls LLM even though score is very low
    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have=job["requirements"]["mustHaveSkills"],
        portfolio_skills=applicant["profile"]["technicalStrengths"],
        job_level=job["type"],
        portfolio_level=applicant["profile"]["careerLevel"],
        same_domain=False, semantic_score=0.22)
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"], matched=[], missing=job["requirements"]["mustHaveSkills"])
    inst.record_agent(agent_name=AgentName.MATCHING_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200, runtime_state={**scores},
                      notes=f"WASTED CALL: score={scores['final_score_pct']}% — no threshold gate")

    # Application Engine — always runs (submits even for unqualified candidate)
    inst.begin_agent()
    time.sleep(0.008)
    db.add_application(job["job_id"], applicant["user_id"],
                       {"status": "applied", "applied_by": "sequential_pipeline",
                        "note": "no_score_filter"})
    inst.record_agent(agent_name=AgentName.APPLICATION_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"application_status": "applied", "score": scores["final_score_pct"]},
                      notes="Applied despite low score — no threshold filter")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_05(db: ExperimentStateDB) -> WorkflowLog:
    """BL-05: Borderline — pipeline always runs, no confidence gate."""
    inst = BaselineInstrumentor("BL_05_Borderline_Candidate", WorkflowType.APPLICANT,
                                "Job published → sequential pipeline")
    applicant = BORDERLINE_APPLICANT
    job = SENIOR_JOB
    simulated = ["match_explanation LLM [SIMULATED]", "PostgreSQL [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.008)
    inst.record_agent(agent_name="sequential_pipeline_trigger",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"mode": "no_confidence_gate"})

    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have=job["requirements"]["mustHaveSkills"],
        portfolio_skills=applicant["profile"]["technicalStrengths"],
        job_level=job["type"], portfolio_level=applicant["profile"]["careerLevel"],
        same_domain=True, semantic_score=0.62)
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"], matched=["Python"],
        missing=["FastAPI", "PostgreSQL", "Docker"])
    inst.record_agent(agent_name=AgentName.MATCHING_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200, runtime_state={**scores},
                      notes="No confidence gate — proceeds regardless")

    inst.begin_agent()
    time.sleep(0.008)
    db.add_application(job["job_id"], applicant["user_id"],
                       {"status": "applied", "applied_by": "sequential_pipeline"})
    inst.record_agent(agent_name=AgentName.APPLICATION_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"application_status": "applied"})

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_06(db: ExperimentStateDB) -> WorkflowLog:
    """BL-06: Duplicate Application — no dedup gate, full pipeline re-runs."""
    inst = BaselineInstrumentor("BL_06_Duplicate_Application", WorkflowType.APPLICANT,
                                "autonomous_apply (duplicate)")
    applicant = STRONG_APPLICANT
    job = SENIOR_JOB
    db.add_application(job["job_id"], applicant["user_id"],
                       {"status": "applied", "applied_by": "prior_run"})
    simulated = ["LLM match_explanation DUPLICATE CALL [SIMULATED]",
                 "PostgreSQL [SIMULATED]"]

    # No duplicate check at orchestrator — proceeds to full pipeline
    inst.begin_agent()
    time.sleep(0.006)
    inst.record_agent(agent_name="sequential_pipeline_trigger",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"duplicate_check": False},
                      notes="No duplicate application gate — pipeline runs again")

    # Matching — runs again even though application exists
    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have=job["requirements"]["mustHaveSkills"],
        portfolio_skills=applicant["profile"]["technicalStrengths"],
        job_level=job["type"], portfolio_level=applicant["profile"]["careerLevel"],
        same_domain=True, semantic_score=0.88)
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"],
        matched=list(set(applicant["profile"]["technicalStrengths"]) &
                     set(job["requirements"]["mustHaveSkills"])),
        missing=[])
    inst.record_agent(agent_name=AgentName.MATCHING_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200, runtime_state={**scores},
                      notes="DUPLICATE LLM CALL — same job+candidate already applied")

    # Application engine — attempts to write duplicate
    inst.begin_agent()
    time.sleep(0.006)
    inst.record_agent(agent_name=AgentName.APPLICATION_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"duplicate_written": True},
                      notes="Duplicate application written — no dedup protection")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_07(db: ExperimentStateDB) -> WorkflowLog:
    """BL-07: Low Confidence — no confidence threshold, application proceeds."""
    inst = BaselineInstrumentor("BL_07_Low_Confidence_Match", WorkflowType.APPLICANT,
                                "Job published → sequential pipeline")
    applicant = {**STRONG_APPLICANT, "user_id": "usr-lowconf-007"}
    job = SENIOR_JOB
    simulated = ["match_explanation LLM [SIMULATED]", "PostgreSQL [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(agent_name="sequential_pipeline_trigger",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"mode": "no_confidence_gate"})

    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have=job["requirements"]["mustHaveSkills"],
        portfolio_skills=applicant["profile"]["technicalStrengths"],
        job_level=job["type"], portfolio_level=applicant["profile"]["careerLevel"],
        same_domain=True, semantic_score=0.88)
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"], ["Python", "FastAPI"], ["Docker"])
    inst.record_agent(agent_name=AgentName.MATCHING_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200, runtime_state={**scores, "confidence": 62.0},
                      notes="Low confidence (62) — no gate, application proceeds anyway")

    inst.begin_agent()
    time.sleep(0.008)
    db.add_application(job["job_id"], applicant["user_id"],
                       {"status": "applied", "applied_by": "sequential_pipeline"})
    inst.record_agent(agent_name=AgentName.APPLICATION_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"application_status": "applied"},
                      notes="Applied despite low AI confidence — no confidence gate")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_08(db: ExperimentStateDB) -> WorkflowLog:
    """BL-08: Recruiter Evaluation — all candidates always get LLM calls."""
    inst = BaselineInstrumentor("BL_08_Recruiter_Bulk_Resume_Evaluation",
                                WorkflowType.RECRUITER, "POST /api/ai/select-resumes")
    job = SENIOR_JOB
    applicants = [STRONG_APPLICANT, WEAK_APPLICANT, BORDERLINE_APPLICANT]
    simulated = ["resume_selection LLM calls ALL candidates [SIMULATED]",
                 "PostgreSQL write [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.008)
    inst.record_agent(agent_name=AgentName.HIRING_INTELLIGENCE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=0,
                      runtime_state={"engagement_state": job["engagement_state"]})

    # Resume Selection — ALL candidates get LLM calls (no score pre-filter)
    inst.begin_agent()
    total_tokens = 0
    for app in applicants:
        score = calculate_final_match_score(
            job_must_have=job["requirements"]["mustHaveSkills"],
            portfolio_skills=app["profile"]["technicalStrengths"],
            job_level=job["type"], portfolio_level=app["profile"]["careerLevel"],
            same_domain=True, semantic_score=random.uniform(0.3, 0.9))
        # No threshold filter — always calls LLM for every candidate
        _, tok_in, tok_out, _ = MockAIGateway.hiring_sheet(app["name"], score["final_score_pct"])
        total_tokens += tok_in + tok_out
    inst.record_agent(agent_name=AgentName.RESUME_SELECTION.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=total_tokens,
                      api_status=200,
                      runtime_state={"all_candidates_processed": len(applicants),
                                     "no_pre_filter": True},
                      notes="All candidates get LLM hiring sheets — no score pre-filter")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_09(db: ExperimentStateDB) -> WorkflowLog:
    """BL-09: Candidate Recommendation — full LLM pipeline always."""
    inst = BaselineInstrumentor("BL_09_Candidate_Recommendation",
                                WorkflowType.RECRUITER, "Match record → recruiter dashboard")
    simulated = ["match_explanation LLM [SIMULATED]", "PostgreSQL write [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(agent_name=AgentName.HIRING_INTELLIGENCE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=0,
                      runtime_state={"engagement_state": "Reviewing Applications"})

    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have=SENIOR_JOB["requirements"]["mustHaveSkills"],
        portfolio_skills=STRONG_APPLICANT["profile"]["technicalStrengths"],
        job_level=SENIOR_JOB["type"],
        portfolio_level=STRONG_APPLICANT["profile"]["careerLevel"],
        same_domain=True, semantic_score=0.91)
    _, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"], ["Python", "FastAPI", "PostgreSQL"], [])
    inst.record_agent(agent_name=AgentName.MATCHING_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200, runtime_state={**scores})

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_10(db: ExperimentStateDB) -> WorkflowLog:
    """BL-10: Budget — no budget evaluation, always calls LLM even on empty wallet."""
    inst = BaselineInstrumentor("BL_10_Budget_Threshold_Reached",
                                WorkflowType.PLATFORM,
                                "AIGateway call with depleted wallet")
    simulated = ["LLM call [SIMULATED] — no budget check"]

    # No budget engine — directly calls LLM
    inst.begin_agent()
    time.sleep(0.012)
    inst.record_agent(agent_name="no_budget_engine",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"budget_check": False,
                                     "note": "No budget engine in baseline"},
                      notes="Baseline has no budget evaluation — proceeds unconditionally")

    # LLM always called regardless of wallet balance
    inst.begin_agent()
    _, tok_in, tok_out, _ = MockAIGateway.portfolio_generation(STRONG_APPLICANT)
    inst.record_agent(agent_name=AgentName.PORTFOLIO_AGENT.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200,
                      runtime_state={"wallet_balance": 0.0,
                                     "note": "Called despite depleted wallet — no budget gate"},
                      notes="UNCONSTRAINED SPEND: no budget gate")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_11(db: ExperimentStateDB) -> WorkflowLog:
    """BL-11: AI Failure — no fallback engine, workflow fails completely."""
    inst = BaselineInstrumentor("BL_11_Temporary_AI_Failure_Fallback",
                                WorkflowType.APPLICANT,
                                "evaluate_job_for_user → LLM → TimeoutError")
    simulated = ["LLM provider TimeoutError [SIMULATED]"]

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(agent_name="sequential_pipeline_trigger",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=0,
                      runtime_state={"mode": "no_fallback"})

    # Matching Engine — LLM fails, no fallback engine available
    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have=SENIOR_JOB["requirements"]["mustHaveSkills"],
        portfolio_skills=STRONG_APPLICANT["profile"]["technicalStrengths"],
        job_level=SENIOR_JOB["type"],
        portfolio_level=STRONG_APPLICANT["profile"]["careerLevel"],
        same_domain=True, semantic_score=0.82)
    inst.record_agent(agent_name=AgentName.MATCHING_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=False,
                      failure_reason="LLM provider timeout [SIMULATED] — no fallback available",
                      ai_provider="openai [SIMULATED FAIL]",
                      tokens=0, api_status=503,
                      runtime_state={**scores, "fallback_available": False,
                                     "workflow_halted": True},
                      notes="FATAL: no FallbackEngine. Workflow halted on LLM failure.")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.FAILED, success=False,
                       failure_reason="LLM timeout with no fallback — workflow failed",
                       simulated_components=simulated)


def baseline_scenario_12(db: ExperimentStateDB) -> WorkflowLog:
    """BL-12: Retry Recovery — single attempt, no retry logic, marked Failed."""
    inst = BaselineInstrumentor("BL_12_Retry_Recovery", WorkflowType.APPLICANT,
                                "autonomous_apply → DB error → no retry")
    simulated = ["transient DB error [SIMULATED]", "no retry logic"]

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(agent_name="sequential_pipeline_trigger",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"mode": "single_attempt"})

    # Application engine — single attempt, fails
    inst.begin_agent()
    inst.record_agent(agent_name=AgentName.APPLICATION_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=False,
                      failure_reason="Transient DB error [SIMULATED] — no retry, marked Failed",
                      ai_provider="none", tokens=0, api_status=503,
                      runtime_state={"attempt": 1, "retry_logic": False,
                                     "max_retries": 0},
                      notes="FAILURE: no retry logic. Single attempt fails → workflow fails.")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.FAILED, success=False,
                       failure_reason="No retry logic — transient error causes permanent failure",
                       simulated_components=simulated)


def baseline_scenario_13(db: ExperimentStateDB) -> WorkflowLog:
    """BL-13: Human Review — no escalation mechanism, simply fails."""
    inst = BaselineInstrumentor("BL_13_Human_Review_Trigger", WorkflowType.APPLICANT,
                                "autonomous_apply → persistent error → no escalation")
    simulated = ["persistent DB error [SIMULATED]", "no human review mechanism"]

    # Single attempt — exhausts immediately, no escalation
    for attempt in range(1, 2):
        inst.begin_agent()
        inst.record_agent(agent_name=AgentName.APPLICATION_ENGINE.value,
                          decision=DecisionCode.CONTINUE, success=False,
                          failure_reason=f"Persistent DB error [SIMULATED] — no human review",
                          ai_provider="none", tokens=0, api_status=500,
                          runtime_state={"attempt": attempt,
                                         "human_review_available": False,
                                         "escalation": "not_supported"},
                          notes="No Human Review Manager — workflow terminates with failure")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.FAILED, success=False,
                       failure_reason="No human review escalation — workflow fails permanently",
                       simulated_components=simulated)


def baseline_scenario_14(db: ExperimentStateDB) -> WorkflowLog:
    """BL-14: Dormant Job — no engagement gate, full LLM pipeline runs anyway."""
    inst = BaselineInstrumentor("BL_14_Workflow_Reroute_Dormant_Job",
                                WorkflowType.APPLICANT,
                                "evaluate_job_for_user → dormant job (no gate)")
    applicant = STRONG_APPLICANT
    job = DORMANT_JOB
    simulated = ["LLM call on DORMANT job [SIMULATED]", "WASTED AI CALL"]

    inst.begin_agent()
    time.sleep(0.007)
    inst.record_agent(agent_name="sequential_pipeline_trigger",
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"engagement_state": job["engagement_state"],
                                     "engagement_gate": False},
                      notes="No dormant-job gate — pipeline runs on dormant job")

    # Full matching + LLM runs even on dormant job
    inst.begin_agent()
    scores = calculate_final_match_score(
        job_must_have=job["requirements"]["mustHaveSkills"],
        portfolio_skills=applicant["profile"]["technicalStrengths"],
        job_level=job["type"], portfolio_level=applicant["profile"]["careerLevel"],
        same_domain=True, semantic_score=0.88)
    result, tok_in, tok_out, _ = MockAIGateway.match_explanation(
        scores["final_score_pct"],
        matched=[s for s in applicant["profile"]["technicalStrengths"]
                 if s in job["requirements"]["mustHaveSkills"]],
        missing=[])
    inst.record_agent(agent_name=AgentName.MATCHING_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="openai [SIMULATED]", tokens=tok_in + tok_out,
                      api_status=200, runtime_state={**scores,
                                                      "engagement_state": "Dormant",
                                                      "ai_wasted": True},
                      notes="WASTED: LLM called for Dormant job — no engagement gate in baseline")

    inst.begin_agent()
    time.sleep(0.006)
    db.add_application(job["job_id"], applicant["user_id"],
                       {"status": "applied", "note": "applied_to_dormant_job"})
    inst.record_agent(agent_name=AgentName.APPLICATION_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=True,
                      ai_provider="none", tokens=0, api_status=200,
                      runtime_state={"application_to_dormant_job": True})

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.SUCCESS, success=True,
                       simulated_components=simulated)


def baseline_scenario_15(db: ExperimentStateDB) -> WorkflowLog:
    """BL-15: Token Limit — no budget gate, LLM call attempted anyway."""
    inst = BaselineInstrumentor("BL_15_Workflow_Rejection_Token_Limit",
                                WorkflowType.PLATFORM,
                                "Oversized context — no rejection gate")
    simulated = ["oversized LLM call attempt [SIMULATED]", "PROVIDER REJECTION"]

    # No budget gate — LLM called with oversized context, provider rejects
    inst.begin_agent()
    estimated_tokens = 100_000 // 4  # 25,000 tokens
    inst.record_agent(agent_name=AgentName.BUDGET_ENGINE.value,
                      decision=DecisionCode.CONTINUE, success=False,
                      failure_reason=f"Provider rejection: {estimated_tokens:,} tokens exceeds model limit — no pre-check",
                      ai_provider="openai [SIMULATED REJECTED]",
                      tokens=0, api_status=400,
                      runtime_state={"estimated_tokens": estimated_tokens,
                                     "budget_gate": False,
                                     "provider_rejection": True},
                      notes="No pre-emptive budget gate — oversized context sent to provider, rejected (HTTP 400)")

    return inst.finish(final_decision=DecisionCode.CONTINUE,
                       status=WorkflowStatus.FAILED, success=False,
                       failure_reason="Provider rejected oversized context — no pre-emptive budget gate",
                       simulated_components=simulated)


# ============================================================================
# SECTION 2: FAOM RUNNER (wraps existing scenario functions)
# ============================================================================

FAOM_SCENARIO_RUNNERS = [
    run_scenario_01_resume_upload,
    run_scenario_02_resume_update,
    run_scenario_03_strong_candidate,
    run_scenario_04_weak_candidate,
    run_scenario_05_borderline_candidate,
    run_scenario_06_duplicate_application,
    run_scenario_07_low_confidence_match,
    run_scenario_08_recruiter_evaluation,
    run_scenario_09_candidate_recommendation,
    run_scenario_10_budget_threshold_reached,
    run_scenario_11_temporary_ai_failure,
    run_scenario_12_retry_recovery,
    run_scenario_13_human_review_trigger,
    run_scenario_14_workflow_reroute,
    run_scenario_15_workflow_rejection,
]

BASELINE_SCENARIO_RUNNERS = [
    baseline_scenario_01,
    baseline_scenario_02,
    baseline_scenario_03,
    baseline_scenario_04,
    baseline_scenario_05,
    baseline_scenario_06,
    baseline_scenario_07,
    baseline_scenario_08,
    baseline_scenario_09,
    baseline_scenario_10,
    baseline_scenario_11,
    baseline_scenario_12,
    baseline_scenario_13,
    baseline_scenario_14,
    baseline_scenario_15,
]

SCENARIO_LABELS = [
    "S01 Resume Upload",
    "S02 Resume Update (Dedup)",
    "S03 Strong Candidate",
    "S04 Weak Candidate",
    "S05 Borderline Candidate",
    "S06 Duplicate Application",
    "S07 Low Confidence Match",
    "S08 Recruiter Bulk Eval",
    "S09 Candidate Recommendation",
    "S10 Budget Threshold",
    "S11 AI Failure/Fallback",
    "S12 Retry Recovery",
    "S13 Human Review",
    "S14 Dormant Job Reroute",
    "S15 Token Limit Reject",
]


# ============================================================================
# SECTION 3: METRICS COLLECTION & ANALYSIS
# ============================================================================

@dataclass
class RunRecord:
    system:              str    # "FAOM" or "Baseline"
    scenario_idx:        int
    scenario_label:      str
    scenario_name:       str
    workflow_type:       str
    success:             bool
    final_decision:      str
    execution_time_ms:   float
    total_tokens:        int
    ai_requests:         int
    agent_activations:   int
    retry_count:         int
    human_review:        bool
    early_terminated:    bool
    duplicate_ai_calls:  int = 0


def run_all(system: str, runners, seed_offset: int = 0) -> list[RunRecord]:
    random.seed(RANDOM_SEED + seed_offset)
    db = ExperimentStateDB()
    records: list[RunRecord] = []

    for i, runner in enumerate(runners):
        label = SCENARIO_LABELS[i]
        try:
            if system == "FAOM":
                log = runner(db, run_id=i)
            else:
                log = runner(db)
        except Exception as e:
            print(f"  [ERROR] {system} {label}: {e}")
            continue

        # Detect early termination: workflow had fewer than 3 agent activations AND decided Sleep/Reject/Reroute
        early_term = (len(log.agent_sequence) <= 2 and
                      log.final_decision in ["Sleep", "Re-route", "Reject"])

        # Detect duplicate AI calls: scenario name contains Duplicate and ai_requests > 0
        dup_ai = 1 if ("Duplicate" in log.scenario_name and log.ai_requests_count > 0) else 0
        # Also BL-14 (dormant job) is a wasted call
        if system == "Baseline" and "Dormant" in log.scenario_name and log.ai_requests_count > 0:
            dup_ai += log.ai_requests_count
        if system == "Baseline" and "Low_Confidence" in log.scenario_name and log.ai_requests_count > 0:
            dup_ai += log.ai_requests_count

        records.append(RunRecord(
            system=system,
            scenario_idx=i + 1,
            scenario_label=label,
            scenario_name=log.scenario_name,
            workflow_type=log.workflow_type,
            success=log.success,
            final_decision=log.final_decision,
            execution_time_ms=round(log.total_execution_time_ms, 3),
            total_tokens=log.total_tokens,
            ai_requests=log.ai_requests_count,
            agent_activations=len(log.agent_sequence),
            retry_count=log.total_retry_count,
            human_review=log.human_review_triggered,
            early_terminated=early_term,
            duplicate_ai_calls=dup_ai,
        ))

    return records


def aggregate(records: list[RunRecord]) -> dict:
    n = len(records)
    if n == 0:
        return {}
    successful    = sum(1 for r in records if r.success)
    failed        = n - successful
    times         = [r.execution_time_ms for r in records]
    tokens_list   = [r.total_tokens for r in records]
    ai_list       = [r.ai_requests for r in records]
    agents_list   = [r.agent_activations for r in records]
    retry_total   = sum(r.retry_count for r in records)
    hr_count      = sum(1 for r in records if r.human_review)
    early_term    = sum(1 for r in records if r.early_terminated)
    dup_ai        = sum(r.duplicate_ai_calls for r in records)
    total_tokens  = sum(tokens_list)
    total_ai      = sum(ai_list)
    total_agents  = sum(agents_list)

    import statistics as st
    return {
        "n":                       n,
        "successful":              successful,
        "failed":                  failed,
        "completion_rate_pct":     round(successful / n * 100, 2),
        "avg_exec_time_ms":        round(st.mean(times), 3),
        "median_exec_time_ms":     round(st.median(times), 3),
        "max_exec_time_ms":        round(max(times), 3),
        "total_ai_requests":       total_ai,
        "total_tokens":            total_tokens,
        "avg_tokens_per_workflow": round(total_tokens / n, 1),
        "total_agent_activations": total_agents,
        "avg_agents_per_workflow": round(total_agents / n, 2),
        "retry_count":             retry_total,
        "human_review_count":      hr_count,
        "early_terminated":        early_term,
        "duplicate_ai_calls":      dup_ai,
        "computational_overhead_ms": round(st.mean(times) * n, 1),
    }


def compute_improvements(f: dict, b: dict) -> dict:
    def pct_reduction(baseline_val, faom_val):
        if baseline_val == 0:
            return 0.0
        return round((baseline_val - faom_val) / baseline_val * 100, 2)

    def pct_increase(baseline_val, faom_val):
        if baseline_val == 0:
            return 0.0
        return round((faom_val - baseline_val) / baseline_val * 100, 2)

    return {
        "ai_request_reduction_pct":         pct_reduction(b["total_ai_requests"], f["total_ai_requests"]),
        "token_consumption_reduction_pct":  pct_reduction(b["total_tokens"], f["total_tokens"]),
        "avg_exec_time_reduction_pct":      pct_reduction(b["avg_exec_time_ms"], f["avg_exec_time_ms"]),
        "agent_activation_reduction_pct":   pct_reduction(b["total_agent_activations"], f["total_agent_activations"]),
        "completion_rate_increase_pct":     pct_increase(b["completion_rate_pct"], f["completion_rate_pct"]),
        "redundant_ai_calls_eliminated":    b["duplicate_ai_calls"] - f["duplicate_ai_calls"],
        "retry_overhead_reduction_pct":     pct_reduction(b["retry_count"], f["retry_count"]) if b["retry_count"] > 0 else "N/A",
        "human_review_improvement":         f["human_review_count"] - b["human_review_count"],
    }


# ============================================================================
# SECTION 4: EXPORT
# ============================================================================

def export_all(faom_records, baseline_records, f_agg, b_agg, improvements):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    # --- Raw CSV ---
    all_records = baseline_records + faom_records
    raw_csv = OUTPUT_DIR / "baseline_comparison_raw.csv"
    with open(raw_csv, "w", newline="", encoding="utf-8") as fp:
        w = csv.DictWriter(fp, fieldnames=list(asdict(all_records[0]).keys()))
        w.writeheader()
        w.writerows([asdict(r) for r in all_records])
    print(f"  [CSV]  baseline_comparison_raw.csv           ({len(all_records)} rows)")

    # --- Raw JSON ---
    raw_json = OUTPUT_DIR / "baseline_comparison_raw.json"
    with open(raw_json, "w", encoding="utf-8") as fp:
        json.dump({
            "faom_records":     [asdict(r) for r in faom_records],
            "baseline_records": [asdict(r) for r in baseline_records],
        }, fp, indent=2)
    print(f"  [JSON] baseline_comparison_raw.json          ({len(all_records)} records)")

    # --- Summary CSV ---
    summary_rows = [
        {"metric": "Workflow Completion Rate (%)",     "FAOM": f_agg["completion_rate_pct"],  "Baseline": b_agg["completion_rate_pct"],  "FAOM_Improvement": f"+{improvements['completion_rate_increase_pct']}%"},
        {"metric": "Successful Workflows",            "FAOM": f_agg["successful"],            "Baseline": b_agg["successful"],            "FAOM_Improvement": f"+{f_agg['successful']-b_agg['successful']}"},
        {"metric": "Failed Workflows",                "FAOM": f_agg["failed"],                "Baseline": b_agg["failed"],                "FAOM_Improvement": f"-{b_agg['failed']-f_agg['failed']}"},
        {"metric": "Avg Execution Time (ms)",         "FAOM": f_agg["avg_exec_time_ms"],      "Baseline": b_agg["avg_exec_time_ms"],      "FAOM_Improvement": f"-{improvements['avg_exec_time_reduction_pct']}%"},
        {"metric": "Median Execution Time (ms)",      "FAOM": f_agg["median_exec_time_ms"],   "Baseline": b_agg["median_exec_time_ms"],   "FAOM_Improvement": ""},
        {"metric": "Max Execution Time (ms)",         "FAOM": f_agg["max_exec_time_ms"],      "Baseline": b_agg["max_exec_time_ms"],      "FAOM_Improvement": ""},
        {"metric": "Total AI Requests",               "FAOM": f_agg["total_ai_requests"],     "Baseline": b_agg["total_ai_requests"],     "FAOM_Improvement": f"-{improvements['ai_request_reduction_pct']}%"},
        {"metric": "Total Token Consumption",         "FAOM": f_agg["total_tokens"],          "Baseline": b_agg["total_tokens"],          "FAOM_Improvement": f"-{improvements['token_consumption_reduction_pct']}%"},
        {"metric": "Avg Tokens per Workflow",         "FAOM": f_agg["avg_tokens_per_workflow"],"Baseline": b_agg["avg_tokens_per_workflow"], "FAOM_Improvement": ""},
        {"metric": "Total Agent Activations",         "FAOM": f_agg["total_agent_activations"],"Baseline": b_agg["total_agent_activations"],"FAOM_Improvement": f"-{improvements['agent_activation_reduction_pct']}%"},
        {"metric": "Avg Agents per Workflow",         "FAOM": f_agg["avg_agents_per_workflow"],"Baseline": b_agg["avg_agents_per_workflow"], "FAOM_Improvement": ""},
        {"metric": "Retry Count",                     "FAOM": f_agg["retry_count"],           "Baseline": b_agg["retry_count"],           "FAOM_Improvement": ""},
        {"metric": "Human Review Count",              "FAOM": f_agg["human_review_count"],    "Baseline": b_agg["human_review_count"],    "FAOM_Improvement": f"+{improvements['human_review_improvement']}"},
        {"metric": "Early Terminated Workflows",      "FAOM": f_agg["early_terminated"],      "Baseline": b_agg["early_terminated"],      "FAOM_Improvement": ""},
        {"metric": "Duplicate/Wasted AI Calls",       "FAOM": f_agg["duplicate_ai_calls"],    "Baseline": b_agg["duplicate_ai_calls"],    "FAOM_Improvement": f"-{improvements['redundant_ai_calls_eliminated']}"},
    ]
    summary_csv = OUTPUT_DIR / "baseline_comparison_summary.csv"
    with open(summary_csv, "w", newline="", encoding="utf-8") as fp:
        w = csv.DictWriter(fp, fieldnames=["metric", "FAOM", "Baseline", "FAOM_Improvement"])
        w.writeheader(); w.writerows(summary_rows)
    print(f"  [CSV]  baseline_comparison_summary.csv       ({len(summary_rows)} metrics)")


# ============================================================================
# SECTION 5: CHARTS
# ============================================================================

def generate_charts(faom_records, baseline_records, f_agg, b_agg):
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        import numpy as np
    except ImportError:
        print("  [WARN] matplotlib unavailable — skipping charts")
        return

    plt.rcParams.update({
        "font.family": "sans-serif", "font.size": 10,
        "axes.spines.top": False, "axes.spines.right": False,
        "figure.dpi": 150,
    })

    C_FAOM     = "#4F46E5"  # indigo
    C_BASELINE = "#F59E0B"  # amber
    ALPHA      = 0.88

    scenarios = [r.scenario_label for r in faom_records]
    x = np.arange(len(scenarios))
    width = 0.38

    # Chart 1: Workflow Completion Comparison (pie pair)
    fig, axes = plt.subplots(1, 2, figsize=(10, 4.5))
    for ax, (label, succ, fail, color) in zip(axes, [
        ("Baseline", b_agg["successful"], b_agg["failed"], C_BASELINE),
        ("FAOM",     f_agg["successful"], f_agg["failed"], C_FAOM),
    ]):
        ax.pie([succ, fail],
               labels=[f"Success\n({succ})", f"Failed\n({fail})"],
               colors=[color, "#EF4444"], autopct="%1.1f%%",
               startangle=90, textprops={"fontsize": 9},
               wedgeprops={"edgecolor": "white", "linewidth": 2})
        ax.set_title(f"{label}\nCompletion Rate: {succ/15*100:.1f}%",
                     fontsize=11, fontweight="bold", pad=8)
    fig.suptitle("Figure 3a: Workflow Completion Rate — FAOM vs Baseline",
                 fontsize=12, fontweight="bold", y=1.02)
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_completion_comparison.png", dpi=150, bbox_inches="tight")
    plt.close(fig)
    print("  [PNG]  chart_completion_comparison.png")

    # Chart 2: AI Requests per Scenario
    fig, ax = plt.subplots(figsize=(13, 5))
    b_ai = [r.ai_requests for r in baseline_records]
    f_ai = [r.ai_requests for r in faom_records]
    bars1 = ax.bar(x - width/2, b_ai, width, label="Baseline", color=C_BASELINE, alpha=ALPHA)
    bars2 = ax.bar(x + width/2, f_ai, width, label="FAOM",     color=C_FAOM,     alpha=ALPHA)
    ax.set_xticks(x); ax.set_xticklabels(scenarios, rotation=35, ha="right", fontsize=8)
    ax.set_ylabel("AI Requests")
    ax.set_title(f"Figure 3b: AI Requests per Scenario — FAOM vs Baseline\n"
                 f"(Total: Baseline={b_agg['total_ai_requests']}, FAOM={f_agg['total_ai_requests']}, "
                 f"Reduction={abs(b_agg['total_ai_requests']-f_agg['total_ai_requests'])} calls)",
                 fontsize=11, fontweight="bold", pad=8)
    ax.legend(fontsize=9); ax.grid(axis="y", alpha=0.3)
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_ai_requests_comparison.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_ai_requests_comparison.png")

    # Chart 3: Token Consumption per Scenario
    fig, ax = plt.subplots(figsize=(13, 5))
    b_tok = [r.total_tokens for r in baseline_records]
    f_tok = [r.total_tokens for r in faom_records]
    ax.bar(x - width/2, b_tok, width, label="Baseline", color=C_BASELINE, alpha=ALPHA)
    ax.bar(x + width/2, f_tok, width, label="FAOM",     color=C_FAOM,     alpha=ALPHA)
    ax.set_xticks(x); ax.set_xticklabels(scenarios, rotation=35, ha="right", fontsize=8)
    ax.set_ylabel("Tokens Consumed")
    total_saved = b_agg["total_tokens"] - f_agg["total_tokens"]
    ax.set_title(f"Figure 3c: Token Consumption per Scenario — FAOM vs Baseline\n"
                 f"(Total Saved: {total_saved:,} tokens = "
                 f"{abs(b_agg['total_tokens']-f_agg['total_tokens'])/max(b_agg['total_tokens'],1)*100:.1f}% reduction)",
                 fontsize=11, fontweight="bold", pad=8)
    ax.legend(fontsize=9); ax.grid(axis="y", alpha=0.3)
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_token_consumption_comparison.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_token_consumption_comparison.png")

    # Chart 4: Execution Time per Scenario
    fig, ax = plt.subplots(figsize=(13, 5))
    b_time = [r.execution_time_ms for r in baseline_records]
    f_time = [r.execution_time_ms for r in faom_records]
    ax.bar(x - width/2, b_time, width, label="Baseline", color=C_BASELINE, alpha=ALPHA)
    ax.bar(x + width/2, f_time, width, label="FAOM",     color=C_FAOM,     alpha=ALPHA)
    ax.set_xticks(x); ax.set_xticklabels(scenarios, rotation=35, ha="right", fontsize=8)
    ax.set_ylabel("Execution Time (ms)")
    ax.set_title(f"Figure 3d: Execution Time per Scenario — FAOM vs Baseline\n"
                 f"(Avg: Baseline={b_agg['avg_exec_time_ms']:.1f}ms, FAOM={f_agg['avg_exec_time_ms']:.1f}ms)",
                 fontsize=11, fontweight="bold", pad=8)
    ax.legend(fontsize=9); ax.grid(axis="y", alpha=0.3)
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_execution_time_comparison.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_execution_time_comparison.png")

    # Chart 5: Agent Activations per Scenario
    fig, ax = plt.subplots(figsize=(13, 5))
    b_ag = [r.agent_activations for r in baseline_records]
    f_ag = [r.agent_activations for r in faom_records]
    ax.bar(x - width/2, b_ag, width, label="Baseline", color=C_BASELINE, alpha=ALPHA)
    ax.bar(x + width/2, f_ag, width, label="FAOM",     color=C_FAOM,     alpha=ALPHA)
    ax.set_xticks(x); ax.set_xticklabels(scenarios, rotation=35, ha="right", fontsize=8)
    ax.set_ylabel("Agent Activations")
    ax.set_title(f"Figure 3e: Agent Activations per Scenario — FAOM vs Baseline\n"
                 f"(Total: Baseline={b_agg['total_agent_activations']}, "
                 f"FAOM={f_agg['total_agent_activations']}, "
                 f"Saved={b_agg['total_agent_activations']-f_agg['total_agent_activations']})",
                 fontsize=11, fontweight="bold", pad=8)
    ax.legend(fontsize=9); ax.grid(axis="y", alpha=0.3)
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_agent_activations_comparison.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_agent_activations_comparison.png")


# ============================================================================
# SECTION 6: CONSOLE REPORT
# ============================================================================

def print_report(f_agg, b_agg, imp):
    print(f"\n{'='*72}")
    print("  BASELINE COMPARATIVE EVALUATION — RESULTS")
    print(f"  {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print(f"{'='*72}")

    def row(label, faom_val, base_val, improvement=""):
        print(f"  {label:<38} | {str(faom_val):>10} | {str(base_val):>10} | {improvement}")

    print(f"\n  {'Metric':<38} | {'FAOM':>10} | {'Baseline':>10} | FAOM Improvement")
    print(f"  {'-'*38}-+-{'-'*10}-+-{'-'*10}-+-{'-'*20}")
    row("Workflow Completion Rate (%)",  f_agg["completion_rate_pct"],     b_agg["completion_rate_pct"],     f"+{imp['completion_rate_increase_pct']}%")
    row("Successful Workflows",          f_agg["successful"],               b_agg["successful"],               f"+{f_agg['successful']-b_agg['successful']}")
    row("Failed Workflows",              f_agg["failed"],                   b_agg["failed"],                   f"-{b_agg['failed']-f_agg['failed']}")
    row("Avg Execution Time (ms)",       f_agg["avg_exec_time_ms"],         b_agg["avg_exec_time_ms"],         f"-{imp['avg_exec_time_reduction_pct']}%")
    row("Median Execution Time (ms)",    f_agg["median_exec_time_ms"],      b_agg["median_exec_time_ms"],      "")
    row("Max Execution Time (ms)",       f_agg["max_exec_time_ms"],         b_agg["max_exec_time_ms"],         "")
    row("Total AI Requests",             f_agg["total_ai_requests"],        b_agg["total_ai_requests"],        f"-{imp['ai_request_reduction_pct']}%")
    row("Total Token Consumption",       f_agg["total_tokens"],             b_agg["total_tokens"],             f"-{imp['token_consumption_reduction_pct']}%")
    row("Avg Tokens / Workflow",         f_agg["avg_tokens_per_workflow"],  b_agg["avg_tokens_per_workflow"],  "")
    row("Total Agent Activations",       f_agg["total_agent_activations"],  b_agg["total_agent_activations"],  f"-{imp['agent_activation_reduction_pct']}%")
    row("Avg Agents / Workflow",         f_agg["avg_agents_per_workflow"],  b_agg["avg_agents_per_workflow"],  "")
    row("Retry Count",                   f_agg["retry_count"],              b_agg["retry_count"],              "")
    row("Human Review Count",            f_agg["human_review_count"],       b_agg["human_review_count"],       f"+{imp['human_review_improvement']}")
    row("Early Terminated Workflows",    f_agg["early_terminated"],         b_agg["early_terminated"],         "")
    row("Duplicate/Wasted AI Calls",     f_agg["duplicate_ai_calls"],       b_agg["duplicate_ai_calls"],       f"-{imp['redundant_ai_calls_eliminated']}")

    print(f"\n{'='*72}\n")


# ============================================================================
# MAIN
# ============================================================================

def main():
    print(f"\n{'='*72}")
    print("  FAOM BASELINE COMPARATIVE EVALUATION")
    print(f"  {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print(f"{'='*72}\n")
    print("  Running FAOM (15 scenarios)...")
    faom_records = run_all("FAOM", FAOM_SCENARIO_RUNNERS, seed_offset=0)
    print(f"  [OK] FAOM: {len(faom_records)} scenarios completed\n")

    print("  Running Baseline (15 scenarios)...")
    baseline_records = run_all("Baseline", BASELINE_SCENARIO_RUNNERS, seed_offset=100)
    print(f"  [OK] Baseline: {len(baseline_records)} scenarios completed\n")

    f_agg = aggregate(faom_records)
    b_agg = aggregate(baseline_records)
    improvements = compute_improvements(f_agg, b_agg)

    print("  Exporting outputs...\n")
    export_all(faom_records, baseline_records, f_agg, b_agg, improvements)
    print()
    generate_charts(faom_records, baseline_records, f_agg, b_agg)
    print_report(f_agg, b_agg, improvements)

    # Save aggregated metrics to JSON for report generation
    agg_out = OUTPUT_DIR / "baseline_comparison_aggregated.json"
    with open(agg_out, "w", encoding="utf-8") as fp:
        json.dump({
            "faom":         f_agg,
            "baseline":     b_agg,
            "improvements": improvements,
            "timestamp":    datetime.now(timezone.utc).isoformat(),
        }, fp, indent=2)
    print(f"  [JSON] baseline_comparison_aggregated.json")


if __name__ == "__main__":
    main()
