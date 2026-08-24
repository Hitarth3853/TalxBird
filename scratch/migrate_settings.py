import os

settings_files = {
    r"app/recruiter/settings/organization/profile/page.tsx": [
        ('  const { currentUser, refreshUser } = useUser()', '  const { currentUser, refreshUser, getToken } = useUser()\n  const token = getToken()'),
        ('const res = await fetch(`${API_URL.replace(\'/v1\', \'\')}/companies/${currentUser?.companyId}`, {',
         'const data = await apiClient.get(`/companies/${currentUser?.companyId}`, {'),
        ('      if (res.ok) {\n        const data = await res.json()\n        setCompanyData({\n          companyName: data.name || "",\n          companySize: data.team_size || "",\n          industry: data.industry || "",\n          location: data.location || "",\n          website: data.website || "",\n          about: data.description || "",\n          logo: data.logo || "",\n          showSymbolPublicly: data.show_symbol_publicly !== false\n        })\n      }',
         '      if (data) {\n        setCompanyData({\n          companyName: data.name || "",\n          companySize: data.team_size || "",\n          industry: data.industry || "",\n          location: data.location || "",\n          website: data.website || "",\n          about: data.description || "",\n          logo: data.logo || "",\n          showSymbolPublicly: data.show_symbol_publicly !== false\n        })\n      }'),
        ('      const res = await fetch(`${API_URL.replace(\'/v1\', \'\')}/companies/${currentUser?.companyId}`, {\n        method: "PUT", // Mock assuming PUT exists or just fake success\n        headers: {\n          "Content-Type": "application/json",\n          },\n        body: JSON.stringify({\n          name: companyData.companyName,\n          team_size: companyData.companySize,\n          industry: companyData.industry,\n          location: companyData.location,\n          website: companyData.website,\n          description: companyData.about,\n          logo: companyData.logo,\n          show_symbol_publicly: companyData.showSymbolPublicly\n        })\n      })\n\n      if (res.ok || res.status === 405) { // 405 means method not allowed, just fake success for mock UI\n        setSavedMessage("Organization profile updated successfully!")\n        setTimeout(() => setSavedMessage(""), 3000)\n        refreshUser()\n      } else {\n        const err = await res.json().catch(() => null)\n        setErrorMsg(err?.detail || "Failed to update organization.")\n      }',
         '      await apiClient.put(`/companies/${currentUser?.companyId}`, {\n        name: companyData.companyName,\n        team_size: companyData.companySize,\n        industry: companyData.industry,\n        location: companyData.location,\n        website: companyData.website,\n        description: companyData.about,\n        logo: companyData.logo,\n        show_symbol_publicly: companyData.showSymbolPublicly\n      })\n      setSavedMessage("Organization profile updated successfully!")\n      setTimeout(() => setSavedMessage(""), 3000)\n      refreshUser()')
    ],
    r"app/recruiter/settings/privacy/page.tsx": [
        ('  const { } = useUser()', '  const { getToken } = useUser()\n  const token = getToken()'),
        ('      const res = await fetch(`${API_URL}/privacy/exports`, {\n      })\n      if (res.ok) {\n        const data = await res.json()\n        setExports(data)\n      }',
         '      const data = await apiClient.get("/privacy/exports")\n      if (data) {\n        setExports(data)\n      }'),
        ('      const res = await fetch(`${API_URL}/privacy/export`, {\n        method: "POST"\n      })\n      if (res.ok) {\n        const data = await res.json()\n        setMessage({ type: \'success\', text: data.message })\n        fetchExports()\n      } else {\n        setMessage({ type: \'error\', text: "Failed to request data export." })\n      }',
         '      const data = await apiClient.post("/privacy/export")\n      if (data) {\n        setMessage({ type: \'success\', text: data.message })\n        fetchExports()\n      }')
    ],
    r"app/recruiter/settings/security/page.tsx": [
        ('  const { } = useUser()', '  const { getToken } = useUser()\n  const token = getToken()'),
        ('      const res = await fetch(`${API_URL}/security/sessions`, {\n      })\n      if (res.ok) {\n        setSessions(await res.json())\n      }',
         '      const data = await apiClient.get("/security/sessions")\n      if (data) {\n        setSessions(data)\n      }'),
        ('      const res = await fetch(`${API_URL}/security/sessions/${sessionId}`, {\n        method: "DELETE",\n      })\n      if (res.ok) {\n        setSessions(prev => prev.filter(s => s.id !== sessionId))\n        toast({ title: "Session revoked successfully" })\n      }',
         '      await apiClient.delete(`/security/sessions/${sessionId}`)\n      setSessions(prev => prev.filter(s => s.id !== sessionId))\n      toast({ title: "Session revoked successfully" })')
    ],
    r"app/recruiter/settings/danger/page.tsx": [
        ('  const { logout } = useUser()', '  const { logout, getToken } = useUser()\n  const token = getToken()'),
        ('      const res = await fetch(`${API_URL.replace(\'/v1\', \'\')}/auth/delete-account`, {\n        method: "DELETE",\n      })\n      if (res.ok) {\n        toast({ title: "Account deleted", description: "Your account has been successfully removed." })\n        logout()\n      } else {\n        toast({ title: "Error", description: "Failed to delete account.", variant: "destructive" })\n      }',
         '      await apiClient.delete("/auth/delete-account")\n      toast({ title: "Account deleted", description: "Your account has been successfully removed." })\n      logout()')
    ],
    r"app/applicant/settings/page.tsx": [
        ('import { useUser } from "@/lib/user-context"', 'import { useUser } from "@/lib/user-context"\nimport { apiClient } from "@/lib/api-client"'),
        ('        const response = await fetch(`${API_URL}/ai/parse-profile`, {\n            method: "POST",\n            headers: {\n              "Authorization": `Bearer ${token}`,\n            },\n            body: formData\n          })',
         '        const data = await apiClient.post("/ai/parse-profile", formData, {\n          headers: { "Content-Type": "none" } // Let browser handle boundary\n        })'),
        ('        if (response.ok) {\n          const data = await response.json()\n          toast({ title: "Success", description: "Profile parsed and updated successfully!" })\n          if (data.profile) {\n            updateProfile(data.profile)\n          }\n        } else {\n          const err = await response.json().catch(() => null)\n          toast({ title: "Error parsing profile", description: err?.detail || "Something went wrong", variant: "destructive" })\n        }',
         '        if (data) {\n          toast({ title: "Success", description: "Profile parsed and updated successfully!" })\n          if (data.profile) {\n            updateProfile(data.profile)\n          }\n        }'),
        ('      const response = await fetch(`${API_URL}/auth/reset-password`, {\n          method: "POST",\n          headers: {\n            "Content-Type": "application/json",\n            "Authorization": `Bearer ${token}`\n          },\n          body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })\n        })\n        if (response.ok) {\n          toast({ title: "Password Reset", description: "Password updated successfully!" })\n          setCurrentPassword("")\n          setNewPassword("")\n          setConfirmPassword("")\n        } else {\n          const err = await response.json().catch(() => null)\n          toast({ title: "Error resetting password", description: err?.detail || "Something went wrong", variant: "destructive" })\n        }',
         '      await apiClient.post("/auth/reset-password", {\n        current_password: currentPassword,\n        new_password: newPassword\n      })\n      toast({ title: "Password Reset", description: "Password updated successfully!" })\n      setCurrentPassword("")\n      setNewPassword("")\n      setConfirmPassword("")')
    ]
}

root_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth"

for relpath, replacements in settings_files.items():
    fpath = os.path.join(root_dir, relpath.replace("/", os.sep))
    if not os.path.exists(fpath):
        print(f"File not found: {fpath}")
        continue
        
    print(f"Migrating {relpath}...")
    with open(fpath, "r", encoding="utf-8") as f:
        content = f.read()
        
    modified = content
    
    # Add import
    if "apiClient" not in modified:
        modified = modified.replace(
            'import { useUser } from "@/lib/user-context"',
            'import { useUser } from "@/lib/user-context"\nimport { apiClient } from "@/lib/api-client"'
        )
        
    for target, replacement in replacements:
        modified = modified.replace(target, replacement)
        
    with open(fpath, "w", encoding="utf-8") as f:
        f.write(modified)
        
    print(f"Successfully migrated {relpath}!")
