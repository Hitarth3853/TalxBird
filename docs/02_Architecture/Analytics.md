# Analytics Module Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document details the **Analytics Module** of the TalxBird platform. It covers dashboards, charts, reports, recruitment metrics, business metrics, and AI cost telemetry.

---

## 1. Module Overview & KPI Framework

The Analytics Module aggregates platform events to calculate Key Performance Indicators (KPIs) for applicants, recruiters, advertisers, and administrators:

```
[ Platform Actions (Apply/Click/Match) ] ──► [ SQL Aggregation & Events ]
                                                         │
                                                         ▼
[ Dashboards / Reports ] ◄── [ Metrics & Telemetry ] ◄── [ Aggregated Metrics ]
```

---

## 2. Platform Metric Directory

---

### A. Recruitment Metrics
Used by recruiters to track candidates and optimize screening efficiency:
* **Shortlist Conversion**: Measures the ratio of matched candidates moved to the interview phase (`Application.status`).
* **Hiring Funnel Status**: Counts candidates in each pipeline stage: `PENDING`, `SCREENING`, `INTERVIEWING`, `OFFERED`, `REJECTED`.
* **Gig Sourcing Wave Metrics**: Logs project invite responses: `INVITED`, `VIEWED`, `ACCEPTED`, `REJECTED`, `INTEREST_SUBMITTED`.
* **Engagement Logs**: Tracks candidate bookmarks and views (`SavedJobEvent`, `JobViewEvent`).

---

### B. Business & Revenue Metrics
Tracks advertiser campaigns and platform subscriptions:
* **Ad Click-Through Rate (CTR)**: Measures campaign engagement (`clicks / impressions`).
* **Budget Efficiency**: Evaluates conversions against ad budgets.
* **Credit Purchases**: Tracks credit top-up transactions.
* **Subscription Quotas**: Monitors user limits (Free, Pro, Enterprise) on active job postings and candidate shortlists.

---

### C. AI Telemetry Metrics
Monitors LLM costs and model performance:
* **Token Consumption**: Logs input, output, and total tokens used per API call.
* **API Cost Tracking**: Compares estimated vs. actual USD cost metrics.
* **Model Latency**: Measures provider API response times in milliseconds.
* **Compression Ratios**: Monitors context compression performance.

---

### D. System Auditing Metrics
Tracks platform performance and security:
* **Active Sessions**: Monitors active logins (`UserSession`).
* **Security Logs**: Tracks authentication failures.
* **Anomalies**: Logs errors and unusual usage patterns (`AnomalyEvent`).

---

## 3. Platform Dashboards & Reporting

1. **Applicant Dashboard (`/applicant/dashboard`)**
   * *Metrics*: Career DNA match scores, application statuses, profile completeness.
2. **Recruiter Board (`/recruiter`)**
   * *Metrics*: Open positions, applicant pipeline stages, AI Screening reports.
3. **Advertiser Hub (`/advertiser/dashboard`)**
   * *Metrics*: Campaign impressions, clicks, click-through rates (CTR), and wallet transactions.
4. **Admin Console (`/admin`)**
   * *Metrics*: Active user sessions, pending verifications, unresolved reports.
