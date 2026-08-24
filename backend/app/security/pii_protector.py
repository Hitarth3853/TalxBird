import re
import logging

class PIIProtector:
    """
    Detects and masks Personally Identifiable Information (PII) before it hits logs or telemetry.
    """
    
    # Very naive regex for demonstration, a real production system would use AWS Comprehend / Presidio
    PII_PATTERNS = {
        "email": re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'),
        "ssn": re.compile(r'\b\d{3}-\d{2}-\d{4}\b'),
        "phone": re.compile(r'\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b'),
        "credit_card": re.compile(r'\b(?:\d{4}[ -]?){3}\d{4}\b')
    }

    @classmethod
    def mask_text(cls, text: str) -> str:
        if not isinstance(text, str):
            return text
            
        masked_text = text
        for pii_type, pattern in cls.PII_PATTERNS.items():
            if pii_type == "email":
                # Mask email like a***@b***.com
                def mask_email(match):
                    parts = match.group(0).split("@")
                    if len(parts) == 2:
                        return f"{parts[0][0]}***@{parts[1][0]}***.com"
                    return "***@***.com"
                masked_text = pattern.sub(mask_email, masked_text)
            elif pii_type == "ssn":
                masked_text = pattern.sub("***-**-****", masked_text)
            elif pii_type == "phone":
                masked_text = pattern.sub("(***) ***-****", masked_text)
            elif pii_type == "credit_card":
                masked_text = pattern.sub("****-****-****-****", masked_text)
                
        return masked_text

    @classmethod
    def redact_dict(cls, data: dict) -> dict:
        """
        Recursively redact a dictionary.
        """
        redacted = {}
        for k, v in data.items():
            if isinstance(v, dict):
                redacted[k] = cls.redact_dict(v)
            elif isinstance(v, list):
                redacted[k] = [cls.redact_dict(i) if isinstance(i, dict) else (cls.mask_text(i) if isinstance(i, str) else i) for i in v]
            elif isinstance(v, str):
                # Always mask text in dictionary values
                redacted[k] = cls.mask_text(v)
            else:
                redacted[k] = v
        return redacted

    @classmethod
    def sanitize_log_payload(cls, payload: dict) -> dict:
        """
        Entry point for log and telemetry sanitization.
        """
        return cls.redact_dict(payload)
