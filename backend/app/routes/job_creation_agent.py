from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, List

from ..dependencies import get_current_user
from ..models import User
from ..services.job_creation_agent import generate_job_from_prompt, generate_job_from_document

router = APIRouter(prefix='/job-creation-agent', tags=['job_creation_agent'])

class JobDraftRequest(BaseModel):
    prompt: str
    current_draft: Dict[str, Any]

class DocumentParseRequest(BaseModel):
    file_name: str
    extracted_text: str

@router.post('/draft', response_model=Dict[str, Any])
async def draft_job_from_prompt(
    data: JobDraftRequest,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail="Only recruiters can access the AI Job Creation Agent")
        
    updated_draft = await generate_job_from_prompt(data.prompt, data.current_draft)
    return updated_draft

@router.post('/parse-document', response_model=Dict[str, Any])
async def draft_job_from_document(
    data: DocumentParseRequest,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail="Only recruiters can access the AI Job Creation Agent")
        
    draft = await generate_job_from_document(data.file_name, data.extracted_text)
    return draft
