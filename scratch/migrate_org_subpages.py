import os

subpages = {
    "ai-wallet/page.tsx": [
        ('  const { currentUser } = useUser()', '  const { currentUser, getToken } = useUser()\n  const token = getToken()'),
        ('const [settingsRes, walletsRes, branchesRes] = await Promise.all([\n          fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallet-settings`, {\n          }),\n          fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallets`, {\n          }),\n          fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches`, {\n          })\n        ])\n        \n        if (settingsRes.ok) setSettings(await settingsRes.json())\n        if (walletsRes.ok) {\n          const wData = await walletsRes.json()\n          setOrgWallet(wData.organization_wallet)\n          setBranchWallets(wData.branch_wallets)\n        }\n        if (branchesRes.ok) {\n          setBranches(await branchesRes.json())\n        }',
         'const [settingsData, wData, branchesData] = await Promise.all([\n          apiClient.get(`/v1/organization-management/${activeOrgId}/wallet-settings`),\n          apiClient.get(`/v1/organization-management/${activeOrgId}/wallets`),\n          apiClient.get(`/v1/organization-management/${activeOrgId}/branches`)\n        ])\n        \n        if (settingsData) setSettings(settingsData)\n        if (wData) {\n          setOrgWallet(wData.organization_wallet)\n          setBranchWallets(wData.branch_wallets)\n        }\n        if (branchesData) {\n          setBranches(branchesData)\n        }')
    ],
    "audit-logs/page.tsx": [
        ('  const { } = useUser()', '  const { getToken } = useUser()\n  const token = getToken()'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/audit-logs`, {\n      })\n      if (res.ok) {\n        setLogs(await res.json())\n      }',
         '      const data = await apiClient.get(`/v1/organization-management/${activeOrgId}/audit-logs`)\n      if (data) {\n        setLogs(data)\n      }')
    ],
    "branches/page.tsx": [
        ('  const { } = useUser()', '  const { getToken } = useUser()\n  const token = getToken()'),
        ('      const [branchRes, walletRes, settingsRes] = await Promise.all([\n        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches`, {\n        }),\n        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallets`, {\n        }),\n        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallet-settings`, {\n        })\n      ])\n      \n      if (branchRes.ok) setBranches(await branchRes.json())\n      if (walletRes.ok) {\n        const wData = await walletRes.json()\n        setBranchWallets(wData.branch_wallets)\n      }\n      if (settingsRes.ok) {\n        const sData = await settingsRes.json()\n        setWalletPolicy(sData.ai_wallet_policy)\n      }',
         '      const [branchData, wData, sData] = await Promise.all([\n        apiClient.get(`/v1/organization-management/${activeOrgId}/branches`),\n        apiClient.get(`/v1/organization-management/${activeOrgId}/wallets`),\n        apiClient.get(`/v1/organization-management/${activeOrgId}/wallet-settings`)\n      ])\n      \n      if (branchData) setBranches(branchData)\n      if (wData) {\n        setBranchWallets(wData.branch_wallets)\n      }\n      if (sData) {\n        setWalletPolicy(sData.ai_wallet_policy)\n      }'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches`, {\n        method: "POST",\n        headers: { \n          "Content-Type": "application/json",\n          },\n        body: JSON.stringify(formData)\n      })\n      if (res.ok) {\n        toast({ title: "Branch created!" })\n        setIsAddOpen(false)\n        fetchBranches()\n      } else {\n        toast({ title: "Failed to create branch", variant: "destructive" })\n      }',
         '      await apiClient.post(`/v1/organization-management/${activeOrgId}/branches`, formData)\n      toast({ title: "Branch created!" })\n      setIsAddOpen(false)\n      fetchBranches()'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches/${selectedBranch.id}`, {\n        method: "PUT",\n        headers: { \n          "Content-Type": "application/json",\n          },\n        body: JSON.stringify(formData)\n      })\n      if (res.ok) {\n        toast({ title: "Branch updated!" })\n        setIsEditOpen(false)\n        fetchBranches()\n      } else {\n        toast({ title: "Failed to update branch", variant: "destructive" })\n      }',
         '      await apiClient.put(`/v1/organization-management/${activeOrgId}/branches/${selectedBranch.id}`, formData)\n      toast({ title: "Branch updated!" })\n      setIsEditOpen(false)\n      fetchBranches()'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches/${selectedBranch.id}`, {\n        method: "DELETE"\n      })\n      if (res.ok) {\n        toast({ title: "Branch deleted!" })\n        setIsDeleteOpen(false)\n        fetchBranches()\n      } else {\n        const error = await res.json()\n        toast({ title: "Failed to delete", description: error.detail, variant: "destructive" })\n      }',
         '      await apiClient.delete(`/v1/organization-management/${activeOrgId}/branches/${selectedBranch.id}`)\n      toast({ title: "Branch deleted!" })\n      setIsDeleteOpen(false)\n      fetchBranches()')
    ],
    "departments/page.tsx": [
        ('  const { } = useUser()', '  const { getToken } = useUser()\n  const token = getToken()'),
        ('      const [deptRes, branchRes] = await Promise.all([\n        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/departments`, {\n        }),\n        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches`, {\n        })\n      ])\n      \n      if (deptRes.ok) setDepartments(await deptRes.json())\n      if (branchRes.ok) setBranches(await branchRes.json())',
         '      const [deptData, branchData] = await Promise.all([\n        apiClient.get(`/v1/organization-management/${activeOrgId}/departments`),\n        apiClient.get(`/v1/organization-management/${activeOrgId}/branches`)\n      ])\n      \n      if (deptData) setDepartments(deptData)\n      if (branchData) setBranches(branchData)'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/departments`, {\n        method: "POST",\n        headers: { \n          "Content-Type": "application/json",\n          },\n        body: JSON.stringify(formData)\n      })\n      if (res.ok) {\n        toast({ title: "Department created!" })\n        setIsAddOpen(false)\n        fetchData()\n      } else {\n        toast({ title: "Failed to create department", variant: "destructive" })\n      }',
         '      await apiClient.post(`/v1/organization-management/${activeOrgId}/departments`, formData)\n      toast({ title: "Department created!" })\n      setIsAddOpen(false)\n      fetchData()'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/departments/${selectedDept.id}`, {\n        method: "PUT",\n        headers: { \n          "Content-Type": "application/json",\n          },\n        body: JSON.stringify(formData)\n      })\n      if (res.ok) {\n        toast({ title: "Department updated!" })\n        setIsEditOpen(false)\n        fetchData()\n      } else {\n        toast({ title: "Failed to update department", variant: "destructive" })\n      }',
         '      await apiClient.put(`/v1/organization-management/${activeOrgId}/departments/${selectedDept.id}`, formData)\n      toast({ title: "Department updated!" })\n      setIsEditOpen(false)\n      fetchData()'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/departments/${selectedDept.id}`, {\n        method: "DELETE"\n      })\n      if (res.ok) {\n        toast({ title: "Department deleted!" })\n        setIsDeleteOpen(false)\n        fetchData()\n      } else {\n        const error = await res.json()\n        toast({ title: "Failed to delete", description: error.detail, variant: "destructive" })\n      }',
         '      await apiClient.delete(`/v1/organization-management/${activeOrgId}/departments/${selectedDept.id}`)\n      toast({ title: "Department deleted!" })\n      setIsDeleteOpen(false)\n      fetchData()')
    ],
    "invitations/page.tsx": [
        ('  const { } = useUser()', '  const { getToken } = useUser()\n  const token = getToken()'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/invitations`, {\n      })\n      if (res.ok) {\n        setInvitations(await res.json())\n      }',
         '      const data = await apiClient.get(`/v1/organization-management/${activeOrgId}/invitations`)\n      if (data) {\n        setInvitations(data)\n      }'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/invitations`, {\n        method: "POST",\n        headers: { \n          "Content-Type": "application/json",\n          },\n        body: JSON.stringify({ email: inviteEmail, role_id: inviteRole, branch_id: inviteBranch || null, department_id: inviteDept || null })\n      })\n      if (res.ok) {\n        toast({ title: "Invitation sent!" })\n        setInviteEmail("")\n        setIsAddOpen(false)\n        fetchInvitations()\n      } else {\n        toast({ title: "Failed to send invitation", variant: "destructive" })\n      }',
         '      await apiClient.post(`/v1/organization-management/${activeOrgId}/invitations`, {\n        email: inviteEmail,\n        role_id: inviteRole,\n        branch_id: inviteBranch || null,\n        department_id: inviteDept || null\n      })\n      toast({ title: "Invitation sent!" })\n      setInviteEmail("")\n      setIsAddOpen(false)\n      fetchInvitations()'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/invitations/${invId}/cancel`, {\n        method: "POST"\n      })\n      if (res.ok) {\n        toast({ title: "Invitation cancelled" })\n        fetchInvitations()\n      } else {\n        toast({ title: "Failed to cancel invitation", variant: "destructive" })\n      }',
         '      await apiClient.post(`/v1/organization-management/${activeOrgId}/invitations/${invId}/cancel`)\n      toast({ title: "Invitation cancelled" })\n      fetchInvitations()')
    ],
    "settings/page.tsx": [
        ('  const { } = useUser()', '  const { getToken } = useUser()\n  const token = getToken()'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/settings`, {\n      })\n      if (res.ok) {\n        const data = await res.json()\n        setSettings(data)\n      }',
         '      const data = await apiClient.get(`/v1/organization-management/${activeOrgId}/settings`)\n      if (data) {\n        setSettings(data)\n      }'),
        ('      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/settings`, {\n        method: "PUT",\n        headers: {\n          "Content-Type": "application/json",\n        },\n        body: JSON.stringify(settings)\n      })\n      if (res.ok) {\n        toast({ title: "Settings updated successfully!" })\n      } else {\n        toast({ title: "Failed to update settings", variant: "destructive" })\n      }',
         '      await apiClient.put(`/v1/organization-management/${activeOrgId}/settings`, settings)\n      toast({ title: "Settings updated successfully!" })')
    ]
}

org_dir = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization"

for relpath, replacements in subpages.items():
    fpath = os.path.join(org_dir, relpath.replace("/", os.sep))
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
