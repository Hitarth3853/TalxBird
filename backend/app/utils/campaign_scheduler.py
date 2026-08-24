from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, and_, or_, func
from datetime import datetime, timezone, date, timedelta
from typing import List, Optional, Dict, Any
import uuid
import math

from ..models import (
    AdvertisementCampaign, AdvertisementInventoryPlacement,
    AdvertisementDeliverySchedule, AdvertisementPlacement,
    AdvertisementTargeting, AdvertiserProfile, AdvertisementEvent
)

class CampaignScheduler:
    
    @staticmethod
    async def calculate_scheduling_metrics(db: AsyncSession, campaign_id: uuid.UUID) -> Dict[str, Any]:
        """
        Calculates queue position, estimated start date, wait time, daily impressions,
        and expected duration for an approved campaign.
        """
        # Fetch campaign, its placements, and targeting
        stmt = select(AdvertisementCampaign).where(AdvertisementCampaign.id == campaign_id)
        res = await db.execute(stmt)
        campaign = res.scalar_one_or_none()
        if not campaign:
            return {"error": "Campaign not found"}

        # Get placements
        stmt_placements = select(AdvertisementPlacement).where(AdvertisementPlacement.campaign_id == campaign_id)
        res_placements = await db.execute(stmt_placements)
        placements = res_placements.scalars().all()
        placement_keys = [p.placement_type for p in placements]

        if not placement_keys:
            # Fallback to general placements if none specified
            placement_keys = ["homepage_hero"]

        # Fetch capacity configs
        stmt_capacity = select(AdvertisementInventoryPlacement).where(
            AdvertisementInventoryPlacement.placement_key.in_(placement_keys)
        )
        res_capacity = await db.execute(stmt_capacity)
        capacities = res_capacity.scalars().all()
        
        # Calculate daily impressions and limits
        total_capacity = sum(c.daily_impression_capacity for c in capacities)
        avg_concurrent_limit = sum(c.concurrent_campaign_limit for c in capacities) / max(len(capacities), 1)

        # Count active campaigns on these placements
        stmt_active = (
            select(func.count(AdvertisementCampaign.id))
            .join(AdvertisementPlacement, AdvertisementPlacement.campaign_id == AdvertisementCampaign.id)
            .where(
                and_(
                    AdvertisementCampaign.status == 'ACTIVE',
                    AdvertisementPlacement.placement_type.in_(placement_keys)
                )
            )
        )
        res_active = await db.execute(stmt_active)
        active_count = res_active.scalar() or 0

        # Count waiting campaigns before this one
        stmt_waiting = (
            select(func.count(AdvertisementCampaign.id))
            .where(
                and_(
                    AdvertisementCampaign.status.in_(['WAITING_CONFIRMATION', 'WAITING_PAYMENT']),
                    AdvertisementCampaign.created_at < campaign.created_at
                )
            )
        )
        res_waiting = await db.execute(stmt_waiting)
        waiting_count = res_waiting.scalar() or 0

        queue_pos = waiting_count + 1
        
        # Calculate expected duration (in days)
        daily = campaign.daily_budget if campaign.daily_budget > 0 else 10.0
        expected_duration = int(math.ceil(campaign.total_budget / daily))
        if expected_duration <= 0:
            expected_duration = 30 # default to 30 days if budget is 0
            
        # Estimate waiting period and start date
        # If active_count < avg_concurrent_limit, we can start immediately (e.g. today or tomorrow)
        # Otherwise, wait for active campaigns to finish.
        if active_count < avg_concurrent_limit:
            wait_days = 0
        else:
            # Look at active campaigns end dates
            stmt_active_ends = (
                select(AdvertisementCampaign.end_date)
                .join(AdvertisementPlacement, AdvertisementPlacement.campaign_id == AdvertisementCampaign.id)
                .where(
                    and_(
                        AdvertisementCampaign.status == 'ACTIVE',
                        AdvertisementPlacement.placement_type.in_(placement_keys)
                    )
                )
                .order_by(AdvertisementCampaign.end_date.asc())
            )
            res_ends = await db.execute(stmt_active_ends)
            end_dates = res_ends.scalars().all()
            
            # Estimate slot opening based on earliest ending active campaign + queue offset
            slots_to_wait = int(queue_pos)
            if end_dates:
                # Simple projection: pick the slot-th end date, or project forward
                pick_idx = min(slots_to_wait - 1, len(end_dates) - 1)
                target_end = end_dates[pick_idx]
                if target_end:
                    wait_time_delta = target_end - datetime.now(timezone.utc)
                    wait_days = max(0, wait_time_delta.days)
                else:
                    wait_days = slots_to_wait * 5 # Fallback: 5 days per queue position
            else:
                wait_days = slots_to_wait * 5

        estimated_start = datetime.now(timezone.utc) + timedelta(days=wait_days)
        estimated_wait_seconds = wait_days * 86400

        # Estimated daily impressions: share of voice of total capacity
        # Share = capacity / (active campaigns + queued campaigns + 1)
        expected_daily_impressions = int(total_capacity / max(active_count + queue_pos, 1))

        # Update the campaign model
        campaign.queue_position = queue_pos
        campaign.estimated_start_date = estimated_start
        campaign.estimated_wait_time = estimated_wait_seconds
        campaign.expected_daily_impressions = expected_daily_impressions
        campaign.expected_duration = expected_duration
        
        await db.commit()

        return {
            "queue_position": queue_pos,
            "estimated_start_date": estimated_start.isoformat(),
            "estimated_wait_time_seconds": estimated_wait_seconds,
            "expected_daily_impressions": expected_daily_impressions,
            "expected_duration_days": expected_duration
        }

    @staticmethod
    async def re_rank_campaign_queue(db: AsyncSession) -> None:
        """
        Recalculates queue positions and wait estimates for all campaigns currently waiting.
        """
        # Fetch all waiting campaigns sorted by created_at
        stmt = (
            select(AdvertisementCampaign)
            .where(AdvertisementCampaign.status.in_(['WAITING_CONFIRMATION', 'WAITING_PAYMENT']))
            .order_by(AdvertisementCampaign.created_at.asc())
        )
        res = await db.execute(stmt)
        waiting_campaigns = res.scalars().all()

        for idx, campaign in enumerate(waiting_campaigns):
            new_pos = idx + 1
            # Re-estimate daily impressions and start date dynamically
            campaign.queue_position = new_pos
            
            # Simple fast wait calculations: 2 days per queue step
            wait_days = max(0, (new_pos - 1) * 2)
            campaign.estimated_start_date = datetime.now(timezone.utc) + timedelta(days=wait_days)
            campaign.estimated_wait_time = wait_days * 86400
            
        await db.commit()

    @staticmethod
    async def rotate_and_deliver_ad(db: AsyncSession, placement_key: str, user_role: str, user_country: Optional[str]) -> Optional[Dict[str, Any]]:
        """
        Rotates campaigns matching targeting parameters, returns one matching ad creative,
        and logs delivery schedule telemetry.
        """
        # 1. Fetch eligible active paid campaigns for this placement
        stmt = (
            select(AdvertisementCampaign)
            .join(AdvertisementPlacement, AdvertisementPlacement.campaign_id == AdvertisementCampaign.id)
            .join(AdvertisementTargeting, AdvertisementTargeting.campaign_id == AdvertisementCampaign.id)
            .join(AdvertiserProfile, AdvertiserProfile.id == AdvertisementCampaign.advertiser_id)
            .where(
                and_(
                    AdvertisementCampaign.status == 'ACTIVE',
                    AdvertisementCampaign.payment_status == 'paid',
                    AdvertisementPlacement.placement_type == placement_key,
                    AdvertisementCampaign.spent_budget < AdvertisementCampaign.total_budget
                )
            )
        )
        res = await db.execute(stmt)
        campaigns = res.scalars().all()
        
        if not campaigns:
            return None

        # Filter by targeting criteria in memory or using targeting model
        eligible_campaigns = []
        now_date = date.today()

        for campaign in campaigns:
            # Check date boundaries
            if campaign.start_date and campaign.start_date > datetime.now(timezone.utc):
                continue
            if campaign.end_date and campaign.end_date < datetime.now(timezone.utc):
                # Automatically mark as completed
                campaign.status = 'COMPLETED'
                await db.commit()
                continue

            # Fetch daily schedule to check daily limits
            stmt_sched = select(AdvertisementDeliverySchedule).where(
                and_(
                    AdvertisementDeliverySchedule.campaign_id == campaign.id,
                    AdvertisementDeliverySchedule.placement_key == placement_key,
                    AdvertisementDeliverySchedule.date == now_date
                )
            )
            res_sched = await db.execute(stmt_sched)
            schedule = res_sched.scalar_one_or_none()

            # Check if campaign hit daily budget
            if schedule and schedule.spend_delivered >= campaign.daily_budget:
                continue

            # Check targeting
            stmt_target = select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == campaign.id)
            res_target = await db.execute(stmt_target)
            targeting = res_target.scalar_one_or_none()

            if targeting:
                # Role match
                if user_role == 'applicant' and not targeting.target_applicant:
                    continue
                if user_role == 'recruiter' and not targeting.target_recruiter:
                    continue
                # Country match
                if user_country and targeting.target_countries:
                    if user_country not in targeting.target_countries:
                        continue

            eligible_campaigns.append((campaign, targeting))

        if not eligible_campaigns:
            return None

        # Rotation prioritization using a weighted random selector
        # Weight based on advertiser trust_score/verification_tier and bidding_strategy priority
        weighted_list = []
        for campaign, targeting in eligible_campaigns:
            # Fetch advertiser verification tier
            stmt_profile = select(AdvertiserProfile).where(AdvertiserProfile.id == campaign.advertiser_id)
            res_prof = await db.execute(stmt_profile)
            profile = res_prof.scalar_one_or_none()
            
            weight = 10.0
            if profile:
                if profile.verification_tier == 'ENTERPRISE_VERIFIED':
                    weight = 40.0
                elif profile.verification_tier == 'PREMIUM_ADVERTISER':
                    weight = 25.0
                elif profile.verification_tier == 'BUSINESS_VERIFIED':
                    weight = 15.0
                    
            # Bidding weight multiplier
            if campaign.bidding_strategy == 'HIGH_CONVERSION':
                weight *= 1.5
            elif campaign.bidding_strategy == 'MAX_IMPRESSIONS':
                weight *= 1.2
                
            weighted_list.append((campaign, weight))

        # Select using weights
        total_weight = sum(w for _, w in weighted_list)
        if total_weight <= 0:
            selected_campaign = eligible_campaigns[0][0]
        else:
            import random
            r = random.uniform(0, total_weight)
            upto = 0.0
            selected_campaign = None
            for campaign, w in weighted_list:
                if upto + w >= r:
                    selected_campaign = campaign
                    break
                upto += w
            if not selected_campaign:
                selected_campaign = weighted_list[-1][0]

        # Fetch creative
        stmt_creatives = select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == selected_campaign.id)
        res_creative = await db.execute(stmt_creatives)
        creative = res_creative.scalar_one_or_none()

        if not creative:
            return None

        # Log impression and update delivery schedule
        stmt_sched = select(AdvertisementDeliverySchedule).where(
            and_(
                AdvertisementDeliverySchedule.campaign_id == selected_campaign.id,
                AdvertisementDeliverySchedule.placement_key == placement_key,
                AdvertisementDeliverySchedule.date == now_date
            )
        )
        res_sched = await db.execute(stmt_sched)
        schedule = res_sched.scalar_one_or_none()

        if not schedule:
            schedule = AdvertisementDeliverySchedule(
                campaign_id=selected_campaign.id,
                placement_key=placement_key,
                date=now_date,
                impressions_delivered=0,
                clicks_delivered=0,
                spend_delivered=0.0,
                is_active=True
            )
            db.add(schedule)
            await db.flush()

        # Simple pricing increment: e.g. $0.05 per impression CPM model ($50 CPM)
        cost_per_impression = 0.05
        schedule.impressions_delivered += 1
        schedule.spend_delivered += cost_per_impression
        selected_campaign.spent_budget += cost_per_impression

        # Log audit event
        ad_event = AdvertisementEvent(
            campaign_id=selected_campaign.id,
            event_type='IMPRESSION',
            placement=placement_key
        )
        db.add(ad_event)

        # Update analytics
        stmt_analytics = select(AdvertisementAnalytics).where(
            and_(
                AdvertisementAnalytics.campaign_id == selected_campaign.id,
                AdvertisementAnalytics.date == now_date
            )
        )
        res_analytics = await db.execute(stmt_analytics)
        analytics = res_analytics.scalar_one_or_none()

        if not analytics:
            analytics = AdvertisementAnalytics(
                campaign_id=selected_campaign.id,
                date=now_date,
                impressions=0,
                clicks=0,
                conversions=0,
                spend=0.0
            )
            db.add(analytics)
            await db.flush()

        analytics.impressions += 1
        analytics.spend += cost_per_impression

        await db.commit()

        return {
            "campaign_id": str(selected_campaign.id),
            "headline": creative.headline,
            "description": creative.description,
            "destination_url": creative.destination_url,
            "cta_text": creative.cta_text,
            "banner_url": creative.banner_url,
            "video_url": creative.video_url,
            "banner_size": creative.banner_size
        }
