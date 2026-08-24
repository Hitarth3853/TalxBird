import os

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\page.tsx"
with open(filepath, "r", encoding="utf-8") as f:
    content = f.read()

# Add pendingRequests state
content = content.replace(
    "const [members, setMembers] = useState<Member[]>([])",
    "const [members, setMembers] = useState<Member[]>([])\n  const [pendingRequests, setPendingRequests] = useState<any[]>([])"
)

# Fetch pending requests
fetch_old = """      const [memRes, branchRes, deptRes] = await Promise.all([
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/directory`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/departments`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])
      
      if (memRes.ok) setMembers(await memRes.json())
      if (branchRes.ok) setBranches(await branchRes.json())
      if (deptRes.ok) setDepartments(await deptRes.json())"""

fetch_new = """      const [memRes, branchRes, deptRes, pendingRes] = await Promise.all([
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/directory`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/departments`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`http://localhost:8000/api/companies/${activeOrgId}/pending-requests`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])
      
      if (memRes.ok) setMembers(await memRes.json())
      if (branchRes.ok) setBranches(await branchRes.json())
      if (deptRes.ok) setDepartments(await deptRes.json())
      if (pendingRes.ok) setPendingRequests(await pendingRes.json())"""
content = content.replace(fetch_old, fetch_new)


# Add approval handlers
handlers = """
  const handleApprove = async (userId: string, role_id: string, branch_id: string, dept_id: string) => {
    if (!token || !activeOrgId) return
    setActionLoading(true)
    try {
      const res = await fetch(`http://localhost:8000/api/companies/${activeOrgId}/requests/${userId}/approve`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ role_id, branch_id, department_id: dept_id })
      })
      if (res.ok) {
        toast({ title: "Request approved" })
        fetchData()
      } else {
        toast({ title: "Failed to approve", variant: "destructive" })
      }
    } catch (err) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async (userId: string) => {
    if (!token || !activeOrgId) return
    setActionLoading(true)
    try {
      const res = await fetch(`http://localhost:8000/api/companies/${activeOrgId}/requests/${userId}/reject`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        toast({ title: "Request rejected" })
        fetchData()
      } else {
        toast({ title: "Failed to reject", variant: "destructive" })
      }
    } catch (err) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }
"""

content = content.replace("  const openTransfer = (member: Member) => {", handlers + "\n  const openTransfer = (member: Member) => {")

# Add Pending Requests section before the main table
pending_ui = """
      {pendingRequests.length > 0 && (
        <div className="rounded-md border bg-card mb-8 border-yellow-200">
          <div className="bg-yellow-50 px-4 py-3 border-b border-yellow-200 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-yellow-800 flex items-center gap-2">
                Pending Join Requests
                <Badge variant="secondary" className="bg-yellow-200 text-yellow-800">{pendingRequests.length}</Badge>
              </h3>
              <p className="text-sm text-yellow-700">These users have requested to join your organization.</p>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Requested Role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingRequests.map(req => (
                <TableRow key={req.user_id}>
                  <TableCell className="font-medium">{req.name}</TableCell>
                  <TableCell>{req.email}</TableCell>
                  <TableCell><Badge variant="outline">{req.requested_role}</Badge></TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="sm" onClick={() => handleReject(req.user_id)} disabled={actionLoading}>Reject</Button>
                    <Button size="sm" onClick={() => handleApprove(req.user_id, req.requested_role, req.branch_id, req.department_id)} disabled={actionLoading}>Approve</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
"""

content = content.replace(
    "      <div className=\"rounded-md border bg-card\">",
    pending_ui + "\n      <div className=\"rounded-md border bg-card\">"
)

with open(filepath, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated app/recruiter/organization/page.tsx")
