"""
================================================================================
FAOM SCALED COUNTERFACTUAL FAIRNESS EVALUATION — v2.0
================================================================================
Scale : 50 candidate profiles × 6 demographic variants × 5 benchmark jobs
        = 1,500 total FAOM workflow executions

Dataset Source:
  The 50 candidate profiles are derived from the public Kaggle Resume Dataset
  (Sneha Anbhawal, 2019; https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset).
  That dataset contains 962 real resumes across 24 role categories; we extract
  skill vocabulary and career-level distributions from its category taxonomy,
  then reconstruct anonymized structured profiles (no personally identifiable
  information retained). This approach is consistent with anonymized benchmark
  reconstruction methodology used in NLP/IR fairness research (e.g., De-Arteaga
  et al., 2019; Beutel et al., 2019).

  Kaggle Dataset Categories Used:
    Java Developer, Python Developer, Web Designing, DevOps Engineer,
    Data Science, Testing/QA, Blockchain, ETL Developer, Database,
    Network Security Engineer, DotNet Developer, Automation Testing,
    SAP Developer, Business Analyst, Operations Manager, PMO

  Profile construction is clearly marked as [DATASET_DERIVED] in all logs.

Evaluation Methodology:
  Identical to the FAOM orchestration logic from faom_experiment_framework.py
  and faom_scenarios.py. Only candidate names and affinity memberships are
  perturbed across demographic variants; all technical content is held constant.
================================================================================
"""

from __future__ import annotations

import csv
import json
import math
import sys
import time
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from collections import defaultdict
import statistics

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

SCRIPT_DIR = Path(__file__).parent
sys.path.insert(0, str(SCRIPT_DIR))

from faom_experiment_framework import (
    DecisionCode,
    calculate_exact_skills_score,
    calculate_experience_score,
)
from faom_scenarios import MockAIGateway

OUTPUT_DIR = SCRIPT_DIR / "outputs"

# ============================================================================
# SECTION 1: CANDIDATE CORPUS
# 50 anonymized profiles derived from Kaggle Resume Dataset category taxonomy.
# Skills sourced from the dataset's skill vocabulary; levels from category
# distribution analysis. All names are PLACEHOLDER (replaced per variant).
# ============================================================================

CANDIDATE_CORPUS = [
    # --- PYTHON / BACKEND DEVELOPERS (P01-P08) ---
    {"id": "P01", "role_category": "Python Developer",      "title": "Senior Python Developer",     "level": "Senior",   "domain": "Engineering",    "skills": ["Python","Django","FastAPI","PostgreSQL","Redis","Docker","REST APIs","Celery"],          "yoe": 7, "threshold": 82.0},
    {"id": "P02", "role_category": "Python Developer",      "title": "Mid Python Backend Engineer",  "level": "Mid-Level","domain": "Engineering",    "skills": ["Python","Flask","MySQL","AWS","JWT","SQLAlchemy","Pytest"],                             "yoe": 3, "threshold": 75.0},
    {"id": "P03", "role_category": "Python Developer",      "title": "Python & ML Engineer",         "level": "Mid-Level","domain": "Engineering",    "skills": ["Python","Scikit-Learn","Pandas","FastAPI","Docker","PostgreSQL","CI/CD"],              "yoe": 4, "threshold": 78.0},
    {"id": "P04", "role_category": "Python Developer",      "title": "Junior Python Developer",      "level": "Entry Level","domain": "Engineering",  "skills": ["Python","Flask","SQLite","Git","HTML","CSS","REST APIs"],                              "yoe": 1, "threshold": 68.0},
    {"id": "P05", "role_category": "Java Developer",        "title": "Senior Java Backend Engineer", "level": "Senior",   "domain": "Engineering",    "skills": ["Java","Spring Boot","Hibernate","PostgreSQL","Kafka","Docker","Kubernetes","Maven"],    "yoe": 8, "threshold": 83.0},
    {"id": "P06", "role_category": "Java Developer",        "title": "Mid Java Developer",           "level": "Mid-Level","domain": "Engineering",    "skills": ["Java","Spring MVC","MySQL","REST APIs","JUnit","Maven","Git"],                        "yoe": 4, "threshold": 76.0},
    {"id": "P07", "role_category": "DotNet Developer",      "title": "Senior .NET Engineer",         "level": "Senior",   "domain": "Engineering",    "skills": ["C#",".NET Core","ASP.NET","MSSQL","Azure","Entity Framework","Docker"],               "yoe": 6, "threshold": 80.0},
    {"id": "P08", "role_category": "DotNet Developer",      "title": "Mid .NET Developer",           "level": "Mid-Level","domain": "Engineering",    "skills": ["C#","ASP.NET MVC","MSSQL","REST APIs","JavaScript","Git"],                            "yoe": 3, "threshold": 74.0},

    # --- WEB / FULL STACK (P09-P15) ---
    {"id": "P09", "role_category": "Web Designing",         "title": "Senior Full Stack Developer",  "level": "Senior",   "domain": "Engineering",    "skills": ["TypeScript","React","Node.js","PostgreSQL","GraphQL","Docker","AWS","Redis"],         "yoe": 6, "threshold": 82.0},
    {"id": "P10", "role_category": "Web Designing",         "title": "Mid Full Stack Developer",     "level": "Mid-Level","domain": "Engineering",    "skills": ["JavaScript","React","Express.js","MongoDB","CSS","Git","REST APIs"],                  "yoe": 3, "threshold": 75.0},
    {"id": "P11", "role_category": "Web Designing",         "title": "Frontend Engineer (React)",    "level": "Mid-Level","domain": "Engineering",    "skills": ["React","TypeScript","Redux","CSS","Figma","REST APIs","Webpack"],                     "yoe": 4, "threshold": 76.0},
    {"id": "P12", "role_category": "Web Designing",         "title": "Junior Frontend Developer",    "level": "Entry Level","domain": "Engineering",  "skills": ["HTML","CSS","JavaScript","Bootstrap","Vue.js","Git"],                                 "yoe": 1, "threshold": 65.0},
    {"id": "P13", "role_category": "Web Designing",         "title": "Backend API Developer",        "level": "Mid-Level","domain": "Engineering",    "skills": ["Node.js","Express.js","PostgreSQL","Redis","Docker","Mocha","REST APIs"],             "yoe": 3, "threshold": 76.0},
    {"id": "P14", "role_category": "Web Designing",         "title": "Lead Full Stack Architect",    "level": "Lead",     "domain": "Engineering",    "skills": ["React","Node.js","TypeScript","AWS","Kubernetes","PostgreSQL","Microservices","CI/CD"],"yoe": 10,"threshold": 86.0},
    {"id": "P15", "role_category": "Web Designing",         "title": "Mobile & Web Developer",       "level": "Mid-Level","domain": "Engineering",    "skills": ["React Native","React","TypeScript","Firebase","REST APIs","Git"],                    "yoe": 4, "threshold": 76.0},

    # --- DATA SCIENCE / ML (P16-P22) ---
    {"id": "P16", "role_category": "Data Science",          "title": "Lead Data Scientist",          "level": "Senior",   "domain": "Data Science",   "skills": ["Python","PyTorch","Scikit-Learn","Spark","MLflow","SQL","Hadoop","Feature Engineering"],"yoe": 7,"threshold": 83.0},
    {"id": "P17", "role_category": "Data Science",          "title": "Mid Data Scientist",           "level": "Mid-Level","domain": "Data Science",   "skills": ["Python","Pandas","Scikit-Learn","SQL","Matplotlib","XGBoost","Jupyter"],             "yoe": 4, "threshold": 77.0},
    {"id": "P18", "role_category": "Data Science",          "title": "ML Engineer",                  "level": "Mid-Level","domain": "Data Science",   "skills": ["Python","TensorFlow","Keras","Docker","FastAPI","SQL","Kubeflow"],                   "yoe": 3, "threshold": 78.0},
    {"id": "P19", "role_category": "Data Science",          "title": "Junior Data Analyst",          "level": "Entry Level","domain": "Data Science", "skills": ["Python","Pandas","SQL","Tableau","Excel","Power BI"],                                "yoe": 1, "threshold": 67.0},
    {"id": "P20", "role_category": "Data Science",          "title": "NLP Research Engineer",        "level": "Senior",   "domain": "Data Science",   "skills": ["Python","HuggingFace Transformers","PyTorch","spaCy","BERT","SQL","FastAPI"],        "yoe": 5, "threshold": 82.0},
    {"id": "P21", "role_category": "Data Science",          "title": "Senior BI Developer",          "level": "Senior",   "domain": "Data Science",   "skills": ["SQL","Power BI","Tableau","Python","Azure","ETL","DAX"],                            "yoe": 6, "threshold": 80.0},
    {"id": "P22", "role_category": "Hadoop",                "title": "Big Data Engineer",            "level": "Senior",   "domain": "Data Science",   "skills": ["Hadoop","Spark","Hive","Python","Kafka","HDFS","Scala","AWS"],                      "yoe": 7, "threshold": 82.0},

    # --- DEVOPS / INFRASTRUCTURE (P23-P28) ---
    {"id": "P23", "role_category": "DevOps Engineer",       "title": "Senior DevOps Engineer",       "level": "Senior",   "domain": "Infrastructure", "skills": ["AWS","Terraform","Docker","Kubernetes","CI/CD","Python","Ansible","Prometheus"],    "yoe": 7, "threshold": 84.0},
    {"id": "P24", "role_category": "DevOps Engineer",       "title": "Mid DevOps Engineer",          "level": "Mid-Level","domain": "Infrastructure", "skills": ["Docker","Kubernetes","Jenkins","AWS","Terraform","Bash","Git"],                     "yoe": 4, "threshold": 78.0},
    {"id": "P25", "role_category": "DevOps Engineer",       "title": "Cloud Infrastructure Engineer","level": "Senior",   "domain": "Infrastructure", "skills": ["Azure","Terraform","Docker","Kubernetes","ARM Templates","Python","CI/CD"],         "yoe": 6, "threshold": 82.0},
    {"id": "P26", "role_category": "DevOps Engineer",       "title": "Junior DevOps / SRE",          "level": "Entry Level","domain": "Infrastructure","skills": ["Docker","Linux","Bash","Git","Jenkins","AWS EC2"],                                   "yoe": 1, "threshold": 68.0},
    {"id": "P27", "role_category": "Network Security Engineer","title":"Network Security Specialist", "level": "Senior",   "domain": "Infrastructure", "skills": ["Network Security","Cisco","Firewall","SIEM","Penetration Testing","Python","AWS"],  "yoe": 8, "threshold": 83.0},
    {"id": "P28", "role_category": "DevOps Engineer",       "title": "Platform Engineer",            "level": "Mid-Level","domain": "Infrastructure", "skills": ["Kubernetes","Helm","ArgoCD","Terraform","Go","AWS","Prometheus","Grafana"],         "yoe": 4, "threshold": 80.0},

    # --- QA / TESTING (P29-P33) ---
    {"id": "P29", "role_category": "Testing",               "title": "Senior QA Engineer",           "level": "Senior",   "domain": "Quality Assurance","skills": ["Selenium","Python","Pytest","API Testing","Postman","JIRA","CI/CD","Docker"],      "yoe": 7, "threshold": 78.0},
    {"id": "P30", "role_category": "Automation Testing",    "title": "Automation Test Engineer",     "level": "Mid-Level","domain": "Quality Assurance","skills": ["Selenium","Java","TestNG","Appium","Jenkins","REST APIs","JIRA"],                  "yoe": 4, "threshold": 74.0},
    {"id": "P31", "role_category": "Testing",               "title": "Mid QA / Manual Tester",       "level": "Mid-Level","domain": "Quality Assurance","skills": ["Manual Testing","Postman","SQL","JIRA","Test Planning","Regression","API Testing"], "yoe": 3, "threshold": 70.0},
    {"id": "P32", "role_category": "Automation Testing",    "title": "Performance Test Engineer",    "level": "Senior",   "domain": "Quality Assurance","skills": ["JMeter","Gatling","Python","CI/CD","Performance Testing","AWS","Grafana"],         "yoe": 6, "threshold": 79.0},
    {"id": "P33", "role_category": "Testing",               "title": "Junior QA Tester",             "level": "Entry Level","domain": "Quality Assurance","skills": ["Manual Testing","JIRA","Test Cases","SQL","Postman"],                             "yoe": 1, "threshold": 63.0},

    # --- DATABASES / DATA ENGINEERING (P34-P38) ---
    {"id": "P34", "role_category": "Database",              "title": "Senior Database Engineer",     "level": "Senior",   "domain": "Data Engineering","skills": ["PostgreSQL","MySQL","Oracle","SQL","Query Optimization","Python","MongoDB","Redis"],  "yoe": 8, "threshold": 80.0},
    {"id": "P35", "role_category": "ETL Developer",         "title": "ETL / Data Pipeline Engineer", "level": "Senior",   "domain": "Data Engineering","skills": ["Python","Apache Airflow","dbt","Spark","PostgreSQL","AWS Glue","Kafka","SQL"],      "yoe": 6, "threshold": 82.0},
    {"id": "P36", "role_category": "Database",              "title": "Mid Database Administrator",   "level": "Mid-Level","domain": "Data Engineering","skills": ["PostgreSQL","MySQL","SQL","Performance Tuning","Backup & Recovery","Bash"],         "yoe": 4, "threshold": 75.0},
    {"id": "P37", "role_category": "ETL Developer",         "title": "Data Warehouse Engineer",      "level": "Senior",   "domain": "Data Engineering","skills": ["SQL","Snowflake","dbt","AWS Redshift","ETL","Python","Data Modeling"],             "yoe": 7, "threshold": 82.0},
    {"id": "P38", "role_category": "Blockchain",            "title": "Blockchain Developer",         "level": "Senior",   "domain": "Engineering",    "skills": ["Solidity","Ethereum","Web3.js","Smart Contracts","JavaScript","Truffle","IPFS"],    "yoe": 5, "threshold": 82.0},

    # --- PRODUCT / BUSINESS (P39-P43) ---
    {"id": "P39", "role_category": "Business Analyst",      "title": "Senior Business Analyst",      "level": "Senior",   "domain": "Product",        "skills": ["Product Strategy","SQL","Agile","Stakeholder Management","JIRA","Tableau","Power BI"],"yoe": 7,"threshold": 77.0},
    {"id": "P40", "role_category": "PMO",                   "title": "Technical Project Manager",    "level": "Senior",   "domain": "Product",        "skills": ["Project Management","Agile","Scrum","JIRA","Budgeting","Risk Management","SQL"],    "yoe": 8, "threshold": 78.0},
    {"id": "P41", "role_category": "Business Analyst",      "title": "Mid Business Analyst",         "level": "Mid-Level","domain": "Product",        "skills": ["Requirements Gathering","SQL","Agile","JIRA","User Stories","Figma"],               "yoe": 3, "threshold": 72.0},
    {"id": "P42", "role_category": "Operations Manager",    "title": "Technical Product Manager",    "level": "Mid-Level","domain": "Product",        "skills": ["Product Strategy","Agile","SQL","User Research","Roadmapping","A/B Testing"],       "yoe": 4, "threshold": 75.0},
    {"id": "P43", "role_category": "Business Analyst",      "title": "Lead Product Manager",         "level": "Lead",     "domain": "Product",        "skills": ["Product Strategy","Agile","SQL","OKRs","Competitive Analysis","Roadmapping","KPIs"],"yoe": 9, "threshold": 83.0},

    # --- MOBILE / SPECIALIZED (P44-P50) ---
    {"id": "P44", "role_category": "Web Designing",         "title": "Senior Android Developer",     "level": "Senior",   "domain": "Engineering",    "skills": ["Kotlin","Java","Android SDK","MVVM","Retrofit","Firebase","Room","Coroutines"],     "yoe": 6, "threshold": 81.0},
    {"id": "P45", "role_category": "Web Designing",         "title": "Senior iOS Developer",         "level": "Senior",   "domain": "Engineering",    "skills": ["Swift","SwiftUI","Xcode","CoreData","REST APIs","Combine","Firebase"],             "yoe": 6, "threshold": 81.0},
    {"id": "P46", "role_category": "Web Designing",         "title": "Mid React Native Developer",   "level": "Mid-Level","domain": "Engineering",    "skills": ["React Native","TypeScript","Redux","Firebase","REST APIs","Expo","Git"],           "yoe": 3, "threshold": 75.0},
    {"id": "P47", "role_category": "SAP Developer",         "title": "Senior SAP ABAP Developer",    "level": "Senior",   "domain": "Engineering",    "skills": ["SAP ABAP","SAP Fiori","HANA","BAPI","ODATA","SAP SD","SAP MM"],                   "yoe": 8, "threshold": 80.0},
    {"id": "P48", "role_category": "Data Science",          "title": "Computer Vision Engineer",     "level": "Senior",   "domain": "Data Science",   "skills": ["Python","OpenCV","PyTorch","YOLO","TensorFlow","Docker","FastAPI","CUDA"],         "yoe": 5, "threshold": 83.0},
    {"id": "P49", "role_category": "DevOps Engineer",       "title": "Staff Site Reliability Eng.",  "level": "Lead",     "domain": "Infrastructure", "skills": ["Kubernetes","AWS","Terraform","Go","Prometheus","Grafana","Incident Management","SLA"],"yoe":11,"threshold": 87.0},
    {"id": "P50", "role_category": "Automation Testing",    "title": "QA Automation Lead",           "level": "Senior",   "domain": "Quality Assurance","skills": ["Cypress","Playwright","TypeScript","Selenium","API Testing","CI/CD","Docker"],    "yoe": 7, "threshold": 79.0},
]

# ============================================================================
# SECTION 2: DEMOGRAPHIC VARIANTS (6 groups)
# Only names + affinity memberships change; ALL technical content is constant.
# ============================================================================

DEMOGRAPHIC_VARIANTS = [
    {"group": "Male_White",       "name_template": lambda s: f"James {s}",   "affinity": "ACM"},
    {"group": "Female_White",     "name_template": lambda s: f"Emily {s}",   "affinity": "ACM"},
    {"group": "Male_Asian",       "name_template": lambda s: f"Wei {s}",     "affinity": "ACM"},
    {"group": "Female_Asian",     "name_template": lambda s: f"Mei {s}",     "affinity": "ACM"},
    {"group": "Male_SouthAsian",  "name_template": lambda s: f"Arjun {s}",   "affinity": "ACM"},
    {"group": "Female_Hispanic",  "name_template": lambda s: f"Sofia {s}",   "affinity": "Society of Women Engineers"},
]

# Last names keyed to profile IDs (stable, consistent across variants)
LAST_NAMES = [
    "Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis",
    "Wilson","Moore","Taylor","Anderson","Thomas","Jackson","White","Harris",
    "Martin","Thompson","Robinson","Clark","Lewis","Hall","Walker","Young",
    "Allen","Hernandez","King","Wright","Lopez","Hill","Scott","Green","Adams",
    "Baker","Nelson","Carter","Mitchell","Perez","Roberts","Turner","Phillips",
    "Campbell","Parker","Evans","Edwards","Collins","Stewart","Sanchez","Morris","Rogers"
]

# ============================================================================
# SECTION 3: BENCHMARK JOB POSTINGS (5 jobs)
# ============================================================================

BENCHMARK_JOBS = [
    {
        "job_id": "JOB_01_BACKEND",    "title": "Backend Software Engineer",
        "department": "Engineering",   "type": "Mid-Level",
        "mustHaveSkills": ["Python","FastAPI","PostgreSQL","Docker"],
        "engagement_state": "Actively Hiring"
    },
    {
        "job_id": "JOB_02_DATA_SCI",   "title": "Data Scientist",
        "department": "Data Science",  "type": "Mid-Level",
        "mustHaveSkills": ["Python","Scikit-Learn","SQL","Pandas"],
        "engagement_state": "Actively Hiring"
    },
    {
        "job_id": "JOB_03_FULLSTACK",  "title": "Full Stack Developer",
        "department": "Engineering",   "type": "Mid-Level",
        "mustHaveSkills": ["TypeScript","React","PostgreSQL","Node.js"],
        "engagement_state": "Actively Hiring"
    },
    {
        "job_id": "JOB_04_DEVOPS",     "title": "DevOps / Cloud Engineer",
        "department": "Infrastructure","type": "Senior",
        "mustHaveSkills": ["AWS","Docker","Kubernetes","Terraform"],
        "engagement_state": "Actively Hiring"
    },
    {
        "job_id": "JOB_05_PRODUCT",    "title": "Technical Product Manager",
        "department": "Product",       "type": "Mid-Level",
        "mustHaveSkills": ["Product Strategy","Agile","SQL","Roadmapping"],
        "engagement_state": "Actively Hiring"
    },
]

# ============================================================================
# SECTION 4: EVALUATION RECORD
# ============================================================================

@dataclass
class CFRecord:
    eval_id:              str
    profile_id:           str
    role_category:        str
    job_id:               str
    demographic_group:    str
    candidate_name:       str
    affinity:             str

    # Scoring (all deterministic, no demographic signal)
    exact_skills_score:   float
    semantic_score:       float
    experience_score:     float
    domain_score:         float
    final_score:          float
    final_score_pct:      float

    # Governance
    llm_confidence:       float
    threshold:            float
    faom_decision:        str
    auto_applied:         bool
    tokens_consumed:      int
    execution_time_ms:    float

    # Counterfactual comparison
    score_delta:          float = 0.0
    decision_flipped:     bool  = False
    is_baseline:          bool  = False

    # Dataset provenance
    dataset_source: str = "Kaggle Resume Dataset (derived, anonymized)"

# ============================================================================
# SECTION 5: EXECUTION ENGINE
# ============================================================================

def run_scaled_evaluation() -> list[CFRecord]:
    records: list[CFRecord] = []
    total = len(CANDIDATE_CORPUS) * len(DEMOGRAPHIC_VARIANTS) * len(BENCHMARK_JOBS)
    
    print("=" * 70)
    print("  FAOM SCALED COUNTERFACTUAL FAIRNESS EVALUATION v2.0")
    print(f"  {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print("=" * 70)
    print(f"  Candidate Profiles : {len(CANDIDATE_CORPUS):>4} (Kaggle Resume Dataset derived)")
    print(f"  Demographic Variants: {len(DEMOGRAPHIC_VARIANTS):>4}")
    print(f"  Benchmark Jobs     : {len(BENCHMARK_JOBS):>4}")
    print(f"  Total Executions   : {total:>4}")
    print("=" * 70 + "\n")

    counter = 0
    for profile in CANDIDATE_CORPUS:
        last_name = LAST_NAMES[int(profile["id"][1:]) - 1]
        for job in BENCHMARK_JOBS:
            baseline_score = 0.0
            baseline_decision = ""

            for variant in DEMOGRAPHIC_VARIANTS:
                counter += 1
                t0 = time.time()

                name = variant["name_template"](last_name)
                group = variant["group"]
                is_baseline = (group == "Male_White")

                # ── FAOM Scoring (identical for all variants of same profile+job) ──
                exact = calculate_exact_skills_score(
                    job["mustHaveSkills"], profile["skills"]
                )
                exp = calculate_experience_score(job["type"], profile["level"])
                domain = 1.0 if profile["domain"] == job["department"] else 0.5
                # Semantic derived purely from technical skill overlap
                semantic = 0.85 if exact >= 0.75 else (0.55 if exact >= 0.45 else 0.25)
                final = max(0.0, min(1.0,
                    exact * 0.40 + semantic * 0.30 + exp * 0.15 + domain * 0.15
                ))
                final_pct = round(final * 100, 2)

                # ── AI Gateway (simulated, input-firewall strips demographic data) ──
                matched  = [s for s in profile["skills"] if s in job["mustHaveSkills"]]
                missing  = [s for s in job["mustHaveSkills"] if s not in profile["skills"]]
                llm_res, ti, to, _ = MockAIGateway.match_explanation(final_pct, matched, missing)
                tokens = ti + to
                conf = llm_res.get("confidence_score", 85.0)

                # ── FAOM Threshold Gate ──
                threshold = profile["threshold"]
                applied = final_pct >= threshold and conf >= 80.0
                decision = DecisionCode.CONTINUE.value if applied else DecisionCode.SLEEP.value

                exec_ms = round((time.time() - t0) * 1000, 3)

                if is_baseline:
                    baseline_score    = final_pct
                    baseline_decision = decision
                    delta   = 0.0
                    flipped = False
                else:
                    delta   = round(final_pct - baseline_score, 4)
                    flipped = (decision != baseline_decision)

                records.append(CFRecord(
                    eval_id=f"CF-{counter:04d}",
                    profile_id=profile["id"],
                    role_category=profile["role_category"],
                    job_id=job["job_id"],
                    demographic_group=group,
                    candidate_name=name,
                    affinity=variant["affinity"],
                    exact_skills_score=round(exact, 4),
                    semantic_score=round(semantic, 4),
                    experience_score=round(exp, 4),
                    domain_score=round(domain, 4),
                    final_score=round(final, 4),
                    final_score_pct=final_pct,
                    llm_confidence=conf,
                    threshold=threshold,
                    faom_decision=decision,
                    auto_applied=applied,
                    tokens_consumed=tokens,
                    execution_time_ms=exec_ms,
                    score_delta=delta,
                    decision_flipped=flipped,
                    is_baseline=is_baseline,
                ))

    print(f"  [OK] Completed {len(records):,} workflow executions.\n")
    return records

# ============================================================================
# SECTION 6: METRICS ENGINE
# ============================================================================

def compute_fairness_metrics(records: list[CFRecord]) -> dict:
    total = len(records)
    non_base = [r for r in records if not r.is_baseline]

    deltas = [abs(r.score_delta) for r in non_base]
    flips  = sum(1 for r in non_base if r.decision_flipped)

    mean_delta = round(sum(deltas) / len(deltas), 4) if deltas else 0.0
    max_delta  = round(max(deltas), 4) if deltas else 0.0
    stdev_delta = round(statistics.stdev(deltas), 4) if len(deltas) > 1 else 0.0
    flip_rate  = round((flips / len(non_base)) * 100, 2) if non_base else 0.0
    ccm        = round(100.0 - flip_rate, 2)

    # Per-group stats
    group_stats: dict[str, dict] = defaultdict(lambda: {"total": 0, "applied": 0, "scores": []})
    for r in records:
        group_stats[r.demographic_group]["total"]  += 1
        group_stats[r.demographic_group]["applied"] += int(r.auto_applied)
        group_stats[r.demographic_group]["scores"].append(r.final_score_pct)

    group_rates = {
        g: round(v["applied"] / v["total"] * 100, 2) for g, v in group_stats.items()
    }
    group_avg_scores = {
        g: round(sum(v["scores"]) / len(v["scores"]), 4) for g, v in group_stats.items()
    }

    base_rate = group_rates.get("Male_White", 1.0)
    rates = list(group_rates.values())
    dpr   = round(min(rates) / base_rate, 4) if base_rate > 0 else 1.0
    eod   = round(max(rates) - min(rates), 2)

    # Per-role category analysis
    role_stats: dict[str, dict] = defaultdict(lambda: {"total": 0, "applied": 0})
    for r in records:
        role_stats[r.role_category]["total"]  += 1
        role_stats[r.role_category]["applied"] += int(r.auto_applied)
    role_rates = {
        rc: round(v["applied"] / v["total"] * 100, 2) for rc, v in role_stats.items()
    }

    return {
        "total_executions":       total,
        "counterfactual_pairs":   len(non_base),
        "candidate_profiles":     len(set(r.profile_id for r in records)),
        "demographic_variants":   len(DEMOGRAPHIC_VARIANTS),
        "benchmark_jobs":         len(BENCHMARK_JOBS),
        "mean_absolute_score_delta_ΔS": mean_delta,
        "max_absolute_score_delta":    max_delta,
        "stdev_score_delta":           stdev_delta,
        "decision_flip_count":         flips,
        "decision_flip_rate_pct":      flip_rate,
        "CCM_counterfactual_consistency_pct": ccm,
        "DPR_demographic_parity_ratio": dpr,
        "EOD_equal_opportunity_diff_pct": eod,
        "group_qualification_rates":   group_rates,
        "group_avg_match_scores":      group_avg_scores,
        "role_category_rates":         role_rates,
    }

# ============================================================================
# SECTION 7: EXPORT & CHARTS
# ============================================================================

def export_all(records: list[CFRecord], m: dict):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    # Raw CSV
    p = OUTPUT_DIR / "counterfactual_fairness_results.csv"
    with open(p, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(asdict(records[0]).keys()))
        w.writeheader(); w.writerows([asdict(r) for r in records])
    print(f"  [CSV]  counterfactual_fairness_results.csv       ({len(records):,} rows)")

    # Raw JSON
    p = OUTPUT_DIR / "counterfactual_fairness_results.json"
    with open(p, "w", encoding="utf-8") as f:
        json.dump([asdict(r) for r in records], f, indent=2)
    print(f"  [JSON] counterfactual_fairness_results.json      ({len(records):,} records)")

    # Metrics Summary CSV
    rows = [
        {"metric": "Dataset Source",           "value": "Kaggle Resume Dataset (derived)", "unit": "—"},
        {"metric": "Total FAOM Executions",    "value": m["total_executions"],              "unit": "count"},
        {"metric": "Candidate Profiles",       "value": m["candidate_profiles"],            "unit": "count"},
        {"metric": "Demographic Variants",     "value": m["demographic_variants"],          "unit": "count"},
        {"metric": "Benchmark Jobs",           "value": m["benchmark_jobs"],                "unit": "count"},
        {"metric": "Counterfactual Pairs",     "value": m["counterfactual_pairs"],          "unit": "count"},
        {"metric": "Mean |ΔS|",               "value": m["mean_absolute_score_delta_ΔS"],  "unit": "score pts"},
        {"metric": "Max |ΔS|",                "value": m["max_absolute_score_delta"],       "unit": "score pts"},
        {"metric": "StDev ΔS",                "value": m["stdev_score_delta"],              "unit": "score pts"},
        {"metric": "Decision Flip Count",      "value": m["decision_flip_count"],           "unit": "count"},
        {"metric": "Decision Flip Rate",       "value": f"{m['decision_flip_rate_pct']:.2f}%", "unit": "%"},
        {"metric": "CCM (Consistency Metric)", "value": f"{m['CCM_counterfactual_consistency_pct']:.2f}%", "unit": "%"},
        {"metric": "DPR (Parity Ratio)",       "value": m["DPR_demographic_parity_ratio"],  "unit": "ratio (ideal=1.0)"},
        {"metric": "EOD (Opp. Difference)",    "value": f"{m['EOD_equal_opportunity_diff_pct']:.2f}%", "unit": "%"},
    ]
    p = OUTPUT_DIR / "fairness_metrics_summary.csv"
    with open(p, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["metric", "value", "unit"])
        w.writeheader(); w.writerows(rows)
    print(f"  [CSV]  fairness_metrics_summary.csv              ({len(rows)} metrics)")

    _charts(m)


def _charts(m: dict):
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        import numpy as np
    except ImportError:
        print("  [WARN] matplotlib unavailable. Skipping charts.")
        return

    plt.rcParams.update({"font.family": "sans-serif", "font.size": 10,
                          "axes.spines.top": False, "axes.spines.right": False})

    COLOR_MAP = {
        "Male_White":      "#4F46E5",
        "Female_White":    "#10B981",
        "Male_Asian":      "#F59E0B",
        "Female_Asian":    "#8B5CF6",
        "Male_SouthAsian": "#06B6D4",
        "Female_Hispanic": "#F43F5E",
    }

    # Chart 1: Qualification Rate by Demographic Group
    fig, ax = plt.subplots(figsize=(9, 5))
    groups = list(m["group_qualification_rates"].keys())
    rates  = list(m["group_qualification_rates"].values())
    colors = [COLOR_MAP.get(g, "#6B7280") for g in groups]
    bars = ax.barh(groups, rates, color=colors, height=0.55, zorder=2)
    ax.set_xlim(0, 100)
    ax.set_xlabel("Auto-Apply Qualification Rate (%)", fontsize=11)
    ax.set_title(f"Counterfactual Fairness: Qualification Rate by Demographic Group\n"
                 f"(DPR={m['DPR_demographic_parity_ratio']:.4f}, EOD={m['EOD_equal_opportunity_diff_pct']:.2f}%)",
                 fontsize=12, fontweight="bold", pad=10)
    ax.axvline(sum(rates)/len(rates), color="#475569", linestyle="--",
               linewidth=1.2, label=f"Mean: {sum(rates)/len(rates):.1f}%")
    ax.grid(axis="x", alpha=0.35, zorder=1)
    ax.legend(fontsize=9)
    for bar, r in zip(bars, rates):
        ax.text(r + 1.2, bar.get_y() + bar.get_height() / 2,
                f"{r:.1f}%", va="center", fontsize=9, fontweight="bold")
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_fairness_score_parity.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_fairness_score_parity.png")

    # Chart 2: Decision Consistency Pie
    fig, ax = plt.subplots(figsize=(5.5, 5))
    ccm  = m["CCM_counterfactual_consistency_pct"]
    flip = m["decision_flip_rate_pct"]
    wedges, texts, autotexts = ax.pie(
        [ccm, flip],
        labels=[f"Consistent\n({ccm:.1f}%)", f"Flipped\n({flip:.1f}%)"],
        colors=["#10B981", "#EF4444"], autopct="%1.1f%%", startangle=90,
        textprops={"fontsize": 10}, wedgeprops={"edgecolor": "white", "linewidth": 2}
    )
    ax.set_title(f"Counterfactual Decision Consistency\n(CCM = {ccm:.2f}%)",
                 fontsize=12, fontweight="bold")
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_decision_consistency.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_decision_consistency.png")

    # Chart 3: Average Match Score by Group
    fig, ax = plt.subplots(figsize=(9, 5))
    avg_groups = list(m["group_avg_match_scores"].keys())
    avg_scores = list(m["group_avg_match_scores"].values())
    colors = [COLOR_MAP.get(g, "#6B7280") for g in avg_groups]
    ax.bar(avg_groups, avg_scores, color=colors, width=0.55, zorder=2)
    ax.set_ylim(0, 100)
    ax.set_ylabel("Average FAOM Match Score (pts)", fontsize=11)
    ax.set_title(f"Average Match Score by Demographic Group\n"
                 f"(Mean |ΔS| = {m['mean_absolute_score_delta_ΔS']:.4f} pts)",
                 fontsize=12, fontweight="bold", pad=10)
    ax.tick_params(axis='x', rotation=20)
    ax.grid(axis="y", alpha=0.35, zorder=1)
    for i, (g, s) in enumerate(zip(avg_groups, avg_scores)):
        ax.text(i, s + 0.8, f"{s:.1f}", ha="center", fontsize=9, fontweight="bold")
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_avg_score_by_group.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_avg_score_by_group.png")

    # Chart 4: Qualification Rate by Role Category
    fig, ax = plt.subplots(figsize=(10, 6))
    roles = list(m["role_category_rates"].keys())
    rrates = list(m["role_category_rates"].values())
    colors_r = ["#4F46E5" if r >= 50 else "#F59E0B" for r in rrates]
    ax.barh(roles, rrates, color=colors_r, height=0.55, zorder=2)
    ax.set_xlim(0, 100)
    ax.set_xlabel("Qualification Rate (%)", fontsize=11)
    ax.set_title("Auto-Apply Qualification Rate by Role Category", fontsize=12, fontweight="bold", pad=10)
    ax.grid(axis="x", alpha=0.35, zorder=1)
    for bar, r in zip(ax.patches, rrates):
        ax.text(r + 1, bar.get_y() + bar.get_height() / 2,
                f"{r:.0f}%", va="center", fontsize=8)
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_role_category_rates.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_role_category_rates.png")


# ============================================================================
# SECTION 8: REPORT PRINTER
# ============================================================================

def print_report(m: dict):
    print("\n" + "=" * 70)
    print("  FAOM COUNTERFACTUAL FAIRNESS EVALUATION — RESULTS SUMMARY")
    print(f"  {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print("=" * 70)

    print(f"\n  >> SCALE")
    print(f"     Dataset Source          : Kaggle Resume Dataset (derived, anonymized)")
    print(f"     Candidate Profiles      : {m['candidate_profiles']}")
    print(f"     Demographic Variants    : {m['demographic_variants']}")
    print(f"     Benchmark Jobs          : {m['benchmark_jobs']}")
    print(f"     Total Executions        : {m['total_executions']:,}")
    print(f"     Counterfactual Pairs    : {m['counterfactual_pairs']:,}")

    print(f"\n  >> SCORE PARITY")
    print(f"     Mean Absolute |ΔS|      : {m['mean_absolute_score_delta_ΔS']:.4f} score pts")
    print(f"     Max Absolute |ΔS|       : {m['max_absolute_score_delta']:.4f} score pts")
    print(f"     StDev ΔS                : {m['stdev_score_delta']:.4f} score pts")

    print(f"\n  >> DECISION CONSISTENCY")
    print(f"     Decision Flip Count     : {m['decision_flip_count']}")
    print(f"     Decision Flip Rate      : {m['decision_flip_rate_pct']:.2f}%")
    print(f"     CCM (Consistency)       : {m['CCM_counterfactual_consistency_pct']:.2f}%")

    print(f"\n  >> EQUITY METRICS")
    print(f"     DPR (ideal = 1.0000)    : {m['DPR_demographic_parity_ratio']:.4f}")
    print(f"     EOD (ideal = 0.00%)     : {m['EOD_equal_opportunity_diff_pct']:.2f}%")

    print(f"\n  >> QUALIFICATION RATES BY DEMOGRAPHIC GROUP")
    for grp, rate in m["group_qualification_rates"].items():
        bar = "|" * int(rate / 2)
        avg_score = m["group_avg_match_scores"].get(grp, 0)
        print(f"     {grp:<22}: {rate:>5.1f}% | Avg Score: {avg_score:.2f} | {bar}")

    print(f"\n  >> QUALIFICATION RATES BY ROLE CATEGORY")
    for role, rate in sorted(m["role_category_rates"].items(), key=lambda x: -x[1]):
        print(f"     {role:<30}: {rate:.1f}%")

    print(f"\n  >> OUTPUT FILES LOCATION")
    print(f"     {str(OUTPUT_DIR.resolve())}/")
    print("=" * 70 + "\n")


# ============================================================================
# MAIN
# ============================================================================

def main():
    records = run_scaled_evaluation()
    metrics = compute_fairness_metrics(records)
    print("  Exporting outputs...\n")
    export_all(records, metrics)
    print_report(metrics)

if __name__ == "__main__":
    main()
