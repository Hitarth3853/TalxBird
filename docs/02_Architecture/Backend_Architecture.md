# Backend Architecture Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document details the **Backend Architecture** of the TalxBird platform. It covers folder structures, routing controllers, database layers, Celery task queues, caching mechanisms, error handling protocols, and system logs.

---

## 1. Directory & Folder Structure

The backend is built as a modular python application using FastAPI, structured as follows:

```
backend/
├── app/
│   ├── ai/                      # Central AI Gateway, Wallet & Budget Registry
│   │   ├── registry/            # Resource profiles and token quotas
│   │   ├── budget_engine.py     # Cost evaluations and contract persistences
│   │   ├── gateway.py           # Unified entrypoint for LLM provider wrappers
│   │   ├── wallet_service.py    # AI Wallet credit ledgers and features quotas
│   │   └── openai_provider.py   # OpenAI chat, json schema, and embeddings
│   ├── routes/                  # API Controllers (Routers)
│   │   ├── auth.py              # User logins, registers, OTP, and session audits
│   │   ├── jobs.py              # Corporate and independent job postings
│   │   ├── ai.py                # Resume uploads, parses, and recruiter runs
│   │   ├── projects.py          # Short-term freelancer gig sourcing pipelines
│   │   ├── applications.py      # Job applications and ATS stage pipelines
│   │   └── advertiser_campaigns.py # Ad campaign allocations and validations
│   ├── services/                # Business Logic (Celery Background Tasks)
│   │   ├── matching_engine.py   # Multi-factor score calculations
│   │   ├── resume_selection_agent.py # Screening hiring sheet generators
│   │   └── applicant_portfolio_agent.py # Career DNA portfolio summaries
│   ├── celery_app.py            # Celery broker and result configurations
│   ├── database.py              # SQLAlchemy DB connection sessions
│   ├── dependencies.py          # FastAPI dependencies (Auth, DB)
│   ├── models.py                # SQLAlchemy ORM schemas
│   └── main.py                  # Main uvicorn server entrypoint
├── requirements.txt             # Python packages
└── uvicorn_start.py             # Server launcher script
```

---

## 2. Platform Core Architecture Mappings

### Controllers (FastAPI Routers)
FastAPI routes act as controllers. They receive HTTP requests, parse payloads using Pydantic schemas, authorize sessions, query database services, enqueue background Celery tasks, and return JSON responses.

### Services (Celery Background Tasks)
Long-running business logic is decoupled from routes. Task execution is dispatched to Celery worker threads via Redis message brokers. Examples include portfolio generation, semantic screening, company intelligence updates, and timed invitation waves.

### Repositories (Data Access Layer)
The platform uses the SQLAlchemy ORM to manage database interactions. Sessions (`AsyncSessionLocal`) are injected into route dependencies (`get_db`) to perform CRUD operations on PostgreSQL.

---

## 3. System Workflows & Pipeline Flows

### Authentication & Authorization Flow
* **Authentication**: Enforces password history audits and secure hashing (bcrypt). Authenticated sessions return stateless JWT tokens signed by a server-side secret.
* **Authorization**: The dependency `require_permissions` validates JWT payloads against required action permissions (`job:create`, `candidate:read`) before granting access to endpoint routers.

### End-to-End API Routing Flow

```mermaid
sequenceDiagram
    participant Client as Frontend client
    participant FastAPI as FastAPI Router
    participant Dep as Dependency (Auth/DB)
    participant Redis as Redis Broker
    participant Worker as Celery Worker
    participant DB as PostgreSQL

    Client->>FastAPI: POST /api/ai/matches/job/{id}/run
    FastAPI->>Dep: get_current_user() & get_db()
    Dep-->>FastAPI: Return Session & Authorized User
    FastAPI->>DB: Save ProcessingJob record (status 'PENDING')
    FastAPI->>Redis: Enqueue matching task details
    FastAPI-->>Client: Return 202 Accepted (processing_job_id)
    Redis->>Worker: Dispatch task to background worker
    Worker->>DB: Fetch parameters, update progress, save results
    Worker-->>Client: Push completion alert via WebSockets
```

---

## 4. Background Queues & Caching Infrastructure

* **Redis Broker**: Serves as the central messaging queue for Celery tasks and acts as a pub/sub channel for WebSocket notifications.
* **Celery Workers**: Background processes that handle intensive matching computations, portfolio generations, and ad auditing.
* **Celery Beat**: Schedules recurring tasks, such as scanning and expiring project invitation waves.
* **AI Cache**: A local in-memory stub that saves LLM prompts to prevent duplicate API evaluations.

---

## 5. System Safety & Error Governance

### Error Handling Protocols
* **Custom Exceptions**: The system defines custom error states (e.g. `WalletConflictError` for concurrent credit actions, `InsufficientCreditsError` for empty wallets).
* **HTTP Exceptions**: Unhandled database or validation failures are caught by middleware, which logs the stack trace and returns clean HTTP responses to clients (e.g. 402 Payment Required).

### Logging Levels & Telemetry
* **Logger Framework**: Uses Python's standard `logging` framework, configured to write structured output logs (INFO, WARNING, ERROR) to stdout and file paths.
* **Execution Telemetry**: Monitors latency, token usage, compression metrics, and cache hits for all AI operations, logging results to `ExecutionTelemetry`.
