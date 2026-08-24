# API Traceability Matrix

## Table of Contents
- [Overview](#overview)
- [Traceability Matrix Table](#traceability-matrix-table)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Overview
This matrix maps FastAPI backend endpoints to their corresponding frontend views and databases models.

## Traceability Matrix Table

| Method | Endpoint | Frontend Page | Database Table |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | `app/register/page.tsx` | `User` |
| **POST** | `/api/auth/login` | `app/login/page.tsx` | `User`, `UserSession` |
| **PATCH**| `/api/resumes/` | `app/applicant/settings/page.tsx` | `Resume`, `ApplicantPortfolio` |
| **POST** | `/api/jobs/` | `app/recruiter/post-job/page.tsx` | `Job` |
| **POST** | `/api/ai/matches/job/{id}/run` | `app/recruiter/ai-resume-selector/page.tsx` | `ProcessingJob`, `Match` |
| **POST** | `/api/projects/` | `app/recruiter/project-contributions/page.tsx` | `Project`, `ProjectInvite` |
| **POST** | `/api/payments/topup` | `app/advertiser/dashboard/finance/page.tsx` | `AIWallet`, `LedgerTransaction` |

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [API Reference](../02_Architecture/API_Reference.md)
