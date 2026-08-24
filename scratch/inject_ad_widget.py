import os

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\applicant\page.tsx"

with open(filepath, "r", encoding="utf-8") as f:
    lines = f.readlines()

new_lines = []
imported = False

for i, line in enumerate(lines):
    # Insert import after lucide-react imports
    if "from \"lucide-react\"" in line and not imported:
        new_lines.append(line)
        new_lines.append("import { AdvertisementWidget } from \"@/components/advertisement-widget\"\n")
        imported = True
    # Insert widget before Feed Content Box
    elif "{/* Feed Content Box */}" in line:
        new_lines.append(line)
        new_lines.append("              <AdvertisementWidget placement=\"applicant_dashboard_feed\" />\n")
    else:
        new_lines.append(line)

with open(filepath, "w", encoding="utf-8") as f:
    f.writelines(new_lines)

print("Injected AdvertisementWidget into applicant/page.tsx")
