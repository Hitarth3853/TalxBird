import os

app_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app"
comp_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\components"
lib_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\lib"

fetch_files = []

for root_dir in [app_dir, comp_dir, lib_dir]:
    for root, dirs, files in os.walk(root_dir):
        for file in files:
            if file.endswith((".ts", ".tsx")):
                fpath = os.path.join(root, file)
                with open(fpath, "r", encoding="utf-8") as f:
                    content = f.read()
                if "fetch(" in content or "window.fetch(" in content:
                    fetch_files.append(fpath)

print(f"Total files calling fetch: {len(fetch_files)}")
for f in fetch_files:
    print(f)
