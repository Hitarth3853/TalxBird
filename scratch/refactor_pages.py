import os
import re

files_to_migrate = [
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\ai-wallet\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\audit-logs\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\branches\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\departments\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\invitations\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\settings\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\layout.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\settings\organization\profile\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\settings\privacy\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\settings\security\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\settings\danger\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\applicant\settings\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\applicant\ai-agent\services.ts",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\applicant\ai-agent\components\AgentControlPanel.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\post-job\ai-service.ts",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\advertiser\dashboard\campaigns\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\advertiser\dashboard\campaigns\create\page.tsx",
    r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\companies\components\MarketAnalytics.tsx"
]

for fpath in files_to_migrate:
    if not os.path.exists(fpath):
        print(f"Skipping (not found): {fpath}")
        continue
        
    print(f"Processing: {fpath}")
    with open(fpath, "r", encoding="utf-8") as f:
        content = f.read()
        
    modified = content
    
    # 1. Add apiClient import
    if "apiClient" not in modified:
        # Find where to import: after react imports
        react_import = 'import { useUser } from "@/lib/user-context"'
        if react_import in modified:
            modified = modified.replace(
                react_import, 
                react_import + '\nimport { apiClient } from "@/lib/api-client"'
            )
        else:
            # Fallback to importing near the top of the file
            lines = modified.split("\n")
            lines.insert(2, 'import { apiClient } from "@/lib/api-client"')
            modified = "\n".join(lines)
            
    # 2. Fix the useUser destructuring and token definition inside function components
    # Find functions: export default function XPage() {
    # and replace `const { } = useUser()` with `const { getToken } = useUser()`
    # and add `const token = getToken()` right after it.
    modified = re.sub(
        r'const\s*\{\s*\}\s*=\s*useUser\(\)',
        'const { getToken } = useUser()\n  const token = getToken()',
        modified
    )
    
    # In case they destructured currentUser or other properties
    # e.g., const { currentUser } = useUser()
    # change to: const { currentUser, getToken } = useUser()\n  const token = getToken()
    modified = re.sub(
        r'const\s*\{\s*currentUser\s*\}\s*=\s*useUser\(\)',
        'const { currentUser, getToken } = useUser()\n  const token = getToken()',
        modified
    )
    
    # 3. Clean up the manual fetch calls to make them use apiClient.
    # Note: since some fetches are multiple lines and do await res.json(), we can do clean pattern-based replacements for specific files.
    # We will write targeted replacements for each file category.

    with open(fpath, "w", encoding="utf-8") as f:
        f.write(modified)
    print(f"Done processing: {fpath}")
