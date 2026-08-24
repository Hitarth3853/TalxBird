# API Endpoint Reference Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document serves as the master **API Reference Guide** for the TalxBird FastAPI backend services. It lists the core endpoints, request formats, responses, error codes, and frontend mappings.

---

## 1. Authentication Router (`/api/auth`)

---

### `POST /api/auth/register`
* **Purpose**: Registers a new user account (applicant, recruiter, or advertiser).
* **Authentication**: None (Public).
* **Permissions**: None.
* **Request Body**:
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "SecurePassword123",
    "role": "recruiter"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "message": "User registered successfully",
    "user_id": "c1f7a14e-ef8a-4db1-950c-b26a575a74a1"
  }
  ```
* **Errors**: 
  * `400 Bad Request` (Email already registered, password weak).
* **Database**: Inserts `User`, creates default `profile` JSON data.
* **Frontend Usage**: `app/register/page.tsx` Form submissions.
* **Maturity Status**: **Implemented**.

---

### `POST /api/auth/login`
* **Purpose**: Authenticates a user and returns a session token.
* **Authentication**: None.
* **Request Body**:
  ```json
  {
    "email": "jane@example.com",
    "password": "SecurePassword123"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "role": "recruiter"
  }
  ```
* **Errors**:
  * `401 Unauthorized` (Invalid email or password).
* **Database**: Reads `User`, writes recovery audits or recovers user sessions (`UserSession`).
* **Frontend Usage**: `app/login/page.tsx` Form submissions.
* **Maturity Status**: **Implemented**.

---

## 2. Jobs Router (`/api/jobs`)

---

### `POST /api/jobs/`
* **Purpose**: Posts a new job listing under the recruiter's active organization.
* **Authentication**: JWT Token.
* **Permissions**: `job:create` (Recruiter role only).
* **Request Body**:
  ```json
  {
    "title": "React Developer",
    "description": "Looking for frontend engineers.",
    "location": "Surat, Gujarat",
    "salary_range": "$12,000 - $18,000",
    "skills": ["React", "TypeScript"]
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "id": "e9b21a3f-14fc-4e31-8f5c-d32b50a2b5a1",
    "title": "React Developer",
    "status": "ACTIVE"
  }
  ```
* **Errors**:
  * `403 Forbidden` (Insufficient permissions).
  * `402 Payment Required` (Gated limit reached).
* **Database**: Inserts `Job`, queries `UserSubscription` plan quotas.
* **Frontend Usage**: `app/recruiter/post-job/page.tsx`
* **Maturity Status**: **Implemented**.

---

## 3. AI Sourcing Router (`/api/ai`)

---

### `POST /api/ai/matches/job/{job_id}/run`
* **Purpose**: Triggers background matching to evaluate applicant suitability for a job.
* **Authentication**: JWT Token.
* **Permissions**: `job:read` (Recruiter role only).
* **Response (202 Accepted)**:
  ```json
  {
    "processing_job_id": "ab83c14a-f31a-4d2b-a81c-d78a10b42f1a",
    "status": "PENDING"
  }
  ```
* **Errors**:
  * `404 Not Found` (Invalid job ID).
* **Database**: Inserts `ProcessingJob` (type `bulk_resume_matching`).
* **Frontend Usage**: `app/recruiter/ai-resume-selector/page.tsx` "Screen Candidates" button.
* **Maturity Status**: **Implemented**.

---

### `GET /api/ai/candidates/job/{job_id}`
* **Purpose**: Returns computed candidate match scores and profiles for a job.
* **Authentication**: JWT Token.
* **Permissions**: `candidate:read`.
* **Response (200 OK)**:
  ```json
  [
    {
      "applicant_id": "f81c9a4e-1e3d-4c5b-8f7a-1e9a2b5c6d1e",
      "name": "Alex Candidate",
      "score": 92.5,
      "reasoning": "Strong React skills, lives in overlapping timezone."
    }
  ]
  ```
* **Database**: Reads `Match`, joins `User`.
* **Frontend Usage**: `app/recruiter/ai-resume-selector/page.tsx` candidate cards view.
* **Maturity Status**: **Implemented**.

---

## 4. Freelance Projects Router (`/api/projects`)

---

### `POST /api/projects/`
* **Purpose**: Posts a short-term freelance project gig.
* **Authentication**: JWT Token.
* **Permissions**: `job:create` (Recruiter role only).
* **Request Body**:
  ```json
  {
    "title": "API optimization",
    "description": "Optimize slow database queries.",
    "budget": 250.0,
    "duration_days": 5
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "id": "c1f7a14e-ef8a-4db1-950c-b26a575a74a1",
    "status": "ACTIVE",
    "invited_count": 5
  }
  ```
* **Errors**:
  * `400 Bad Request` (Budget lower than minimum $50.0).
* **Database**: Inserts `Project`, enqueues invitation waves.
* **Frontend Usage**: `app/recruiter/project-contributions/page.tsx` gig creation form.
* **Maturity Status**: **Implemented**.

---

## 5. Payments Router (`/api/payments`)

---

### `POST /api/payments/topup`
* **Purpose**: Tops up the user's credit balance (testing sandbox initializes with $1,250.00).
* **Authentication**: JWT Token.
* **Request Body**:
  ```json
  {
    "amount": 250.0
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "message": "Wallet topped up successfully",
    "balance": 1500.0
  }
  ```
* **Database**: Reads/Updates `AIWallet`, inserts `LedgerTransaction` (type `PURCHASE`).
* **Frontend Usage**: `app/advertiser/dashboard/finance/page.tsx` top-up card.
* **Maturity Status**: **Implemented** (with mock fallbacks).
