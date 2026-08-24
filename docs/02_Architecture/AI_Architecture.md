# AI Architecture & Agent Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document details the **Artificial Intelligence (AI) Architecture** of the TalxBird platform. It covers the core AI Gateway, prompt management, cost controls, and provides an in-depth audit of every AI Agent in the codebase.

---

## 1. Core AI Gateway Infrastructure

The platform routing mechanism centers around `AIGateway`, which acts as the unified entry point for all LLM and embedding operations:

```
  ┌────────────────────────────────────────────────────────┐
  │                       AIGateway                        │
  │     Central entrypoint, prompts, caching, metrics      │
  └───────────────────────────┬────────────────────────────┘
                              │
                              ▼
  ┌────────────────────────────────────────────────────────┐
  │                      ModelRouter                       │
  │        Selects provider (OpenAI / stubbed others)      │
  └───────────────────────────┬────────────────────────────┘
                              │
                              ▼
  ┌────────────────────────────────────────────────────────┐
  │                     OpenAIProvider                     │
  │       Calls AsyncOpenAI for structured JSON/embeds     │
  └────────────────────────────────────────────────────────┘
```

* **Model Router**: Loads the preferred model from the registry (defaults to OpenAI).
* **AI Cache**: A local in-memory storage dictionary that checks for duplicate prompts.
* **Cost Manager**: Evaluates estimated costs and logs token metrics to `LedgerTransaction` post-execution.
* **Prompt Manager**: Renders static system instructions and templates.
* **JSON Parser**: Validates and parses LLM outputs.

---

## 2. Agent Orchestration

```mermaid
flowchart TD
    subgraph Sourcing ["Recruitment Sourcing Flow"]
        JobPrompt[Recruiter Prompt / Document] -->|Trigger| JobAgent[Job Creation Agent]
        JobAgent -->|Structured Draft| JobDB[(PostgreSQL Jobs)]
        JobDB -->|New Job Event| Fanout[New Job Fanout Orchestrator]
    end

    subgraph Evaluation ["Evaluation & Matching Flow"]
        Fanout -->|Match Run| MatchEngine[Matching Engine]
        Resume[Resume PDF] -->|Trigger| PortAgent[Applicant Portfolio Agent]
        PortAgent -->|Career DNA| UserDB[(PostgreSQL Users)]
        UserDB -->|Match Run| MatchEngine
        MatchEngine -->|Calculate Weights| MatchDB[(PostgreSQL Matches)]
        MatchDB -->|Score >= 90%| AutoApply[Autonomous Apply Engine]
        MatchDB -->|Recruiter Bulk Run| ResumeAgent[Resume Selection Agent]
        ResumeAgent -->|AI Hiring Sheets| SheetDB[(PostgreSQL Hiring Sheets)]
    end

    subgraph Intelligence ["Market & Org Intelligence Flow"]
        UserDB -->|Analyze Metrics| MarketAgent[Market Analytics Agent]
        JobDB -->|Analyze Metrics| MarketAgent
        JobDB -->|Analyze Company| CompAgent[Company Intelligence Agent]
    end
```

---

## 3. AI Agent Detailed Inventory

---

### 1) Applicant Portfolio Agent
* **Purpose**: Generates a structured profile portfolio representing candidate experience, education, and skills.
* **Trigger**: Candidate uploads a new resume, modifies their profile fields, or requests portfolio regeneration.
* **Input**: Active resume text, profile JSON, and previous portfolio state hashes.
* **Output**: Structured portfolio JSON matching the user schema.
* **Workflow**:
  1. Celery task checks the state hash.
  2. If unchanged, the execution is skipped.
  3. If changed, the task calls `AIGateway.generate_structured_json`.
  4. Deactivates older portfolios, saves the new record, and pushes a WebSocket notification.
* **Prompt**: Configured statically in `PromptManager` (defines system guidelines for summarizing text).
* **Tools**: None.
* **Memory**: None.
* **Database**: Reads `User`, `Resume`; writes `ApplicantPortfolio`, `Notification`.
* **Models**: `gpt-4o-mini` (preferred).
* **Fallback**: Bypasses execution if text extraction returns empty fields.
* **Latency**: ~1,500ms – 3,000ms.
* **Cost**: Input tokens + output tokens logged to ledger transactions.
* **Status**: **Implemented**.
* **Future Improvements**: Support multi-lingual resume parsing.

---

### 2) Resume Selection Agent
* **Purpose**: Evaluates candidate suitability and drafts hiring sheets during bulk screening.
* **Trigger**: A recruiter runs candidate screening for a job.
* **Input**: Target job requirements, applicant portfolios, and resume text.
* **Output**: Candidate match ratings and structured evaluation feedback (pros, cons, fit).
* **Workflow**:
  1. Recruiter triggers screening, creating a `ProcessingJob`.
  2. Background worker retrieves candidate portfolios.
  3. Generates embeddings to compute semantic similarities.
  4. Calls `AIGateway` to generate a hiring sheet for each candidate.
* **Prompt**: Evaluates candidates against specific skill levels, job durations, and availability.
* **Tools**: None.
* **Memory**: None.
* **Database**: Reads `Job`, `ApplicantPortfolio`; writes `AIHiringSheet`, `ProcessingJob`.
* **Models**: `gpt-4o` (preferred).
* **Fallback**: Returns a default hiring sheet (`FallbackEngine.get_fallback_hiring_sheet`).
* **Latency**: ~3,000ms – 6,000ms.
* **Cost**: Highly variable depending on pool size.
* **Status**: **Implemented**.
* **Future Improvements**: Implement candidate batching to reduce token costs.

---

### 3) Matching Engine
* **Purpose**: Evaluates candidate fit and generates explanation details.
* **Trigger**: Profile changes, new job postings, or manual matching requests.
* **Input**: Job requirements, candidate Career DNA, and timezone details.
* **Output**: Match rating score and textual match explanations.
* **Workflow**:
  1. Computes weighted scores across skills, experience, education, availability, and timezone.
  2. Optionally calls `AIGateway` to generate a textual match explanation.
  3. Saves the `Match` record. If the score is >= 90%, it triggers the auto-apply task.
* **Prompt**: Summarizes fit matches and identifies skill gaps.
* **Tools**: None.
* **Memory**: None.
* **Database**: Reads `Job`, `User`; writes `Match`.
* **Models**: `gpt-4o-mini` (preferred).
* **Fallback**: Returns deterministic match scores without explanation texts.
* **Latency**: ~1,000ms – 2,000ms.
* **Cost**: Low (LLM call is optional).
* **Status**: **Implemented**.
* **Future Improvements**: Cache match calculations to avoid redundant evaluations.

---

### 4) Company Intelligence Agent
* **Purpose**: Compiles profile summaries and hiring analytics for companies.
* **Trigger**: Company profile updates or scheduled pipeline runs.
* **Input**: Company description, location, industry, and open job postings.
* **Output**: Structured company intelligence profiles.
* **Workflow**:
  1. Gathers active postings and company metadata from the database.
  2. Compares hashes to skip execution if unchanged.
  3. Prompts the gateway to generate a company overview and analytics summary.
  4. Saves the results to `CompanyIntelligence`.
* **Prompt**: Summarizes company mission, vision, benefits, and team structures.
* **Tools**: None.
* **Memory**: None.
* **Database**: Reads `Company`, `Job`; writes `CompanyIntelligence`.
* **Models**: `gpt-4o-mini` (preferred).
* **Fallback**: Returns static company details.
* **Latency**: ~2,000ms – 4,000ms.
* **Cost**: Minimal.
* **Status**: **Implemented**.
* **Future Improvements**: Integrate external datasets (e.g. LinkedIn, Crunchbase) to enrich company profiles.

---

### 5) Job Creation Agent
* **Purpose**: Generates structured job drafts from basic text prompts.
* **Trigger**: Recruiter requests a draft from the job creation workspace.
* **Input**: User prompt (e.g., job role details) or uploaded files.
* **Output**: Structured job posting JSON containing requirements, skills, and salaries.
* **Workflow**:
  1. Receives input parameters from the frontend.
  2. Prompts the gateway using the job schema.
  3. Returns the structured draft to the recruiter for review.
* **Prompt**: Standardizes job descriptions to attract top talent.
* **Tools**: None.
* **Memory**: None.
* **Database**: Writes `Job` (after manual review and save).
* **Models**: `gpt-4o-mini` (preferred).
* **Fallback**: Returns a blank job form.
* **Latency**: ~2,000ms – 3,500ms.
* **Cost**: Moderate.
* **Status**: **Implemented**.
* **Future Improvements**: Parse job files (PDF/Docx) to extract requirements automatically.

---

### 6) Market Analytics Agent
* **Purpose**: Generates market reports and hiring trends summaries.
* **Trigger**: Request from the analytics dashboard or scheduled cache refreshes.
* **Input**: Platform database metrics (salary ranges, candidate locations, match trends).
* **Output**: Textual hiring insights and market reports.
* **Workflow**:
  1. Performs SQL aggregations on active jobs, matches, and salaries.
  2. Passes aggregated statistics to the gateway.
  3. Saves the generated insights to the system cache.
* **Prompt**: Identifies hiring patterns, skill demands, and salary variations.
* **Tools**: None.
* **Memory**: None.
* **Database**: Reads `Job`, `Match`, `User`.
* **Models**: `gpt-4o` (preferred).
* **Fallback**: Returns raw SQL metrics without textual summaries.
* **Latency**: ~3,000ms – 5,000ms.
* **Cost**: High.
* **Status**: **Implemented**.
* **Future Improvements**: Implement localized analytics by city and state.

---

### 7) Recruiter Agent
* **Purpose**: Generates candidate shortlists and overview reports for recruiters.
* **Trigger**: Recruiter clicks "Run Recruiter Agent" for a job.
* **Input**: Job specs, candidate matches, and profile details.
* **Output**: Structured candidate evaluation reports.
* **Workflow**:
  1. Gathers candidate records from the database.
  2. Prepares prompt payload within token limits.
  3. Performs a synchronous call to the gateway.
  4. Returns the report for display.
* **Prompt**: Ranks candidates and explains why they fit or mismatch the role.
* **Tools**: None.
* **Memory**: None.
* **Database**: Reads `Job`, `Match`, `User`.
* **Models**: `gpt-4o` (preferred).
* **Fallback**: Returns a ranked candidate list.
* **Latency**: ~4,000ms – 8,000ms (synchronous block).
* **Cost**: High.
* **Status**: **Implemented**.
* **Future Improvements**: Convert to an asynchronous task to avoid HTTP timeout errors.

---

### 8) Campaign Auditor Agent
* **Purpose**: Reviews ad copy and campaign details for grammar and policy compliance.
* **Trigger**: Advertiser submits or updates an ad campaign.
* **Input**: Headline, copy description, target industry, and banner details.
* **Output**: structured ad evaluation (CTR estimate, grammar check, policy flags).
* **Workflow**:
  1. Gathers campaign input fields.
  2. Prompts the gateway to audit the ad.
  3. Saves results. If flagged, the campaign is held for admin review.
* **Prompt**: Identifies offensive language, false claims, and spam.
* **Tools**: None.
* **Memory**: None.
* **Database**: Reads and writes `AdvertisementCampaign`.
* **Models**: `gpt-4o-mini` (preferred).
* **Fallback**: Automatically approves ads if the AI is offline.
* **Latency**: ~1,500ms – 3,000ms.
* **Cost**: Minimal.
* **Status**: **Implemented**.
* **Future Improvements**: Integrate dynamic CTR suggestions based on previous campaign performance.
