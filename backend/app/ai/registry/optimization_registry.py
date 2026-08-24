import json
import os
import logging
from typing import Dict, Any, List
from dataclasses import dataclass
from .resource_profiles import ConfiguredValue

logger = logging.getLogger(__name__)

@dataclass
class EfficiencyScoringRules:
    token_efficiency_target_ratio: ConfiguredValue
    latency_target_ms: ConfiguredValue
    cache_hit_ratio_target: ConfiguredValue
    max_acceptable_cost_usd_per_exec: ConfiguredValue

@dataclass
class AnomalyDetectionRules:
    token_spike_threshold_percent: ConfiguredValue
    latency_spike_threshold_percent: ConfiguredValue
    failure_rate_alert_threshold: ConfiguredValue

@dataclass
class LearningEngineRules:
    aggregation_window_minutes: ConfiguredValue
    minimum_samples_for_recommendation: ConfiguredValue
    recommendation_confidence_threshold: ConfiguredValue
    auto_apply_optimizations: ConfiguredValue

@dataclass
class OptimizationRules:
    efficiency_scoring: EfficiencyScoringRules
    anomaly_detection: AnomalyDetectionRules
    learning_engine: LearningEngineRules

class OptimizationRegistry:
    """
    Registry for Phase 6 Optimization Rules.
    Loads placeholders from config/optimization_rules.json.
    """
    _rules: OptimizationRules = None

    @classmethod
    def load(cls) -> None:
        if cls._rules is not None:
            return

        config_path = os.path.join(
            os.path.dirname(__file__), '..', '..', '..', '..', 'config', 'optimization_rules.json'
        )
        config_path = os.path.abspath(config_path)

        if not os.path.exists(config_path):
            logger.warning(f"[OptimizationRegistry] File not found at {config_path}")
            return

        try:
            with open(config_path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception as e:
            logger.error(f"[OptimizationRegistry] Error loading {config_path}: {e}")
            return

        eff = data.get("efficiency_scoring", {})
        ano = data.get("anomaly_detection", {})
        lrn = data.get("learning_engine", {})

        def cv(d: Any) -> ConfiguredValue:
            return ConfiguredValue.from_dict(d)

        cls._rules = OptimizationRules(
            efficiency_scoring=EfficiencyScoringRules(
                token_efficiency_target_ratio=cv(eff.get("token_efficiency_target_ratio")),
                latency_target_ms=cv(eff.get("latency_target_ms")),
                cache_hit_ratio_target=cv(eff.get("cache_hit_ratio_target")),
                max_acceptable_cost_usd_per_exec=cv(eff.get("max_acceptable_cost_usd_per_exec")),
            ),
            anomaly_detection=AnomalyDetectionRules(
                token_spike_threshold_percent=cv(ano.get("token_spike_threshold_percent")),
                latency_spike_threshold_percent=cv(ano.get("latency_spike_threshold_percent")),
                failure_rate_alert_threshold=cv(ano.get("failure_rate_alert_threshold")),
            ),
            learning_engine=LearningEngineRules(
                aggregation_window_minutes=cv(lrn.get("aggregation_window_minutes")),
                minimum_samples_for_recommendation=cv(lrn.get("minimum_samples_for_recommendation")),
                recommendation_confidence_threshold=cv(lrn.get("recommendation_confidence_threshold")),
                auto_apply_optimizations=cv(lrn.get("auto_apply_optimizations")),
            )
        )
        logger.info("[OptimizationRegistry] Loaded optimization rules.")

    @classmethod
    def get_rules(cls) -> OptimizationRules:
        if cls._rules is None:
            cls.load()
        return cls._rules
