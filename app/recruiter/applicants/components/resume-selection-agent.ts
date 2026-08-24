export interface AIHiringSheet {
  applicant_id: string;
  name: string;
  overall_match_percentage: number;
  technical_skill_alignment: string;
  missing_competencies: string[];
  experience_assessment: string;
  project_relevance: string;
  education_relevance: string;
  certification_analysis: string;
  resume_quality: string;
  strengths: string[];
  risks: string[];
  interview_focus_areas: string[];
  recommended_hiring_priority: "high" | "medium" | "low";
  confidence_score: number;
  final_hiring_recommendation: "strong_yes" | "yes" | "maybe" | "no";
}
// Mock AI generation function removed. The real logic is handled by the backend.
