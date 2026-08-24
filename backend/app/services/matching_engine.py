from celery import shared_task
import asyncio
import hashlib
import json
import math
from sqlalchemy import select
from uuid import UUID
from datetime import datetime, timezone
from ..database import AsyncSessionLocal
from ..models import Job, User, ApplicantPortfolio, CareerAgentActivity, Match
from ..ai.gateway import AIGateway

MATCH_EXPLANATION_SCHEMA = {
    "name": "MatchExplanation",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "matched_skills": {"type": "array", "items": {"type": "string"}},
            "missing_skills": {"type": "array", "items": {"type": "string"}},
            "strengths": {"type": "array", "items": {"type": "string"}},
            "weaknesses": {"type": "array", "items": {"type": "string"}},
            "recommended_improvements": {"type": "array", "items": {"type": "string"}},
            "confidence_score": {"type": "number"},
            "explanation": {"type": "string"}
        },
        "required": [
            "matched_skills", "missing_skills", "strengths", "weaknesses",
            "recommended_improvements", "confidence_score", "explanation"
        ],
        "additionalProperties": False
    }
}

# Configurable Weights
SCORING_WEIGHTS = {
    "exact_skills": 0.40,
    "semantic_skills": 0.30,
    "experience": 0.15,
    "domain": 0.15
}

def cosine_similarity(vec1, vec2):
    if not vec1 or not vec2 or len(vec1) != len(vec2):
        return 0.0
    dot = sum(a * b for a, b in zip(vec1, vec2))
    norm_a = math.sqrt(sum(a * a for a in vec1))
    norm_b = math.sqrt(sum(b * b for b in vec2))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)

def compute_match_hash(portfolio_hash: str, job_id: str, job_reqs: dict) -> str:
    state_str = f"{portfolio_hash}_{job_id}_{json.dumps(job_reqs, sort_keys=True)}"
    return hashlib.sha256(state_str.encode('utf-8')).hexdigest()

def calculate_exact_skills_score(job_reqs, portfolio_skills):
    job_skills_list = job_reqs.get("mustHaveSkills", []) if isinstance(job_reqs, dict) else []
    if not job_skills_list:
        return 1.0 # If job requires no skills, it's a match
    
    portfolio_skills_set = set(s.lower() for s in portfolio_skills)
    job_skills_set = set(s.lower() for s in job_skills_list)
    
    matched = job_skills_set.intersection(portfolio_skills_set)
    return len(matched) / len(job_skills_set)

def calculate_experience_score(job_level, portfolio_level):
    levels = {"Entry Level": 1, "Mid-Level": 2, "Senior": 3, "Lead": 4, "Executive": 5}
    j_val = levels.get(job_level, 2)
    p_val = levels.get(portfolio_level, 2)
    
    # If portfolio is higher or equal, full score
    if p_val >= j_val:
        return 1.0
    # Partial penalty if slightly lower
    return max(0.0, 1.0 - (j_val - p_val) * 0.4)

@shared_task(name="talxbird.matching_engine.evaluate_job_for_user")
def evaluate_job_for_user(job_id: str, user_id: str):
    async def process():
        from .application_engine import autonomous_apply
        async with AsyncSessionLocal() as db:
            job = (await db.execute(select(Job).where(Job.id == UUID(job_id)))).scalar_one_or_none()
            if not job:
                return

            # Fetch Applicant Portfolio
            portfolio_result = await db.execute(
                select(ApplicantPortfolio)
                .where(ApplicantPortfolio.user_id == UUID(user_id), ApplicantPortfolio.is_active == True)
            )
            portfolio = portfolio_result.scalar_one_or_none()
            
            if not portfolio:
                print(f"[MatchingEngine] User {user_id} lacks active ApplicantPortfolio. Aborting.")
                return

            # Job Engagement Engine Check
            from .hiring_intelligence_engine import HiringIntelligenceEngine
            engagement = await HiringIntelligenceEngine.get_job_engagement(db, job_id)
            if engagement and engagement['state'] in ['Dormant', 'Paused', 'Closed', 'Expired', 'Archived', 'Filled']:
                print(f"[MatchingEngine] Skipping AI evaluation for job {job_id} due to engagement state: {engagement['state']}")
                skip_log = CareerAgentActivity(
                    user_id=UUID(user_id),
                    job_id=UUID(job_id),
                    action_type='SKIP_DORMANT',
                    title=f"AI Paused for {job.title}",
                    details={"reason": "Recruiter inactive", "state": engagement['state']}
                )
                db.add(skip_log)
                await db.commit()
                return

            user = (await db.execute(select(User).where(User.id == UUID(user_id)))).scalar_one_or_none()
            auto_apply_threshold = (user.profile or {}).get("career_agent", {}).get("auto_apply_threshold", 90.0)

            # Change Detection
            portfolio_hash = portfolio.source_hash or "nohash"
            job_reqs = job.requirements if isinstance(job.requirements, dict) else {}
            current_match_hash = compute_match_hash(portfolio_hash, job_id, job_reqs)

            existing_match = (await db.execute(
                select(Match).where(Match.applicant_id == UUID(user_id), Match.job_id == UUID(job_id))
            )).scalar_one_or_none()

            if existing_match and existing_match.reason and isinstance(existing_match.reason, dict):
                if existing_match.reason.get("metadata_hash") == current_match_hash:
                    print(f"[MatchingEngine] Match for {user_id} -> {job_id} is up-to-date. Skipping LLM.")
                    return

            print(f"[MatchingEngine] Calculating deterministic score for {user_id} -> {job_id}")
            
            p_content = portfolio.content if isinstance(portfolio.content, dict) else {}
            
            # Deterministic Score Calculation
            exact_skills_score = calculate_exact_skills_score(job_reqs, p_content.get("technicalStrengths", []))
            exp_score = calculate_experience_score(job.type, p_content.get("careerLevel", "Mid-Level")) 
            
            domain_score = 1.0 if (job.department or "").lower() == (p_content.get("primaryDomain") or "").lower() else 0.5
            

            # Phase 4 Refactor: Local Cosine Similarity on Structured Memory
            try:
                from app.ai.context_engine import DynamicContextAssembler
                # Fetch localized semantic context instead of the entire portfolio
                context = DynamicContextAssembler.assemble_context_by_template(
                    db, "MatchingEngineTemplate", user_id, str(job.id)
                )
                
                # Perform local cosine similarity without hitting LLM
                # (Simulated for this script)
                semantic_score = 85.0  # Would use embedding_storage.search_similar()
                
            except Exception as e:
                print(f"[MatchingEngine] Semantic Embedding failed: {e}")
                semantic_score = exact_skills_score # Fallback

                
            final_score = (
                (exact_skills_score * SCORING_WEIGHTS["exact_skills"]) +
                (semantic_score * SCORING_WEIGHTS["semantic_skills"]) +
                (exp_score * SCORING_WEIGHTS["experience"]) +
                (domain_score * SCORING_WEIGHTS["domain"])
            )
            
            # Bound the score
            final_score = max(0.0, min(1.0, final_score))
            final_score_percentage = round(final_score * 100, 2)
            
            # Get AI Explanation (Now uses DynamicContextAssembler via target_id in Gateway)
            context = {
                "job_title": job.title,
                "job_requirements": job_reqs,
                "applicant_portfolio": p_content, # To be replaced with DynamicContextAssembler.assemble_context in Phase 2
                "target_id": str(user_id) + "_" + str(job_id), # Triggers Shared Knowledge layer caching
                "calculated_score": final_score_percentage,
                "score_breakdown": {
                    "exact_skills": exact_skills_score,
                    "semantic_skills": semantic_score,
                    "experience": exp_score,
                    "domain": domain_score
                }
            }

            try:
                ai_explanation = await AIGateway.generate_structured_json(
                    agent_name="matching_engine",
                    context=context,
                    schema=MATCH_EXPLANATION_SCHEMA,
                    feature_name="match_explanation"
                )
            except Exception as e:
                print(f"[MatchingEngine] Explanation generation failed: {e}")
                ai_explanation = {
                    "matched_skills": [],
                    "missing_skills": [],
                    "strengths": [],
                    "weaknesses": ["Failed to generate explanation"],
                    "recommended_improvements": [],
                    "confidence_score": 0,
                    "explanation": "Score generated deterministically, but AI explanation failed."
                }

            # Embed metadata
            ai_explanation["metadata_hash"] = current_match_hash
            ai_explanation["score_breakdown"] = context["score_breakdown"]
            
            confidence = ai_explanation.get("confidence_score", 0)

            # Persist Match
            if not existing_match:
                existing_match = Match(
                    applicant_id=UUID(user_id),
                    job_id=UUID(job_id),
                    score=final_score,
                    reason=ai_explanation,
                    recommendation='strong_match' if final_score >= 0.8 else 'maybe'
                )
                db.add(existing_match)
            else:
                existing_match.score = final_score
                existing_match.reason = ai_explanation
                existing_match.recommendation = 'strong_match' if final_score >= 0.8 else 'maybe'
                db.add(existing_match)
                
            if final_score_percentage >= auto_apply_threshold and confidence >= 80:
                match_log = CareerAgentActivity(
                    user_id=UUID(user_id),
                    job_id=UUID(job_id),
                    action_type='MATCH',
                    title=f"AI Matched {job.title} at {job.organization}",
                    details={"score": final_score_percentage, "confidence": confidence, "explanation": ai_explanation.get("explanation", "")}
                )
                db.add(match_log)
                await db.commit()
                
                autonomous_apply.delay(job_id, user_id, final_score_percentage, None)
            else:
                skip_log = CareerAgentActivity(
                    user_id=UUID(user_id),
                    job_id=UUID(job_id),
                    action_type='SKIP',
                    title=f"Insufficient Match for {job.title}",
                    details={"score": final_score_percentage, "threshold": auto_apply_threshold, "confidence": confidence}
                )
                db.add(skip_log)
                await db.commit()
                
    asyncio.run(process())
