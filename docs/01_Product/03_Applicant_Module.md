# Applicant Module Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document provides a comprehensive guide to the **Applicant (Candidate) Module** of the TalxBird platform. It covers authentication, profiles, workflows, APIs, databases, edge cases, and implementation states.

---

## 1. Module Overview & Lifecycle

The Applicant Module manages the candidate experience on the TalxBird platform. It guides candidates through registration, profile parsing, Career DNA indexing, active job matching, and automated applications.

```
[ Signup / Registration ] ──► [ Resume Upload & Parse ] ──► [ Career DNA Indexing ]
                                                                     │
                                                                     ▼
[ Notification / Offer ] ◄── [ Auto-Apply / Interview ] ◄── [ Semantic Match Run ]
```

---

## 2. Core Functional Components

### Registration & Authentication
* **Registration**: Candidates register using their name, email, and password. The registration endpoint verifies details and defaults their role to `applicant`.
* **Authentication**: Employs stateless JSON Web Tokens (JWT) signed by a server-side secret. Token payloads store the user ID and role, which are checked by the `get_current_user` dependency.

### Profile Management
* **Data Schema**: Stored within the `User.profile` JSON column. This flexible schema records basic details (phone, timezone), educational history, work history, skills lists, hourly rates, and target job roles.
* **Profile Health Score**: Evaluates fields (e.g. bio, education, skills, resume presence) to calculate a completeness percentage on the dashboard.

### Resume Lifecycle
* **Text Extraction**: Converts PDF or Docx files into plain text.
* **Structured Parsing**: Prompts the AI Gateway to extract text into structured JSON matching the profile schema.
* **Regex Fallback**: Uses regex search parameters to parse emails, phones, and skills when the AI Gateway is offline.

### Portfolio Generation
* **Applicant Portfolio Agent**: An asynchronous Celery task (`generate_applicant_portfolio`) that gathers profile fields and active resume text.
* **Immutability & Versioning**: Generates a state hash (`compute_state_hash`) of the inputs. If the hash changes, the agent creates a new `ApplicantPortfolio` record and increments the version number. Older versions are archived (`is_active = False`).

### Career DNA Indexing
* **Metadata Schema**: Captures timezone offsets, hours of availability, target rates, and skill tags.
* **Embeddings**: Converts the portfolio text into high-dimensional vectors stored in the user profile to support semantic searches.

### Applicant Dashboard
* **Dashboard Overview**: Displays matched jobs, match score explanations, active applications, and system alerts.
* **Real-time Updates**: Integrates WebSockets to push new match and shortlist alerts to candidates.

### Job Applications & Saved Jobs
* **Application Stages**: Tracks applications through workflow stages: `PENDING`, `SCREENING`, `INTERVIEWING`, `OFFERED`, `REJECTED`.
* **Saved Jobs**: Allows candidates to bookmark positions. Bookmarks write to `SavedJob` and emit `SavedJobEvent` analytics logs.

---

## 3. Workflows & User Journeys

### Resume Parsing & DNA Indexing Workflow

```mermaid
sequenceDiagram
    participant Candidate as Applicant UI
    participant Route as FastAPI Route
    participant Gateway as Central AI Gateway
    participant DB as PostgreSQL
    participant Worker as Celery Worker

    Candidate->>Route: Upload Resume (PATCH /api/resumes)
    Route->>Route: extract_resume_text()
    Route->>Gateway: generate_embedding(resume_text)
    Gateway-->>Route: Return Embedding Vector
    Route->>DB: Update User.profile (Save embedding)
    Route->>Worker: Trigger generate_applicant_portfolio()
    Worker->>Gateway: generate_structured_json()
    Gateway-->>Worker: Return Structured Portfolio JSON
    Worker->>DB: Save ApplicantPortfolio & CareerDNA records
    Worker-->>Candidate: Push WebSocket Notification
```

---

## 4. Frontend Screens & Navigation

The Applicant experience is hosted across the following client-side routes:

1. **Sign Up & Log In (`/register`, `/login`)**
   * *Purpose*: Handles authentication and onboarding role selection.
2. **Dashboard (`/applicant/dashboard`)**
   * *Purpose*: Displays matching jobs, profile completeness, and active applications.
3. **Profile Settings (`/applicant/settings`)**
   * *Purpose*: Manages contact details, privacy flags, resume uploads, and auto-apply thresholds.
4. **AI Assistant (`/applicant/ai-agent`)**
   * *Purpose*: Displays Career DNA details, skills analysis, and automated application history.
5. **Job Search & Detail View (`/jobs`, `/jobs/[id]`)**
   * *Purpose*: Provides semantic search, match score breakdowns, and job application submission.

---

## 5. Backend APIs & Endpoint Registry

| Method | Endpoint | Auth | Request Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Public | Name, Email, Password, Role | Registers a user account. |
| **POST** | `/api/auth/login` | Public | Email, Password | Authenticates user and returns JWT token. |
| **PATCH**| `/api/resumes/` | JWT | FormData (file upload) | Uploads and parses candidate resume. |
| **GET**  | `/api/portfolios/me` | JWT | None | Returns the active `ApplicantPortfolio` record. |
| **GET**  | `/api/applications/me` | JWT | None | Lists candidate's job applications. |
| **POST** | `/api/applications/` | JWT | JobID, CoverLetter | Submits a manual job application. |
| **GET**  | `/api/saved_jobs/` | JWT | None | Lists candidate's saved/bookmarked jobs. |
| **POST** | `/api/saved_jobs/{job_id}` | JWT | None | Bookmarks a job posting. |

---

## 6. Database Schema Design

```mermaid
erDiagram
    USERS {
        UUID id PK
        string email
        string password_hash
        string role
        json profile
    }
    RESUMES {
        UUID id PK
        UUID user_id FK
        string file_name
        string file_path
        text extracted_text
    }
    PORTFOLIOS {
        UUID id PK
        UUID user_id FK
        integer version
        string source_hash
        boolean is_active
        json content
    }
    APPLICATIONS {
        UUID id PK
        UUID job_id FK
        UUID applicant_id FK
        string status
        text cover_letter
    }
    SAVED_JOBS {
        UUID id PK
        UUID user_id FK
        UUID job_id FK
    }

    USERS ||--o| RESUMES : uploads
    USERS ||--o| PORTFOLIOS : owns
    USERS ||--o| APPLICATIONS : submits
    USERS ||--o| SAVED_JOBS : bookmarks
```

---

## 7. Edge Cases & System Handlers

1. **Malformatted Resumes**:
   * *Scenario*: Uploaded resume PDFs contain encrypted text, images only, or scanning errors.
   * *Handler*: Text extraction returns an empty string or throws an exception. The system logs a warning, alerts the user, and skips portfolio generation.
2. **Missing AI API Key**:
   * *Scenario*: `OPENAI_API_KEY` is missing from backend environment variables.
   * *Handler*: The parsing route catches the key error and falls back to regex-based text extraction (`parse_resume_content`), writing match categories to the database.
3. **Concurrent Auto-Apply Tasks**:
   * *Scenario*: A candidate updates their profile, triggering concurrent background matching runs that match and apply to the same job.
   * *Handler*: The database schema enforces a unique constraint on `(job_id, applicant_id)` inside the `Application` table, rejecting duplicate submissions.

---

## 8. Current Implementation Status

| Component | Maturity | Details |
| :--- | :--- | :--- |
| **Authentication & Registration** | **Implemented** | Functional JWT tokens, role validation, and secure password hashing. |
| **Profile Management** | **Implemented** | Flexible JSON profiles and frontend settings configurations. |
| **Resume Extraction & Parsing** | **Implemented** | Functional regex parsing fallback when LLM integrations are offline. |
| **Portfolio Agent** | **Implemented** | Celery tasks compile and version portfolios based on input changes. |
| **Semantic Matching** | **Implemented** | Computes match vectors across skills, experience, availability, and timezone. |
| **Autonomous Apply** | **Implemented**| Celery worker submits applications automatically when threshold scores are met. |
| **Real-time Notifications** | **Implemented** | WebSocket endpoints push real-time matching and application updates to active clients. |
| **Saved Jobs** | **Implemented** | Database structures support saved jobs and bookmark analytics logs. |
