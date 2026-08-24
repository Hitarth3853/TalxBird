import asyncio
import os
import sys
import datetime
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

# Add backend app directory to python path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))

from app.database import engine, get_db
from app.models import User, CareerDNA, ApplicantTimelineEvent
from app.routes.agent_lifecycle import calculate_profile_hash, generate_mock_dna

async def main():
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    
    async with async_session() as db:
        # Find a real applicant user
        res = await db.execute(select(User).where(User.role == "applicant").limit(1))
        user = res.scalar_one_or_none()
        
        if not user:
            print("No applicant user found in the database. Let's find any user.")
            res = await db.execute(select(User).limit(1))
            user = res.scalar_one_or_none()
            
        if not user:
            print("No users found at all. Please seed the database first.")
            return

        print(f"Testing with user: {user.name} ({user.id})")
        
        # Test Hash calculation
        h = calculate_profile_hash(user)
        print(f"Profile Hash: {h}")
        assert len(h) == 32, "MD5 hash should be 32 characters"
        
        # Test Mock DNA generation
        dna_components = generate_mock_dna(user, version=1, current_hash=h)
        print("Generated DNA components:")
        print(f"  Overall Score: {dna_components['overallScore']}")
        print(f"  Confidence: {dna_components['confidence']}")
        print(f"  is_approved: {dna_components['is_approved']}")
        print(f"  Radar Dimensions: {len(dna_components['radarData'])}")
        
        assert dna_components["overallScore"] > 0
        assert len(dna_components["radarData"]) == 7
        assert dna_components["is_approved"] is False
        
        # Check active DNA in db
        res_dna = await db.execute(select(CareerDNA).where(CareerDNA.user_id == user.id))
        dna_record = res_dna.scalar_one_or_none()
        
        if dna_record:
            print(f"Found existing DNA record: Version {dna_record.version}")
        else:
            print("No existing DNA record. Creating one...")
            dna_record = CareerDNA(
                user_id=user.id,
                version=1,
                content_hash=h,
                semantic_components=dna_components,
                is_active=True
            )
            db.add(dna_record)
            await db.commit()
            print("Created DNA record successfully.")

        # Test regeneration simulation
        next_ver = dna_record.version + 1
        new_comp = generate_mock_dna(user, version=next_ver, current_hash=h)
        dna_record.version = next_ver
        dna_record.semantic_components = new_comp
        
        # Add a timeline event to verify
        event = ApplicantTimelineEvent(
            user_id=user.id,
            title=f"AI Career DNA Regenerated to V{next_ver}",
            start_date=datetime.datetime.now(datetime.timezone.utc),
            event_type="AI_ANALYSIS"
        )
        db.add(event)
        await db.commit()
        print(f"Regenerated DNA to Version {next_ver} successfully.")
        
        # Verify approval flow
        dna_record.semantic_components["is_approved"] = True
        dna_record.semantic_components["approved_at"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        await db.commit()
        print("Approved DNA successfully.")
        
        print("ALL TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    # Run async main
    asyncio.run(main())
