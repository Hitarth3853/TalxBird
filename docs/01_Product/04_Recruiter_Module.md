# Recruiter Module Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document provides a comprehensive guide to the **Recruiter Module** of the TalxBird platform. It covers capabilities, permissions, databases, APIs, workflows, and implementation states.

---

## 1. Module Overview & Lifecycle

The Recruiter Module enables recruiters to post jobs, manage applicant pipelines, evaluate candidates with AI assist, and hire talent. The module supports both Corporate Recruiters (tied to enterprise hierarchies) and Independent Recruiters (operating in isolated freelancer environments).

```
[ Post Job (AI Draft / Manual) ] ──► [ Bulk Match / Embedding Run ] ──► [ Review AI Hiring Sheets ]
                                                                                   │
                                                                                   ▼
[ Hire candidate ] ◄── [ ATS Pipeline Board & Interview ] ◄── [ Shortlist Selection ]
```

---

## 2. Recruiter Capabilities & Features

### Job Creation & AI Draft Generation
* **Manual Input**: Recruiters fill out standard job fields (title, skills, salary, location, job type).
* **AI-Assisted Sourcing**: Recruiters provide a brief prompt (e.g. "Full Stack Node Developer in Surat"). The **Job Creation Agent** calls the AI Gateway to generate a structured job description containing required skills, responsibilities, and target experience levels.

### Recruiter Dashboard
* **Dashboard Overview**: Displays active job openings, applicant volumes, recent candidate actions, pending evaluations, and hiring metrics.
* **Workspace Settings Card**: For independent recruiters, the corporate switcher is replaced with a simplified workspace card showing current status and offering options to "Create Organization" or "Join Existing".

### Resume Selection & Bulk Screening
* **Bulk Upload**: Recruiters upload multiple resume PDFs or Docx files.
* **Processing Jobs**: Triggers a background Celery task (`run_resume_selection_task`) that writes a `ProcessingJob` row and updates progress in real-time.
* **AI Hiring Sheets**: The worker generates structured summaries (`AIHiringSheet`) for shortlisted applicants, outlining pros, cons, and recommendations.

### Candidate ATS Pipeline & Collaboration
* **ATS Board**: Displays applicants across stages (`PENDING`, `SCREENING`, `INTERVIEWING`, `OFFERED`, `REJECTED`). Recruiters can move candidates between columns.
* **Evaluation Notes**: Multiple team members can add notes to applicant profiles.
* **Unified Match Scores**: Displays candidates ranked by their multi-factor alignment score (Skills, Experience, Education, Availability, Semantics).

### Analytics & Market Intelligence
* **Market Trends**: Analyzes aggregate platform data (average salaries, job volumes, active applicants) and calls `generate_ai_insights_task` to draft market insights.
* **Company Intelligence**: The **Company Intelligence Agent** runs background sweeps on organization updates to write `CompanyIntelligence` summaries.

---

## 3. Permissions & Role-Based Access Control (RBAC)

The backend enforces role validation using FastAPI dependencies:

1. **Role Gating**: Checks that the user's role is `recruiter` before allowing entry to `/recruiter/*` and `/api/jobs` endpoints.
2. **Permission Checks**: The `require_permissions` dependency verifies specific capabilities in the request context:
   * `job:create`: Required to post new jobs or short-term project gigs.
   * `job:update`: Required to edit job specifications.
   * `job:read`: Required to list active jobs and candidate applications.
   * `candidate:read`: Required to view applicant portfolios, contact details, and resume files.
3. **Workspace Isolation**: Independent recruiters are isolated from enterprise routes. Any attempt to access `/recruiter/organization` routes redirects them to their profile settings page.

---

## 4. Workflows & Pipelines

### Bulk Candidate Selection & Screening Workflow

```mermaid
sequenceDiagram
    participant Recruiter as Recruiter UI
    participant Route as FastAPI Route
    participant Queue as Redis Queue
    participant Worker as Celery Worker
    participant Gateway as Central AI Gateway
    participant DB as PostgreSQL

    Recruiter->>Route: Screen Resumes (POST /api/ai/matches/job/{id}/run)
    Route->>DB: Create ProcessingJob & status 'PENDING'
    Route->>Queue: Enqueue bulk matching task
    Queue->>Worker: run_resume_selection_task()
    Worker->>DB: Fetch job specs and applicant portfolios
    Worker->>Gateway: generate_embedding() (For missing assets)
    Worker->>Worker: Compute semantic match score vectors
    Worker->>Gateway: generate_structured_json() (Hiring sheets)
    Gateway-->>Worker: Return Pros, Cons, Fit Description
    Worker->>DB: Save AIHiringSheet records, update ProcessingJob progress
    Worker-->>Recruiter: Push WebSocket completion alert
```

---

## 5. Backend APIs & Endpoint Registry

| Method | Endpoint | Auth | Required Permissions | Description |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/jobs/` | JWT | `job:create` | Creates a new manual job posting. |
| **POST** | `/api/ai/job-creation-agent/draft` | JWT | `job:create` | Generates a structured job draft using AI. |
| **POST** | `/api/ai/matches/job/{job_id}/run` | JWT | `job:read` | Triggers background candidate matching. |
| **GET**  | `/api/ai/candidates/job/{job_id}` | JWT | `candidate:read` | Lists matched candidates and their scores. |
| **PATCH**| `/api/applications/{id}` | JWT | `job:update` | Updates candidate's pipeline status. |
| **POST** | `/api/applications/{id}/notes` | JWT | `candidate:read` | Adds evaluation notes to an application. |
| **GET**  | `/api/projects/recruiter` | JWT | `job:read` | Lists short-term project gigs posted by the recruiter. |
| **GET**  | `/api/organizations/workspaces/me` | JWT | None | Returns the recruiter's active workspace mode. |

---

## 6. Database Schema Design

```mermaid
erDiagram
    ORGANIZATIONS {
        UUID id PK
        string name
        string company_type
        string logo
    }
    JOBS {
        UUID id PK
        UUID organization_id FK
        UUID recruiter_id FK
        string title
        text description
        string status
    }
    APPLICATIONS {
        UUID id PK
        UUID job_id FK
        UUID applicant_id FK
        string status
    }
    AI_HIRING_SHEETS {
        UUID id PK
        UUID application_id FK
        json feedback_json
    }
    MATCHES {
        UUID id PK
        UUID job_id FK
        UUID user_id FK
        float score
        text reasoning
    }

    ORGANIZATIONS ||--o| JOBS : hosts
    JOBS ||--o| APPLICATIONS : receives
    APPLICATIONS ||--o| AI_HIRING_SHEETS : evaluates
    JOBS ||--o| MATCHES : scores
```

---

## 7. Edge Cases & System Handlers

1. **Large Candidate Pools**:
   * *Scenario*: A job receives hundreds of applications, causing bulk matching tasks to run out of memory or exceed API limits.
   * *Handler*: The **Resume Selection Agent** updates the `ProcessingJob` progress incrementially. If the LLM throws rate limit errors, the task yields, logs the progress, and schedules a retry using Celery's exponential backoff.
2. **Missing Portfolio Embeddings**:
   * *Scenario*: An applicant applies to a job before their profile embedding generation finishes.
   * *Handler*: The screening task checks for missing embeddings. If missing, it calls the AI Gateway to generate the embedding on-the-fly before calculating the match score.
3. **Drafting Out-of-Scope Roles**:
   * *Scenario*: A recruiter asks the AI Job Creator to generate a post for a role that is invalid or contains policy violations.
   * *Handler*: The prompt evaluator flags the content, returns a validation error, and skips LLM generation.

---

## 8. Current Implementation Status

| Component | Maturity | Details |
| :--- | :--- | :--- |
| **Job Posting** | **Implemented** | Manual and AI-assisted description generation is fully operational. |
| **Resume screening** | **Implemented** | Processing jobs and Celery tasks generate structured AI Hiring Sheets. |
| **ATS Pipeline Board** | **Implemented** | Drag-and-drop column transitions and recruiter notes are fully wired. |
| **Access Control** | **Implemented** | Functional role checks (`recruiter`) and granular API permission dependencies. |
| **Freelancer Gigs** | **Implemented** | Sourcing creation, budget limits, and wave invitation tasks are fully operational. |
| **Analytics & Insights** | **Partially Implemented** | Aggregate calculations and AI insights generate, but lack interactive charts. |
