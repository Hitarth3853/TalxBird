from __future__ import annotations

import json
import os
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List

from ..dependencies import get_current_user
from ..models import User

router = APIRouter(prefix='/ads', tags=['ads'])

ADS_FILE = os.path.join(os.path.dirname(__file__), 'ads.json')

class AdCreate(BaseModel):
    title: str
    organization: str
    description: str
    cta: str
    target_url: str
    image: str
    start_date: str
    end_date: str
    budget: float

class AdUpdate(BaseModel):
    title: Optional[str] = None
    organization: Optional[str] = None
    description: Optional[str] = None
    cta: Optional[str] = None
    target_url: Optional[str] = None
    image: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    budget: Optional[float] = None

class AdStatusUpdate(BaseModel):
    status: str

class AdResponse(BaseModel):
    id: str
    recruiter_id: str
    title: str
    organization: str
    description: str
    cta: str
    target_url: str
    image: str
    start_date: str
    end_date: str
    budget: float
    created_at: str
    status: str
    clicks: int
    impressions: int

def load_ads():
    if not os.path.exists(ADS_FILE):
        defaults = [
          {
            "id": "1",
            "recruiter_id": "system",
            "title": "Build Your Future at Stripe",
            "organization": "Stripe",
            "description": "We are looking for exceptional Full-Stack Engineers to join our global payments infrastructure team. Work remote or from our beautiful London office.",
            "image": "https://img.logo.dev/stripe.com?token=pk_Y9QGv4XmS06z1bT5-A",
            "cta": "Apply for Stripe Roles",
            "target_url": "https://stripe.com/jobs",
            "start_date": "2026-06-01",
            "end_date": "2026-12-31",
            "budget": 5000.0,
            "created_at": "2026-06-01T00:00:00Z",
            "status": "active",
            "clicks": 42,
            "impressions": 1500
          },
          {
            "id": "2",
            "recruiter_id": "system",
            "title": "Scale Google Cloud Platforms",
            "organization": "Google",
            "description": "Accelerate your career in cloud computing. Join the engineering division developing next-gen AI platform APIs.",
            "image": "https://img.logo.dev/google.com?token=pk_Y9QGv4XmS06z1bT5-A",
            "cta": "Explore Google Careers",
            "target_url": "https://careers.google.com",
            "start_date": "2026-06-01",
            "end_date": "2026-12-31",
            "budget": 10000.0,
            "created_at": "2026-06-01T00:00:00Z",
            "status": "active",
            "clicks": 85,
            "impressions": 3200
          }
        ]
        try:
            with open(ADS_FILE, 'w') as f:
                json.dump(defaults, f)
        except Exception:
            pass
        return defaults
    try:
        with open(ADS_FILE, 'r') as f:
            return json.load(f)
    except Exception:
        return []

def save_ads(ads):
    try:
        with open(ADS_FILE, 'w') as f:
            json.dump(ads, f)
    except Exception as e:
        print("Failed to save ads:", e)

@router.get('/', response_model=List[AdResponse])
async def list_ads(current_user: User = Depends(get_current_user)):
    ads = load_ads()
    if current_user.role == 'admin':
        return ads
    elif current_user.role == 'recruiter':
        return [ad for ad in ads if ad.get('recruiter_id') == str(current_user.id)]
    else:
        # applicants only see active ads
        return [ad for ad in ads if ad.get('status') == 'active']

@router.get('/all', response_model=List[AdResponse])
async def list_all_ads(current_user: User = Depends(get_current_user)):
    if current_user.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin only")
    return load_ads()

@router.get('/recruiter/{recruiter_id}', response_model=List[AdResponse])
async def recruiter_ads(recruiter_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != 'admin' and str(current_user.id) != recruiter_id:
        raise HTTPException(status_code=403, detail="Unauthorized")
    ads = load_ads()
    return [ad for ad in ads if ad.get('recruiter_id') == recruiter_id]

@router.post('/', response_model=AdResponse, status_code=201)
async def create_ad(data: AdCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != 'recruiter' and current_user.role != 'admin':
        raise HTTPException(status_code=403, detail='Only recruiters or admins can post advertisements')
    ads = load_ads()
    new_ad = {
        "id": str(len(ads) + 1),
        "recruiter_id": str(current_user.id),
        "title": data.title,
        "organization": data.organization,
        "description": data.description,
        "cta": data.cta,
        "target_url": data.target_url,
        "image": data.image,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "budget": data.budget,
        "created_at": datetime.utcnow().isoformat() + "Z",
        "status": "pending",
        "clicks": 0,
        "impressions": 0
    }
    ads.append(new_ad)
    save_ads(ads)
    return new_ad

@router.put('/{ad_id}', response_model=AdResponse)
async def update_ad(ad_id: str, data: AdUpdate, current_user: User = Depends(get_current_user)):
    ads = load_ads()
    for ad in ads:
        if ad['id'] == ad_id:
            if current_user.role != 'admin' and ad['recruiter_id'] != str(current_user.id):
                raise HTTPException(status_code=403, detail="Unauthorized")
            
            update_data = data.dict(exclude_unset=True)
            for key, value in update_data.items():
                ad[key] = value
                
            # If a recruiter updates an ad, maybe put it back to pending if they changed critical stuff? 
            # We'll just leave status as is for now, or let admin handle it.
            save_ads(ads)
            return ad
    raise HTTPException(status_code=404, detail="Ad not found")

@router.put('/{ad_id}/status', response_model=AdResponse)
async def update_ad_status(ad_id: str, data: AdStatusUpdate, current_user: User = Depends(get_current_user)):
    ads = load_ads()
    for ad in ads:
        if ad['id'] == ad_id:
            # Admins can set any status. Recruiters can only pause/resume their own.
            if current_user.role == 'recruiter':
                if ad['recruiter_id'] != str(current_user.id):
                    raise HTTPException(status_code=403, detail="Unauthorized")
                if data.status not in ['active', 'paused']:
                    raise HTTPException(status_code=400, detail="Recruiters can only pause or resume ads")
                
                # If they try to resume, it must have been active or paused. If it was pending or rejected, they can't make it active.
                if data.status == 'active' and ad['status'] in ['pending', 'rejected']:
                    raise HTTPException(status_code=400, detail="Cannot activate an unapproved ad")
                    
            elif current_user.role != 'admin':
                raise HTTPException(status_code=403, detail="Unauthorized")

            ad['status'] = data.status
            save_ads(ads)
            return ad
    raise HTTPException(status_code=404, detail="Ad not found")

@router.post('/{ad_id}/click', status_code=200)
async def track_ad_click(ad_id: str):
    ads = load_ads()
    for ad in ads:
        if ad['id'] == ad_id:
            ad['clicks'] = ad.get('clicks', 0) + 1
            save_ads(ads)
            return {"success": True, "clicks": ad['clicks']}
    raise HTTPException(status_code=404, detail="Ad not found")

@router.post('/{ad_id}/impression', status_code=200)
async def track_ad_impression(ad_id: str):
    ads = load_ads()
    for ad in ads:
        if ad['id'] == ad_id:
            ad['impressions'] = ad.get('impressions', 0) + 1
            save_ads(ads)
            return {"success": True, "impressions": ad['impressions']}
    raise HTTPException(status_code=404, detail="Ad not found")

@router.delete('/{ad_id}', status_code=204)
async def delete_ad(ad_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can delete ads")
    ads = load_ads()
    new_ads = [ad for ad in ads if ad['id'] != ad_id]
    if len(new_ads) == len(ads):
        raise HTTPException(status_code=404, detail="Ad not found")
    save_ads(new_ads)
    return None
