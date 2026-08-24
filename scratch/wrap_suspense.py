import os
import re

fpath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\applicant\settings\page.tsx"

with open(fpath, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add Suspense import
react_import_match = re.search(r'import\s+\{\s*([^}]+)\s*\}\s*from\s+["\']react["\']', content)
if react_import_match:
    imports = react_import_match.group(1)
    if "Suspense" not in imports:
        new_imports = imports.strip() + ", Suspense"
        content = content.replace(react_import_match.group(0), f'import {{ {new_imports} }} from "react"')
else:
    content = 'import { Suspense } from "react"\n' + content
    
# 2. Find export default function SettingsPage()
match = re.search(r'export\s+default\s+function\s+(\w+)\s*\(\s*\)', content)
if match:
    page_name = match.group(1)
    content = content.replace(match.group(0), f"function {page_name}Content()")
    
    # 3. Append Suspense wrapper at the end
    wrapper = f"""

export default function {page_name}() {{
  return (
    <Suspense fallback={{<div className="min-h-screen bg-background flex items-center justify-center"><p className="text-slate-500">Loading settings...</p></div>}}>
      <{page_name}Content />
    </Suspense>
  )
}}
"""
    content = content.rstrip() + "\n" + wrapper
    
    with open(fpath, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Wrapped: {fpath}")
else:
    print("Export default function match not found!")
