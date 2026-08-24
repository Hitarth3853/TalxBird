class FallbackEngine:
    """Handles deterministic/template-based implementations as graceful fallbacks."""
    
    @staticmethod
    def get_fallback_hiring_sheet(applicant_name: str, score: float, reasons: list, risks: list, details: dict) -> dict:
        """Deterministic fallback for Resume Selection Agent when AI is unavailable."""
        from datetime import datetime
        return {
            "version": "1.0",
            "generated_at": datetime.utcnow().isoformat(),
            "provider": "deterministic-fallback",
            "summary": {
                "fit_score": score,
                "recommendation": "Interview" if score > 0.6 else "Hold",
                "executive_summary": f"Fallback evaluation generated for {applicant_name}. Match score: {score:.2f}."
            },
            "alignment": {
                "strong_matches": reasons or ["Matches core requirements"],
                "missing_skills": risks or ["No major risks identified"]
            },
            "experience_evaluation": {
                "relevance": "Moderate",
                "seniority_match": True,
                "red_flags": []
            },
            "evidence_references": [
                {"source": "local_fallback", "type": "system_generated", "confidence": 1.0}
            ],
            "recruiter_guidance": {
                "suggested_questions": ["Can you describe your most recent relevant project?"],
                "next_steps": "Review resume manually"
            }
        }
