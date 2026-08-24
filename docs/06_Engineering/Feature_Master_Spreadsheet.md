# Feature Inventory Report: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document lists every core feature implemented in the TalxBird repository. Each entry covers the purpose, problems solved, target users, descriptions, business logic, endpoints, schemas, AI utilization, dependencies, limitations, and future improvements.

---

## Index of Features
1. [Candidate Onboarding & Career DNA Indexing](#1-candidate-onboarding--career-dna-indexing)
2. [AI Resume Parser & Profile Optimizer](#2-ai-resume-parser--profile-optimizer)
3. [Independent Recruiter Workspace Mode](#3-independent-recruiter-workspace-mode)
4. [Enterprise Organization Hierarchies](#4-enterprise-organization-hierarchies)
5. [Job Posting & AI Job Draft Generation](#5-job-posting--ai-job-draft-generation)
6. [Multi-Factor Candidate Semantic Matching](#6-multi-factor-candidate-semantic-matching)
7. [AI Hiring Sheets & Resume Screening](#7-ai-hiring-sheets--resume-screening)
8. [Autonomous Application Engine](#8-autonomous-application-engine)
9. [Freelance Project Gig Sourcing](#9-freelance-project-gig-sourcing)
10. [Targeted Advertisement Campaigns](#10-targeted-advertisement-campaigns)
11. [AI Budget Engine & Ledger Registry](#11-ai-budget-engine--ledger-registry)
12. [Collaboration ATS pipelines & Candidate Notes](#12-collaboration-ats-pipelines--candidate-notes)
13. [WebSocket Real-Time Notification Delivery](#13-websocket-real-time-notification-delivery)
14. [Subscription Billing & Wallet Topups](#14-subscription-billing--wallet-topups)
15. [User Authentication & Role-Based Access Control](#15-user-authentication--role-based-access-control)

---

### 1. Candidate Onboarding & Career DNA Indexing

* **Feature Name**: Candidate Onboarding & Career DNA Indexing
* **Purpose**: Maps raw candidate resume files and profile fields into a structured, machine-readable database representation of capabilities.
* **Problem Solved**: Solves the issue of keyword-based candidate searches failing to match underlying competencies or candidate intent.
* **Target User**: Applicants (Candidates).
* **Description**: Candidates fill out demographic details and upload their resumes. The platform translates this information into a structured **Career DNA** representation containing experiences, skills, work styles, and availability parameters.
* **Business Logic**:
  * On resume upload, candidate profile fields are created.
  * Extracted text is fed to embedding generators.
  * Compares state hash (`compute_state_hash`) before calling the LLM; if unchanged, portfolio generation is skipped.
* **Frontend Pages**:
  * `app/register/page.tsx`
  * `app/applicant/settings/page.tsx`
  * `app/applicant/dashboard/page.tsx`
* **Backend APIs**:
  * `PATCH /api/resumes/`
  * `GET /api/portfolios/me`
* **Database Tables**:
  * `users` (specifically the `profile` and `role` fields)
  * `ApplicantPortfolio`
  * `CareerDNA`
* **AI Usage**: 
  * Generates profile text embeddings via the central AI Gateway.
  * Evaluates and formats structured portfolios using `applicant_portfolio_agent`.
* **Current Status**: **Implemented**.
* **Dependencies**: FastAPI, SQLAlchemy, OpenAI API (for embeddings), Celery (background task).
* **Limitations**: Relies on a character-to-token heuristic (1 token ≈ 4 characters) instead of a tokenizer.
* **Future Improvements**: Integrate direct vector database storage for Career DNA to support high-frequency semantic searches.

---

### 2. AI Resume Parser & Profile Optimizer

* **Feature Name**: AI Resume Parser & Profile Optimizer
* **Purpose**: Automatically extracts text from uploaded PDF/Docx resumes and translates it into structured profile sections (education, skills, work history).
* **Problem Solved**: Saves applicants time spent manually typing resume data into profile forms.
* **Target User**: Applicants (Candidates) & Recruiters uploading client profiles.
* **Description**: Parses uploaded resume documents. When configured, an LLM extracts data using structured JSON schemas. If the API is missing or fails, a regex-based parser serves as a fallback.
* **Business Logic**:
  * Inspects `OPENAI_API_KEY`.
  * If valid, runs `AIGateway.generate_structured_json` using a profile parser prompt.
  * If invalid, triggers `parse_resume_content` (regex extraction of email, skills, and phone numbers).
* **Frontend Pages**:
  * `app/applicant/settings/page.tsx`
* **Backend APIs**:
  * `POST /api/ai/parse-profile`
* **Database Tables**:
  * `User` (writes directly to the JSON `profile` column)
* **AI Usage**: Uses LLM JSON structured generation with strict schemas.
* **Current Status**: **Implemented** (with regex fallbacks).
* **Dependencies**: AIGateway, JSON Parser.
* **Limitations**: Large resumes with complex designs may fail token constraints or parser timeouts.
* **Future Improvements**: Implement chunk-based PDF parsing with pre-filtering to handle multi-page resumes.

---

### 3. Independent Recruiter Workspace Mode

* **Feature Name**: Independent Recruiter Workspace Mode
* **Purpose**: Provides a dedicated workspace experience for freelance and agency recruiters.
* **Problem Solved**: Prevents independent recruiters from being exposed to enterprise-level configurations (branches, departments, workspace switchers) while maintaining database relational integrity.
* **Target User**: Independent / Freelance Recruiters.
* **Description**: Modifies the platform's layout and settings. When a user runs in "Independent Mode", the switcher dropdown is hidden, and organization menus are replaced by a card to "Create Organization" or "Join Existing".
* **Business Logic**:
  * Maps an under-the-hood organization with `company_type = 'Independent'`.
  * Resolves `organizationMode` as `"independent"` in the client context.
  * Restricts access to `/recruiter/organization` routes by redirecting users to settings.
* **Frontend Pages**:
  * `app/recruiter/settings/page.tsx`
  * `app/recruiter/settings/layout.tsx`
  * `components/workspace-switcher.tsx`
* **Backend APIs**:
  * `GET /api/organizations/workspaces/me`
* **Database Tables**:
  * `Organization` (using `company_type` check)
  * `OrganizationMember`
* **AI Usage**: None.
* **Current Status**: **Implemented**.
* **Dependencies**: Workspace Context.
* **Limitations**: Relies on frontend route redirects to block access to corporate pages.
* **Future Improvements**: Implement backend middleware to return 403 Forbidden for corporate routes when accessed in independent mode.

---

### 4. Enterprise Organization Hierarchies

* **Feature Name**: Enterprise Organization Hierarchies
* **Purpose**: Manages multi-branch organizational structures, divisions, and team seats.
* **Problem Solved**: Allows large agencies or corporations to share candidates, audit logs, and wallets across departments.
* **Target User**: Enterprise Admins & Recruiters.
* **Description**: Allows administrators to provision branches (locations), departments (Engineering, Finance), and teams, and invite members with role-based restrictions.
* **Business Logic**:
  * Restricts access based on membership status (`ACTIVE`).
  * Links jobs to specific organization branches.
* **Frontend Pages**:
  * `app/recruiter/organization/page.tsx`
  * `app/recruiter/organization/branches/page.tsx`
  * `app/recruiter/organization/departments/page.tsx`
* **Backend APIs**:
  * `GET /api/organizations/`
  * `POST /api/organizations/branches`
  * `POST /api/organizations/departments`
* **Database Tables**:
  * `Organization`
  * `Branch`
  * `Department`
  * `Team`
  * `OrganizationMember`
* **AI Usage**: None.
* **Current Status**: **Implemented** in database schemas and API routes; frontend views are wired.
* **Dependencies**: Auth middleware.
* **Limitations**: A user can only belong to one active enterprise organization at a time.
* **Future Improvements**: Support multi-organization membership with dynamic context switching.

---

### 5. Job Posting & AI Job Draft Generation

* **Feature Name**: Job Posting & AI Job Draft Generation
* **Purpose**: Generates optimized job descriptions and requirements from basic prompts.
* **Problem Solved**: Reduces the time recruiters spend drafting job posts.
* **Target User**: Corporate and Independent Recruiters.
* **Description**: Recruiters can create job posts manually or provide a brief prompt (e.g. "React dev with 3 years experience"). The AI generates a structured job description with skills, salary ranges, and locations.
* **Business Logic**:
  * Job descriptions require an `organization_id` (non-nullable in database schema).
  * Subscription plans limit active postings (e.g., Free limit is 5, Pro is 25).
* **Frontend Pages**:
  * `app/recruiter/post-job/page.tsx`
* **Backend APIs**:
  * `POST /api/jobs`
  * `POST /api/ai/job-creation-agent/draft`
* **Database Tables**:
  * `Job`
  * `UserSubscription`
* **AI Usage**: Prompts OpenAI via the gateway using structured schemas.
* **Current Status**: **Implemented**.
* **Dependencies**: AIGateway, PromptManager.
* **Limitations**: Generated drafts require manual review to ensure salary and location accuracy.
* **Future Improvements**: Integrate real-time market rate suggestions based on local hiring data.

---

### 6. Multi-Factor Candidate Semantic Matching

* **Feature Name**: Multi-Factor Candidate Semantic Matching
* **Purpose**: Compares job requirements against applicant portfolios to calculate alignment scores.
* **Problem Solved**: Avoids keyword mismatch issues by evaluating candidate suitability across multiple dimensions.
* **Target User**: Recruiters.
* **Description**: Evaluates applicant fit using five weighted scores: Skills (30%), Experience (20%), Education (10%), Availability (20%), and Semantic Budget/Rate alignment (20%).
* **Business Logic**:
  * Calculates availability using candidate availability metrics.
  * Calculates timezone compatibility based on candidate offsets.
  * If the score exceeds candidate preferences, it triggers the auto-apply workflow.
* **Frontend Pages**:
  * `app/recruiter/ai-resume-selector/page.tsx`
  * `app/applicant/dashboard/page.tsx`
* **Backend APIs**:
  * `GET /api/ai/candidates/job/{job_id}`
  * `POST /api/ai/matches/job/{job_id}/run`
* **Database Tables**:
  * `Match`
  * `Job`
  * `User`
* **AI Usage**: Optionally prompts the gateway to generate textual match explanations.
* **Current Status**: **Implemented** (Celery worker).
* **Dependencies**: Celery, Redis, AIGateway.
* **Limitations**: High volume runs may cause API timeouts or excessive token use.
* **Future Improvements**: Implement candidate batching to reduce LLM calls.

---

### 7. AI Hiring Sheets & Resume Screening

* **Feature Name**: AI Hiring Sheets & Resume Screening
* **Purpose**: Generates structured candidate reviews during bulk resume matching.
* **Problem Solved**: Reduces the time recruiters spend reviewing candidate profiles.
* **Target User**: Recruiters.
* **Description**: Sifts through applications, matches embeddings, and generates a structured summary (hiring sheet) highlighting pros, cons, and recommendations for each candidate.
* **Business Logic**:
  * Generates missing job or applicant embeddings on-demand.
  * If the LLM fails, falls back to `FallbackEngine.get_fallback_hiring_sheet` to prevent pipeline blocks.
* **Frontend Pages**:
  * `app/recruiter/ai-resume-selector/page.tsx`
* **Backend APIs**:
  * `POST /api/ai/matches/job/{job_id}/run`
* **Database Tables**:
  * `AIHiringSheet`
  * `ProcessingJob`
  * `Application`
* **AI Usage**: Generates candidate summaries and fit scores.
* **Current Status**: **Implemented**.
* **Dependencies**: AIGateway, FallbackEngine, Celery.
* **Limitations**: Shortlisted candidate sheets are generated individually, which increases token overhead.
* **Future Improvements**: Support bulk processing to reduce token usage.

---

### 8. Autonomous Application Engine

* **Feature Name**: Autonomous Application Engine
* **Purpose**: Automatically applies to highly matching positions on behalf of candidates.
* **Problem Solved**: Reduces applicant fatigue spent searching and applying to jobs.
* **Target User**: Applicants (Candidates).
* **Description**: When background matching evaluates a job with a high score (e.g. >= 90%) and high confidence, it enqueues a Celery task to submit an application automatically.
* **Business Logic**:
  * Checks the candidate's `auto_apply_threshold`.
  * Verifies that the match score and explanation confidence meet criteria.
  * Logs the action in `CareerAgentActivity` and creates a notification.
* **Frontend Pages**:
  * `app/applicant/ai-agent/page.tsx`
* **Backend APIs**:
  * None (runs as a background worker).
* **Database Tables**:
  * `Application`
  * `CareerAgentActivity`
  * `Match`
  * `Notification`
* **AI Usage**: Used indirectly via matching and explanation generation.
* **Current Status**: **Implemented** (Celery background worker).
* **Dependencies**: Celery, Database models.
* **Limitations**: The engine will not apply if the candidate has not uploaded a valid resume.
* **Future Improvements**: Allow candidates to set domain exclusions (e.g. "Do not apply to tech consulting roles").

---

### 9. Freelance Project Gig Sourcing

* **Feature Name**: Freelance Project Gig Sourcing
* **Purpose**: Connects recruiters with independent candidates for short-term project-based roles.
* **Problem Solved**: Simplifies finding and hiring freelance contractors.
* **Target User**: Independent/Corporate Recruiters & Applicants.
* **Description**: Recruiters post a project gig with a budget and requirements. The system screens candidates and invites matches in waves. Candidates can accept, reject, or submit a pitch.
* **Business Logic**:
  * Budget must meet the minimum limit (`MIN_PROJECT_BUDGET = 50.0`).
  * Recruiters can only edit project details within one hour of posting.
  * Candidates are capped at 5 active project invitations.
* **Frontend Pages**:
  * `app/recruiter/project-contributions/page.tsx`
* **Backend APIs**:
  * `POST /api/projects/`
  * `POST /api/projects/{id}/interest`
  * `POST /api/projects/{id}/accept-invite`
* **Database Tables**:
  * `Project`
  * `ProjectInvite`
  * `ProjectInterest`
  * `ProjectReview`
* **AI Usage**: None (semantic calculations are computed deterministically).
* **Current Status**: **Implemented**.
* **Dependencies**: Database models.
* **Limitations**: Relies on deterministic equations for match scores instead of dynamic LLM evaluations.
* **Future Improvements**: Use the AI Gateway to evaluate contractor pitch decks and portfolios.

---

### 10. Targeted Advertisement Campaigns

* **Feature Name**: Targeted Advertisement Campaigns
* **Purpose**: Delivers sponsored jobs and banner promotions to targeted user segments.
* **Problem Solved**: Monetizes the platform while helping employers reach specific candidate pools.
* **Target User**: Advertisers & Recruiters.
* **Description**: Advertisers build campaigns, upload assets (banners/text), set budgets, and define target demographics (location, skills, industry). The platform serves these ads to matching user segments.
* **Business Logic**:
  * Enforces budget limits via the `AdvertiserProfile` wallet.
  * Ads are reviewed for policy compliance before approval.
* **Frontend Pages**:
  * `app/advertiser/dashboard/campaigns/page.tsx`
  * `app/advertiser/dashboard/campaigns/campaign-builder.tsx`
* **Backend APIs**:
  * `POST /api/advertiser-campaigns/`
  * `GET /api/advertisement-delivery/`
* **Database Tables**:
  * `AdvertiserProfile`
  * `AdvertisementCampaign`
  * `AdvertisementPlacement`
  * `AdvertisementAnalytics`
* **AI Usage**: Evaluates campaign copy for grammar and policy compliance.
* **Current Status**: **Implemented**.
* **Dependencies**: Database, AI Gateway.
* **Limitations**: Performance reporting is based on mock data; tracking click-through rates (CTR) in real-time is not supported.
* **Future Improvements**: Integrate web beacons and tracking pixels to monitor campaign performance.

---

## 11. AI Budget Engine & Ledger Registry

* **Feature Name**: AI Budget Engine & Ledger Registry
* **Purpose**: Governs platform API traffic to control LLM costs.
* **Problem Solved**: Prevents unexpected API expenses from high-volume operations.
* **Target User**: Platform Admins & Recruiter Admins.
* **Description**: Evaluates token and cost estimates before routing requests. It uses shadow accounting to track usage and logs transactions in the database ledger.
* **Business Logic**:
  * Limits are evaluated via `evaluate_budget` calls.
  * Logs transactions using the shadow transaction code.
  * If a request fails, it releases reserved credits.
* **Frontend Pages**:
  * `app/advertiser/dashboard/finance/page.tsx`
* **Backend APIs**:
  * `GET /api/payments/transactions`
* **Database Tables**:
  * `ExecutionContract`
  * `LedgerTransaction`
  * `AIWallet`
  * `FeatureQuotaRecord`
* **AI Usage**: None.
* **Current Status**: **Partially Implemented** (shadow mode is active; actual blocking remains **Not Implemented**).
* **Dependencies**: Database models.
* **Limitations**: Does not enforce real-time credit blocking or balance deductions.
* **Future Improvements**: Enable active enforcement to block actions when credit balances are exhausted.

---

### 12. Collaborative ATS Pipelines & Candidate Notes

* **Feature Name**: Collaborative ATS Pipelines & Candidate Notes
* **Purpose**: Helps hiring teams evaluate candidates collaboratively.
* **Problem Solved**: Eliminates feedback silos among recruiters.
* **Target User**: Recruiters.
* **Description**: Provides a workspace pipeline board where recruiters can move candidates through hiring stages, add evaluation notes, and view matching assessments.
* **Business Logic**:
  * Restricts access to team members within the same organization.
* **Frontend Pages**:
  * `app/recruiter/ai-resume-selector/page.tsx`
  * `app/recruiter/page.tsx`
* **Backend APIs**:
  * `PATCH /api/applications/{id}`
  * `POST /api/applications/{id}/notes`
* **Database Tables**:
  * `Application`
  * `OrganizationMember`
* **AI Usage**: None.
* **Current Status**: **Implemented**.
* **Dependencies**: Auth middleware.
* **Limitations**: Does not support customized pipeline stages (stages are static).
* **Future Improvements**: Support customizable hiring pipelines.

---

### 13. WebSocket Real-Time Notification Delivery

* **Feature Name**: WebSocket Real-Time Notification Delivery
* **Purpose**: Delivers real-time alerts to active users.
* **Problem Solved**: Eliminates the need for client-side API polling.
* **Target User**: Applicants & Recruiters.
* **Description**: Establishes a persistent connection to broadcast system events, application updates, and task completions to active clients.
* **Business Logic**:
  * Maps connections using active JWT tokens.
  * Broadcasts events using Redis message channels.
* **Frontend Pages**:
  * Integrates globally across pages using the Navigation and Header components.
* **Backend APIs**:
  * `WS /api/notifications/ws`
* **Database Tables**:
  * `Notification`
* **AI Usage**: None.
* **Current Status**: **Implemented**.
* **Dependencies**: Redis, WebSocket API.
* **Limitations**: Drops connections if the client experiences network interruptions.
* **Future Improvements**: Implement offline message caching to deliver missed alerts on reconnect.

---

### 14. Subscription Billing & Wallet Topups

* **Feature Name**: Subscription Billing & Wallet Topups
* **Purpose**: Manages plan subscriptions and credit wallet top-ups.
* **Problem Solved**: Streamlines credit purchases and subscription renewals.
* **Target User**: Recruiters, Organization Admins & Advertisers.
* **Description**: Integrates billing processors (Stripe or Mock provider) to handle payment checkouts, webhook operations, credit updates, and invoicing.
* **Business Logic**:
  * Initial advertiser test sandboxes receive a default balance of $1,250.00.
  * Top-ups update the `AIWallet` and write a `PURCHASE` ledger transaction.
  * Webhooks verify and process completed checkout sessions.
* **Frontend Pages**:
  * `app/recruiter/settings/billing/page.tsx`
  * `app/advertiser/dashboard/finance/page.tsx`
* **Backend APIs**:
  * `POST /api/payments/create-checkout-session`
  * `POST /api/payments/webhook`
  * `POST /api/payments/topup`
* **Database Tables**:
  * `AIWallet`
  * `LedgerTransaction`
  * `Invoice`
  * `UserSubscription`
* **AI Usage**: None.
* **Current Status**: **Implemented** (uses mock providers if Stripe keys are missing).
* **Dependencies**: Stripe SDK.
* **Limitations**: Automatic renewals and recurring subscription invoicing are handled as stubs.
* **Future Improvements**: Integrate dynamic checkout portals for customizable enterprise contracts.

---

### 15. User Authentication & Role-Based Access Control

* **Feature Name**: User Authentication & Role-Based Access Control
* **Purpose**: Manages user registration, session tokens, and route permissions.
* **Problem Solved**: Secures user data and restricts administrative routes.
* **Target User**: All Platform Users.
* **Description**: Authenticates users using JWT session tokens and regulates access to backend resources using role-based permissions (`applicant`, `recruiter`, `advertiser`, `admin`).
* **Business Logic**:
  * Enforces password history and active recovery audits.
  * Verifies email signatures during registration.
* **Frontend Pages**:
  * `app/login/page.tsx`
  * `app/register/page.tsx`
* **Backend APIs**:
  * `POST /api/auth/register`
  * `POST /api/auth/login`
* **Database Tables**:
  * `User`
  * `OTPVerification`
  * `PasswordRecoveryAuditLog`
  * `UserSession`
* **AI Usage**: None.
* **Current Status**: **Implemented**.
* **Dependencies**: PyJWT, Passlib, Cryptography.
* **Limitations**: Role definitions are static and cannot be modified dynamically by admins.
* **Future Improvements**: Support OAuth2 integrations (Google, GitHub, LinkedIn).
