from __future__ import annotations

import base64
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import uuid4

from ..database import get_db
from ..dependencies import get_current_user
from ..security import encrypt_data
from ..storage import create_presigned_upload_url, get_object_url
from ..schemas import StorageUploadRequest, StorageUploadResponse
from ..models import User

router = APIRouter(prefix='/storage', tags=['storage'])

# In-memory store for local development asset uploads
MOCK_STORAGE = {}

@router.post('/upload-url', response_model=StorageUploadResponse)
async def get_upload_url(
    body: StorageUploadRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from ..storage import AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET
    
    key = f"quarantine/{current_user.id}/{uuid4()}-{body.file_name}"
    
    if not AWS_ACCESS_KEY_ID or not AWS_SECRET_ACCESS_KEY or not AWS_S3_BUCKET:
        # Zero-dependency local upload URL simulation
        upload_url = f"http://localhost:4001/api/storage/mock-upload?key={key}"
        file_url = f"http://localhost:4001/api/storage/mock-file?key={key}"
    else:
        try:
            upload_url = create_presigned_upload_url(key, body.file_type)
            file_url = get_object_url(key)
        except RuntimeError as exc:
            raise HTTPException(status_code=502, detail=str(exc))

    encrypted_name = encrypt_data(body.file_name)

    return {
        'upload_url': upload_url,
        'file_url': file_url,
        'encrypted_file_name': encrypted_name,
        'key': key,
    }

@router.put('/mock-upload')
async def mock_upload(
    request: Request,
    key: str,
    db: AsyncSession = Depends(get_db)
):
    body = await request.body()
    content_type = request.headers.get("content-type", "image/png")
    
    # Extract user_id from key path prefix (e.g. quarantine/{user_id}/...)
    user_id = "00000000-0000-0000-0000-000000000000"
    parts = key.split('/')
    if len(parts) > 1 and parts[0] == "quarantine":
        user_id = parts[1]

    # Run scan
    from app.security.file_scanner import FileSecurityPipeline
    file_name = parts[-1] if parts else "upload.bin"
    
    scan_res = await FileSecurityPipeline.process_upload(
        db=db,
        file_content=body,
        file_name=file_name,
        declared_mime_type=content_type,
        user_id=user_id,
        file_key=key
    )
    if scan_res.get("status") != "CLEAN":
        raise HTTPException(
            status_code=400,
            detail=f"File validation failed: {scan_res.get('reason', 'Malicious content or size limit breach')}"
        )

    encoded = base64.b64encode(body).decode('utf-8')
    data_uri = f"data:{content_type};base64,{encoded}"
    MOCK_STORAGE[key] = data_uri
    return {"status": "success", "file_url": data_uri}

@router.get('/mock-file')
async def mock_file(key: str):
    if key not in MOCK_STORAGE:
        # Fallback placeholder to prevent broken image visual
        placeholder_svg = (
            "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'>"
            "<rect width='100%%' height='100%%' fill='%%23ccc'/><text x='50%%' y='50%%' dominant-baseline='middle' "
            "text-anchor='middle' font-family='sans-serif' font-size='12' fill='%%23666'>No Image</text></svg>"
        )
        from fastapi.responses import RedirectResponse
        return RedirectResponse(url=placeholder_svg)
        
    from fastapi.responses import RedirectResponse
    return RedirectResponse(url=MOCK_STORAGE[key])
