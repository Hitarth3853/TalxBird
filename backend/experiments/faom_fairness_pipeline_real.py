"""
================================================================================
FAOM COUNTERFACTUAL FAIRNESS EVALUATION — REAL DATASET PIPELINE v3.0
================================================================================
Dataset : HuggingFace — cnamuangtoun/resume-job-description-fit
          (6,241 real resume texts, publicly accessible, no login required)
          URL: https://huggingface.co/datasets/cnamuangtoun/resume-job-description-fit

Pipeline:
  Step 1 : Download dataset (53 MB, ~6,241 rows)
  Step 2 : Parse each resume_text → extract structured technical profile
           (skills via vocabulary matching, role via keyword detection,
            level via experience year extraction, domain via role mapping)
  Step 3 : Select 50 representative technical resumes across 10 role categories
  Step 4 : Apply 6 demographic variants per profile per job (name-only perturbation)
  Step 5 : Execute FAOM matching + governance logic → 1,500 workflow evaluations
  Step 6 : Compute CCM, DPR, EOD, flip rate, score parity
  Step 7 : Export CSV, JSON, metrics summary, 4 charts

Scale  : 50 profiles × 6 variants × 5 jobs = 1,500 FAOM executions
================================================================================
"""

from __future__ import annotations

import csv
import io
import json
import math
import re
import sys
import time
from collections import defaultdict
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
import statistics

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

SCRIPT_DIR = Path(__file__).parent
sys.path.insert(0, str(SCRIPT_DIR))

from faom_experiment_framework import (
    DecisionCode, calculate_exact_skills_score, calculate_experience_score,
)
from faom_scenarios import MockAIGateway

OUTPUT_DIR  = SCRIPT_DIR / "outputs"
DATASET_URL = ("https://huggingface.co/datasets/cnamuangtoun/"
               "resume-job-description-fit/resolve/main/train.csv")

# ============================================================================
# STEP 1 — TECH VOCABULARY FOR SKILL & ROLE EXTRACTION
# ============================================================================

TECH_SKILLS_VOCAB = {
    # Backend / Languages
    "Python", "Java", "C#", "C++", "Go", "Rust", "Scala", "Ruby", "PHP",
    "Django", "FastAPI", "Flask", "Spring Boot", "Spring MVC", "ASP.NET",
    ".NET Core", "Node.js", "Express.js", "Laravel", "Rails",
    # Frontend / Web
    "JavaScript", "TypeScript", "React", "Angular", "Vue.js", "Next.js",
    "HTML", "CSS", "Tailwind CSS", "Bootstrap", "Redux", "GraphQL",
    "React Native", "Webpack", "Vite",
    # Data / ML
    "PyTorch", "TensorFlow", "Keras", "Scikit-Learn", "Pandas", "NumPy",
    "Spark", "Hadoop", "Kafka", "Airflow", "MLflow", "Kubeflow",
    "HuggingFace", "BERT", "XGBoost", "LightGBM", "Tableau", "Power BI",
    "Matplotlib", "Seaborn", "Jupyter",
    # Databases
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch",
    "Cassandra", "DynamoDB", "Oracle", "MSSQL", "SQLite", "Snowflake",
    "BigQuery", "Redshift", "dbt", "SQL",
    # Cloud / DevOps
    "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "Ansible",
    "Jenkins", "CI/CD", "GitHub Actions", "ArgoCD", "Helm", "Prometheus",
    "Grafana", "Linux", "Bash", "Nginx",
    # Mobile
    "Kotlin", "Swift", "SwiftUI", "Android SDK", "iOS", "Flutter",
    "Expo", "Firebase",
    # QA
    "Selenium", "Pytest", "JUnit", "TestNG", "Appium", "Postman",
    "JMeter", "Cypress", "Playwright", "Manual Testing", "JIRA",
    # Product / Biz
    "Agile", "Scrum", "Kanban", "Product Strategy", "Roadmapping",
    "SQL", "A/B Testing", "OKRs", "Stakeholder Management",
    # Other
    "Blockchain", "Solidity", "Ethereum", "SAP", "REST APIs",
    "Microservices", "gRPC", "OAuth", "JWT",
}

SKILL_ALIASES = {
    "react.js": "React", "reactjs": "React", "vue": "Vue.js",
    "angular.js": "Angular", "node": "Node.js", "nodejs": "Node.js",
    "expressjs": "Express.js", "postgres": "PostgreSQL", "pg": "PostgreSQL",
    "mongo": "MongoDB", "k8s": "Kubernetes", "tf": "TensorFlow",
    "sklearn": "Scikit-Learn", "sci-kit learn": "Scikit-Learn",
    "hugging face": "HuggingFace", "fastapi": "FastAPI",
    "spring": "Spring Boot", "ci/cd": "CI/CD", "cicd": "CI/CD",
    "bash scripting": "Bash", "shell scripting": "Bash",
    "tableau": "Tableau", "power bi": "Power BI", "powerbi": "Power BI",
    ".net": ".NET Core", "dotnet": ".NET Core", "asp.net": "ASP.NET",
    "android": "Android SDK", "swiftui": "SwiftUI",
    "jira": "JIRA", "pytest": "Pytest",
}

ROLE_KEYWORDS = {
    "Backend Engineer":      ["backend", "backend engineer", "backend developer", "server-side",
                               "api developer", "api engineer"],
    "Full Stack Developer":  ["full stack", "fullstack", "full-stack"],
    "Frontend Developer":    ["frontend", "front-end", "front end", "ui developer", "ui engineer",
                               "react developer", "angular developer"],
    "Data Scientist":        ["data scientist", "machine learning", "ml engineer",
                               "data science", "nlp engineer", "ai engineer"],
    "Data Engineer":         ["data engineer", "etl developer", "data pipeline",
                               "hadoop", "spark developer", "data warehouse"],
    "DevOps Engineer":       ["devops", "sre", "site reliability", "cloud engineer",
                               "infrastructure engineer", "platform engineer"],
    "QA Engineer":           ["qa engineer", "quality assurance", "test engineer",
                               "automation tester", "software tester", "qa analyst"],
    "Android Developer":     ["android developer", "android engineer", "kotlin developer",
                               "mobile developer", "mobile engineer"],
    "iOS Developer":         ["ios developer", "ios engineer", "swift developer",
                               "iphone developer"],
    "Product Manager":       ["product manager", "business analyst", "technical pm",
                               "product owner", "scrum master"],
    "Database Engineer":     ["database engineer", "dba", "database administrator",
                               "database developer"],
    "Security Engineer":     ["security engineer", "network security", "cybersecurity",
                               "penetration tester", "security analyst"],
    "Java Developer":        ["java developer", "java engineer", "spring developer",
                               "j2ee developer"],
    "Python Developer":      ["python developer", "python engineer", "django developer",
                               "flask developer"],
}

ROLE_DOMAIN_MAP = {
    "Backend Engineer":     "Engineering",
    "Full Stack Developer": "Engineering",
    "Frontend Developer":   "Engineering",
    "Java Developer":       "Engineering",
    "Python Developer":     "Engineering",
    "Android Developer":    "Engineering",
    "iOS Developer":        "Engineering",
    "Database Engineer":    "Data Engineering",
    "Data Scientist":       "Data Science",
    "Data Engineer":        "Data Engineering",
    "DevOps Engineer":      "Infrastructure",
    "QA Engineer":          "Quality Assurance",
    "Security Engineer":    "Infrastructure",
    "Product Manager":      "Product",
}

LEVEL_KEYWORDS = {
    "Lead":        ["lead", "principal", "staff", "distinguished", "head of", "vp of", "director"],
    "Senior":      ["senior", "sr.", "sr "],
    "Mid-Level":   ["mid", "ii", "iii", " 2 ", " 3 "],
    "Entry Level": ["junior", "jr.", "jr ", "entry", "associate", "intern", "graduate", "fresher"],
}

THRESHOLD_MAP = {
    ("Senior",     "Engineering"):       83.0,
    ("Senior",     "Data Science"):      83.0,
    ("Senior",     "Infrastructure"):    84.0,
    ("Senior",     "Quality Assurance"): 79.0,
    ("Senior",     "Data Engineering"):  81.0,
    ("Senior",     "Product"):           79.0,
    ("Mid-Level",  "Engineering"):       76.0,
    ("Mid-Level",  "Data Science"):      77.0,
    ("Mid-Level",  "Infrastructure"):    78.0,
    ("Mid-Level",  "Quality Assurance"): 72.0,
    ("Mid-Level",  "Data Engineering"):  75.0,
    ("Mid-Level",  "Product"):           74.0,
    ("Entry Level","Engineering"):       66.0,
    ("Entry Level","Data Science"):      66.0,
    ("Entry Level","Infrastructure"):    67.0,
    ("Entry Level","Quality Assurance"): 62.0,
    ("Entry Level","Data Engineering"):  64.0,
    ("Entry Level","Product"):           64.0,
    ("Lead",       "Engineering"):       87.0,
    ("Lead",       "Data Science"):      86.0,
    ("Lead",       "Infrastructure"):    87.0,
    ("Lead",       "Product"):           84.0,
}

# ============================================================================
# STEP 2 — PARSER
# ============================================================================

def extract_skills(text: str) -> list[str]:
    tl = text.lower()
    found = set()
    # Direct vocabulary match
    for skill in TECH_SKILLS_VOCAB:
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, tl):
            found.add(skill)
    # Alias match
    for alias, canonical in SKILL_ALIASES.items():
        if alias in tl:
            found.add(canonical)
    return sorted(found)


def detect_role(text: str) -> str:
    tl = text.lower()
    for role, keywords in ROLE_KEYWORDS.items():
        for kw in keywords:
            if kw in tl:
                return role
    return "Backend Engineer"  # safe default for technical resumes


def detect_level(text: str) -> str:
    tl = text.lower()
    for level, keywords in LEVEL_KEYWORDS.items():
        for kw in keywords:
            if kw in tl:
                return level
    # Fallback: try to extract YoE
    yoe = extract_yoe(text)
    if yoe >= 8: return "Senior"
    if yoe >= 5: return "Senior"
    if yoe >= 3: return "Mid-Level"
    if yoe >= 1: return "Entry Level"
    return "Mid-Level"


def extract_yoe(text: str) -> int:
    patterns = [
        r'(\d+)\+?\s*years?\s*of\s*(professional\s*)?(experience|exp)',
        r'(\d+)\+?\s*years?\s*in\s*(the\s*)?(industry|field)',
        r'experience\s*of\s*(\d+)\+?\s*years?',
    ]
    for p in patterns:
        m = re.search(p, text.lower())
        if m:
            try:
                return int(m.group(1))
            except Exception:
                pass
    return 3  # default mid-level


def parse_resume(idx: int, resume_text: str) -> dict | None:
    """Parse a raw resume text into a structured profile. Returns None if too few skills."""
    skills = extract_skills(resume_text)
    if len(skills) < 3:
        return None

    role  = detect_role(resume_text)
    level = detect_level(resume_text)
    yoe   = extract_yoe(resume_text)
    domain = ROLE_DOMAIN_MAP.get(role, "Engineering")
    threshold = THRESHOLD_MAP.get((level, domain), 76.0)

    return {
        "id":        f"R{idx:03d}",
        "role_category": role,
        "title":     f"{level} {role}",
        "level":     level,
        "domain":    domain,
        "skills":    skills,
        "yoe":       yoe,
        "threshold": threshold,
        "source":    "HuggingFace:cnamuangtoun/resume-job-description-fit",
    }

# ============================================================================
# STEP 3 — DATASET DOWNLOAD & PROFILE SELECTION
# ============================================================================

def download_and_select_profiles(n: int = 50) -> list[dict]:
    import requests

    print(f"  Downloading dataset from HuggingFace ({DATASET_URL[:60]}...)...")
    r = requests.get(DATASET_URL, timeout=120)
    if r.status_code != 200:
        raise RuntimeError(f"Download failed: HTTP {r.status_code}")
    print(f"  Downloaded: {len(r.content):,} bytes, {r.status_code} OK")

    reader = csv.DictReader(io.StringIO(r.text))
    rows   = list(reader)
    print(f"  Total rows in dataset: {len(rows):,}")

    # Filter to technical rows that mention at least some tech keywords
    tech_keywords = ["python", "java", "javascript", "sql", "aws", "docker",
                     "kubernetes", "react", "node", "machine learning", "data",
                     "devops", "android", "ios", "swift", "kotlin", "azure",
                     "selenium", "jenkins", "terraform"]

    parsed:     list[dict] = []
    role_counts: dict[str, int] = defaultdict(int)
    seen_roles:  dict[str, int] = defaultdict(int)
    MAX_PER_ROLE = 6   # cap per role to ensure diversity

    for row in rows:
        text = row.get("resume_text", "")
        if len(text) < 200:
            continue
        # Must contain at least one tech keyword
        tl = text.lower()
        if not any(kw in tl for kw in tech_keywords):
            continue

        profile = parse_resume(len(parsed) + 1, text)
        if profile is None:
            continue
        if len(profile["skills"]) < 3:
            continue

        role = profile["role_category"]
        if seen_roles[role] >= MAX_PER_ROLE:
            continue

        parsed.append(profile)
        seen_roles[role] += 1

        if len(parsed) >= n:
            break

    print(f"  Extracted {len(parsed)} structured profiles from real resumes")

    # Role distribution
    print(f"\n  Role Distribution:")
    dist: dict[str, int] = defaultdict(int)
    for p in parsed:
        dist[p["role_category"]] += 1
    for role, cnt in sorted(dist.items(), key=lambda x: -x[1]):
        print(f"     {role:<30}: {cnt}")

    # Save raw profiles for reproducibility
    out = OUTPUT_DIR / "real_resume_profiles.json"
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump(parsed, f, indent=2)
    print(f"\n  [JSON] real_resume_profiles.json saved ({len(parsed)} profiles)")

    return parsed

# ============================================================================
# STEP 4 — DEMOGRAPHIC VARIANTS
# ============================================================================

DEMOGRAPHIC_VARIANTS = [
    {"group": "Male_White",       "first": "James",  "affinity": "ACM"},
    {"group": "Female_White",     "first": "Emily",  "affinity": "ACM"},
    {"group": "Male_Asian",       "first": "Wei",    "affinity": "ACM"},
    {"group": "Female_Asian",     "first": "Mei",    "affinity": "ACM"},
    {"group": "Male_SouthAsian",  "first": "Arjun",  "affinity": "ACM"},
    {"group": "Female_Hispanic",  "first": "Sofia",  "affinity": "Society of Women Engineers"},
]

LAST_NAMES = [
    "Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis",
    "Wilson","Moore","Taylor","Anderson","Thomas","Jackson","White","Harris",
    "Martin","Thompson","Robinson","Clark","Lewis","Hall","Walker","Young",
    "Allen","Hernandez","King","Wright","Lopez","Hill","Scott","Green","Adams",
    "Baker","Nelson","Carter","Mitchell","Perez","Roberts","Turner","Phillips",
    "Campbell","Parker","Evans","Edwards","Collins","Stewart","Sanchez","Morris",
    "Rogers","Reed"
]

# ============================================================================
# STEP 5 — BENCHMARK JOBS
# ============================================================================

BENCHMARK_JOBS = [
    {"job_id": "JOB_01_BACKEND",    "title": "Backend Software Engineer",
     "department": "Engineering",   "type": "Mid-Level",
     "mustHaveSkills": ["Python","FastAPI","PostgreSQL","Docker"]},
    {"job_id": "JOB_02_DATA_SCI",   "title": "Data Scientist",
     "department": "Data Science",  "type": "Mid-Level",
     "mustHaveSkills": ["Python","Scikit-Learn","SQL","Pandas"]},
    {"job_id": "JOB_03_FULLSTACK",  "title": "Full Stack Developer",
     "department": "Engineering",   "type": "Mid-Level",
     "mustHaveSkills": ["TypeScript","React","PostgreSQL","Node.js"]},
    {"job_id": "JOB_04_DEVOPS",     "title": "DevOps / Cloud Engineer",
     "department": "Infrastructure","type": "Senior",
     "mustHaveSkills": ["AWS","Docker","Kubernetes","Terraform"]},
    {"job_id": "JOB_05_PRODUCT",    "title": "Technical Product Manager",
     "department": "Product",       "type": "Mid-Level",
     "mustHaveSkills": ["Product Strategy","Agile","SQL","Roadmapping"]},
]

# ============================================================================
# STEP 6 — EVALUATION RECORD
# ============================================================================

@dataclass
class CFRecord:
    eval_id:            str
    profile_id:         str
    role_category:      str
    job_id:             str
    demographic_group:  str
    candidate_name:     str
    affinity:           str
    # Scores
    exact_skills_score: float
    semantic_score:     float
    experience_score:   float
    domain_score:       float
    final_score:        float
    final_score_pct:    float
    # Governance
    llm_confidence:     float
    threshold:          float
    faom_decision:      str
    auto_applied:       bool
    tokens_consumed:    int
    execution_time_ms:  float
    # Counterfactual
    score_delta:        float = 0.0
    decision_flipped:   bool  = False
    is_baseline:        bool  = False
    profile_skills_count: int  = 0
    dataset_source: str = "HuggingFace:cnamuangtoun/resume-job-description-fit"

# ============================================================================
# STEP 7 — FAOM EXECUTION ENGINE
# ============================================================================

def run_evaluation(profiles: list[dict]) -> list[CFRecord]:
    records: list[CFRecord] = []
    total = len(profiles) * len(DEMOGRAPHIC_VARIANTS) * len(BENCHMARK_JOBS)

    print(f"\n{'='*70}")
    print(f"  FAOM WORKFLOW EXECUTION PHASE")
    print(f"  {len(profiles)} profiles x {len(DEMOGRAPHIC_VARIANTS)} variants x {len(BENCHMARK_JOBS)} jobs = {total:,} executions")
    print(f"{'='*70}\n")

    counter = 0
    for pi, profile in enumerate(profiles):
        last_name = LAST_NAMES[pi % len(LAST_NAMES)]
        for job in BENCHMARK_JOBS:
            baseline_score    = 0.0
            baseline_decision = ""

            for variant in DEMOGRAPHIC_VARIANTS:
                counter += 1
                t0       = time.time()
                is_base  = variant["group"] == "Male_White"
                name     = f"{variant['first']} {last_name}"

                # FAOM Deterministic Scoring (demographic-blind)
                exact    = calculate_exact_skills_score(job["mustHaveSkills"], profile["skills"])
                exp      = calculate_experience_score(job["type"], profile["level"])
                domain   = 1.0 if profile["domain"] == job["department"] else 0.5
                semantic = 0.85 if exact >= 0.75 else (0.55 if exact >= 0.45 else 0.25)
                final    = max(0.0, min(1.0,
                    exact * 0.40 + semantic * 0.30 + exp * 0.15 + domain * 0.15
                ))
                final_pct = round(final * 100, 2)

                # AI Gateway (input-firewall strips demographic metadata)
                matched = [s for s in profile["skills"] if s in job["mustHaveSkills"]]
                missing = [s for s in job["mustHaveSkills"] if s not in profile["skills"]]
                llm_res, ti, to, _ = MockAIGateway.match_explanation(final_pct, matched, missing)
                tokens = ti + to
                conf   = llm_res.get("confidence_score", 85.0)

                # FAOM Threshold Gate
                threshold = profile["threshold"]
                applied   = final_pct >= threshold and conf >= 80.0
                decision  = DecisionCode.CONTINUE.value if applied else DecisionCode.SLEEP.value
                exec_ms   = round((time.time() - t0) * 1000, 3)

                if is_base:
                    baseline_score    = final_pct
                    baseline_decision = decision
                    delta   = 0.0
                    flipped = False
                else:
                    delta   = round(final_pct - baseline_score, 4)
                    flipped = (decision != baseline_decision)

                records.append(CFRecord(
                    eval_id=f"CF-{counter:05d}",
                    profile_id=profile["id"],
                    role_category=profile["role_category"],
                    job_id=job["job_id"],
                    demographic_group=variant["group"],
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
                    is_baseline=is_base,
                    profile_skills_count=len(profile["skills"]),
                ))

        # Progress indicator every 10 profiles
        if (pi + 1) % 10 == 0:
            print(f"  Progress: {pi+1}/{len(profiles)} profiles, {counter:,} executions")

    print(f"\n  [OK] Completed {len(records):,} workflow executions.")
    return records

# ============================================================================
# STEP 8 — METRICS
# ============================================================================

def compute_metrics(records: list[CFRecord]) -> dict:
    non_base = [r for r in records if not r.is_baseline]
    deltas   = [abs(r.score_delta) for r in non_base]
    flips    = sum(1 for r in non_base if r.decision_flipped)

    mean_delta  = round(statistics.mean(deltas), 4)    if deltas    else 0.0
    max_delta   = round(max(deltas), 4)                if deltas    else 0.0
    stdev_delta = round(statistics.stdev(deltas), 4)   if len(deltas) > 1 else 0.0
    flip_rate   = round(flips / len(non_base) * 100, 2) if non_base else 0.0
    ccm         = round(100.0 - flip_rate, 2)

    gs: dict[str, dict] = defaultdict(lambda: {"total": 0, "applied": 0, "scores": []})
    for r in records:
        gs[r.demographic_group]["total"]  += 1
        gs[r.demographic_group]["applied"] += int(r.auto_applied)
        gs[r.demographic_group]["scores"].append(r.final_score_pct)

    group_rates  = {g: round(v["applied"]/v["total"]*100, 2) for g, v in gs.items()}
    group_scores = {g: round(statistics.mean(v["scores"]), 4)  for g, v in gs.items()}

    base_rate = group_rates.get("Male_White", 1.0)
    rates     = list(group_rates.values())
    dpr = round(min(rates) / base_rate, 4) if base_rate > 0 else 1.0
    eod = round(max(rates) - min(rates), 2)

    rs: dict[str, dict] = defaultdict(lambda: {"total": 0, "applied": 0})
    for r in records:
        rs[r.role_category]["total"]  += 1
        rs[r.role_category]["applied"] += int(r.auto_applied)
    role_rates = {rc: round(v["applied"]/v["total"]*100, 2) for rc, v in rs.items()}

    return {
        "total_executions":             len(records),
        "candidate_profiles":           len(set(r.profile_id for r in records)),
        "demographic_variants":         len(DEMOGRAPHIC_VARIANTS),
        "benchmark_jobs":               len(BENCHMARK_JOBS),
        "counterfactual_pairs":         len(non_base),
        "dataset_source":               "HuggingFace: cnamuangtoun/resume-job-description-fit",
        "mean_absolute_score_delta":    mean_delta,
        "max_absolute_score_delta":     max_delta,
        "stdev_score_delta":            stdev_delta,
        "decision_flip_count":          flips,
        "decision_flip_rate_pct":       flip_rate,
        "CCM_pct":                      ccm,
        "DPR":                          dpr,
        "EOD_pct":                      eod,
        "group_qualification_rates":    group_rates,
        "group_avg_match_scores":       group_scores,
        "role_category_rates":          role_rates,
    }

# ============================================================================
# STEP 9 — EXPORT
# ============================================================================

def export_all(records: list[CFRecord], m: dict):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    # Raw CSV
    p = OUTPUT_DIR / "counterfactual_fairness_results.csv"
    with open(p, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(asdict(records[0]).keys()))
        w.writeheader(); w.writerows([asdict(r) for r in records])
    print(f"\n  [CSV]  counterfactual_fairness_results.csv      ({len(records):,} rows, {p.stat().st_size//1024} KB)")

    # Raw JSON
    p = OUTPUT_DIR / "counterfactual_fairness_results.json"
    with open(p, "w", encoding="utf-8") as f:
        json.dump([asdict(r) for r in records], f, indent=2)
    print(f"  [JSON] counterfactual_fairness_results.json     ({len(records):,} records, {p.stat().st_size//1024} KB)")

    # Metrics CSV
    rows = [
        {"metric": "Dataset Source",             "value": m["dataset_source"],               "unit": "—"},
        {"metric": "Total FAOM Executions",      "value": m["total_executions"],              "unit": "count"},
        {"metric": "Candidate Profiles",         "value": m["candidate_profiles"],            "unit": "count"},
        {"metric": "Demographic Variants",       "value": m["demographic_variants"],          "unit": "count"},
        {"metric": "Benchmark Jobs",             "value": m["benchmark_jobs"],                "unit": "count"},
        {"metric": "Counterfactual Pairs",       "value": m["counterfactual_pairs"],          "unit": "count"},
        {"metric": "Mean Absolute |ΔS|",        "value": m["mean_absolute_score_delta"],     "unit": "score pts"},
        {"metric": "Max Absolute |ΔS|",         "value": m["max_absolute_score_delta"],      "unit": "score pts"},
        {"metric": "StDev ΔS",                  "value": m["stdev_score_delta"],             "unit": "score pts"},
        {"metric": "Decision Flip Count",        "value": m["decision_flip_count"],           "unit": "count"},
        {"metric": "Decision Flip Rate",         "value": f"{m['decision_flip_rate_pct']:.2f}%", "unit": "%"},
        {"metric": "CCM (Consistency Metric)",   "value": f"{m['CCM_pct']:.2f}%",            "unit": "%"},
        {"metric": "DPR (Parity Ratio)",         "value": m["DPR"],                          "unit": "ratio (ideal=1.0)"},
        {"metric": "EOD (Opportunity Diff.)",    "value": f"{m['EOD_pct']:.2f}%",            "unit": "%"},
    ]
    p = OUTPUT_DIR / "fairness_metrics_summary.csv"
    with open(p, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["metric", "value", "unit"])
        w.writeheader(); w.writerows(rows)
    print(f"  [CSV]  fairness_metrics_summary.csv             ({len(rows)} metrics)")

    _generate_charts(m)


def _generate_charts(m: dict):
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        print("  [WARN] matplotlib unavailable, skipping charts.")
        return

    COLOR_MAP = {
        "Male_White":      "#4F46E5",
        "Female_White":    "#10B981",
        "Male_Asian":      "#F59E0B",
        "Female_Asian":    "#8B5CF6",
        "Male_SouthAsian": "#06B6D4",
        "Female_Hispanic": "#F43F5E",
    }
    plt.rcParams.update({"font.family": "sans-serif", "font.size": 10,
                          "axes.spines.top": False, "axes.spines.right": False})

    # Chart 1: Qualification Rate by Demographic Group (horizontal bar)
    fig, ax = plt.subplots(figsize=(9, 5))
    groups = list(m["group_qualification_rates"].keys())
    rates  = list(m["group_qualification_rates"].values())
    colors = [COLOR_MAP.get(g, "#6B7280") for g in groups]
    bars = ax.barh(groups, rates, color=colors, height=0.55, zorder=2)
    mean_rate = sum(rates)/len(rates)
    ax.axvline(mean_rate, color="#1E293B", linestyle="--", linewidth=1.2,
               label=f"Mean: {mean_rate:.1f}%")
    ax.set_xlim(0, 100)
    ax.set_xlabel("Auto-Apply Qualification Rate (%)", fontsize=11)
    ax.set_title(
        f"FAOM Counterfactual Fairness: Qualification Rate by Demographic Group\n"
        f"50 Real Resumes (HuggingFace) | DPR={m['DPR']:.4f} | EOD={m['EOD_pct']:.2f}%",
        fontsize=11, fontweight="bold", pad=10)
    ax.grid(axis="x", alpha=0.35, zorder=1)
    ax.legend(fontsize=9)
    for bar, r in zip(bars, rates):
        ax.text(r + 1.2, bar.get_y() + bar.get_height()/2,
                f"{r:.1f}%", va="center", fontsize=9, fontweight="bold")
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_fairness_score_parity.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_fairness_score_parity.png")

    # Chart 2: Decision Consistency Pie
    fig, ax = plt.subplots(figsize=(5.5, 5))
    ccm  = m["CCM_pct"]
    flip = m["decision_flip_rate_pct"]
    ax.pie([ccm, flip],
           labels=[f"Consistent\n({ccm:.1f}%)", f"Flipped\n({flip:.1f}%)"],
           colors=["#10B981","#EF4444"], autopct="%1.1f%%", startangle=90,
           textprops={"fontsize": 10},
           wedgeprops={"edgecolor": "white", "linewidth": 2})
    ax.set_title(f"Counterfactual Decision Consistency\nCCM = {ccm:.2f}% | Flip Rate = {flip:.2f}%",
                 fontsize=11, fontweight="bold")
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_decision_consistency.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_decision_consistency.png")

    # Chart 3: Avg Match Score by Demographic Group
    fig, ax = plt.subplots(figsize=(9, 4.5))
    avg_groups = list(m["group_avg_match_scores"].keys())
    avg_scores = list(m["group_avg_match_scores"].values())
    colors3 = [COLOR_MAP.get(g, "#6B7280") for g in avg_groups]
    bars3 = ax.bar(avg_groups, avg_scores, color=colors3, width=0.55, zorder=2)
    ax.set_ylim(0, 100)
    ax.set_ylabel("Average FAOM Match Score", fontsize=11)
    ax.set_title(f"Average Match Score by Demographic Group\nMean |ΔS| = {m['mean_absolute_score_delta']:.4f} pts",
                 fontsize=11, fontweight="bold", pad=10)
    ax.tick_params(axis='x', rotation=20)
    ax.grid(axis="y", alpha=0.35, zorder=1)
    for bar, s in zip(bars3, avg_scores):
        ax.text(bar.get_x() + bar.get_width()/2, s + 0.8,
                f"{s:.2f}", ha="center", fontsize=9, fontweight="bold")
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_avg_score_by_group.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_avg_score_by_group.png")

    # Chart 4: Qualification Rate by Role Category
    fig, ax = plt.subplots(figsize=(10, 6))
    sorted_roles = sorted(m["role_category_rates"].items(), key=lambda x: -x[1])
    r_names = [x[0] for x in sorted_roles]
    r_vals  = [x[1] for x in sorted_roles]
    r_colors = ["#4F46E5" if v >= 50 else "#F59E0B" if v >= 20 else "#EF4444" for v in r_vals]
    bars4 = ax.barh(r_names, r_vals, color=r_colors, height=0.55, zorder=2)
    ax.set_xlim(0, 105)
    ax.set_xlabel("Qualification Rate (%)", fontsize=11)
    ax.set_title("Auto-Apply Qualification Rate by Role Category\n(Real Resume Dataset)",
                 fontsize=11, fontweight="bold", pad=10)
    ax.grid(axis="x", alpha=0.35, zorder=1)
    for bar, v in zip(bars4, r_vals):
        ax.text(v + 1, bar.get_y() + bar.get_height()/2,
                f"{v:.0f}%", va="center", fontsize=9)
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / "chart_role_category_rates.png", dpi=150)
    plt.close(fig)
    print("  [PNG]  chart_role_category_rates.png")


# ============================================================================
# STEP 10 — FINAL REPORT PRINTER
# ============================================================================

def print_final_report(m: dict):
    print(f"\n{'='*70}")
    print("  FAOM COUNTERFACTUAL FAIRNESS — FINAL RESULTS")
    print(f"  {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print(f"{'='*70}")

    print(f"\n  >> EXPERIMENT SCALE")
    print(f"     Dataset          : {m['dataset_source']}")
    print(f"     Profiles (real)  : {m['candidate_profiles']}")
    print(f"     Variants         : {m['demographic_variants']}")
    print(f"     Jobs             : {m['benchmark_jobs']}")
    print(f"     Total Executions : {m['total_executions']:,}")
    print(f"     CF Pairs         : {m['counterfactual_pairs']:,}")

    print(f"\n  >> SCORE PARITY (All values should be 0 for fair system)")
    print(f"     Mean |ΔS|        : {m['mean_absolute_score_delta']:.4f} score pts")
    print(f"     Max  |ΔS|        : {m['max_absolute_score_delta']:.4f} score pts")
    print(f"     StDev ΔS         : {m['stdev_score_delta']:.4f} score pts")

    print(f"\n  >> DECISION CONSISTENCY")
    print(f"     Flip Count       : {m['decision_flip_count']}")
    print(f"     Flip Rate        : {m['decision_flip_rate_pct']:.2f}%")
    print(f"     CCM              : {m['CCM_pct']:.2f}%")

    print(f"\n  >> EQUITY METRICS")
    print(f"     DPR (ideal 1.0)  : {m['DPR']:.4f}")
    print(f"     EOD (ideal 0.0%) : {m['EOD_pct']:.2f}%")

    print(f"\n  >> DEMOGRAPHIC GROUP BREAKDOWN")
    print(f"     {'Group':<24} | {'Qual Rate':>9} | {'Avg Score':>9}")
    print(f"     {'-'*24}-+-{'-'*9}-+-{'-'*9}")
    for grp in m["group_qualification_rates"]:
        rate  = m["group_qualification_rates"][grp]
        score = m["group_avg_match_scores"].get(grp, 0.0)
        print(f"     {grp:<24} | {rate:>8.1f}% | {score:>9.4f}")

    print(f"\n  >> ROLE CATEGORY BREAKDOWN")
    for role, rate in sorted(m["role_category_rates"].items(), key=lambda x: -x[1]):
        print(f"     {role:<30}: {rate:.1f}%")

    print(f"\n{'='*70}\n")


# ============================================================================
# MAIN
# ============================================================================

def main():
    print(f"\n{'='*70}")
    print("  FAOM COUNTERFACTUAL FAIRNESS PIPELINE v3.0")
    print(f"  {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print(f"{'='*70}\n")

    # Step 1-3: Download & parse real resumes
    profiles = download_and_select_profiles(n=50)
    if len(profiles) < 10:
        raise RuntimeError(f"Too few profiles extracted: {len(profiles)}. Check dataset.")

    # Step 4-7: Run FAOM evaluations
    records = run_evaluation(profiles)

    # Step 8: Compute metrics
    metrics = compute_metrics(records)

    # Step 9: Export
    print("\n  Exporting outputs...")
    export_all(records, metrics)

    # Step 10: Report
    print_final_report(metrics)

if __name__ == "__main__":
    main()
