import os

root_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth"

# 1. Update components/public-header.tsx
public_header_path = os.path.join(root_dir, "components", "public-header.tsx")
if os.path.exists(public_header_path):
    with open(public_header_path, "r", encoding="utf-8") as f:
        content = f.read()
    
    # Add import statement after the "use client" line
    content = content.replace('"use client"\n', '"use client"\nimport { TalxBirdIcon, TalxBirdLogo } from "@/components/ui/talxbird-logo"\n')
    
    # Replace the logo block
    old_logo = """          <Link href="/" className="flex items-center gap-2 group transition-all duration-300">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#67e8f9] to-[#a855f7] transition-transform duration-300 group-hover:scale-110">
              <FileText className="h-4.5 w-4.5 text-black" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent tracking-tight font-sans transition-transform duration-300 group-hover:scale-[1.03]">
              TalxBird
            </span>
          </Link>"""
          
    new_logo = """          <Link href="/" className="flex items-center gap-2 group transition-all duration-300">
            <TalxBirdIcon className="h-8 w-8" />
            <span className="text-xl font-bold text-white tracking-tight font-sans transition-transform duration-300 group-hover:scale-[1.03]">
              Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
            </span>
          </Link>"""
          
    content = content.replace(old_logo, new_logo)
    
    with open(public_header_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Modified components/public-header.tsx")

# 2. Update components/dashboard-header.tsx
dash_header_path = os.path.join(root_dir, "components", "dashboard-header.tsx")
if os.path.exists(dash_header_path):
    with open(dash_header_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    content = content.replace('"use client"\n', '"use client"\nimport { TalxBirdIcon } from "@/components/ui/talxbird-logo"\n')
    
    old_logo = """          <Link href={ROUTES.HOME} className="flex items-center gap-2 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary shadow-sm">
              <FileText className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground hidden sm:inline-block">TalxBird</span>
          </Link>"""
          
    new_logo = """          <Link href={ROUTES.HOME} className="flex items-center gap-2 shrink-0 group">
            <TalxBirdIcon className="h-8 w-8" />
            <span className="text-xl font-bold tracking-tight text-foreground hidden sm:inline-block">
              Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
            </span>
          </Link>"""
          
    content = content.replace(old_logo, new_logo)
    
    with open(dash_header_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Modified components/dashboard-header.tsx")

# 3. Update components/public-footer.tsx
pub_footer_path = os.path.join(root_dir, "components", "public-footer.tsx")
if os.path.exists(pub_footer_path):
    with open(pub_footer_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    content = content.replace('"use client"\n', '"use client"\nimport { TalxBirdIcon } from "@/components/ui/talxbird-logo"\n')
    
    old_logo = """          <Link href="/" className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-gradient-to-br from-[#67e8f9] to-[#a855f7] rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-black" />
            </div>
            <span className="font-bold text-white text-base tracking-tight">TalxBird</span>
          </Link>"""
          
    new_logo = """          <Link href="/" className="flex items-center gap-2 mb-4 group">
            <TalxBirdIcon className="h-8 w-8" />
            <span className="font-bold text-white text-base tracking-tight">
              Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
            </span>
          </Link>"""
          
    content = content.replace(old_logo, new_logo)
    
    with open(pub_footer_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Modified components/public-footer.tsx")

# 4. Update components/footer.tsx
footer_path = os.path.join(root_dir, "components", "footer.tsx")
if os.path.exists(footer_path):
    with open(footer_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    content = content.replace('"use client"\n', '"use client"\nimport { TalxBirdIcon } from "@/components/ui/talxbird-logo"\n')
    
    old_logo = """            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-emerald-400 flex items-center justify-center text-white text-lg shadow-lg">
                T
              </span>
              TalxBird
            </h2>"""
            
    new_logo = """            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2 group">
              <TalxBirdIcon className="h-8 w-8" />
              <span>
                Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
              </span>
            </h2>"""
            
    content = content.replace(old_logo, new_logo)
    
    with open(footer_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Modified components/footer.tsx")

# 5. Update app/login/page.tsx
login_page_path = os.path.join(root_dir, "app", "login", "page.tsx")
if os.path.exists(login_page_path):
    with open(login_page_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    content = content.replace('"use client"\n', '"use client"\nimport { TalxBirdIcon } from "@/components/ui/talxbird-logo"\n')
    
    old_logo = """          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold text-foreground">TalxBird</span>
          </Link>"""
          
    new_logo = """          <Link href="/" className="inline-flex items-center gap-2 mb-6 group">
            <TalxBirdIcon className="h-10 w-10" />
            <span className="text-2xl font-bold text-foreground">
              Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
            </span>
          </Link>"""
          
    content = content.replace(old_logo, new_logo)
    
    with open(login_page_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Modified app/login/page.tsx")

# 6. Update app/register/page.tsx
register_page_path = os.path.join(root_dir, "app", "register", "page.tsx")
if os.path.exists(register_page_path):
    with open(register_page_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    content = content.replace('"use client"\n', '"use client"\nimport { TalxBirdIcon } from "@/components/ui/talxbird-logo"\n')
    
    old_logo1 = """            <Link href="/" className="inline-block mb-4">
              <span className="text-3xl font-black tracking-tighter bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">TalxBird</span>
            </Link>"""
            
    new_logo1 = """            <Link href="/" className="inline-flex items-center gap-2 mb-4 group justify-center w-full">
              <TalxBirdIcon className="h-9 w-9" />
              <span className="text-3xl font-black tracking-tighter text-white">
                Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
              </span>
            </Link>"""
            
    old_logo2 = """            <Link href="/" className="inline-block mb-6">
              <span className="text-2xl font-black tracking-tighter bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">TalxBird</span>
            </Link>"""
            
    new_logo2 = """            <Link href="/" className="inline-flex items-center gap-2 mb-6 group justify-center w-full">
              <TalxBirdIcon className="h-8 w-8" />
              <span className="text-2xl font-black tracking-tighter text-white">
                Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
              </span>
            </Link>"""
            
    content = content.replace(old_logo1, new_logo1)
    content = content.replace(old_logo2, new_logo2)
    
    with open(register_page_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Modified app/register/page.tsx")

print("All logo substitutions completed successfully!")
