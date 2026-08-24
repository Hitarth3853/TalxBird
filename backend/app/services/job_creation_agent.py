import os
import json
import asyncio
from typing import Dict, Any
from ..ai.gateway import AIGateway

JOB_SCHEMA = {
    "name": "JobDraft",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "title": {"type": "string"},
            "department": {"type": "string"},
            "location": {"type": "string"},
            "type": {"type": "string"},
            "workMode": {"type": "string"},
            "experienceLevel": {"type": "string"},
            "minimumYearsExperience": {"type": "string"},
            "salary": {"type": "string"},
            "showSalary": {"type": "boolean"},
            "description": {"type": "string"},
            "requirements": {"type": "array", "items": {"type": "string"}},
            "responsibilities": {"type": "array", "items": {"type": "string"}},
            "benefits": {"type": "array", "items": {"type": "string"}},
            "mustHaveSkills": {"type": "array", "items": {"type": "string"}},
            "niceToHaveSkills": {"type": "array", "items": {"type": "string"}},
            "screeningQuestions": {"type": "array", "items": {"type": "string"}}
        },
        "required": [
            "title", "department", "location", "type", "workMode", 
            "experienceLevel", "minimumYearsExperience", "salary", 
            "showSalary", "description", "requirements", "responsibilities", 
            "benefits", "mustHaveSkills", "niceToHaveSkills", "screeningQuestions"
        ],
        "additionalProperties": False
    }
}

def get_empty_job_draft() -> Dict[str, Any]:
    return {
        "title": "",
        "department": "",
        "location": "",
        "type": "",
        "workMode": "Hybrid",
        "experienceLevel": "Mid-Level",
        "minimumYearsExperience": "",
        "salary": "",
        "showSalary": True,
        "description": "",
        "requirements": [],
        "responsibilities": [],
        "benefits": [],
        "mustHaveSkills": [],
        "niceToHaveSkills": [],
        "screeningQuestions": []
    }

async def generate_job_from_prompt(prompt: str, current_draft: Dict[str, Any]) -> Dict[str, Any]:
    """
    Parses a recruiter's natural language prompt to generate or modify a job draft.
    This service is strictly responsible for Job Creation drafting.
    It does not handle candidate evaluation or matching.
    """
    context = {
        "prompt": prompt,
        "current_draft": current_draft
    }
    
    try:
        updated_draft = await AIGateway.generate_structured_json(
            agent_name="job_creation_agent",
            context=context,
            schema=JOB_SCHEMA,
            feature_name="job_creation"
        )
        return updated_draft
    except Exception as e:
        print(f"[Job Creation Agent] LLM generation failed: {e}")
        # Graceful fallback: return the original draft with an error note in the description.
        fallback_draft = dict(current_draft) if current_draft.get("title") else get_empty_job_draft()
        fallback_draft["description"] = fallback_draft.get("description", "") + f"\n\n[Error: AI generation failed - {e}]"
        return fallback_draft

async def generate_job_from_document(file_name: str, extracted_text: str) -> Dict[str, Any]:
    """
    Parses a raw job description document into a structured JobDraft.
    """
    context = {
        "prompt": f"Generate a complete job draft based on the uploaded document: {file_name}",
        "document_text": extracted_text,
        "current_draft": get_empty_job_draft()
    }
    
    try:
        draft = await AIGateway.generate_structured_json(
            agent_name="job_creation_agent",
            context=context,
            schema=JOB_SCHEMA,
            feature_name="job_creation"
        )
        return draft
    except Exception as e:
        print(f"[Job Creation Agent] LLM generation failed: {e}")
        fallback_draft = get_empty_job_draft()
        fallback_draft["title"] = "Document Extraction Failed"
        fallback_draft["description"] = f"Failed to parse document. Error: {e}"
        return fallback_draft
