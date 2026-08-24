# Subscription Tiers & Credit Pricing

## Table of Contents
- [Subscription Tiers](#subscription-tiers)
- [AI Credit Pricing Model](#ai-credit-pricing-model)
- [Quota Boundaries](#quota-boundaries)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Subscription Tiers
TalxBird implements a tiered SaaS model to regulate recruiters and organizations:

| Tier | Price | Features Included | Constraints |
| :--- | :--- | :--- | :--- |
| **Free** | $0/mo | Basic manual job posts, profile listings. | Max 5 active matching shortlist candidates per job. |
| **Pro** | $49/mo | AI Job description generator, AI screening run. | Max 25 active matching shortlist candidates per job. |
| **Enterprise** | Custom | Multi-branch setups, department seats, custom policies. | Max 50 active matching shortlist candidates per job. |

## AI Credit Pricing Model
All AI evaluations (embedding creations, structured summaries, analytics summaries) are billed per token using local credits:
* **Conversion Formula**: `1 credit = $0.01 USD` (i.e. 100 credits per $1.00 USD).
* **Initial Sandbox Grant**: New testing accounts receive a default balance of **$1,250.00** (125,000 credits).
* **Transaction Ledgering**: Usage writes ledger rows with credit values (e.g. negative values for LLM calls).

## Quota Boundaries
* Candidate profiles are capped at **5 active project invitations** to prevent applicant fatigue.
* Gig budget postings require a minimum value of **$50.00**.

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [Business Model](./Business_Model.md)
