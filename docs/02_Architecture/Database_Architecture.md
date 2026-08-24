# Database Schema & Model Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document details the **PostgreSQL Database Schema** of the TalxBird platform. It lists tables, columns, relations, constraints, business logic rules, and includes Entity Relationship (ER) diagrams.

---

## 1. High-Level Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ JOBS : hosts
    ORGANIZATIONS ||--o{ BRANCHES : contains
    USERS ||--o{ APPLICATIONS : submits
    JOBS ||--o{ APPLICATIONS : receives
    APPLICATIONS ||--o| AI_HIRING_SHEETS : evaluates
    USERS ||--o| AI_WALLETS : owns
    AI_WALLETS ||--o{ LEDGER_TRANSACTIONS : logs
    USERS ||--o{ PROJECT_INVITES : receives
    PROJECTS ||--o{ PROJECT_INVITES : dispatches
```

---

## 2. Table Directory & Specifications

---

### Module A: Organizations & Workspace Memberships

#### 1. `organizations`
* **Purpose**: Stores company or independent recruiter profile nodes.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `name` (VARCHAR, Not Null)
  * `slug` (VARCHAR, Unique, Not Null)
  * `company_type` (VARCHAR, Defaults to 'Startup' or 'Independent')
  * `ai_wallet_policy` (VARCHAR, Defaults to 'SHARED_ORGANIZATION')
* **Relationships**: Has many `jobs`, `branches`, `departments`, `organization_members`.
* **Business Logic**: Serves as the security boundary. If `company_type == 'Independent'`, it represents a lightweight personal organization and blocks access to enterprise features.

#### 2. `organization_members`
* **Purpose**: Links user identities to organization workspaces.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `organization_id` (UUID, Foreign Key, Not Null)
  * `user_id` (UUID, Foreign Key, Not Null)
  * `role` (VARCHAR, e.g., 'OWNER', 'ADMIN', 'MEMBER')
  * `status` (VARCHAR, e.g., 'ACTIVE', 'INACTIVE')
* **Relationships**: Belongs to `Organization`, belongs to `User`.
* **Business Logic**: Determines route permissions and credit access hierarchies.

---

### Module B: Users & Core Authentication

#### 3. `users`
* **Purpose**: Stores registration accounts, passwords, roles, and profiles.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `email` (VARCHAR, Unique, Not Null)
  * `password_hash` (VARCHAR, Not Null)
  * `role` (VARCHAR, e.g., 'applicant', 'recruiter', 'advertiser', 'admin')
  * `profile` (JSONB, Holds demographic profiles, resume URLs, and DNA vectors)
* **Relationships**: Has many `applications`, `resumes`, `saved_jobs`.
* **Business Logic**: The root security entity. Profile edits update metadata directly in the `profile` column.

---

### Module C: Jobs & Sourcing Applications

#### 4. `jobs`
* **Purpose**: Stores open recruiter postings.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `organization_id` (UUID, Foreign Key, Not Null)
  * `recruiter_id` (UUID, Foreign Key, Not Null)
  * `title` (VARCHAR, Not Null)
  * `description` (TEXT, Not Null)
  * `status` (VARCHAR, e.g., 'ACTIVE', 'FILLED', 'DRAFT')
* **Relationships**: Belongs to `Organization`, belongs to `User` (recruiter), has many `applications`, `matches`.
* **Business Logic**: Relational constraints require every job posting to be linked to a valid organization ID.

#### 5. `applications`
* **Purpose**: Tracks applicant submissions against jobs.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `job_id` (UUID, Foreign Key, Not Null)
  * `applicant_id` (UUID, Foreign Key, Not Null)
  * `status` (VARCHAR, e.g., 'PENDING', 'SCREENING', 'INTERVIEWING', 'OFFERED', 'REJECTED')
* **Relationships**: Belongs to `Job`, belongs to `User` (applicant), has one `AIHiringSheet`.
* **Constraints**: Enforces a unique constraint on `(job_id, applicant_id)` to prevent duplicate applications.

---

### Module D: Short-Term Projects & Gigs

#### 6. `projects`
* **Purpose**: Stores short-term freelance project postings.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `recruiter_id` (UUID, Foreign Key, Not Null)
  * `budget` (DOUBLE PRECISION, Not Null)
  * `duration_days` (INTEGER, Not Null)
  * `visibility_mode` (VARCHAR, e.g., 'invite_only', 'public')
* **Business Logic**: Budgets must meet the minimum constraint (`budget >= 50.0`).

#### 7. `project_invites`
* **Purpose**: Tracks freelancer invites dispatched in waves.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `project_id` (UUID, Foreign Key, Not Null)
  * `candidate_id` (UUID, Foreign Key, Not Null)
  * `wave_number` (INTEGER, Not Null)
  * `overall_match_score` (DOUBLE PRECISION, Not Null)
  * `status` (VARCHAR, e.g., 'INVITED', 'VIEWED', 'ACCEPTED', 'REJECTED')
* **Business Logic**: Candidates are limited to 5 active invitations at a time.

---

### Module E: AI Wallet & Ledgers

#### 8. `ai_wallets`
* **Purpose**: Tracks platform credit balances.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `user_id` (UUID, Foreign Key, Optional)
  * `organization_id` (UUID, Foreign Key, Optional)
  * `balance_credits` (DOUBLE PRECISION, Defaults to 0.0)
  * `reserved_credits` (DOUBLE PRECISION, Defaults to 0.0)
  * `version` (INTEGER, Not Null)
* **Business Logic**: Uses optimistic locking (`version` increments) to prevent balance conflicts during concurrent updates.

#### 9. `ledger_transactions`
* **Purpose**: Audits credit mutations.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `wallet_id` (UUID, Foreign Key, Not Null)
  * `transaction_type` (VARCHAR, e.g., 'RESERVE', 'SETTLE', 'REFUND', 'PURCHASE', 'shadow_usage')
  * `amount` (DOUBLE PRECISION, Not Null)
* **Business Logic**: Implements shadow accounting (`shadow_usage` type) to monitor usage without modifying actual credit balances.

---

### Module F: AI Agents & Telemetry

#### 10. `execution_contracts`
* **Purpose**: Logs LLM estimations and actual metrics.
* **Key Columns**:
  * `id` (UUID, Primary Key)
  * `request_id` (UUID, Unique, Not Null)
  * `agent_name` (VARCHAR, Not Null)
  * `decision_code` (VARCHAR, e.g., 'APPROVED', 'REJECT_QUOTA')
  * `actual_cost_usd` (DOUBLE PRECISION, Optional)
  * `execution_latency_ms` (INTEGER, Optional)
* **Business Logic**: Created before executing an LLM request to ensure complete auditability of all AI operations.

---

## 3. Database Constraints & Indexing Strategy

1. **Optimistic Lock Constraints**:
   * The `ai_wallets` table uses a `version` column. Balance updates verify that the database version matches the loaded version before committing.
2. **Unique Constraints**:
   * `users.email` (Enforces unique registration emails).
   * `organizations.slug` (Prevents duplicate public URL paths).
   * `applications(job_id, applicant_id)` (Prevents duplicate applications).
3. **Foreign Key Cascade Policies**:
   * Restricts deletes on parent nodes (`organizations`) if child records (`jobs`) exist.
4. **Key Indexes**:
   * Unique Index on `organizations(slug)`.
   * Composite Index on `applications(job_id, applicant_id)`.
   * Foreign Key Indexes on `jobs(organization_id)` and `ledger_transactions(wallet_id)` to speed up join queries.
