import os
import re

search_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth"

# Replacement maps
replacements = [
    (re.compile(r"TalentBridge"), "TalxBird"),
    (re.compile(r"Talent\s+Bridge"), "TalxBird"),
    (re.compile(r"talent-bridge"), "talxbird"),
    (re.compile(r"talentbridge"), "talxbird"),
    (re.compile(r"TALENTBRIDGE"), "TALXBIRD"),
    (re.compile(r"talentBridge"), "talxBird")
]

exclude_dirs = {".git", "node_modules", ".next", ".venv", "venv", "__pycache__", "build", "dist", ".gemini"}
exclude_extensions = {".png", ".jpg", ".jpeg", ".gif", ".ico", ".pdf", ".pyc", ".db", ".zip", ".tar", ".gz"}

# Files to skip entirely to preserve configurations
exclude_files = {
    "docker-compose.yml",
    "execute_rebrand.py",
    "search_branding.py",
    "branding_occurrences.txt"
}

modified_files = []

for root, dirs, files in os.walk(search_dir):
    dirs[:] = [d for d in dirs if d not in exclude_dirs]
    for file in files:
        if file in exclude_files:
            continue
        if any(file.endswith(ext) for ext in exclude_extensions):
            continue
            
        filepath = os.path.join(root, file)
        rel_path = os.path.relpath(filepath, search_dir)
        
        try:
            with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                lines = f.readlines()
                
            file_changed = False
            new_lines = []
            
            for idx, line in enumerate(lines):
                # Check for database connection string or postgres configuration lines to skip
                is_db_url = "postgresql://" in line or "postgresql+asyncpg://" in line
                is_email_from = "EMAIL_FROM=" in line
                
                # If it's a database URL on host system or config, preserve the database name "talentbridge"
                if is_db_url:
                    # Replace only non-DB occurrences on the same line if any, or keep it intact
                    new_lines.append(line)
                    continue
                    
                # Perform replacements
                temp_line = line
                for pattern, replacement in replacements:
                    temp_line = pattern.sub(replacement, temp_line)
                    
                if temp_line != line:
                    file_changed = True
                new_lines.append(temp_line)
                
            if file_changed:
                with open(filepath, "w", encoding="utf-8") as f:
                    f.writelines(new_lines)
                modified_files.append(rel_path)
                print(f"Rebranded: {rel_path}")
                
        except Exception as e:
            print(f"Error processing {rel_path}: {e}")

print(f"\nRebranding completed! Total files modified: {len(modified_files)}")
