# AI Usage & Cost Analysis Report: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document details the **AI Usage & Cost Analysis** of the TalxBird platform. It covers model registers, prompt parameters, token counts, pricing rules, budget controls, and cost optimization roadmaps.

---

## 1. AI Model Registry & Token Heuristics

The platform integrates models via the central AI Gateway, with pricing rates configured for cost estimation:

| Provider | Model Name | Primary Use Cases | Input Cost (per 1K tokens) | Output Cost (per 1K tokens) |
| :--- | :--- | :--- | :--- | :--- |
| **OpenAI** | `gpt-4o-mini` | Portfolio indexing, job creation, company intelligence, and matching. | $0.00015 | $0.0006 |
| **OpenAI** | `gpt-4o` | Recruiter agent reports, compliance audits, and market analytics. | $0.00500 | $0.0150 |
| **OpenAI** | `text-embedding-3-small` | Candidate resume and job description text embeddings. | $0.00002 | $0.0000 |

* **Token Heuristic**: Input character lengths are evaluated using a character-to-token heuristic (1 token ≈ 4 characters) before calling providers.
* **Output Caps**: Output token caps default to **2048 tokens** unless overridden by the agent's resource profile limits.

---

## 2. Platform Prompt Directory

Prompts are managed using static files rendered via templates. The core templates include:

1. **`applicant_portfolio_agent`**: Extracts education, experience, and skills from resumes.
2. **`resume_selection`**: Summarizes candidate fit and generates hiring sheets.
3. **`company_intelligence`**: Summarizes company branding and active postings.
4. **`job_creation`**: Converts text prompts into structured job drafts.
5. **`market_analytics`**: Generates hiring trends and insights from aggregated statistics.
6. **`recruiter_agent`**: Ranks candidates and explains why they fit or mismatch a role.
7. **`campaign_auditor`**: Audits ad copy and target parameters for policy compliance.

---

## 3. Cost & Budget Control Lifecycle

The **AI Budget Engine** runs cost checks before routing requests:

```
[ HTTP Route / Celery Task ]
            │
            ▼
[ Cost Estimation (Char // 4 Heuristic) ]
            │
            ▼
[ Wallet / Quota Balance Check ] ── (Low Balance / Shadow Mode) ──► [ Shadow Code Log ] ──► [ Approved ]
            │
            ▼ (Active Mode)
┌───────────────────────────────────────────────┐
│              Enforcement Waterfall            │
│  1. Compress Context (Token optimization)     │
│  2. Downgrade Model (e.g. gpt-4o -> mini)     │
│  3. Grace Allowance (Apply promotional credit)│
│  4. Hard Reject (Raise InsufficientCredits)   │
└───────────────────────────────────────────────┘
```

---

## 4. Optimization Opportunities

1. **Distributed Caching**:
   * *Opportunity*: Replace the local `AICache` dictionary with a Redis-backed cache.
   * *Impact*: Prevents duplicate LLM requests across different worker instances, reducing cost.
2. **Context Compression**:
   * *Opportunity*: Filter out boilerplate text, CSS, and HTML tags from resumes and job descriptions before tokenization.
   * *Impact*: Decreases input token counts by up to 40%.
3. **Batching Screenings**:
   * *Opportunity*: Group multiple candidate profiles into a single batch request during bulk screening.
   * *Impact*: Minimizes prompt overhead, reducing input token costs.

---

## 5. Sample Cost Ledger Report

The following report demonstrates how credit transactions are recorded in the ledger database:

```sql
-- Query example of shadow billing logs
SELECT 
    agent_name, 
    decision_code, 
    estimated_cost_usd, 
    actual_cost_usd,
    wallet_balance_at_request
FROM execution_contracts
ORDER BY timestamp DESC
LIMIT 5;
```

* **Sample Transactions Output**:
  * *Transaction 1*: `recruiter_agent` | `APPROVED` | Est: $0.0350 | Act: $0.0310 | Balance: 125000 credits.
  * *Transaction 2*: `applicant_portfolio_agent` | `APPROVED` | Est: $0.0015 | Act: $0.0012 | Balance: 0 credits (Shadow Mode).
  * *Transaction 3*: `resume_selection` | `WOULD_REJECT_QUOTA` | Est: $0.0520 | Act: $0.0000 | Balance: 0 credits (Bypassed in Shadow Mode).
