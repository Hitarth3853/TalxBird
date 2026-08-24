from __future__ import annotations

import hashlib
import json
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.models import CareerDNA, JobDNA, SharedAIArtifact, AIKnowledgeDependency

class DynamicContextAssembler:
    """
    Assembles AI contexts dynamically based on requested semantic components.
    Integrates with the AI Knowledge Graph for targeted dependency tracking
    and cache invalidation.
    """

    @staticmethod
    def _hash_content(content: Any) -> str:
        """Deterministically hashes content for cache checking."""
        serialized = json.dumps(content, sort_keys=True)
        return hashlib.sha256(serialized.encode('utf-8')).hexdigest()

    @staticmethod
    async def fetch_career_dna_components(db: Session, user_id: str, components: List[str]) -> Dict[str, Any]:
        """
        Fetches specific semantic components from a user's CareerDNA.
        """
        dna_result = await db.execute(select(CareerDNA).where(CareerDNA.user_id == user_id, CareerDNA.is_active == True)).scalar_one_or_none()
        if not dna or not dna.semantic_components:
            return {}
        
        return {
            comp: dna.semantic_components.get(comp) 
            for comp in components 
            if comp in dna.semantic_components
        }

    @staticmethod
    async def fetch_job_dna_components(db: Session, job_id: str, components: List[str]) -> Dict[str, Any]:
        """
        Fetches specific semantic components from a job's JobDNA.
        """
        dna_result = await db.execute(select(JobDNA).where(JobDNA.job_id == job_id, JobDNA.is_active == True)).scalar_one_or_none()
        if not dna or not dna.semantic_components:
            return {}
        
        return {
            comp: dna.semantic_components.get(comp) 
            for comp in components 
            if comp in dna.semantic_components
        }

    @staticmethod
    async def assemble_context(
        db: Session, 
        task_type: str, 
        user_id: Optional[str] = None, 
        job_id: Optional[str] = None, 
        budget_level: str = 'standard'
    ) -> Dict[str, Any]:
        """
        Dynamically assembles the context payload based on the AI task and budget constraints.
        Returns the assembled context dictionary.
        """
        assembled_context = {}
        
        # Define component sets based on task type and budget level
        career_components = []
        job_components = []
        
        if task_type == 'resume_matching':
            career_components = ['core_skills', 'years_experience', 'seniority', 'domain']
            job_components = ['required_skills', 'preferred_skills', 'seniority', 'title']
            
            if budget_level in ('standard', 'deep'):
                career_components.extend(['experience_summary', 'technical_projects'])
                job_components.extend(['responsibilities', 'culture_fit'])
                
            if budget_level == 'deep':
                career_components.extend(['education', 'certifications', 'achievements'])
                
        # Fetch the requested components
        if user_id:
            assembled_context['applicant'] = await DynamicContextAssembler.fetch_career_dna_components(db, user_id, career_components)
        if job_id:
            assembled_context['job'] = await DynamicContextAssembler.fetch_job_dna_components(db, job_id, job_components)
            
        return assembled_context

    @staticmethod
    async def get_cached_artifact(db: Session, artifact_type: str, target_id: str, context_hash: str) -> Optional[SharedAIArtifact]:
        """
        Checks the Shared Knowledge Layer for an existing artifact that matches the exact content hash.
        Enforces dynamic TTL from Resource Profile, lazy cleanup, and structured telemetry logging.
        """
        from app.ai.registry.resource_profiles import ResourceProfileRegistry
        from app.ai.telemetry.metrics_exporter import RuntimePolicyTelemetry
        from datetime import datetime, timezone
        import logging
        
        logger = logging.getLogger("app.ai.cache")

        # Resolve TTL from profile
        profile = ResourceProfileRegistry.get(artifact_type)
        ttl_seconds = 86400  # Default 24 hours
        if profile:
            resolved_ttl = profile.limits.cache_ttl_seconds.resolve(fallback=86400)
            if not isinstance(resolved_ttl, str):
                ttl_seconds = int(resolved_ttl)

        result = await db.execute(
            select(SharedAIArtifact)
            .where(
                SharedAIArtifact.artifact_type == artifact_type,
                SharedAIArtifact.target_id == target_id,
                SharedAIArtifact.content_hash == context_hash
            )
        )
        artifact = result.scalar_one_or_none()

        if not artifact:
            # Cache Miss
            logger.info(
                f"[RUNTIME_POLICY_CACHE]\n"
                f"  Cache Hit: False\n"
                f"  Cache Miss: True\n"
                f"  Cache Expired: False\n"
                f"  Remaining TTL: None\n"
                f"  Refresh Performed: True"
            )
            RuntimePolicyTelemetry.increment_counter("cache_miss")
            return None

        # Validate Expiration
        now = datetime.now(timezone.utc)
        gen_time = artifact.generation_timestamp
        if gen_time.tzinfo is None:
            gen_time = gen_time.replace(tzinfo=timezone.utc)

        elapsed = (now - gen_time).total_seconds()
        remaining_ttl = max(0.0, ttl_seconds - elapsed)

        if elapsed > ttl_seconds:
            # Cache Expired - lazy cleanup!
            logger.info(
                f"[RUNTIME_POLICY_CACHE]\n"
                f"  Cache Hit: False\n"
                f"  Cache Miss: True\n"
                f"  Cache Expired: True\n"
                f"  Remaining TTL: 0.0s\n"
                f"  Refresh Performed: True"
            )
            RuntimePolicyTelemetry.increment_counter("cache_expired")
            RuntimePolicyTelemetry.increment_counter("cache_miss")
            
            await db.delete(artifact)
            await db.commit()
            return None

        # Cache Hit
        logger.info(
            f"[RUNTIME_POLICY_CACHE]\n"
            f"  Cache Hit: True\n"
            f"  Cache Miss: False\n"
            f"  Cache Expired: False\n"
            f"  Remaining TTL: {remaining_ttl:.2f}s\n"
            f"  Refresh Performed: False"
        )
        RuntimePolicyTelemetry.increment_counter("cache_hit")
        return artifact



    @staticmethod
    async def assemble_context_by_template(
        db: Session, 
        template_name: str, 
        user_id: str, 
        job_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Assembles specific context based on Agent templates defined in Phase 3.5.
        """
        from app.models import ApplicantSkillNode, ApplicantTimelineEvent
        assembled = {}
        
        # 1. Fetch Timeline & Skills based on template
        if template_name == "MatchingEngineTemplate":
            # Core Skills, Experience Timeline, Preferences, Domain Expertise
            skills_res = await db.execute(select(ApplicantSkillNode).where(ApplicantSkillNode.user_id == user_id)).scalars().all()
            timeline_res = await db.execute(select(ApplicantTimelineEvent).where(ApplicantTimelineEvent.user_id == user_id, ApplicantTimelineEvent.event_type == 'job'))
            timeline = timeline_res.scalars().all()
            
            assembled['core_skills'] = [{"name": s.skill_name, "proficiency": s.proficiency, "domain": s.domain} for s in skills if s.confidence_score and s.confidence_score > 0.6]
            assembled['experience'] = [{"title": t.title, "organization": t.organization, "description": t.description} for t in timeline]
            
            if job_id:
                assembled['job'] = await DynamicContextAssembler.fetch_job_dna_components(db, job_id, ['required_skills', 'preferred_skills', 'seniority', 'title'])
                
        elif template_name == "ResumeSelectionTemplate":
            # Projects, Leadership, Certifications, Research, Recruiter Feedback
            projects_res = await db.execute(select(ApplicantTimelineEvent).where(ApplicantTimelineEvent.user_id == user_id, ApplicantTimelineEvent.event_type == 'project'))
            projects = projects_res.scalars().all()
            certs_res = await db.execute(select(ApplicantTimelineEvent).where(ApplicantTimelineEvent.user_id == user_id, ApplicantTimelineEvent.event_type == 'certification'))
            certs = certs_res.scalars().all()
            
            assembled['projects'] = [{"title": t.title, "description": t.description} for t in projects]
            assembled['certifications'] = [{"title": t.title, "organization": t.organization} for t in certs]
            
        elif template_name == "CareerCoachTemplate":
            # Career Goals, Learning History, Weaknesses
            timeline_res = await db.execute(select(ApplicantTimelineEvent).where(ApplicantTimelineEvent.user_id == user_id))
            timeline = timeline_res.scalars().all()
            assembled['learning_history'] = [{"title": t.title, "type": t.event_type} for t in timeline if t.event_type in ('education', 'certification')]
            
        else:
            # Fallback to standard component fetch
            assembled = await DynamicContextAssembler.assemble_context(db, task_type='resume_matching', user_id=user_id, job_id=job_id)
            
        return assembled

    @staticmethod
    async def search_memory_chunks(db: Session, user_id: str, query_embedding: List[float], top_k: int = 3, chunk_type: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Searches ApplicantMemoryChunk for semantically similar chunks.
        Fallback to Python-based cosine similarity since pgvector is not available.
        """
        from app.models import ApplicantMemory, ApplicantMemoryChunk
        import numpy as np

        mem_res = await db.execute(select(ApplicantMemory).where(ApplicantMemory.user_id == user_id))
        memory = mem_res.scalar_one_or_none()
        if not memory:
            return []

        query_stmt = select(ApplicantMemoryChunk).where(ApplicantMemoryChunk.memory_id == memory.id)
        if chunk_type:
            query_stmt = query_stmt.where(ApplicantMemoryChunk.chunk_type == chunk_type)

        chunks_res = await db.execute(query_stmt)
        chunks = chunks_res.scalars().all()
        
        if not chunks or not query_embedding:
            return []

        q_vec = np.array(query_embedding)
        q_norm = np.linalg.norm(q_vec)
        if q_norm == 0:
            return []

        results = []
        for chunk in chunks:
            if not chunk.embedding:
                continue
            c_vec = np.array(chunk.embedding)
            c_norm = np.linalg.norm(c_vec)
            if c_norm == 0:
                continue
            
            # Cosine similarity
            sim = np.dot(q_vec, c_vec) / (q_norm * c_norm)
            results.append((sim, chunk))

        results.sort(key=lambda x: x[0], reverse=True)
        top_results = results[:top_k]

        return [
            {
                "id": str(chunk.id),
                "chunk_type": chunk.chunk_type,
                "content": chunk.content,
                "similarity": float(sim)
            }
            for sim, chunk in top_results
        ]

    @staticmethod
    async def save_artifact(
        db: Session, 
        artifact_type: str, 
        target_id: str, 
        payload: Dict[str, Any], 
        context_hash: str, 
        parent_dependencies: List[str] = None,
        evidence_references: List[str] = None,
        source_model: str = None
    ) -> SharedAIArtifact:
        """
        Saves or refreshes a generated artifact in the Shared Knowledge Layer.
        """
        from sqlalchemy import delete
        
        # Prevent unique constraint violations (upsert/refresh)
        await db.execute(
            delete(SharedAIArtifact)
            .where(SharedAIArtifact.content_hash == context_hash)
        )
        await db.commit()

        artifact = SharedAIArtifact(
            artifact_type=artifact_type,
            target_id=target_id,
            content_hash=context_hash,
            payload=payload,
            source_model=source_model,
            evidence_references=evidence_references
        )
        db.add(artifact)
        await db.commit()
        await db.refresh(artifact)
        
        if parent_dependencies:
            for parent_id in parent_dependencies:
                dep = AIKnowledgeDependency(
                    parent_artifact_id=parent_id,
                    child_artifact_id=artifact.id,
                    dependency_type='derived_from'
                )
                db.add(dep)
            await db.commit()
            
        return artifact
