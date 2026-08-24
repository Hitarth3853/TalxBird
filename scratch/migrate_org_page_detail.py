import os

fpath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\page.tsx"

if os.path.exists(fpath):
    with open(fpath, "r", encoding="utf-8") as f:
        content = f.read()
        
    modified = content
    
    # 1. Add import
    if "apiClient" not in modified:
        modified = modified.replace(
            'import { useUser } from "@/lib/user-context"',
            'import { useUser } from "@/lib/user-context"\nimport { apiClient } from "@/lib/api-client"'
        )
        
    # 2. Fix useUser destructuring
    modified = modified.replace(
        '  const { } = useUser()',
        '  const { getToken } = useUser()\n  const token = getToken()'
    )
    
    # 3. Replace fetchData Promise.all
    target_fetch_data = """      const [memRes, branchRes, deptRes, pendingRes, walletSettingsRes, walletsRes] = await Promise.all([
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/directory`, {
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches`, {
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/departments`, {
        }),
        fetch(`http://localhost:8000/api/companies/${activeOrgId}/pending-requests`, {
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallet-settings`, {
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallets`, {
        })
      ])
      
      if (memRes.ok) setMembers(await memRes.json())
      if (branchRes.ok) setBranches(await branchRes.json())
      if (deptRes.ok) setDepartments(await deptRes.json())
      if (pendingRes.ok) setPendingRequests(await pendingRes.json())
      if (walletSettingsRes.ok) setWalletSettings(await walletSettingsRes.json())
      if (walletsRes.ok) setWalletInfo(await walletsRes.json())"""

    replacement_fetch_data = """      const [memData, branchData, deptData, pendingData, walletSettingsData, walletsData] = await Promise.all([
        apiClient.get(`/v1/organization-management/${activeOrgId}/directory`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/branches`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/departments`),
        apiClient.get(`/companies/${activeOrgId}/pending-requests`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/wallet-settings`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/wallets`)
      ])
      
      if (memData) setMembers(memData)
      if (branchData) setBranches(branchData)
      if (deptData) setDepartments(deptData)
      if (pendingData) setPendingRequests(pendingData)
      if (walletSettingsData) setWalletSettings(walletSettingsData)
      if (walletsData) setWalletInfo(walletsData)"""

    modified = modified.replace(target_fetch_data, replacement_fetch_data)

    # 4. Replace handleUpdateStatus fetch
    target_update_status = """      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/members/${userId}/status`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          },
        body: JSON.stringify({ status: newStatus })
      })
      if (res.ok) {
        setMembers(prev => prev.map(m => m.user_id === userId ? { ...m, status: newStatus } : m))
        toast({ title: "Status updated" })
      } else {
        toast({ title: "Failed to update status.", variant: "destructive" })
      }"""
      
    replacement_update_status = """      await apiClient.put(`/v1/organization-management/${activeOrgId}/members/${userId}/status`, { status: newStatus })
      setMembers(prev => prev.map(m => m.user_id === userId ? { ...m, status: newStatus } : m))
      toast({ title: "Status updated" })"""
      
    modified = modified.replace(target_update_status, replacement_update_status)

    # 5. Replace handleUpdateRole fetch
    target_update_role = """      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/members/${userId}/role`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          },
        body: JSON.stringify({ role_id: newRole })
      })
      if (res.ok) {
        setMembers(prev => prev.map(m => m.user_id === userId ? { ...m, role_id: newRole } : m))
        toast({ title: "Role updated" })
      } else {
        toast({ title: "Failed to update role.", variant: "destructive" })
      }"""
      
    replacement_update_role = """      await apiClient.put(`/v1/organization-management/${activeOrgId}/members/${userId}/role`, { role_id: newRole })
      setMembers(prev => prev.map(m => m.user_id === userId ? { ...m, role_id: newRole } : m))
      toast({ title: "Role updated" })"""
      
    modified = modified.replace(target_update_role, replacement_update_role)

    # 6. Replace handleApprove fetch
    target_approve = """    try {
      const res = await fetch(`http://localhost:8000/api/companies/${activeOrgId}/requests/${userId}/approve`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          },
        body: JSON.stringify({ role_id, branch_id, department_id: dept_id })
      })
      if (res.ok) {
        toast({ title: "Request approved" })
        fetchData()
      } else {
        toast({ title: "Failed to approve", variant: "destructive" })
      }
    }"""
    
    replacement_approve = """    try {
      await apiClient.post(`/companies/${activeOrgId}/requests/${userId}/approve`, {
        role_id,
        branch_id,
        department_id: dept_id
      })
      toast({ title: "Request approved" })
      fetchData()
    }"""
    
    modified = modified.replace(target_approve, replacement_approve)

    # 7. Replace handleReject fetch
    target_reject = """    try {
      const res = await fetch(`http://localhost:8000/api/companies/${activeOrgId}/requests/${userId}/reject`, {
        method: "POST"
      })
      if (res.ok) {
        toast({ title: "Request rejected" })
        fetchData()
      } else {
        toast({ title: "Failed to reject", variant: "destructive" })
      }
    }"""
    
    replacement_reject = """    try {
      await apiClient.post(`/companies/${activeOrgId}/requests/${userId}/reject`)
      toast({ title: "Request rejected" })
      fetchData()
    }"""
    
    modified = modified.replace(target_reject, replacement_reject)

    # 8. Replace handlePolicyChange fetch
    target_policy = """      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallet-settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", },
        body: JSON.stringify({ ...walletSettings, ai_wallet_policy: newPolicy })
      })
      if (res.ok) {
        toast({ title: "Wallet policy updated" })
        fetchData()
      } else {
        toast({ title: "Failed to update policy", variant: "destructive" })
      }"""
      
    replacement_policy = """      await apiClient.put(`/v1/organization-management/${activeOrgId}/wallet-settings`, {
        ...walletSettings,
        ai_wallet_policy: newPolicy
      })
      toast({ title: "Wallet policy updated" })
      fetchData()"""
      
    modified = modified.replace(target_policy, replacement_policy)

    # 9. Replace handleAllocateSubmit fetch
    target_allocate = """      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches/${selectedBranchId}/wallet/allocate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", },
        body: JSON.stringify({ amount: parseFloat(creditAmount) })
      })
      if (res.ok) {
        toast({ title: "Credits allocated successfully" })
        setIsAllocateOpen(false)
        fetchData()
      } else {
        const errorData = await res.json()
        toast({ title: errorData.detail || "Failed to allocate credits", variant: "destructive" })
      }"""
      
    replacement_allocate = """      await apiClient.post(`/v1/organization-management/${activeOrgId}/branches/${selectedBranchId}/wallet/allocate`, {
        amount: parseFloat(creditAmount)
      })
      toast({ title: "Credits allocated successfully" })
      setIsAllocateOpen(false)
      fetchData()"""
      
    modified = modified.replace(target_allocate, replacement_allocate)

    # 10. Replace handleTopUpSubmit fetch
    target_topup = """      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches/${selectedBranchId}/wallet/topup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", },
        body: JSON.stringify({ amount: parseFloat(creditAmount) })
      })
      if (res.ok) {
        toast({ title: "Branch Wallet topped up successfully" })
        setIsTopUpOpen(false)
        fetchData()
      } else {
        const errorData = await res.json()
        toast({ title: errorData.detail || "Failed to top up branch wallet", variant: "destructive" })
      }"""
      
    replacement_topup = """      await apiClient.post(`/v1/organization-management/${activeOrgId}/branches/${selectedBranchId}/wallet/topup`, {
        amount: parseFloat(creditAmount)
      })
      toast({ title: "Branch Wallet topped up successfully" })
      setIsTopUpOpen(false)
      fetchData()"""
      
    modified = modified.replace(target_topup, replacement_topup)

    # 11. Replace handleTransferSubmit fetch
    target_transfer = """      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/members/${selectedMember.user_id}/transfer`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          },
        body: JSON.stringify({ 
          branch_id: transferBranch || null, 
          department_id: transferDept || null 
        })
      })
      if (res.ok) {
        toast({ title: "Member transferred successfully!" })
        setIsTransferOpen(false)
        fetchData()
      } else {
        toast({ title: "Failed to transfer member", variant: "destructive" })
      }"""
      
    replacement_transfer = """      await apiClient.put(`/v1/organization-management/${activeOrgId}/members/${selectedMember.user_id}/transfer`, {
        branch_id: transferBranch || null,
        department_id: transferDept || null
      })
      toast({ title: "Member transferred successfully!" })
      setIsTransferOpen(false)
      fetchData()"""
      
    modified = modified.replace(target_transfer, replacement_transfer)

    with open(fpath, "w", encoding="utf-8") as f:
        f.write(modified)
    print("Successfully refactored organization/page.tsx!")
else:
    print("File not found!")
