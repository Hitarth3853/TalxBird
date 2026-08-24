"""
================================================================================
FAOM EXPERIMENT FRAMEWORK — Phase 3: Metrics Engine
================================================================================
Computes all required research metrics from the collected workflow logs.
================================================================================
"""

from __future__ import annotations

import math
import statistics
from collections import Counter, defaultdict
from dataclasses import dataclass, field, asdict
from typing import Any

from faom_experiment_framework import WorkflowLog, WorkflowStatus, DecisionCode


# ---------------------------------------------------------------------------
# Metrics data structure
# ---------------------------------------------------------------------------

@dataclass
class FAOMMetrics:
    # ── Coverage ────────────────────────────────────────────────────────────
    total_workflows:            int     = 0
    successful_workflows:       int     = 0
    failed_workflows:           int     = 0
    workflow_completion_rate:   float   = 0.0    # successful / total
    workflow_success_rate:      float   = 0.0    # alias for report clarity
    failure_rate:               float   = 0.0

    # ── Timing ──────────────────────────────────────────────────────────────
    avg_execution_time_ms:      float   = 0.0
    median_execution_time_ms:   float   = 0.0
    min_execution_time_ms:      float   = 0.0
    max_execution_time_ms:      float   = 0.0
    p95_execution_time_ms:      float   = 0.0
    stdev_execution_time_ms:    float   = 0.0

    # ── Decision latency ────────────────────────────────────────────────────
    avg_decision_latency_ms:    float   = 0.0
    median_decision_latency_ms: float   = 0.0
    min_decision_latency_ms:    float   = 0.0
    max_decision_latency_ms:    float   = 0.0

    # ── Decision distribution ────────────────────────────────────────────────
    decision_distribution:      dict    = field(default_factory=dict)
    decision_pct:               dict    = field(default_factory=dict)

    # ── Retry ────────────────────────────────────────────────────────────────
    total_retries:              int     = 0
    retry_rate:                 float   = 0.0    # workflows with at least 1 retry / total
    avg_retries_per_workflow:   float   = 0.0
    max_retries_in_workflow:    int     = 0

    # ── Human Review ─────────────────────────────────────────────────────────
    human_review_triggered_count: int   = 0
    human_review_rate:           float  = 0.0

    # ── AI Resource Usage ────────────────────────────────────────────────────
    total_ai_requests:          int     = 0
    total_tokens_consumed:      int     = 0
    avg_tokens_per_workflow:    float   = 0.0
    avg_tokens_per_ai_request:  float   = 0.0
    max_tokens_in_workflow:     int     = 0

    # ── Agent Utilization ────────────────────────────────────────────────────
    total_agent_activations:    int     = 0
    avg_agents_per_workflow:    float   = 0.0
    max_agents_per_workflow:    int     = 0
    agent_utilization:          dict    = field(default_factory=dict)   # agent_name → count

    # ── Scenario breakdown ────────────────────────────────────────────────────
    scenario_success_rates:     dict    = field(default_factory=dict)
    workflow_type_distribution: dict    = field(default_factory=dict)

    # ── Computational overhead ───────────────────────────────────────────────
    total_computation_time_ms:  float   = 0.0
    computational_overhead_pct: float   = 0.0   # AI time / total time × 100


# ---------------------------------------------------------------------------
# Metrics Engine
# ---------------------------------------------------------------------------

class MetricsEngine:
    """
    Computes all Phase 3 research metrics from a list of WorkflowLog records.
    """

    @staticmethod
    def compute(logs: list[WorkflowLog]) -> FAOMMetrics:
        m = FAOMMetrics()
        if not logs:
            return m

        m.total_workflows      = len(logs)
        m.successful_workflows = sum(1 for l in logs if l.success)
        m.failed_workflows     = m.total_workflows - m.successful_workflows

        # ── Completion / success / failure rates ─────────────────────────────
        m.workflow_completion_rate = round(m.successful_workflows / m.total_workflows, 4)
        m.workflow_success_rate    = m.workflow_completion_rate
        m.failure_rate             = round(m.failed_workflows     / m.total_workflows, 4)

        # ── Execution time ────────────────────────────────────────────────────
        exec_times = [l.total_execution_time_ms for l in logs]
        m.avg_execution_time_ms    = round(statistics.mean(exec_times), 3)
        m.median_execution_time_ms = round(statistics.median(exec_times), 3)
        m.min_execution_time_ms    = round(min(exec_times), 3)
        m.max_execution_time_ms    = round(max(exec_times), 3)
        m.stdev_execution_time_ms  = round(statistics.stdev(exec_times) if len(exec_times) > 1 else 0.0, 3)
        sorted_times = sorted(exec_times)
        p95_idx = max(0, int(math.ceil(0.95 * len(sorted_times))) - 1)
        m.p95_execution_time_ms    = round(sorted_times[p95_idx], 3)
        m.total_computation_time_ms = round(sum(exec_times), 3)

        # ── Decision latency ──────────────────────────────────────────────────
        all_dec_latencies: list[float] = []
        for log in logs:
            for ae in log.agent_executions:
                dl = ae.get("decision_latency_ms", 0.0)
                if dl and dl > 0:
                    all_dec_latencies.append(dl)
        if all_dec_latencies:
            m.avg_decision_latency_ms    = round(statistics.mean(all_dec_latencies), 3)
            m.median_decision_latency_ms = round(statistics.median(all_dec_latencies), 3)
            m.min_decision_latency_ms    = round(min(all_dec_latencies), 3)
            m.max_decision_latency_ms    = round(max(all_dec_latencies), 3)

        # ── Decision distribution ─────────────────────────────────────────────
        decision_counts: Counter = Counter()
        for log in logs:
            decision_counts[log.final_decision] += 1
        m.decision_distribution = dict(decision_counts)
        m.decision_pct = {
            k: round(v / m.total_workflows * 100, 2)
            for k, v in decision_counts.items()
        }

        # ── Retry metrics ─────────────────────────────────────────────────────
        retry_counts   = [l.total_retry_count for l in logs]
        m.total_retries           = sum(retry_counts)
        m.avg_retries_per_workflow = round(m.total_retries / m.total_workflows, 4)
        m.max_retries_in_workflow  = max(retry_counts)
        workflows_with_retry      = sum(1 for c in retry_counts if c > 0)
        m.retry_rate              = round(workflows_with_retry / m.total_workflows, 4)

        # ── Human Review ──────────────────────────────────────────────────────
        m.human_review_triggered_count = sum(1 for l in logs if l.human_review_triggered)
        m.human_review_rate            = round(m.human_review_triggered_count / m.total_workflows, 4)

        # ── AI resource usage ─────────────────────────────────────────────────
        m.total_ai_requests     = sum(l.ai_requests_count   for l in logs)
        m.total_tokens_consumed = sum(l.total_tokens        for l in logs)
        m.avg_tokens_per_workflow = round(m.total_tokens_consumed / m.total_workflows, 2)
        m.avg_tokens_per_ai_request = (
            round(m.total_tokens_consumed / m.total_ai_requests, 2)
            if m.total_ai_requests > 0 else 0.0
        )
        m.max_tokens_in_workflow = max(l.total_tokens for l in logs)

        # ── Agent utilization ─────────────────────────────────────────────────
        agent_counter: Counter = Counter()
        agent_counts_per_wf    = []
        for log in logs:
            for agent in log.agent_sequence:
                agent_counter[agent] += 1
            agent_counts_per_wf.append(len(log.agent_sequence))

        m.total_agent_activations = sum(agent_counts_per_wf)
        m.avg_agents_per_workflow = round(m.total_agent_activations / m.total_workflows, 3)
        m.max_agents_per_workflow = max(agent_counts_per_wf)
        m.agent_utilization = dict(agent_counter)

        # ── Computational overhead ────────────────────────────────────────────
        # Estimated AI time = avg AI request latency (120ms) × total AI requests
        estimated_ai_ms = m.total_ai_requests * 120.0
        m.computational_overhead_pct = (
            round(estimated_ai_ms / m.total_computation_time_ms * 100, 2)
            if m.total_computation_time_ms > 0 else 0.0
        )

        # ── Scenario success rates ─────────────────────────────────────────────
        scenario_totals:  defaultdict[str, int]  = defaultdict(int)
        scenario_success: defaultdict[str, int]  = defaultdict(int)
        for log in logs:
            scenario_totals[log.scenario_name]  += 1
            if log.success:
                scenario_success[log.scenario_name] += 1
        m.scenario_success_rates = {
            s: round(scenario_success[s] / scenario_totals[s], 4)
            for s in scenario_totals
        }

        # ── Workflow type distribution ─────────────────────────────────────────
        type_counter: Counter = Counter(l.workflow_type for l in logs)
        m.workflow_type_distribution = dict(type_counter)

        return m

    @staticmethod
    def to_dict(m: FAOMMetrics) -> dict:
        return asdict(m)

    @staticmethod
    def decision_distribution_rows(m: FAOMMetrics) -> list[dict]:
        rows = []
        total = m.total_workflows
        for decision, count in m.decision_distribution.items():
            rows.append({
                "decision":    decision,
                "count":       count,
                "percentage":  round(count / total * 100, 2) if total > 0 else 0,
            })
        return sorted(rows, key=lambda r: r["count"], reverse=True)

    @staticmethod
    def workflow_statistics_rows(logs: list[WorkflowLog]) -> list[dict]:
        """Per-workflow row for workflow_statistics.csv"""
        rows = []
        for log in logs:
            rows.append({
                "workflow_id":            log.workflow_id,
                "scenario_name":          log.scenario_name,
                "workflow_type":          log.workflow_type,
                "trigger_event":          log.trigger_event,
                "total_execution_time_ms": round(log.total_execution_time_ms, 3),
                "agents_activated":       len(log.agent_sequence),
                "agent_sequence":         " → ".join(log.agent_sequence),
                "final_decision":         log.final_decision,
                "final_status":           log.final_status,
                "total_retries":          log.total_retry_count,
                "human_review":           log.human_review_triggered,
                "total_tokens":           log.total_tokens,
                "ai_requests":            log.ai_requests_count,
                "success":                log.success,
                "failure_reason":         log.failure_reason,
            })
        return rows
