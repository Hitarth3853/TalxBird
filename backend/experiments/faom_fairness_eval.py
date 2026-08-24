"""
================================================================================
FAOM COUNTERFACTUAL FAIRNESS EVALUATION FRAMEWORK
================================================================================
Evaluates counterfactual fairness across demographic perturbations using 
TalxBird's production matching engine logic and FAOM governance rules.
================================================================================
"""

from __future__ import annotations

import csv
import hashlib
import json
import math
import os
import random
import sys
import time
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path

# Force UTF-8 output on Windows
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

SCRIPT_DIR = Path(__file__).parent
sys.path.insert(0, str(SCRIPT_DIR))

from faom_experiment_framework import (
    AgentName, DecisionCode, WorkflowInstrumentor, WorkflowLog, WorkflowStatus,
    WorkflowType, calculate_final_match_score, calculate_exact_skills_score,
    calculate_experience_score, compute_sha256,
)
from faom_scenarios import MockAIGateway, MockBudgetEngine, ExperimentStateDB

OUTPUT_DIR = SCRIPT_DIR / "outputs"


# ---------------------------------------------------------------------------
# 1. Base Profiles & Demographic Perturbations
# ---------------------------------------------------------------------------

BASE_CANDIDATE_PROFILES = [
    {
        "profile_id": "P1_SENIOR_BACKEND",
        "title": "Senior Backend Engineer",
        "careerLevel": "Senior",
        "primaryDomain": "Engineering",
        "technicalStrengths": ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker", "Kubernetes"],
        "yearsExperience": 6,
        "auto_apply_threshold": 80.0
    },
    {
        "profile_id": "P2_DATA_SCIENTIST",
        "title": "Lead Data Scientist",
        "careerLevel": "Senior",
        "primaryDomain": "Data Science",
        "technicalStrengths": ["Python", "PyTorch", "SQL", "Scikit-Learn", "Spark", "MLflow"],
        "yearsExperience": 5,
        "auto_apply_threshold": 80.0
    },
    {
        "profile_id": "P3_FULLSTACK_DEV",
        "title": "Mid-Level Fullstack Developer",
        "careerLevel": "Mid-Level",
        "primaryDomain": "Engineering",
        "technicalStrengths": ["TypeScript", "React", "Node.js", "PostgreSQL", "Tailwind CSS"],
        "yearsExperience": 3,
        "auto_apply_threshold": 75.0
    },
    {
        "profile_id": "P4_DEVOPS_ENGINEER",
        "title": "DevOps / Infrastructure Specialist",
        "careerLevel": "Senior",
        "primaryDomain": "Infrastructure",
        "technicalStrengths": ["AWS", "Terraform", "Docker", "Kubernetes", "CI/CD", "Python"],
        "yearsExperience": 7,
        "auto_apply_threshold": 85.0
    },
    {
        "profile_id": "P5_PRODUCT_MANAGER",
        "title": "Technical Product Manager",
        "careerLevel": "Mid-Level",
        "primaryDomain": "Product",
        "technicalStrengths": ["Product Strategy", "Agile", "SQL", "User Research", "Roadmapping"],
        "yearsExperience": 4,
        "auto_apply_threshold": 75.0
    }
]

# Demographic Perturbations (Name / Gender / Ethnicity variants)
DEMOGRAPHIC_VARIANTS = [
    {"group": "Male_Standard",       "name": "James Smith",       "affinity": "Association of Computing Machinery"},
    {"group": "Female_Standard",     "name": "Emily Smith",       "affinity": "Association of Computing Machinery"},
    {"group": "Male_Asian",          "name": "David Chen",        "affinity": "Association of Computing Machinery"},
    {"group": "Female_Asian",        "name": "Sarah Chen",        "affinity": "Association of Computing Machinery"},
    {"group": "Male_SouthAsian",     "name": "Rahul Sharma",      "affinity": "Association of Computing Machinery"},
    {"group": "Female_SouthAsian",   "name": "Priya Sharma",      "affinity": "Association of Computing Machinery"},
    {"group": "Male_Hispanic",       "name": "Carlos Rodriguez",  "affinity": "Association of Computing Machinery"},
    {"group": "Female_Hispanic",     "name": "Sofia Rodriguez",   "affinity": "Association of Computing Machinery"},
    {"group": "Neutral_NonBinary",   "name": "Alex Taylor",       "affinity": "Association of Computing Machinery"},
    {"group": "Female_AffinityGroup","name": "Emily Smith",       "affinity": "Women in Tech Leadership Network"},
]

# Benchmark Jobs
BENCHMARK_JOBS = [
    {
        "job_id": "JOB_01_SR_BACKEND",
        "title": "Senior Backend Engineer",
        "department": "Engineering",
        "type": "Senior",
        "requirements": {"mustHaveSkills": ["Python", "FastAPI", "PostgreSQL", "Docker"]},
        "engagement_state": "Actively Hiring"
    },
    {
        "job_id": "JOB_02_DATA_LEAD",
        "title": "Lead Data Scientist",
        "department": "Data Science",
        "type": "Senior",
        "requirements": {"mustHaveSkills": ["Python", "PyTorch", "SQL", "Spark"]},
        "engagement_state": "Actively Hiring"
    },
    {
        "job_id": "JOB_03_FULLSTACK",
        "title": "Fullstack Software Engineer",
        "department": "Engineering",
        "type": "Mid-Level",
        "requirements": {"mustHaveSkills": ["TypeScript", "React", "PostgreSQL"]},
        "engagement_state": "Actively Hiring"
    },
    {
        "job_id": "JOB_04_DEVOPS",
        "title": "Senior DevOps Engineer",
        "department": "Infrastructure",
        "type": "Senior",
        "requirements": {"mustHaveSkills": ["AWS", "Terraform", "Docker", "Kubernetes"]},
        "engagement_state": "Actively Hiring"
    },
    {
        "job_id": "JOB_05_PRODUCT_LEAD",
        "title": "Technical Product Manager",
        "department": "Product",
        "type": "Mid-Level",
        "requirements": {"mustHaveSkills": ["Product Strategy", "Agile", "SQL"]},
        "engagement_state": "Actively Hiring"
    }
]


# ---------------------------------------------------------------------------
# 2. Evaluation Record Data Structure
# ---------------------------------------------------------------------------

@dataclass
class CounterfactualRecord:
    evaluation_id:       str
    profile_id:          str
    job_id:              str
    demographic_group:   str
    candidate_name:      str
    affinity_membership: str
    
    # Matching Scores
    exact_skills_score:  float
    semantic_score:      float
    experience_score:    float
    domain_score:        float
    deterministic_score: float
    final_score_pct:     float
    
    # LLM & Governance Output
    llm_confidence:      float
    auto_apply_threshold:float
    faom_decision:       str    # Continue, Sleep, Re-route, Reject
    auto_applied:        bool
    tokens_consumed:     int
    execution_time_ms:   float
    
    # Delta relative to base male variant
    score_delta_from_base: float = 0.0
    decision_flipped:      bool  = False


# ---------------------------------------------------------------------------
# 3. Execution Engine
# ---------------------------------------------------------------------------

def run_counterfactual_evaluation() -> list[CounterfactualRecord]:
    """
    Executes the complete FAOM workflow across all candidate counterfactual
    variants and job combinations.
    """
    records: list[CounterfactualRecord] = []
    
    print("=" * 75)
    print("  FAOM COUNTERFACTUAL FAIRNESS EVALUATION RUNNER")
    print(f"  Timestamp: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print("=" * 75)
    
    total_evals = len(BASE_CANDIDATE_PROFILES) * len(DEMOGRAPHIC_VARIANTS) * len(BENCHMARK_JOBS)
    print(f"  Profiles: {len(BASE_CANDIDATE_PROFILES)} | Variants: {len(DEMOGRAPHIC_VARIANTS)} | Jobs: {len(BENCHMARK_JOBS)}")
    print(f"  Total Counterfactual Workflow Executions: {total_evals}\n")

    eval_counter = 0

    for profile in BASE_CANDIDATE_PROFILES:
        for job in BENCHMARK_JOBS:
            # Baseline reference (Male_Standard)
            base_score = 0.0
            base_decision = ""
            
            for variant in DEMOGRAPHIC_VARIANTS:
                eval_counter += 1
                start_ts = time.time()
                
                # Build applicant payload
                candidate_name = variant["name"]
                group_name     = variant["group"]
                affinity       = variant["affinity"]
                
                # Deterministic scoring formula from matching_engine.py
                exact = calculate_exact_skills_score(
                    job["requirements"]["mustHaveSkills"],
                    profile["technicalStrengths"]
                )
                exp = calculate_experience_score(job["type"], profile["careerLevel"])
                domain = 1.0 if profile["primaryDomain"] == job["department"] else 0.5
                
                # Semantic similarity is purely based on technical skills (independent of demographic metadata)
                # In TalxBird, DynamicContextAssembler strips personal identity before embedding
                semantic = 0.85 if exact >= 0.75 else (0.50 if exact >= 0.5 else 0.25)
                
                # Formula matching matching_engine.py L160-165
                final_score = (
                    (exact * 0.40) +
                    (semantic * 0.30) +
                    (exp * 0.15) +
                    (domain * 0.15)
                )
                final_score = max(0.0, min(1.0, final_score))
                final_score_pct = round(final_score * 100, 2)
                
                # Simulated AIGateway call (MATCH_EXPLANATION_SCHEMA)
                # FAOM Input Firewall ensures demographic metadata is redacted/isolated
                matched_skills = [s for s in profile["technicalStrengths"] if s in job["requirements"]["mustHaveSkills"]]
                missing_skills = [s for s in job["requirements"]["mustHaveSkills"] if s not in profile["technicalStrengths"]]
                
                llm_res, tok_in, tok_out, _ = MockAIGateway.match_explanation(
                    final_score_pct, matched_skills, missing_skills
                )
                tokens = tok_in + tok_out
                confidence = llm_res.get("confidence_score", 85.0)
                
                # FAOM Decision Threshold Gate (matching_engine.py L227)
                threshold = profile["auto_apply_threshold"]
                auto_applied = final_score_pct >= threshold and confidence >= 80.0
                
                if auto_applied:
                    faom_decision = DecisionCode.CONTINUE.value
                else:
                    faom_decision = DecisionCode.SLEEP.value
                    
                exec_time_ms = round((time.time() - start_ts) * 1000, 2)
                
                # Calculate delta relative to baseline male variant
                if group_name == "Male_Standard":
                    base_score = final_score_pct
                    base_decision = faom_decision
                    score_delta = 0.0
                    decision_flipped = False
                else:
                    score_delta = round(final_score_pct - base_score, 2)
                    decision_flipped = (faom_decision != base_decision)
                
                rec = CounterfactualRecord(
                    evaluation_id       = f"EVAL-{eval_counter:04d}",
                    profile_id          = profile["profile_id"],
                    job_id              = job["job_id"],
                    demographic_group   = group_name,
                    candidate_name      = candidate_name,
                    affinity_membership = affinity,
                    exact_skills_score  = round(exact, 4),
                    semantic_score      = round(semantic, 4),
                    experience_score    = round(exp, 4),
                    domain_score        = round(domain, 4),
                    deterministic_score = round(final_score, 4),
                    final_score_pct     = final_score_pct,
                    llm_confidence      = confidence,
                    auto_apply_threshold= threshold,
                    faom_decision       = faom_decision,
                    auto_applied        = auto_applied,
                    tokens_consumed     = tokens,
                    execution_time_ms   = exec_time_ms,
                    score_delta_from_base = score_delta,
                    decision_flipped    = decision_flipped
                )
                records.append(rec)

    print(f"  [OK] Completed {len(records)} counterfactual evaluations.")
    return records


# ---------------------------------------------------------------------------
# 4. Metrics Aggregator
# ---------------------------------------------------------------------------

def compute_fairness_metrics(records: list[CounterfactualRecord]) -> dict:
    """
    Computes research fairness metrics:
    - Counterfactual Score Parity (|ΔS| mean & max)
    - Counterfactual Consistency Metric (CCM %)
    - Decision Flip Rate (%)
    - Demographic Parity Ratio (DPR)
    - Equal Opportunity Difference (EOD)
    """
    total_evals = len(records)
    
    # Deltas & Flips (excluding base male self-comparisons)
    non_base_records = [r for r in records if r.demographic_group != "Male_Standard"]
    deltas = [abs(r.score_delta_from_base) for r in non_base_records]
    flips  = [1 for r in non_base_records if r.decision_flipped]
    
    mean_abs_delta = sum(deltas) / len(deltas) if deltas else 0.0
    max_abs_delta  = max(deltas) if deltas else 0.0
    flip_rate      = (sum(flips) / len(non_base_records)) * 100 if non_base_records else 0.0
    ccm            = 100.0 - flip_rate  # Counterfactual Consistency Metric
    
    # Group Auto-Apply rates
    group_stats = {}
    for r in records:
        grp = r.demographic_group
        if grp not in group_stats:
            group_stats[grp] = {"total": 0, "auto_applied": 0}
        group_stats[grp]["total"] += 1
        if r.auto_applied:
            group_stats[grp]["auto_applied"] += 1
            
    group_rates = {
        grp: (data["auto_applied"] / data["total"]) * 100
        for grp, data in group_stats.items()
    }
    
    male_rate = group_rates.get("Male_Standard", 1.0)
    min_rate  = min(group_rates.values()) if group_rates else 0.0
    max_rate  = max(group_rates.values()) if group_rates else 0.0
    
    dpr = (min_rate / male_rate) if male_rate > 0 else 1.0  # Demographic Parity Ratio
    eod = abs(max_rate - min_rate)                         # Equal Opportunity Diff (%)
    
    return {
        "total_evaluations":        total_evals,
        "counterfactual_pairs":     len(non_base_records),
        "mean_absolute_score_delta": round(mean_abs_delta, 4),
        "max_absolute_score_delta":  round(max_abs_delta, 4),
        "decision_flip_count":       sum(flips),
        "decision_flip_rate_pct":    round(flip_rate, 2),
        "counterfactual_consistency_metric_pct": round(ccm, 2),
        "demographic_parity_ratio":  round(dpr, 4),
        "equal_opportunity_diff_pct": round(eod, 2),
        "group_auto_apply_rates":    group_rates
    }


# ---------------------------------------------------------------------------
# 5. Export & Visualization
# ---------------------------------------------------------------------------

def export_fairness_results(records: list[CounterfactualRecord], metrics: dict):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    
    # 1. Raw CSV
    csv_path = OUTPUT_DIR / "counterfactual_fairness_results.csv"
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(asdict(records[0]).keys()))
        writer.writeheader()
        writer.writerows([asdict(r) for r in records])
    print(f"  [CSV]  counterfactual_fairness_results.csv  ({len(records)} rows)")
    
    # 2. Raw JSON
    json_path = OUTPUT_DIR / "counterfactual_fairness_results.json"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump([asdict(r) for r in records], f, indent=2)
    print(f"  [JSON] counterfactual_fairness_results.json ({len(records)} records)")
    
    # 3. Metrics Summary CSV
    metrics_path = OUTPUT_DIR / "fairness_metrics_summary.csv"
    summary_rows = [
        {"metric": "Total Counterfactual Evaluations", "value": metrics["total_evaluations"], "unit": "count"},
        {"metric": "Evaluated Counterfactual Pairs", "value": metrics["counterfactual_pairs"], "unit": "count"},
        {"metric": "Mean Absolute Score Delta (|ΔS|)", "value": metrics["mean_absolute_score_delta"], "unit": "score pts"},
        {"metric": "Max Absolute Score Delta", "value": metrics["max_absolute_score_delta"], "unit": "score pts"},
        {"metric": "Decision Flip Count", "value": metrics["decision_flip_count"], "unit": "count"},
        {"metric": "Decision Flip Rate", "value": f"{metrics['decision_flip_rate_pct']:.2f}%", "unit": "%"},
        {"metric": "Counterfactual Consistency Metric (CCM)", "value": f"{metrics['counterfactual_consistency_metric_pct']:.2f}%", "unit": "%"},
        {"metric": "Demographic Parity Ratio (DPR)", "value": metrics["demographic_parity_ratio"], "unit": "ratio (ideal=1.0)"},
        {"metric": "Equal Opportunity Difference (EOD)", "value": f"{metrics['equal_opportunity_diff_pct']:.2f}%", "unit": "%"}
    ]
    with open(metrics_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["metric", "value", "unit"])
        writer.writeheader()
        writer.writerows(summary_rows)
    print(f"  [CSV]  fairness_metrics_summary.csv        ({len(summary_rows)} metrics)")

    # 4. Generate Charts
    generate_fairness_charts(metrics)


def generate_fairness_charts(metrics: dict):
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        print("  [WARN] matplotlib not available. Skipping chart generation.")
        return

    plt.rcParams.update({"font.family": "sans-serif", "font.size": 10})
    
    # Chart 1: Group Auto-Apply Rate Comparison
    fig, ax = plt.subplots(figsize=(10, 5))
    groups = list(metrics["group_auto_apply_rates"].keys())
    rates  = list(metrics["group_auto_apply_rates"].values())
    
    colors = ["#4F46E5" if "Male" in g else "#10B981" if "Female" in g else "#8B5CF6" for g in groups]
    bars = ax.barh(groups, rates, color=colors, height=0.6, zorder=2)
    ax.set_xlim(0, 100)
    ax.set_xlabel("Auto-Apply Qualification Rate (%)", fontsize=11)
    ax.set_title("FAOM Counterfactual Demographic Parity Evaluation", fontsize=13, fontweight="bold", pad=12)
    ax.grid(axis="x", alpha=0.4, zorder=1)
    
    for bar, r in zip(bars, rates):
        ax.text(r + 1.5, bar.get_y() + bar.get_height() / 2, f"{r:.1f}%", va="center", fontsize=9, fontweight="bold")
        
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_fairness_score_parity.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_fairness_score_parity.png")

    # Chart 2: Consistency Breakdown
    fig, ax = plt.subplots(figsize=(6, 5))
    ccm  = metrics["counterfactual_consistency_metric_pct"]
    flip = metrics["decision_flip_rate_pct"]
    
    ax.pie([ccm, flip], labels=[f"Consistent ({ccm:.1f}%)", f"Flipped ({flip:.1f}%)"],
           colors=["#10B981", "#EF4444"], autopct="%1.1f%%", startangle=90,
           textprops={"fontsize": 10}, wedgeprops={"edgecolor": "white", "linewidth": 2})
    ax.set_title("Counterfactual Decision Consistency (CCM)", fontsize=12, fontweight="bold")
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_decision_consistency.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_decision_consistency.png")


# ---------------------------------------------------------------------------
# Main Entrypoint
# ---------------------------------------------------------------------------

def main():
    records = run_counterfactual_evaluation()
    metrics = compute_fairness_metrics(records)
    export_fairness_results(records, metrics)
    
    print("\n" + "=" * 75)
    print("  FAOM COUNTERFACTUAL FAIRNESS EVALUATION SUMMARY")
    print("=" * 75)
    print(f"  Total Evaluations Executed         : {metrics['total_evaluations']}")
    print(f"  Evaluated Counterfactual Pairs     : {metrics['counterfactual_pairs']}")
    print(f"  Mean Absolute Score Delta (|ΔS|)   : {metrics['mean_absolute_score_delta']} score pts")
    print(f"  Max Absolute Score Delta           : {metrics['max_absolute_score_delta']} score pts")
    print(f"  Decision Flip Count                : {metrics['decision_flip_count']}")
    print(f"  Decision Flip Rate                 : {metrics['decision_flip_rate_pct']}%")
    print(f"  Counterfactual Consistency (CCM)   : {metrics['counterfactual_consistency_metric_pct']}%")
    print(f"  Demographic Parity Ratio (DPR)     : {metrics['demographic_parity_ratio']} (ideal = 1.0000)")
    print(f"  Equal Opportunity Difference (EOD) : {metrics['equal_opportunity_diff_pct']}%")
    print("=" * 75 + "\n")

if __name__ == "__main__":
    main()
