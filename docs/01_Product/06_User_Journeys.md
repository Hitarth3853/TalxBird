# User Journeys & Workflow Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document details the **User Journeys** and core workflow paths on the TalxBird platform. It covers screen transitions, decision points, API calls, database updates, and AI queries for Applicants, Recruiters, Company Admins, and Platform Admins.

---

## 1. Applicant (Candidate) User Journey

The Candidate journey focuses on profile onboarding, Career DNA extraction, matching, and job application.

### Journey Flowchart
```mermaid
flowchart TD
    Start([1. Landing Page]) --> Reg[2. Register Page]
    Reg --> Login[3. Login Page]
    Login --> Setup[4. Profile Settings]
    Setup -->|Upload Resume| Parse[5. AI Resume Parsing]
    Parse --> DNA[6. Career DNA Indexing]
    DNA --> Dash[7. Applicant Dashboard]
    Dash -->|View Recommended Jobs| MatchDetail[8. Match Score Details]
    MatchDetail -->|Decision: Manual or Auto-Apply| AppSubmit[9. Submit Application]
    AppSubmit --> Hired([10. Hired Alert])
```

### Steps & Technical Transitions

#### Step 1: Account Creation & Onboarding
* **Screens Visited**: `/register` → `/login`.
* **Decision Point**: User selects `applicant` role.
* **API Calls**: `POST /api/auth/register` → `POST /api/auth/login`.
* **Database Updates**: Inserts record into `users` table.

#### Step 2: Resume Parsing & Portfolio Setup
* **Screens Visited**: `/applicant/settings`.
* **Decision Point**: Candidate uploads a PDF resume.
* **API Calls**: `PATCH /api/resumes/`.
* **AI Queries**: Prompts `AIGateway` to generate a structured profile and text embeddings.
* **Database Updates**: Inserts into `resumes` and `ApplicantPortfolio`.

#### Step 3: Job Discovery & Application
* **Screens Visited**: `/applicant/dashboard` → `/jobs/[id]`.
* **Decision Point**: Candidate applies to a role or configures auto-apply settings.
* **API Calls**: `POST /api/applications/` or automatic trigger.
* **Database Updates**: Inserts into `applications` and `CareerAgentActivity`.

---

## 2. Recruiter User Journey

The Recruiter journey focuses on job creation, candidate screening, and pipeline management.

### Journey Flowchart
```mermaid
flowchart TD
    Start([1. Registration]) --> Setup[2. Onboarding Setup]
    Setup -->|Decision: Corporate vs Independent| Mode[3. Resolve Workspace Mode]
    Mode --> Dash[4. Recruiter Dashboard]
    Dash --> Post[5. Job Post Workspace]
    Post -->|Trigger AI description| Draft[6. AI Job Draft Generation]
    Draft --> Screen[7. Candidate Screening Panel]
    Screen -->|Run match Celery task| Sheet[8. Review AI Hiring Sheets]
    Sheet --> Pipeline[9. ATS Pipeline Board]
    Pipeline -->|Move columns| Hire([10. Final Hire])
```

### Steps & Technical Transitions

#### Step 1: Workspace Selection
* **Screens Visited**: `/register` → `/recruiter/setup`.
* **Decision Point**: User selects Corporate Organization or Independent Recruiter.
* **API Calls**: `POST /api/organizations/`.
* **Database Updates**: Inserts `Organization` and `OrganizationMember`.

#### Step 2: Job Creation
* **Screens Visited**: `/recruiter/post-job`.
* **Decision Point**: Recruiter inputs requirements or requests an AI draft.
* **API Calls**: `POST /api/ai/job-creation-agent/draft` → `POST /api/jobs/`.
* **AI Queries**: Prompts the gateway using the job schema.
* **Database Updates**: Inserts `Job` record.

#### Step 3: Candidate Evaluation
* **Screens Visited**: `/recruiter/ai-resume-selector`.
* **Decision Point**: Recruiter triggers screening and reviews matching candidates.
* **API Calls**: `POST /api/ai/matches/job/{id}/run` → `GET /api/ai/candidates/job/{id}`.
* **AI Queries**: Compiles structured `AIHiringSheet` summaries.
* **Database Updates**: Inserts `AIHiringSheet`, updates `ProcessingJob` progress.

---

## 3. Company Admin User Journey

The Company Admin manages workspaces, company verification, and public branding profiles.

### Journey Flowchart
```mermaid
flowchart TD
    Start([1. Setup Org]) --> Manage[2. Org Settings]
    Manage --> Branch[3. Branches & Divisions]
    Branch --> Verify[4. Submit Verification Request]
    Verify --> Branding[5. Configure Public Branding]
    Branding --> Pool[6. Manage Talent Pools]
```

### Steps & Technical Transitions
1. **Org Setup**: Recruiter registers a company workspace.
   * *API Calls*: `POST /api/organizations/`.
   * *Database Updates*: Inserts `Organization` and default `Branch`.
2. **Branding Configuration**: Uploads custom banners, logos, and culture highlights.
   * *Screens Visited*: `/recruiter/settings/organization/profile`.
   * *Database Updates*: Updates the company's `logo` and `banner` columns.
3. **Verification**: Submits corporate documents for verification.
   * *API Calls*: `POST /api/organizations/verify`.
   * *Database Updates*: Inserts `VerificationRequest` (status `PENDING`).

---

## 4. Platform Admin User Journey

The Admin journey focuses on system status tracking, company verification approvals, and moderation.

### Journey Flowchart
```mermaid
flowchart TD
    Start([1. Admin Login]) --> Dash[2. Admin Dashboard]
    Dash --> Verify[3. Verification Queue]
    Verify -->|Approve/Reject| Audit[4. Write Security Audit Log]
    Dash --> Moderate[5. Moderate User Reports]
    Moderate --> System[6. Edit System Settings]
```

### Steps & Technical Transitions
1. **Verification Moderation**: Reviews submitted documentation.
   * *API Calls*: `GET /api/admin/verifications` → `PATCH /api/admin/verifications/{id}`.
   * *Database Updates*: Updates `VerificationRequest` and sets the company's verified status.
2. **User Moderation**: Resolves candidate reports.
   * *API Calls*: `GET /api/admin/reports` → `PATCH /api/admin/reports/{id}/resolve`.
   * *Database Updates*: Updates `Report` status and creates a `SecurityAuditLog` entry.
