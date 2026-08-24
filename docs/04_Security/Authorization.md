# Role-Based Access Control Specifications

## Table of Contents
- [Authorization Overview](#authorization-overview)
- [Granular Permissions Table](#granular-permissions-table)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Authorization Overview
User roles and request gating rules enforced at API routes.

## 2. Authorization & Granular Permissions

* **Role-Based Access Control (RBAC)**: Users are gated by static system roles: `applicant`, `recruiter`, `advertiser`, and `admin`.
* **Granular Permissions**: The dependency `require_permissions` validates specific actions (`job:create`, `candidate:read`) by resolving the user's role inside their active organization member context.
* **Workspace Isolation**: Ensures that recruiters in "Independent Mode" are isolated from corporate tenant settings, protecting enterprise data.

---

## 

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [Security Audit](./Security_Audit.md)
