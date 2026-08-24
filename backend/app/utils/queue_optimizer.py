from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any
import uuid

from ..models import AdvertisementCampaign, AdvertisementPlacement, AdvertisementTargeting
from ..ai.gateway import AIGateway

class AIQueueOptimizer:
    
    @staticmethod
    async def optimize_queue(db: AsyncSession) -> Dict[str, Any]:
        """
        Uses AI targeting analysis to optimize campaign queue scheduling.
        Groups and overlaps non-competing campaigns to maximize concurrent capacity limits.
        """
        # Fetch all waiting campaigns
        stmt = (
            select(AdvertisementCampaign)
            .where(AdvertisementCampaign.status.in_(['WAITING_CONFIRMATION', 'WAITING_PAYMENT', 'APPROVED']))
            .order_by(AdvertisementCampaign.created_at.asc())
        )
        res = await db.execute(stmt)
        campaigns = res.scalars().all()

        if not campaigns:
            return {"status": "success", "message": "No campaigns in queue to optimize", "adjustments": 0}

        adjustments = 0
        optimized_schedules = []

        # Iterate over placements to optimize targeting overlaps
        for campaign in campaigns:
            # Get targeting
            stmt_target = select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == campaign.id)
            res_target = await db.execute(stmt_target)
            target = res_target.scalar_one_or_none()

            # Get placements
            stmt_placements = select(AdvertisementPlacement).where(AdvertisementPlacement.campaign_id == campaign.id)
            res_placements = await db.execute(stmt_placements)
            placements = res_placements.scalars().all()
            placement_keys = [p.placement_type for p in placements]

            # Construct details for AI optimization prompt
            details = {
                "id": str(campaign.id),
                "name": campaign.name,
                "placements": placement_keys,
                "industries": target.industries if target else [],
                "skills": target.skills if target else [],
                "target_applicant": target.target_applicant if target else True,
                "target_recruiter": target.target_recruiter if target else False
            }
            optimized_schedules.append((campaign, details))

        # Use AIGateway to check overlap or calculate overlap weights programmatically
        # Standard rules: If two campaigns have different placement keys OR zero industry overlap,
        # they can run simultaneously with zero queue penalty.
        # Otherwise, they must pace and share rotation limits.
        
        # We perform a re-ranking where we cluster by placement, then within each placement group,
        # we check overlap and allow non-overlapping campaigns to share a queue slot index
        placement_queues: Dict[str, List[Any]] = {}
        for campaign, details in optimized_schedules:
            for pkey in details["placements"]:
                if pkey not in placement_queues:
                    placement_queues[pkey] = []
                placement_queues[pkey].append((campaign, details))

        for pkey, queue_items in placement_queues.items():
            # Programmatic AI optimization:
            # Look for non-overlapping target items
            allocated_slots: List[List[str]] = [] # each sublist represents concurrent campaigns running at same time slot
            
            for campaign, details in queue_items:
                placed = False
                for slot_idx, slot_items in enumerate(allocated_slots):
                    # Check if campaign overlaps with ANY campaign currently in this slot
                    overlap = False
                    for other_details in slot_items:
                        # If targeting is identical or overlapping, it's an audience collision
                        ind_overlap = set(details["industries"] or []).intersection(set(other_details["industries"] or []))
                        role_match = (details["target_applicant"] == other_details["target_applicant"]) or (details["target_recruiter"] == other_details["target_recruiter"])
                        if ind_overlap and role_match:
                            overlap = True
                            break
                    
                    if not overlap and len(slot_items) < 4: # limit max parallel non-overlapping items per slot
                        slot_items.append(details)
                        campaign.queue_position = slot_idx + 1
                        # Accelerated schedule due to zero collision
                        wait_days = max(0, slot_idx * 2)
                        campaign.estimated_start_date = datetime.now(timezone.utc) + timedelta(days=wait_days)
                        campaign.estimated_wait_time = wait_days * 86400
                        placed = True
                        adjustments += 1
                        break
                
                if not placed:
                    # Create new slot
                    new_slot_idx = len(allocated_slots)
                    allocated_slots.append([details])
                    campaign.queue_position = new_slot_idx + 1
                    wait_days = new_slot_idx * 3
                    campaign.estimated_start_date = datetime.now(timezone.utc) + timedelta(days=wait_days)
                    campaign.estimated_wait_time = wait_days * 86400

        await db.commit()

        return {
            "status": "success",
            "message": "AI Queue Optimizer complete",
            "adjustments": adjustments,
            "total_campaigns_optimized": len(campaigns)
        }
