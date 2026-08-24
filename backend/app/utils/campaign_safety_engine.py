import re
from urllib.parse import urlparse
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from ..models import AdvertisementCampaign, AdvertisementCreative

class CampaignSafetyEngine:
    @staticmethod
    async def evaluate_campaign_safety(
        db: AsyncSession,
        advertiser_id: str,
        headline: str,
        description: str,
        destination_url: str,
        banner_url: str = None,
        advertiser_website: str = None
    ) -> dict:
        safety_score = 100.0
        flags = []
        
        # 1. Enforce HTTPS check
        parsed_dest = urlparse(destination_url or "")
        if destination_url and parsed_dest.scheme != "https":
            safety_score -= 30.0
            flags.append("NON_HTTPS_DESTINATION")
            
        # 2. Phishing and domain spoofing check
        if destination_url and advertiser_website:
            dest_domain = parsed_dest.netloc.lower()
            parsed_web = urlparse(advertiser_website)
            web_domain = parsed_web.netloc.lower()
            
            # Simple subdomain matching check
            if dest_domain != web_domain and not dest_domain.endswith("." + web_domain):
                # Check if it is a major redirector/phishing template
                suspicious_patterns = [r"redirect", r"phish", r"login-verify", r"secure-auth"]
                is_suspicious = any(re.search(pat, dest_domain) for pat in suspicious_patterns)
                
                deduction = 40.0 if is_suspicious else 20.0
                safety_score -= deduction
                flags.append("PHISHING_DOMAIN_MISMATCH")

        # 3. Misleading claims / restricted content keyword checks
        restricted_keywords = {
            "crypto": 20.0,
            "bitcoin": 20.0,
            "free money": 30.0,
            "guaranteed cash": 30.0,
            "unlimited earnings": 25.0,
            "get rich": 30.0,
            "earn $": 20.0,
            "double your investment": 30.0
        }
        
        combined_text = f"{headline or ''} {description or ''}".lower()
        for keyword, cost in restricted_keywords.items():
            if keyword in combined_text:
                safety_score -= cost
                flags.append(f"RESTRICTED_KEYWORD_{keyword.upper().replace(' ', '_').replace('$', 'USD')}")

        # 4. Duplicate campaign detection (Spam filtering)
        if advertiser_id and headline and description:
            dup_query = (
                select(AdvertisementCampaign)
                .join(AdvertisementCreative)
                .where(
                    AdvertisementCampaign.advertiser_id == advertiser_id,
                    AdvertisementCampaign.status != "ARCHIVED",
                    AdvertisementCreative.headline == headline,
                    AdvertisementCreative.description == description
                )
            )
            dup_res = await db.execute(dup_query)
            duplicates = dup_res.scalars().all()
            if duplicates:
                safety_score -= 30.0
                flags.append("DUPLICATE_CAMPAIGN_DETECTED")

        # Bounds safety checks
        safety_score = max(0.0, safety_score)
        
        # Risk level mapping
        risk_level = "LOW"
        if safety_score < 40.0:
            risk_level = "CRITICAL"
        elif safety_score < 70.0:
            risk_level = "HIGH"
        elif safety_score < 85.0:
            risk_level = "MEDIUM"
            
        is_approved_by_ai = safety_score >= 80.0
        
        return {
            "safety_score": round(safety_score, 1),
            "risk_level": risk_level,
            "flags": flags,
            "is_approved_by_ai": is_approved_by_ai,
            "explanation": f"Automated risk engine completed audit with risk score {100.0 - safety_score}. Audit flags: {', '.join(flags) if flags else 'None'}."
        }
