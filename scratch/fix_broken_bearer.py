"""
Remove all broken `headers: { Authorization: `Bearer ${}` }` patterns
left by the previous fix script. The global fetch interceptor in user-context.tsx
already injects the real Bearer token, so these manual headers are unnecessary.
"""
import os
import re

root = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app"

# Patterns to remove (with surrounding whitespace/commas handled)
PATTERNS = [
    # Single-line: headers: { Authorization: `Bearer ${}` },
    r',?\s*headers:\s*\{\s*Authorization:\s*`Bearer \$\{\}`\s*\},?',
    # Single-line with quotes: headers: { 'Authorization': `Bearer ${}` },
    r",?\s*headers:\s*\{\s*'Authorization':\s*`Bearer \$\{\}`\s*\},?",
    # Inside existing headers object: Authorization: `Bearer ${}`,
    r'Authorization:\s*`Bearer \$\{\}`\s*,?\s*',
]

count = 0
for dirpath, dirnames, filenames in os.walk(root):
    for fname in filenames:
        if not fname.endswith(".tsx"):
            continue
        fpath = os.path.join(dirpath, fname)

        with open(fpath, "r", encoding="utf-8") as f:
            original = f.read()

        if "Bearer ${}" not in original:
            continue

        content = original
        for pat in PATTERNS:
            content = re.sub(pat, '', content)

        if content != original:
            with open(fpath, "w", encoding="utf-8") as f:
                f.write(content)
            remaining = content.count("Bearer ${}")
            print(f"Fixed: {os.path.relpath(fpath, root)} (remaining occurrences: {remaining})")
            count += 1

print(f"\nDone. Fixed {count} files.")
