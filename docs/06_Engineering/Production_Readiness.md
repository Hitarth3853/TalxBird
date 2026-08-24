# Production Readiness Guidelines

## Table of Contents
- [Deployment Prerequisites](#deployment-prerequisites)
- [Security Hardening](#security-hardening)
- [AI Cost Optimization](#ai-cost-optimization)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Deployment Prerequisites
Before deploying the platform to staging or production environments, complete this checklist:
1. **Configure Environment Secrets**: Setup live `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, and `OPENAI_API_KEY` variables.
2. **Setup Redis Caching**: Replace the in-memory cache dictionary with a Redis-backed storage engine.
3. **Turn Off Shadow Mode**: Set `BUDGET_ENGINE_SHADOW_MODE=false` in the backend environment to enable active balance checks and credit limits.

## Security Hardening
* Integrate a rate limiter (e.g. `slowapi`) to protect authentication routes.
* Reduce JWT token lifetimes to 15 minutes and implement refresh token rotations.
* Integrate ClamAV or a third-party scanning API to verify file uploads before saving.

## AI Cost Optimization
* Implement candidate profiling compression to reduce input tokens.
* Batch screening evaluations into single prompt calls.
* Enable model downgrades to direct simple queries to `gpt-4o-mini` instead of `gpt-4o`.

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [Master Gap Analysis](./Master_Gap_Analysis.md)
