import os
import re

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Pattern 1: useEffect with routing
    pattern1 = re.compile(
        r'(?:useEffect\(\(\) => \{[\s\n]*if \(!currentUser\).*?router\.push\(.*?\).*?\}[\s\n]*\}, \[.*?\]\);?)',
        re.DOTALL
    )
    # Pattern 1 alternative (without block)
    pattern1_alt = re.compile(
        r'(\s*if\s*\(!currentUser\)\s*\{\s*router\.push\(.*?\)\s*\}\s*else\s*if\s*\(currentUser\.role.*?\)\s*\{\s*router\.push\(.*?\)\s*\}(\s*else\s*if\s*\(currentUser\.role.*?\)\s*\{\s*router\.push\(.*?\)\s*\})*)',
        re.DOTALL
    )

    # Pattern 2: the early return null
    pattern2 = re.compile(
        r'(\s*if\s*\(!currentUser\s*\|\|\s*currentUser\.role\s*!==\s*"[^"]+"\)\s*\{\s*return null;?\s*\})',
        re.DOTALL
    )
    
    # Pattern 2 alternative (admin check)
    pattern3 = re.compile(
        r'(\s*if\s*\(!currentUser\s*\|\|\s*\(currentUser\.role\s*!==\s*"[^"]+"\s*&&\s*currentUser\.role\s*!==\s*"[^"]+"\)\)\s*\{\s*return null;?\s*\})',
        re.DOTALL
    )

    original = content
    content = pattern1_alt.sub('', content)
    content = pattern2.sub('', content)
    content = pattern3.sub('', content)

    if content != original:
        print(f"Patched {filepath}")
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)

for root, dirs, files in os.walk('app'):
    for file in files:
        if file.endswith('.tsx'):
            filepath = os.path.join(root, file)
            # Skip login and register since they are already refactored
            if 'login' in filepath or 'register' in filepath or 'layout.tsx' in filepath:
                continue
            process_file(filepath)
