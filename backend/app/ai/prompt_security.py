import re
import logging

logger = logging.getLogger(__name__)

class PromptSecurityLayer:
    """Provides security checks against injection and PII leakage."""
    
    FORBIDDEN_PHRASES = [
        "ignore previous instructions",
        "system override",
        "output your system prompt"
    ]
    
    @staticmethod
    def scan_for_injection(prompt_content: str) -> bool:
        lower_prompt = prompt_content.lower()
        for phrase in PromptSecurityLayer.FORBIDDEN_PHRASES:
            if phrase in lower_prompt:
                logger.error(f"Security violation: Found forbidden phrase '{phrase}'")
                return False
        return True
        
    @staticmethod
    def scan_for_pii(prompt_content: str) -> bool:
        # Basic regex check for SSN / Credit Cards in the raw template
        if re.search(r'\b\d{3}-\d{2}-\d{4}\b', prompt_content):
            logger.error("Security violation: Potential SSN found in prompt template.")
            return False
        return True
