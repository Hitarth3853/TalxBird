# External Integrations Directory: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document inventories all **External Integrations** in the TalxBird codebase, outlining their purpose, file dependencies, and active implementation states.

---

## 1. Directory of Integrations

---

### 1) OpenAI Integration
* **Purpose**: Generates candidate profile summaries, shortlists, semantic score embeddings, job description drafts, and compliance audits.
* **Dependencies**: `openai` (python client SDK), API key (`OPENAI_API_KEY`).
* **Current Status**: **Implemented & Active**.

---

### 2) Stripe Payment Integration
* **Purpose**: Handles recruiter plan subscriptions, invoice creation, advertiser wallet credit top-ups, and payment session checkouts.
* **Dependencies**: `stripe` (python SDK), secret keys (`STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`).
* **Current Status**: **Implemented** (the system falls back to `MockBillingProvider` if credentials are missing).

---

### 3) Email Sourcing (SMTP Engine)
* **Purpose**: Dispatches welcome notifications, payment receipts, password recovery alerts, and candidate project invitations.
* **Dependencies**: Python SMTP libraries.
* **Current Status**: **Implemented** (runs as Celery background tasks).

---

### 4) Cloud File Storage
* **Purpose**: Stores candidate resumes, advertiser banners, and company logos.
* **Dependencies**: Local filesystem routes (`backend/app/routes/storage.py`).
* **Current Status**: **Implemented** (uses local filesystem storage; S3/Cloud stubs exist but are bypassed).

---

### 5) Redis Integration
* **Purpose**: Acts as the Celery task queue broker, result backend, and WebSocket notification publisher.
* **Dependencies**: `redis` python client, Redis server.
* **Current Status**: **Implemented & Active**.

---

### 6) Geolocation Maps
* **Purpose**: Resolves locations and offsets for timezone-sensitive matching.
* **Dependencies**: None.
* **Current Status**: **Not Implemented** (uses offline string offsets parsed from user inputs).

---

### 7) External Analytics
* **Purpose**: Tracks applicant and recruiter behaviors (e.g. Google Analytics).
* **Dependencies**: None.
* **Current Status**: **Not Implemented** (saved events are persisted in the local database).

---

### 8) OAuth Authentication
* **Purpose**: Allows third-party logins (Google, LinkedIn, GitHub).
* **Dependencies**: None.
* **Current Status**: **Not Implemented** (uses email/password credentials and JWT tokens).
