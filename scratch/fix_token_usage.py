"""
Fix all pages that destructure `token` from useUser() context.
Since useUser() no longer has a `token` property (it was never there),
we replace `token` with `getToken()` calls or remove them since 
the global fetch interceptor already injects the Bearer header.
"""
import os
import re

root = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app"

# Files to skip (already fixed)
skip = {r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\layout.tsx"}

count = 0
for dirpath, dirnames, filenames in os.walk(root):
    for fname in filenames:
        if not fname.endswith(".tsx"):
            continue
        fpath = os.path.join(dirpath, fname)
        if fpath in skip:
            continue
        
        with open(fpath, "r", encoding="utf-8") as f:
            content = f.read()
        
        if ", token" not in content and "token," not in content and "token }" not in content:
            continue
        
        # Check if it uses token from useUser()
        if "useUser()" not in content:
            continue
        
        original = content
        
        # Remove token from destructuring: 
        # { currentUser, token, ... } -> { currentUser, ... }
        content = re.sub(r',\s*token\b(?!\s*:)', '', content)
        content = re.sub(r'\btoken\s*,\s*', '', content)
        content = re.sub(r'\btoken\s*\}', '}', content)
        
        # Replace Authorization header patterns that used token
        # Bearer ${token} -> just leave it (interceptor handles it)
        # Remove manual auth headers since interceptor now handles it
        content = re.sub(
            r'\s*headers:\s*\{\s*Authorization:\s*`Bearer \$\{token\}`\s*\},?\s*',
            '',
            content
        )
        content = re.sub(
            r'\s*headers:\s*\{\s*\'Authorization\':\s*`Bearer \$\{token\}`\s*\},?\s*',
            '',
            content
        )
        
        if content != original:
            with open(fpath, "w", encoding="utf-8") as f:
                f.write(content)
            print(f"Fixed: {fpath}")
            count += 1

print(f"\nDone. Fixed {count} files.")
