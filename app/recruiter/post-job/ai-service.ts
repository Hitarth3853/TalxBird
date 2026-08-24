// AI Service for Job Creation Agent
// Connects directly to the decoupled backend `job_creation_agent` service.

import { apiClient } from "@/lib/api-client"

export interface JobDraft {
  title: string;
  department: string;
  location: string;
  type: string;
  workMode: "Remote" | "Hybrid" | "On-Site";
  experienceLevel: "Entry Level" | "Mid-Level" | "Senior" | "Lead / Principal";
  minimumYearsExperience: string;
  salary: string;
  showSalary: boolean;
  description: string;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
  mustHaveSkills: string[];
  niceToHaveSkills: string[];
  screeningQuestions: string[];
  certificationsAndLicenses: string[];
  hiringProcess: string[];
  applicationDeadline: string;
  maxApplicants: number | "";
}

export const getEmptyJobDraft = (): JobDraft => ({
  title: "",
  department: "",
  location: "",
  type: "",
  workMode: "Hybrid",
  experienceLevel: "Mid-Level",
  minimumYearsExperience: "",
  salary: "",
  showSalary: true,
  description: "",
  requirements: [],
  responsibilities: [],
  benefits: [],
  mustHaveSkills: [],
  niceToHaveSkills: [],
  screeningQuestions: [],
  certificationsAndLicenses: [],
  hiringProcess: [],
  applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  maxApplicants: ""
});

/**
 * Parses user natural language prompt and communicates with backend Job Creation Agent
 */
export async function generateJobFromPrompt(prompt: string, currentDraft: JobDraft): Promise<JobDraft> {
  return apiClient.post("/v1/job-creation-agent/draft", { prompt, current_draft: currentDraft });
}

/**
 * Simulates document parsing logic via backend Job Creation Agent
 */
export async function generateJobFromDocument(fileName: string): Promise<JobDraft> {
  return apiClient.post("/v1/job-creation-agent/parse-document", {
    file_name: fileName,
    extracted_text: "Extracted mock document text."
  });
}
