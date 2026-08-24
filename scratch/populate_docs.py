import os
import shutil
import re

artifacts_dir = r"C:\Users\hitarth\.gemini\antigravity\brain\aaee173a-da6f-41df-b492-666954583a46"
docs_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\docs"

# Direct copies:
mappings = {
    "executive_summary_report.md": "01_Product/01_Executive_Summary.md",
    "feature_inventory_report.md": "01_Product/02_Product_Features.md",
    "applicant_module_documentation.md": "01_Product/03_Applicant_Module.md",
    "recruiter_module_documentation.md": "01_Product/04_Recruiter_Module.md",
    "admin_module_documentation.md": "01_Product/05_Admin_Module.md",
    "user_journeys_documentation.md": "01_Product/06_User_Journeys.md",
    
    "ai_architecture_documentation.md": "02_Architecture/AI_Architecture.md",
    "backend_architecture_documentation.md": "02_Architecture/Backend_Architecture.md",
    "frontend_architecture_documentation.md": "02_Architecture/Frontend_Architecture.md",
    "database_documentation.md": "02_Architecture/Database_Architecture.md",
    "api_documentation.md": "02_Architecture/API_Reference.md",
    "external_integrations_list.md": "02_Architecture/External_Integrations.md",
    "analytics_module_documentation.md": "02_Architecture/Analytics.md",
    
    "ai_usage_and_cost_report.md": "03_AI/AI_Cost_Analysis.md",
    "security_analysis_report.md": "04_Security/Security_Audit.md",
    "investor_deck_documentation.md": "05_Business/Investment_Memo.md",
    "feature_comparison_matrix.md": "05_Business/Feature_Comparison.md"
}

# 1. Copy direct mappings
for src, dest in mappings.items():
    src_path = os.path.join(artifacts_dir, src)
    dest_path = os.path.join(docs_dir, dest.replace("/", os.sep))
    if os.path.exists(src_path):
        shutil.copyfile(src_path, dest_path)
        print(f"Copied {src} to {dest}")

# 2. Duplicate feature inventory to spreadsheet path
shutil.copyfile(
    os.path.join(artifacts_dir, "feature_inventory_report.md"),
    os.path.join(docs_dir, "06_Engineering", "Feature_Master_Spreadsheet.md")
)
print("Copied feature_inventory_report.md to 06_Engineering/Feature_Master_Spreadsheet.md")

# 3. Read files for extractions
def get_file_content(filename):
    with open(os.path.join(artifacts_dir, filename), "r", encoding="utf-8") as f:
        return f.read()

ai_arch = get_file_content("ai_architecture_documentation.md")
ai_usage = get_file_content("ai_usage_and_cost_report.md")
sec_audit = get_file_content("security_analysis_report.md")

# 4. Extract AI_Agents.md
agents_section = re.search(r"(## 3\. AI Agent Detailed Inventory.*)", ai_arch, re.DOTALL)
if agents_section:
    content = f"""# AI Agents Registry

## Table of Contents
- [AI Agents Overview](#ai-agents-overview)
- [Detailed Agent Specifications](#detailed-agent-specifications)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## AI Agents Overview
This registry lists all autonomous AI agents active in the TalxBird platform.

{agents_section.group(1)}

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [AI Architecture](./AI_Architecture.md)
"""
    with open(os.path.join(docs_dir, "03_AI", "AI_Agents.md"), "w", encoding="utf-8") as f:
        f.write(content)
    print("Created docs/03_AI/AI_Agents.md")

# 5. Extract Prompt_Directory.md
prompts_section = re.search(r"(## 2\. Platform Prompt Directory.*?\n## )", ai_usage, re.DOTALL)
if prompts_section:
    content = f"""# AI Prompt Templates Directory

## Table of Contents
- [Prompt Directory Overview](#prompt-directory-overview)
- [Prompt Templates](#prompt-templates)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Prompt Directory Overview
The following registry covers all system-rendered prompts defined in the prompt manager.

{prompts_section.group(1).replace('## 3. ', '')}

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [AI Architecture](../02_Architecture/AI_Architecture.md)
"""
    with open(os.path.join(docs_dir, "03_AI", "Prompt_Directory.md"), "w", encoding="utf-8") as f:
        f.write(content)
    print("Created docs/03_AI/Prompt_Directory.md")

# 6. Extract Budget_Engine.md
budget_section = re.search(r"(## 3\. Cost & Budget Control Lifecycle.*?\n## )", ai_usage, re.DOTALL)
if budget_section:
    content = f"""# AI Budget Engine Specifications

## Table of Contents
- [Budget Engine Overview](#budget-engine-overview)
- [Cost Control Waterfall](#cost-control-waterfall)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Budget Engine Overview
Technical specifications for the TalxBird AI execution budget engine.

{budget_section.group(1).replace('## 4. ', '')}

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [AI Cost Analysis](./AI_Cost_Analysis.md)
"""
    with open(os.path.join(docs_dir, "03_AI", "Budget_Engine.md"), "w", encoding="utf-8") as f:
        f.write(content)
    print("Created docs/03_AI/Budget_Engine.md")

# 7. Extract Authentication.md
auth_section = re.search(r"(## 1\. Authentication & Session Management.*?\n## )", sec_audit, re.DOTALL)
if auth_section:
    content = f"""# User Authentication Models

## Table of Contents
- [Authentication Overview](#authentication-overview)
- [Session Management](#session-management)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Authentication Overview
Cryptographic hashing and validation parameters for user access controls.

{auth_section.group(1).replace('## 2. ', '')}

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [Security Audit](./Security_Audit.md)
"""
    with open(os.path.join(docs_dir, "04_Security", "Authentication.md"), "w", encoding="utf-8") as f:
        f.write(content)
    print("Created docs/04_Security/Authentication.md")

# 8. Extract Authorization.md
auth_z_section = re.search(r"(## 2\. Authorization & Granular Permissions.*?\n## )", sec_audit, re.DOTALL)
if auth_z_section:
    content = f"""# Role-Based Access Control Specifications

## Table of Contents
- [Authorization Overview](#authorization-overview)
- [Granular Permissions Table](#granular-permissions-table)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## Authorization Overview
User roles and request gating rules enforced at API routes.

{auth_z_section.group(1).replace('## 3. ', '')}

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [Security Audit](./Security_Audit.md)
"""
    with open(os.path.join(docs_dir, "04_Security", "Authorization.md"), "w", encoding="utf-8") as f:
        f.write(content)
    print("Created docs/04_Security/Authorization.md")

# 9. Extract OWASP_Checklist.md
owasp_section = re.search(r"(## 5\. OWASP Top 10 Risk Analysis.*?\n## )", sec_audit, re.DOTALL)
if owasp_section:
    content = f"""# OWASP Security Compliance Checklist

## Table of Contents
- [OWASP Compliance Overview](#owasp-compliance-overview)
- [Threat Mitigation Checklist](#threat-mitigation-checklist)
- [Last Updated](#last-updated)
- [Version](#version)
- [Related Documents](#related-documents)

## OWASP Compliance Overview
Security scorecard tracking platform vulnerabilities.

{owasp_section.group(1).replace('## 6. ', '')}

## Last Updated
2026-07-17

## Version
v1.0.0

## Related Documents
- [Master Index](../INDEX.md)
- [Security Audit](./Security_Audit.md)
"""
    with open(os.path.join(docs_dir, "04_Security", "OWASP_Checklist.md"), "w", encoding="utf-8") as f:
        f.write(content)
    print("Created docs/04_Security/OWASP_Checklist.md")
