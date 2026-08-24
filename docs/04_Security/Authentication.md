# User Authentication Models

## Table of Contents
- [Authentication Overview](#authentication-overview)
- [Session Management](#session-management)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Authentication Overview
Cryptographic hashing and validation parameters for user access controls.

## 1. Authentication & Session Management

* **Password Hashing**: Employs bcrypt (via `passlib`) to hash candidate and recruiter passwords before database storage.
* **JWT Tokens**: Uses JSON Web Tokens signed with a server-side secret using the HS256 algorithm. JWT payloads contain the user ID and role.
* **Session Audits**: Logs login timestamps, user agents, and IP addresses in the `UserSession` table to identify anomalous access patterns.

---

## 

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [Security Audit](./Security_Audit.md)
