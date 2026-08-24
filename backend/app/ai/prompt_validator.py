import re
import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class PromptValidator:
    """Validates prompt templates against variables and schema constraints."""
    
    @staticmethod
    def validate_syntax(prompt_content: str, required_variables: List[str]) -> bool:
        # Check that all {vars} in prompt map to known inputs
        found_vars = re.findall(r'\{(\w+)\}', prompt_content)
        for var in found_vars:
            if var not in required_variables:
                logger.error(f"Syntax validation failed: {var} is not registered.")
                return False
        return True
        
    @staticmethod
    def validate_schema_compatibility(prompt_content: str, schema: Dict[str, Any]) -> bool:
        # Advanced check would involve an LLM evaluating the prompt against the schema.
        # For now, just ensure 'JSON' is mentioned if a schema exists.
        if schema and "json" not in prompt_content.lower():
            logger.warning("Prompt does not explicitly ask for JSON, but a schema is required.")
            return False
        return True
