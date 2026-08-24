from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from ..database import get_db
from ..dependencies import get_optional_user
from ..models import User, AdvertisementCampaign, AdvertisementCreative, AdvertisementPlacement, AdvertisementEvent
from ..utils.campaign_scheduler import CampaignScheduler

router = APIRouter(prefix="/advertisements", tags=["advertisements"])

@router.get("/serve")
async def serve_advertisement(
    placement: str,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Delivery Engine: Selects the most relevant, active advertisement for the placement.
    Uses CampaignScheduler queue, rotation, pacing, and targeting policies.
    """
    user_role = "applicant"
    user_country = None
    if user:
        # Determine role
        user_role = user.role if hasattr(user, "role") else "applicant"
        user_country = getattr(user, "country", None)

    ad_data = await CampaignScheduler.rotate_and_deliver_ad(
        db=db,
        placement_key=placement,
        user_role=user_role,
        user_country=user_country
    )

    if not ad_data:
        return {"advertisement": None}
        
    return {
        "advertisement": {
            "id": ad_data["campaign_id"],
            "headline": ad_data["headline"],
            "description": ad_data["description"],
            "cta_text": ad_data["cta_text"],
            "destination_url": ad_data["destination_url"],
            "banner_url": ad_data["banner_url"],
            "video_url": ad_data.get("video_url"),
            "banner_size": ad_data.get("banner_size")
        }
    }


@router.post("/{campaign_id}/click")
async def track_click(
    campaign_id: str,
    placement: str,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db)
):
    client_ip = request.client.host if request.client else "unknown"
    click = AdvertisementEvent(
        campaign_id=campaign_id,
        event_type="CLICK",
        viewer_id=user.id if user else None,
        ip_address=client_ip,
        user_agent=request.headers.get("User-Agent", ""),
        placement=placement
    )
    db.add(click)
    await db.commit()
    return {"success": True}
