import os
import re

search_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth"
patterns = [
    re.compile(r"TalentBridge"),
    re.compile(r"Talent\s+Bridge"),
    re.compile(r"talentbridge"),
    re.compile(r"talent-bridge")
]

exclude_dirs = {".git", "node_modules", ".next", ".venv", "venv", "__pycache__", "build", "dist", ".gemini"}
exclude_extensions = {".png", ".jpg", ".jpeg", ".gif", ".ico", ".pdf", ".pyc", ".db", ".zip", ".tar", ".gz"}
exclude_files = {"branding_occurrences.txt", "search_branding.py", "execute_rebrand.py", "implementation_plan.md", "task.md"}

occurrences = []

for root, dirs, files in os.walk(search_dir):
    dirs[:] = [d for d in dirs if d not in exclude_dirs]
    for file in files:
        if file in exclude_files:
            continue
        if any(file.endswith(ext) for ext in exclude_extensions):
            continue
        filepath = os.path.join(root, file)
        try:
            with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                lines = f.readlines()
            for idx, line in enumerate(lines):
                for pattern in patterns:
                    if pattern.search(line):
                        occurrences.append((os.path.relpath(filepath, search_dir), idx + 1, line.strip()))
                        break
        except Exception as e:
            pass

out_path = os.path.join(search_dir, "scratch", "branding_occurrences.txt")
with open(out_path, "w", encoding="utf-8") as out:
    out.write(f"Total occurrences found: {len(occurrences)}\n")
    for occ in occurrences:
        out.write(f"{occ[0]}:L{occ[1]} -> {occ[2]}\n")

print(f"Results written to {out_path}")
