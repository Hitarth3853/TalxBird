from typing import Any

class SecurityPolicyRegistry:
    """
    Centralized configuration for security rules.
    Eliminates hardcoded security values and enables dynamic updates.
    """
    
    _POLICIES = {
        "auth.max_failed_logins": 5,
        "auth.lockout_duration_minutes": 15,
        "session.max_concurrent": 3,
        "file.max_size_mb": 10,
        "ai.max_violations_per_hour": 3,
        "ai.suspension_duration_hours": 24,
        "compliance.retention_days_applicant": 365,
        "compliance.retention_days_telemetry": 90,
    }

    @classmethod
    def get(cls, key: str, default: Any = None) -> Any:
        return cls._POLICIES.get(key, default)

    @classmethod
    def update(cls, key: str, value: Any):
        """
        Dynamically update a policy (e.g. via an Admin Dashboard).
        """
        cls._POLICIES[key] = value
