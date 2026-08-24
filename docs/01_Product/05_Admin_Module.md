# Admin Module Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document provides a comprehensive guide to the **Admin Module** of the TalxBird platform. It covers moderation workflows, user management, telemetry monitoring, security logging, API endpoints, and database models.

---

## 1. Module Overview & Lifecycle

The Admin Module provides platform administrators with oversight of users, companies, content moderation, security, and AI cost telemetry. It manages platform security and operational metrics.

```
[ User Report / Verification ] ──► [ Admin Dashboard Alert ] ──► [ Admin Review Panel ]
                                                                          │
                                                                          ▼
[ System Settings / Telemetry ] ◄── [ Audit Log & Moderation ] ◄── [ Action Resolution ]
```

---

## 2. Admin Capabilities & Features

### Admin Dashboard & Analytics
* **Dashboard Overview**: Displays real-time metrics, including active user sessions, organization signups, transaction volumes, pending verification counts, unresolved candidate reports, and system latency.

### User & Company Moderation
* **User Management**: Allows admins to view user details, track active sessions, modify roles, and suspend or block accounts.
* **Company Verification**: Admins review documents submitted by companies and approve or reject verification requests.
* **Content Moderation**: Admins manage user reports (`Report` table) regarding fraudulent jobs or candidate behavior, and moderate reviews posted on organization pages.

### AI Monitoring & Telemetry
* **Execution Telemetry**: Monitors token latency, compression ratios, and cache hits for OpenAI requests.
* **Cost Accounting**: Tracks shadow billing across wallets by reviewing the ledger database.
* **Prompt Registry & Evaluations**: Admins can evaluate prompt variables and check evaluations (`AIPromptEvaluation`) to identify drift.

### Security Audit Logging
* **Security Logs**: The system records login attempts, token failures, and IP addresses in the `SecurityAuditLog`.
* **Organization Audits**: Logs adjustments to workspaces, branches, and departments in the `OrganizationAuditLog`.

---

## 3. Permissions & System Access Gating

Access to the Admin Module is strictly restricted at the API gateway layer:

1. **Role Gating**: Checks that `current_user.role == 'admin'` before granting access to endpoints prefixed with `/api/admin/*`.
2. **IP Whitelisting & Session Verification**: Validates active admin tokens against security logs (`UserSession`) to prevent session hijacking.
3. **Audit Trails**: Every administrative action automatically creates a record in the system audit logs, documenting the admin's user ID, modified resource, and timestamp.

---

## 4. Workflows & Pipelines

### Content Moderation & Verification Workflow

```mermaid
sequenceDiagram
    participant User as Applicant/Recruiter
    participant Route as FastAPI Route
    participant DB as PostgreSQL
    participant AdminBoard as Admin UI
    participant Admin as Platform Administrator

    User->>Route: Submit Report or Verification (POST /api/reports)
    Route->>DB: Save Report/Verification record (status 'PENDING')
    DB-->>AdminBoard: Alert Admin Dashboard
    Admin->>AdminBoard: Open Moderation Panel
    AdminBoard->>Route: Fetch Details (GET /api/admin/reports)
    Route->>DB: Query details
    DB-->>AdminBoard: Return data
    Admin->>AdminBoard: Resolve Action (Approve / Flag / Reject)
    AdminBoard->>Route: Update Status (PATCH /api/admin/reports/{id})
    Route->>DB: Update state, log in SecurityAuditLog
    Route-->>User: Dispatch Notification
```

---

## 5. Backend APIs & Endpoint Registry

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| **GET**  | `/api/admin/stats` | JWT (Admin) | Returns active dashboard usage and platform metrics. |
| **GET**  | `/api/admin/users` | JWT (Admin) | Lists users with options to filter by role and status. |
| **PATCH**| `/api/admin/users/{id}/status` | JWT (Admin) | Updates user account status (active, suspended, blocked). |
| **GET**  | `/api/admin/verifications` | JWT (Admin) | Lists pending company verification requests. |
| **PATCH**| `/api/admin/verifications/{id}` | JWT (Admin) | Approves or rejects a company verification request. |
| **GET**  | `/api/admin/reports` | JWT (Admin) | Lists user-submitted reports for moderation. |
| **PATCH**| `/api/admin/reports/{id}/resolve` | JWT (Admin) | Resolves reports and flags corresponding items. |
| **GET**  | `/api/admin/ai/telemetry` | JWT (Admin) | Returns AI Gateway latency, costs, and token stats. |
| **GET**  | `/api/admin/logs/security` | JWT (Admin) | Lists security audit logs and session failures. |

---

## 6. Database Schema Design

```mermaid
erDiagram
    REPORTS {
        UUID id PK
        UUID reporter_id FK
        string item_type
        UUID item_id
        string reason
        string status
    }
    SECURITY_AUDIT_LOGS {
        UUID id PK
        UUID user_id FK
        string action
        string ip_address
        string user_agent
        datetime timestamp
    }
    EXECUTION_TELEMETRY {
        UUID id PK
        UUID contract_id FK
        string agent_name
        float cost_usd
        integer latency_ms
        float compression_ratio
    }
    ORGANIZATION_AUDIT_LOGS {
        UUID id PK
        UUID organization_id FK
        UUID admin_id FK
        string action
        json before_details
        json after_details
    }

    REPORTS }o--|| USERS : reported-by
    SECURITY_AUDIT_LOGS }o--|| USERS : tracks
    EXECUTION_TELEMETRY }o--|| EXECUTION_CONTRACTS : monitors
    ORGANIZATION_AUDIT_LOGS }o--|| ORGANIZATIONS : logs
```

---

## 7. Current Implementation Status

| Component | Maturity | Details |
| :--- | :--- | :--- |
| **Admin Dashboard** | **Implemented** | Functional metrics calculations (registrations, active jobs, reports). |
| **User/Company Lists** | **Implemented** | APIs support filtering and updating user statuses. |
| **Verification Approvals** | **Implemented** | Admins can review verification requests and update company badges. |
| **Report Moderation** | **Implemented** | Functional database tracking and resolution updates for user reports. |
| **AI Cost Telemetry** | **Partially Implemented** | Costs are logged in database ledgers, but visual dashboard graphs are missing. |
| **Audit Logs** | **Implemented** | Logs security events and organization updates automatically. |
| **System Settings** | **Partially Implemented** | Database models exist for settings; updates require database migrations. |
