import json
import os
import logging
from typing import Dict, Any
from app.ai.registry.resource_profiles import ConfiguredValue

logger = logging.getLogger(__name__)

class BIRules:
    def __init__(self):
        # Profit Analytics
        self.target_gross_margin_percent = ConfiguredValue(value="PLACEHOLDER")
        self.infrastructure_overhead_usd_per_1k_tokens = ConfiguredValue(value="PLACEHOLDER")
        
        # Forecasting
        self.rolling_window_days = ConfiguredValue(value="PLACEHOLDER")
        self.exponential_smoothing_alpha = ConfiguredValue(value="PLACEHOLDER")
        
        # Anomaly Detection
        self.spike_threshold_percent = ConfiguredValue(value="PLACEHOLDER")
        self.latency_threshold_ms = ConfiguredValue(value="PLACEHOLDER")
        self.high_rejection_rate_percent = ConfiguredValue(value="PLACEHOLDER")
        
        # Retention
        self.raw_telemetry_retention_days = ConfiguredValue(value="PLACEHOLDER")
        self.snapshot_retention_days = ConfiguredValue(value="PLACEHOLDER")


class BIRegistry:
    _instance = None
    _rules = BIRules()

    @classmethod
    def load_registry(cls, filepath: str = "config/bi_forecasting_rules.json") -> None:
        if not os.path.exists(filepath):
            logger.warning(f"[BIRegistry] Config file {filepath} not found. Using defaults.")
            return

        try:
            with open(filepath, 'r') as f:
                data = json.load(f)
            
            p_rules = data.get("profit_analytics", {})
            f_rules = data.get("forecasting", {})
            a_rules = data.get("anomaly_detection", {})
            r_rules = data.get("historical_retention", {})

            cls._rules.target_gross_margin_percent.value = p_rules.get("target_gross_margin_percent", "PLACEHOLDER")
            cls._rules.infrastructure_overhead_usd_per_1k_tokens.value = p_rules.get("infrastructure_overhead_usd_per_1k_tokens", "PLACEHOLDER")
            
            cls._rules.rolling_window_days.value = f_rules.get("rolling_window_days", "PLACEHOLDER")
            cls._rules.exponential_smoothing_alpha.value = f_rules.get("exponential_smoothing_alpha", "PLACEHOLDER")
            
            cls._rules.spike_threshold_percent.value = a_rules.get("spike_threshold_percent", "PLACEHOLDER")
            cls._rules.latency_threshold_ms.value = a_rules.get("latency_threshold_ms", "PLACEHOLDER")
            cls._rules.high_rejection_rate_percent.value = a_rules.get("high_rejection_rate_percent", "PLACEHOLDER")
            
            cls._rules.raw_telemetry_retention_days.value = r_rules.get("raw_telemetry_retention_days", "PLACEHOLDER")
            cls._rules.snapshot_retention_days.value = r_rules.get("snapshot_retention_days", "PLACEHOLDER")

            logger.info(f"[BIRegistry] Successfully loaded BI policies from {filepath}")
        except Exception as e:
            logger.error(f"[BIRegistry] Failed to parse {filepath}: {e}")

    @classmethod
    def get_rules(cls) -> BIRules:
        return cls._rules
