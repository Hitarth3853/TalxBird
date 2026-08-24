import os

def main():
    root_dirs = ['app/recruiter', 'app/applicant']
    modified_files = []
    
    for root_dir in root_dirs:
        for root, dirs, files in os.walk(root_dir):
            for file in files:
                if file.endswith('.tsx'):
                    filepath = os.path.join(root, file)
                    with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                        content = f.read()
                    
                    changed = False
                    
                    # Pattern for recruiter pages
                    target_recruiter = 'else if (currentUser.role !== "recruiter") {'
                    replacement_recruiter = 'else if (currentUser.role === "admin") {\n      router.push("/admin")\n    } else if (currentUser.role !== "recruiter") {'
                    
                    if target_recruiter in content and 'currentUser.role === "admin"' not in content:
                        content = content.replace(target_recruiter, replacement_recruiter)
                        changed = True
                        
                    # Pattern for applicant pages
                    target_applicant = 'else if (currentUser.role !== "applicant") {'
                    replacement_applicant = 'else if (currentUser.role === "admin") {\n      router.push("/admin")\n    } else if (currentUser.role !== "applicant") {'
                    
                    if target_applicant in content and 'currentUser.role === "admin"' not in content:
                        content = content.replace(target_applicant, replacement_applicant)
                        changed = True
                        
                    if changed:
                        with open(filepath, 'w', encoding='utf-8') as f:
                            f.write(content)
                        modified_files.append(filepath)
                        
    print("Modified files:")
    for f in modified_files:
        print(f)

if __name__ == '__main__':
    main()
