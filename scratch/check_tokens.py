import os
import re

app_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app"
token_regex = re.compile(r"\btoken\b")

for root, dirs, files in os.walk(app_dir):
    for file in files:
        if file.endswith((".ts", ".tsx")):
            fpath = os.path.join(root, file)
            with open(fpath, "r", encoding="utf-8") as f:
                content = f.read()
            
            # If it uses "token"
            if token_regex.search(content):
                # Check if "token" is declared or defined:
                # e.g., const token =, let token =, token: string, function(..., token, ...), etc.
                # Or destructured: const { token } =
                has_declaration = (
                    "const token" in content or
                    "let token" in content or
                    "var token" in content or
                    "import token" in content or
                    "import { token }" in content or
                    "import { ... token ... }" in content or # we can do regex
                    re.search(r"\btoken\s*[:=]", content) or
                    re.search(r"\{\s*token\s*\}", content) or
                    re.search(r"\btoken\b\s*=>", content) or
                    re.search(r"function\s+\w+\s*\([^)]*\btoken\b", content)
                )
                
                # Check if it imports token from somewhere
                if not has_declaration:
                    print(f"Potential undefined token in: {fpath}")
