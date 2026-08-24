import asyncio
import httpx
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

# API Base URL
API_URL = "http://localhost:4001/api"
# DB Connection URL
DATABASE_URL = "postgresql+asyncpg://postgres:password@localhost:5432/talentbridge"

async def check_audit_logs():
    engine = create_async_engine(DATABASE_URL)
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    
    from app.models import PasswordRecoveryAuditLog
    
    async with async_session() as session:
        result = await session.execute(
            select(PasswordRecoveryAuditLog)
            .order_by(PasswordRecoveryAuditLog.timestamp.desc())
            .limit(5)
        )
        logs = result.scalars().all()
        print("\n=== RECENT AUDIT LOGS IN DATABASE ===")
        for log in logs:
            print(f"- Action: {log.action}")
            print(f"  User ID: {log.user_id}")
            print(f"  Identifier: {log.identifier}")
            print(f"  IP Address: {log.ip_address}")
            print(f"  Channel: {log.channel}")
            print(f"  Status: {log.status}")
            print(f"  Details: {log.details}")
            print(f"  Timestamp: {log.timestamp}")
            print("-" * 40)
            
    await engine.dispose()

async def main():
    email = "shahzarna25@gmail.com"
    new_password = "newpassword123!"
    
    async with httpx.AsyncClient() as client:
        # Step 1: Send OTP
        print(f"1. Requesting OTP send for {email} via SMS...")
        response = await client.post(
            f"{API_URL}/auth/otp/send",
            json={"identifier": email, "channel": "sms"}
        )
        print(f"Status code: {response.status_code}")
        send_data = response.json()
        print(f"Response: {send_data}")
        
        if response.status_code != 200:
            print("Failed at Send OTP step.")
            return
            
        otp_code = send_data.get("dev_otp")
        print(f"Captured Dev OTP: {otp_code}")
        
        # Step 2: Verify OTP
        print(f"\n2. Verifying OTP {otp_code}...")
        response = await client.post(
            f"{API_URL}/auth/otp/verify",
            json={"identifier": email, "otp_code": otp_code}
        )
        print(f"Status code: {response.status_code}")
        verify_data = response.json()
        print(f"Response: {verify_data}")
        
        if response.status_code != 200:
            print("Failed at Verify OTP step.")
            return
            
        token = verify_data.get("token")
        
        # Step 3: Reset Password
        print(f"\n3. Resetting password using short-lived reset token...")
        response = await client.post(
            f"{API_URL}/auth/reset-password",
            json={"token": token, "new_password": new_password}
        )
        print(f"Status code: {response.status_code}")
        reset_data = response.json()
        print(f"Response: {reset_data}")
        
    # Query database audit logs to confirm logging
    await check_audit_logs()

if __name__ == "__main__":
    asyncio.run(main())
