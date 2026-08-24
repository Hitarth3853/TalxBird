# Architecture Decision Records (ADRs)

## Table of Contents
- [ADR 1: Persona-Isolated Workspace Architecture](#adr-1-persona-isolated-workspace-architecture)
- [ADR 2: Central AI Gateway & Shadow Billing Ledger](#adr-2-central-ai-gateway--shadow-billing-ledger)
- [ADR 3: Relational Job-Organization Constraints](#adr-3-relational-job-organization-constraints)
- [ADR 4: Timed Sourcing Waves for Gigs](#adr-4-timed-sourcing-waves-for-gigs)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

---

## ADR 1: Persona-Isolated Workspace Architecture
* **Status**: Accepted.
* **Context**: Independent recruiters require a simplified UI (no corporate organization switches or department settings) but the database schema requires all jobs to belong to an organization.
* **Decision**: We provision a lightweight organization profile (`company_type = 'Independent'`) behind the scenes during setup. The frontend checks this value to hide corporate menus, keeping the UI clean while satisfying database constraints.

---

## ADR 2: Central AI Gateway & Shadow Billing Ledger
* **Status**: Accepted.
* **Context**: Bulk candidate screening can run up high LLM API costs. The platform requires cost tracking and budget controls.
* **Decision**: All LLM calls are routed through a central `AIGateway`. It estimates costs, creates an `ExecutionContract` before execution, and logs actual usage details to the database ledger upon completion.

---

## ADR 3: Relational Job-Organization Constraints
* **Status**: Accepted.
* **Context**: Linking jobs directly to users makes it difficult to scale.
* **Decision**: The database schema enforces a non-nullable `organization_id` on the `Job` model, ensuring that every job remains linked to an organization.

---

## ADR 4: Timed Sourcing Waves for Gigs
* **Status**: Accepted.
* **Context**: Sourcing freelancers for project gigs can result in high candidate volumes and applicant inbox fatigue.
* **Decision**: The platform evaluates matches and dispatches invitations in timed waves using Celery background tasks, limiting active invitations per candidate.

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
