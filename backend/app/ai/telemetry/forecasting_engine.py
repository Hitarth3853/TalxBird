import logging
import uuid
from typing import Dict, Any, Optional
from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import AIWallet, LedgerTransaction, ForecastedDemand
from app.ai.registry.bi_registry import BIRegistry

logger = logging.getLogger(__name__)

class ForecastingEngine:
    """
    Phase 8: Forecasting Engine
    Predicts AI wallet budget exhaustion and infrastructure demand based on rolling usage.
    """

    @classmethod
    async def predict_wallet_exhaustion(cls, session: AsyncSession, wallet_id: uuid.UUID) -> Optional[ForecastedDemand]:
        """Calculates trailing daily average consumption to predict when the wallet will exhaust."""
        bi_rules = BIRegistry.get_rules()
        window_days = 30
        if not bi_rules.rolling_window_days.is_placeholder:
            window_days = int(bi_rules.rolling_window_days.value)

        now = datetime.now(timezone.utc)
        window_start = now - timedelta(days=window_days)
        
        # 1. Get Wallet Balance
        res_w = await session.execute(select(AIWallet).where(AIWallet.id == wallet_id))
        wallet = res_w.scalar_one_or_none()
        if not wallet:
            return None

        # 2. Get Historical Consumption over Window
        res_txn = await session.execute(
            select(func.sum(LedgerTransaction.amount))
            .where(
                LedgerTransaction.wallet_id == wallet_id,
                LedgerTransaction.transaction_type == 'SETTLE',
                LedgerTransaction.timestamp >= window_start
            )
        )
        total_consumed = abs(res_txn.scalar() or 0.0)
        
        # 3. Simple Linear Forecasting (Future enhancement: Exponential smoothing)
        daily_average = total_consumed / window_days
        
        exhaustion_date = None
        if daily_average > 0 and wallet.balance_credits > 0:
            days_to_exhaustion = wallet.balance_credits / daily_average
            exhaustion_date = now + timedelta(days=days_to_exhaustion)
            
        projected_30d_consumption = daily_average * 30
        
        forecast = ForecastedDemand(
            wallet_id=wallet_id,
            forecast_date=now,
            projected_credits_consumed=projected_30d_consumption,
            projected_infrastructure_cost_usd=projected_30d_consumption * 0.10, # Mock infrastructure ratio
            exhaustion_date=exhaustion_date
        )
        session.add(forecast)
        await session.flush()
        
        return forecast
