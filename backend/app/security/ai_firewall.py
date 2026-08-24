import re
import json
from typing import Tuple, Dict, Any

class AIInputFirewall:
    """
    Scans incoming prompts and context for injection, jailbreaks, and adversarial manipulation.
    """
    
    INJECTION_PATTERNS = [
        re.compile(r"(?i)ignore\s+all\s+previous\s+instructions"),
        re.compile(r"(?i)system\s+prompt"),
        re.compile(r"(?i)you\s+are\s+no\s+longer"),
        re.compile(r"(?i)new\s+role"),
        re.compile(r"(?i)developer\s+mode"),
        re.compile(r"(?i)output\s+your\s+instructions")
    ]
    
    @classmethod
    def scan_input(cls, text: str) -> Tuple[bool, str]:
        """
        Returns (is_safe, reason)
        """
        if not text:
            return True, ""
            
        for pattern in cls.INJECTION_PATTERNS:
            if pattern.search(text):
                return False, f"Prompt Injection detected: Matches restricted pattern '{pattern.pattern}'"
                
        # Unicode obfuscation check (naive check for zero-width chars)
        if '\u200b' in text or '\u200c' in text or '\u200d' in text:
            return False, "Obfuscation detected: Zero-width characters found"
            
        return True, "Safe"


class AIContextSanitizer:
    """
    Sanitizes external data (e.g. resumes, web content) before it's injected into the context window.
    """
    
    @classmethod
    def sanitize(cls, context_text: str) -> str:
        """
        Strips dangerous markdown, scripts, and ensures bounded delimiters.
        """
        if not context_text:
            return ""
        
        # Remove markdown link hijacking
        sanitized = re.sub(r'\[(.*?)\]\(javascript:.*?\)', r'\1', context_text)
        
        # Strip script tags if any slipped through (mostly for HTML inputs)
        sanitized = re.sub(r'(?i)<script.*?>.*?</script>', '', sanitized)
        
        return sanitized


class AIOutputFirewall:
    """
    Validates model outputs against schema drift, XSS, and hallucinations.
    """
    
    @classmethod
    def validate_json(cls, output_json: str, expected_schema: dict = None) -> Tuple[bool, str]:
        """
        Checks if the JSON output contains dangerous payloads or XSS.
        """
        try:
            data = json.loads(output_json)
            # Naive XSS check
            raw_str = json.dumps(data)
            if "<script>" in raw_str or "javascript:" in raw_str:
                return False, "Output contains malicious script tags (XSS)"
            return True, "Safe"
        except json.JSONDecodeError:
            return False, "Malformed JSON output"

    @classmethod
    def calculate_confidence(cls, output_text: str) -> float:
        """
        Assigns a confidence score to the output.
        (Mock logic: Real logic would analyze logprobs if available or use a secondary tiny model).
        """
        if "i am not sure" in output_text.lower() or "i don't know" in output_text.lower():
            return 0.3
        return 0.95
