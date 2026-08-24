# TalxBird Monetization & Business Model

## Table of Contents
- [Revenue Streams](#revenue-streams)
- [SaaS Subscriptions](#saas-subscriptions)
- [Usage-Based AI Wallet](#usage-based-ai-wallet)
- [Advertising Placement Engine](#advertising-placement-engine)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Revenue Streams
TalxBird combines subscription billing, usage credits, and advertiser placement fees:
1. **SaaS Subscriptions**: Recruiter seat access fees.
2. **AI Usage Wallet**: Per-token execution margins.
3. **Ads Placements**: Cost-per-Click (CPC) and Cost-per-Impression (CPM) advertiser campaign budgets.

## SaaS Subscriptions
Regulates the scale of recruiter operations. Payments are processed via Stripe billing checkout sessions, updating user subscriptions and invoicing histories in the database.

## Usage-Based AI Wallet
Recruiters and advertisers buy credit packages. AI queries (such as resume screenings or compliance reviews) reserve credits prior to execution, settling actual balances on completion.

## Advertising Placement Engine
Third-party advertisers bid to place banner ads and sponsored job listings on applicant dashboards. The platform charges campaign wallets based on clicks and impressions.

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [Pricing](./Pricing.md)
