from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from ..database import get_db
from ..dependencies import get_current_user
from ..models import Resume, User
from ..schemas import ResumeCreate, ResumeResponse
from ..ai import create_applicant_embedding, extract_resume_text

router = APIRouter(prefix='/resumes', tags=['resumes'])

@router.post('/', response_model=ResumeResponse, status_code=201)
async def upload_resume(data: ResumeCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail='Only applicants can upload resumes')

    import base64
    from app.security.file_scanner import FileSecurityPipeline

    # Resolve mime type and decode file bytes
    mime_type = "application/pdf"
    if data.file_name.endswith(".docx"):
        mime_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    elif data.file_name.endswith(".doc"):
        mime_type = "application/msword"
    elif data.file_name.endswith(".txt"):
        mime_type = "text/plain" # fallback / raw plain text

    try:
        file_bytes = base64.b64decode(data.content)
    except Exception:
        file_bytes = data.content.encode('utf-8')

    if mime_type != "text/plain":
        scan_res = await FileSecurityPipeline.process_upload(
            db=db,
            file_content=file_bytes,
            file_name=data.file_name,
            declared_mime_type=mime_type,
            user_id=str(current_user.id),
            file_key=f"resumes/{current_user.id}/{data.file_name}"
        )
        if scan_res.get("status") != "CLEAN":
            raise HTTPException(
                status_code=400,
                detail=f"File validation failed: {scan_res.get('reason', 'Malicious content or size limit breach')}"
            )

    extracted_text = extract_resume_text(data.file_name, data.content)
    if not extracted_text.strip():
        raise HTTPException(
            status_code=400,
            detail='Unable to extract readable text from this resume. Try a text, PDF, or DOCX resume with selectable text.',
        )

    profile = current_user.profile or {}
    ai_agent_data = create_applicant_embedding(profile, extracted_text)
    
    # Deactivate older resumes
    await db.execute(
        update(Resume).where(Resume.user_id == current_user.id).values(is_active=False)
    )

    # Calculate version
    result = await db.execute(select(Resume.version).where(Resume.user_id == current_user.id).order_by(Resume.version.desc()).limit(1))
    last_version = result.scalar_one_or_none()
    new_version = (last_version or 0) + 1

    resume = Resume(
        user_id=current_user.id,
        file_name=data.file_name,
        extracted_text=extracted_text,
        parsed_data=ai_agent_data,
        embedding=ai_agent_data.get('embedding'), # Depending on what create_applicant_embedding returns
        version=new_version,
        is_active=True
    )
    db.add(resume)
    await db.commit()
    await db.refresh(resume)
    
    from ..services.applicant_portfolio_agent import generate_applicant_portfolio
    from ..services.applicant_agent_worker import process_applicant_agent_event
    generate_applicant_portfolio.delay(str(current_user.id))
    process_applicant_agent_event.delay(str(current_user.id), "ResumeUpdated")
    
    return resume

@router.get('/', response_model=list[ResumeResponse])
async def list_resumes(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Resume).where(Resume.user_id == current_user.id).order_by(Resume.created_at.desc()))
    return result.scalars().all()

@router.put('/{resume_id}/active', response_model=ResumeResponse)
async def set_active_resume(resume_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Resume).where(Resume.id == UUID(resume_id), Resume.user_id == current_user.id))
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    await db.execute(
        update(Resume).where(Resume.user_id == current_user.id).values(is_active=False)
    )
    resume.is_active = True
    db.add(resume)
    await db.commit()
    await db.refresh(resume)
    
    from ..services.applicant_portfolio_agent import generate_applicant_portfolio
    from ..services.applicant_agent_worker import process_applicant_agent_event
    generate_applicant_portfolio.delay(str(current_user.id))
    process_applicant_agent_event.delay(str(current_user.id), "ResumeActivated")
    
    return resume
