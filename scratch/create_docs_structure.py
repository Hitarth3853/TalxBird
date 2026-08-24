import os

docs_root = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\docs"

# 1. Directory list to create
dirs_to_create = [
    "", # docs/
    "01_Product",
    "02_Architecture",
    "03_AI",
    "04_Security",
    "05_Business",
    "06_Engineering",
    "diagrams/architecture",
    "diagrams/database",
    "diagrams/deployment",
    "diagrams/workflow",
    "diagrams/sequence",
    "diagrams/security",
    "diagrams/ai",
    "images",
    "assets",
    "archive"
]

for d in dirs_to_create:
    path = os.path.join(docs_root, d.replace("/", os.sep))
    os.makedirs(path, exist_ok=True)
    print(f"Created directory: {path}")

# 2. Template generator for generic markdown files
def create_generic_md(relative_path, title):
    content = f"""# {title}

## Table of Contents
- [Overview](#overview)
- [Key Concepts](#key-concepts)
- [Reference Materials](#reference-materials)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Overview
<!-- Placeholder: Brief high-level summary of the {title} and its place in the platform -->
This document serves as a placeholder template for the {title} of the TalxBird platform.

## Key Concepts
<!-- Placeholder: Conceptual outlines, data models, or designs relating to this area -->
Detailed specifications will be integrated here during development phases.

## Reference Materials
<!-- Placeholder: External links, specifications, design templates, and reference materials -->
No current external references attached.

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Documentation Index](../INDEX.md)
- [Documentation README](../README.md)
"""
    full_path = os.path.join(docs_root, relative_path.replace("/", os.sep))
    with open(full_path, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Created file: {full_path}")

# 3. Create all generic markdown files
generic_files = {
    "01_Product/01_Executive_Summary.md": "Executive Summary",
    "01_Product/02_Product_Features.md": "Product Features Overview",
    "01_Product/03_Applicant_Module.md": "Applicant Module Specifications",
    "01_Product/04_Recruiter_Module.md": "Recruiter Module Specifications",
    "01_Product/05_Admin_Module.md": "Admin Module Specifications",
    "01_Product/06_User_Journeys.md": "User Journeys & Workflow Specifications",
    
    "02_Architecture/AI_Architecture.md": "AI Architecture Blueprint",
    "02_Architecture/Backend_Architecture.md": "Backend Architecture Blueprint",
    "02_Architecture/Frontend_Architecture.md": "Frontend Architecture Blueprint",
    "02_Architecture/Database_Architecture.md": "Database Architecture Blueprint",
    "02_Architecture/API_Reference.md": "API Reference Manual",
    "02_Architecture/External_Integrations.md": "External Integrations Registry",
    "02_Architecture/Analytics.md": "Analytics & Metrics Engine",
    
    "03_AI/AI_Cost_Analysis.md": "AI Usage & Cost Analysis",
    "03_AI/AI_Agents.md": "AI Agents Registry",
    "03_AI/Prompt_Directory.md": "AI Prompt Templates Directory",
    "03_AI/Budget_Engine.md": "AI Budget Engine Specifications",
    
    "04_Security/Security_Audit.md": "Security Audit & Threat Matrix",
    "04_Security/Authentication.md": "User Authentication Models",
    "04_Security/Authorization.md": "Role-Based Access Control Specifications",
    "04_Security/OWASP_Checklist.md": "OWASP Security Compliance Checklist",
    
    "05_Business/Investment_Memo.md": "Investment Memo",
    "05_Business/Feature_Comparison.md": "Platform Feature Comparison Matrix",
    "05_Business/Pricing.md": "Subscription Tiers & Credit Pricing",
    "05_Business/Business_Model.md": "TalxBird Monetization & Business Model",
    
    "06_Engineering/Master_Gap_Analysis.md": "Master Gap Analysis",
    "06_Engineering/Production_Readiness.md": "Production Readiness Guidelines",
    "06_Engineering/Documentation_Consistency_Audit.md": "Documentation Consistency Audit",
    "06_Engineering/Architecture_Decision_Records.md": "Architecture Decision Records (ADRs)",
    "06_Engineering/API_Traceability_Matrix.md": "API Traceability Matrix",
    "06_Engineering/Feature_Master_Spreadsheet.md": "Feature Master Spreadsheet",
    "06_Engineering/Platform_Map.md": "Platform Map",
}

for rel_path, title in generic_files.items():
    create_generic_md(rel_path, title)

# 4. Create docs/README.md
readme_content = """# TalxBird Documentation Homepage

Welcome to the master documentation repository for the **TalxBird AI Platform**. This center serves as the single source of truth for product definition, architectural design, AI orchestration, security policies, and engineering guides.

## Table of Contents
- [Project Overview](#project-overview)
- [Documentation Structure](#documentation-structure)
- [Folder Navigation](#folder-navigation)
- [Documentation Standards](#documentation-standards)
- [Quick Links](#quick-links)
- [Last Updated](#last-updated)
- [Version](#version)

---

## Project Overview
TalxBird is an AI-powered operating system for recruitment. It integrates applicants, recruiters, and companies into a single, unified database ecosystem managed by cost-controlled, autonomous AI agents. The platform handles profile indexing (Career DNA), workspace persona separation, timed sourcing waves, targeted ad placements, and API transaction ledgering.

---

## Documentation Structure
The documentation is organized into logical functional folders:
* **`01_Product/`**: Product vision, user modules, modules outlines, and user-facing journeys.
* **`02_Architecture/`**: Deep technical reviews of the backend, frontend, database structure, APIs, and analytics.
* **`03_AI/`**: Specifications of the AI Gateway, cost estimates, prompt manager, and budget engines.
* **`04_Security/`**: Authentication models, permission policies, OWASP checkers, and threat models.
* **`05_Business/`**: Monetization plans, subscriptions, pitch decks, and comparative matrices.
* **`06_Engineering/`**: Production checklists, traceability metrics, decision logs, and the master encyclopedia bible.

---

## Folder Navigation
To explore specific files, please consult the [Master Index](./INDEX.md), which contains links to every documentation file.

---

## Documentation Standards
All documentation changes must comply with the following standards:
1. **Clear Header Metas**: Every file must contain "Last Updated", "Version", and "Related Documents" links.
2. **Standard Schema Formats**: Markdown format must use GitHub Flavored Markdown (GFM) tables, mermaid sequence graphs, and code snippets.
3. **No Code Redundancies**: Documentation must focus on architectural summaries and schemas without duplicate listings of actual implementation code files.

---

## Quick Links
* [Master Documentation Index](./INDEX.md)
* [Project Status Tracking](./PROJECT_STATUS.md)
* [Architecture Bible](./06_Engineering/Architecture_Bible.md)

---

## Last Updated
2026-07-17

## Version
v1.0.0
"""

with open(os.path.join(docs_root, "README.md"), "w", encoding="utf-8") as f:
    f.write(readme_content)
print("Created docs/README.md")

# 5. Create docs/INDEX.md
index_content = """# Master Documentation Index

This document provides direct navigation links to every file within the TalxBird documentation center.

## Table of Contents
- [Root Files](#root-files)
- [Product Specifications](#product-specifications)
- [Architectural Blueprints](#architectural-blueprints)
- [AI & Gateway Systems](#ai--gateway-systems)
- [Security & Compliance](#security--compliance)
- [Business & Monetization](#business--monetization)
- [Engineering & References](#engineering--references)
- [Last Updated](#last-updated)
- [Version](#version)

---

## Root Files
* [Documentation Homepage (README.md)](./README.md)
* [Project Status Tracking (PROJECT_STATUS.md)](./PROJECT_STATUS.md)

---

## Product Specifications
* [01. Executive Summary](./01_Product/01_Executive_Summary.md)
* [02. Product Features Overview](./01_Product/02_Product_Features.md)
* [03. Applicant Module](./01_Product/03_Applicant_Module.md)
* [04. Recruiter Module](./01_Product/04_Recruiter_Module.md)
* [05. Admin Module](./01_Product/05_Admin_Module.md)
* [06. User Journeys & Workflows](./01_Product/06_User_Journeys.md)

---

## Architectural Blueprints
* [AI Architecture](./02_Architecture/AI_Architecture.md)
* [Backend Architecture](./02_Architecture/Backend_Architecture.md)
* [Frontend Architecture](./02_Architecture/Frontend_Architecture.md)
* [Database Architecture](./02_Architecture/Database_Architecture.md)
* [API Reference Manual](./02_Architecture/API_Reference.md)
* [External Integrations Registry](./02_Architecture/External_Integrations.md)
* [Analytics & Metrics](./02_Architecture/Analytics.md)

---

## AI & Gateway Systems
* [AI Usage & Cost Analysis](./03_AI/AI_Cost_Analysis.md)
* [AI Agents Registry](./03_AI/AI_Agents.md)
* [Prompt Template Directory](./03_AI/Prompt_Directory.md)
* [AI Budget Engine Specifications](./03_AI/Budget_Engine.md)

---

## Security & Compliance
* [Security Audit](./04_Security/Security_Audit.md)
* [Authentication Model](./04_Security/Authentication.md)
* [Authorization & RBAC](./04_Security/Authorization.md)
* [OWASP Compliance Checklist](./04_Security/OWASP_Checklist.md)

---

## Business & Monetization
* [Investment Memo](./05_Business/Investment_Memo.md)
* [Feature Comparison Matrix](./05_Business/Feature_Comparison.md)
* [Subscription Pricing](./05_Business/Pricing.md)
* [Business Model & Monetization](./05_Business/Business_Model.md)

---

## Engineering & References
* [Master Gap Analysis](./06_Engineering/Master_Gap_Analysis.md)
* [Production Readiness Guidelines](./06_Engineering/Production_Readiness.md)
* [Documentation Consistency Audit](./06_Engineering/Documentation_Consistency_Audit.md)
* [Architecture Decision Records (ADRs)](./06_Engineering/Architecture_Decision_Records.md)
* [API Traceability Matrix](./06_Engineering/API_Traceability_Matrix.md)
* [Feature Master Spreadsheet](./06_Engineering/Feature_Master_Spreadsheet.md)
* [Platform Map](./06_Engineering/Platform_Map.md)
* [Architecture Bible](./06_Engineering/Architecture_Bible.md)

---

## Last Updated
2026-07-17

## Version
v1.0.0
"""

with open(os.path.join(docs_root, "INDEX.md"), "w", encoding="utf-8") as f:
    f.write(index_content)
print("Created docs/INDEX.md")

# 6. Create docs/PROJECT_STATUS.md
status_content = """# Platform Development & Project Status Tracking

This document outlines the current state, ownership, priorities, and roadmap notes for all core modules of the TalxBird platform.

## Project Status Table

| Module | Status | Owner | Priority | Last Updated | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Authentication & Auth** | Implemented | Security Lead | High | 2026-07-17 | JWT-based auth and secure bcrypt hashing are active. |
| **Applicant Profile & DNA** | Implemented | Applicant PM | High | 2026-07-17 | Resume parser fallback active; portfolio versions saving. |
| **Corporate Recruiter ATS** | Implemented | Recruiter PM | High | 2026-07-17 | Pipelines columns, matching ranks, and notes active. |
| **Independent Workspace** | Implemented | Workspace PM | High | 2026-07-17 | Personal organizations bypass corporate tabs cleanly. |
| **Project Gig Sourcing** | Implemented | Sourcing PM | Med | 2026-07-17 | Multi-factor gig scoring and invitation waves active. |
| **AI Gateway & Providers** | Implemented | AI Platform Lead | High | 2026-07-17 | OpenAI wrappers active; Gemini/Anthropic stubs only. |
| **AI Budget Engine** | Partially Implemented | Platform Admin | High | 2026-07-17 | Shadow accounting logging active; hard balance blocking disabled. |
| **Stripe Billing System** | Implemented | Finance Lead | Med | 2026-07-17 | Stripe sessions active; mock providers act as fallbacks. |
| **Targeted Ads Portal** | Implemented | Ads PM | Low | 2026-07-17 | Ad campaign creations and compliance evaluations active. |
| **WebSocket Alerts** | Implemented | Core Infra | Med | 2026-07-17 | Real-time notifications broadcast via Redis sub channels. |

---

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Documentation Index](./INDEX.md)
- [Documentation Homepage (README.md)](./README.md)
"""

with open(os.path.join(docs_root, "PROJECT_STATUS.md"), "w", encoding="utf-8") as f:
    f.write(status_content)
print("Created docs/PROJECT_STATUS.md")

# 7. Create docs/06_Engineering/Architecture_Bible.md
bible_content = """# The TalxBird Architecture Bible
**Version:** v1.0.0  
**Last Updated:** 2026-07-17  
**Related Documents:** [Master Index](../INDEX.md) | [README](../README.md)  

This document serves as the master encyclopedia and design blueprint for the entire TalxBird ecosystem, mapping out every model, API, service, and infrastructure layer.

---

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Product Features & Capabilities](#product-features--capabilities)
3. [Module Specifications](#module-specifications)
4. [API Gateway & Route Registry](#api-gateway--route-registry)
5. [Database Entity Schema Definitions](#database-entity-schema-definitions)
6. [AI Agent specifications](#ai-agent-specifications)
7. [Celery Task Queue & Workers](#celery-task-queue--workers)
8. [Unified Workflows](#unified-workflows)
9. [Platform State Machines](#platform-state-machines)
10. [Architecture Diagrams](#architecture-diagrams)
11. [Deployment Model](#deployment-model)
12. [Security Model](#security-model)
13. [Environment Configurations](#environment-configurations)
14. [External Integrations](#external-integrations)
15. [Limitations & Future Roadmap](#limitations--future-roadmap)

---

## Executive Summary
<!-- Placeholder: Summary of why TalxBird exists, target audience, and architecture summary -->
Detailed specifications to be integrated. Refer to [Executive Summary](../01_Product/01_Executive_Summary.md) for details.

## Product Features & Capabilities
<!-- Placeholder: Core platform deliverables, USPs, and user segment values -->
Detailed specifications to be integrated. Refer to [Product Features Overview](../01_Product/02_Product_Features.md).

## Module Specifications
<!-- Placeholder: Applicant, Recruiter, Admin, and Ads modules detail -->
Detailed specifications to be integrated. Refer to [Applicant Module](../01_Product/03_Applicant_Module.md) and [Recruiter Module](../01_Product/04_Recruiter_Module.md).

## API Gateway & Route Registry
<!-- Placeholder: Detailed map of every FastAPI router and REST/WS endpoint -->
Detailed specifications to be integrated. Refer to [API Reference Manual](../02_Architecture/API_Reference.md).

## Database Entity Schema Definitions
<!-- Placeholder: SQL Alchemy model definitions, relationships, indexes, and tables -->
Detailed specifications to be integrated. Refer to [Database Architecture Blueprint](../02_Architecture/Database_Architecture.md).

## AI Agent Specifications
<!-- Placeholder: Purposes, inputs, outputs, prompts, tools, and fallback mechanisms for all agents -->
Detailed specifications to be integrated. Refer to [AI Agents Registry](../03_AI/AI_Agents.md).

## Celery Task Queue & Workers
<!-- Placeholder: Task parameters, broker configs, Celery Beat schedulers, and workers -->
Detailed specifications to be integrated. Refer to [Backend Architecture Blueprint](../02_Architecture/Backend_Architecture.md).

## Unified Workflows
<!-- Placeholder: Step-by-step lifecycles of resume parses, screenings, apply actions, and ad validations -->
Detailed specifications to be integrated. Refer to [User Journeys & Workflows](../01_Product/06_User_Journeys.md).

## Platform State Machines
<!-- Placeholder: Flow specifications for Application status, Project invite waves, and Verification approvals -->
Detailed specifications to be integrated. Refer to [User Journeys & Workflows](../01_Product/06_User_Journeys.md).

## Architecture Diagrams
<!-- Placeholder: Mermaid codes for ERD, Sequence, Workflow, Security and Deployment flowcharts -->
Detailed specifications to be integrated. Refer to [AI Architecture Blueprint](../02_Architecture/AI_Architecture.md).

## Deployment Model
<!-- Placeholder: Server architectures, container configs, and network layouts -->
Detailed specifications to be integrated.

## Security Model
<!-- Placeholder: JWT tokens structures, encryption models, permission checkers, and audit logs -->
Detailed specifications to be integrated. Refer to [Security Audit & Threat Matrix](../04_Security/Security_Audit.md).

## Environment Configurations
<!-- Placeholder: Comprehensive registry of .env variables (DATABASE_URL, STRIPE_API_KEY, CELERY_BROKER_URL) -->
Detailed specifications to be integrated.

## External Integrations
<!-- Placeholder: Connections specifications for OpenAI, Stripe, SMTP mailers, and local directories -->
Detailed specifications to be integrated. Refer to [External Integrations Registry](../02_Architecture/External_Integrations.md).

## Limitations & Future Roadmap
<!-- Placeholder: Performance limits, placeholder states, stubs, and core upgrade targets -->
Detailed specifications to be integrated. Refer to [Master Gap Analysis](../06_Engineering/Master_Gap_Analysis.md).
"""

with open(os.path.join(docs_root, "06_Engineering", "Architecture_Bible.md"), "w", encoding="utf-8") as f:
    f.write(bible_content)
print("Created docs/06_Engineering/Architecture_Bible.md")
