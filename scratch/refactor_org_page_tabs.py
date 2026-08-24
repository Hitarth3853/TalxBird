import os
import re

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\app\recruiter\organization\page.tsx"
with open(filepath, "r", encoding="utf-8") as f:
    content = f.read()

# Add imports for Tabs and Input
imports_to_add = """import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
"""

content = content.replace('import { Button } from "@/components/ui/button"', imports_to_add + 'import { Button } from "@/components/ui/button"')

# Add interfaces
new_interfaces = """
interface WalletSettings {
  subscription_plan: string
  ai_wallet_policy: string
  ai_purchase_authorization: string
}

interface WalletInfo {
  organization_wallet: {
    balance_credits: number
    lifetime_consumed: number
  }
  branch_wallets: Array<{
    branch_id: string
    balance_credits: number
    lifetime_consumed: number
  }>
}
"""

content = content.replace("export default function DirectoryPage() {", new_interfaces + "\nexport default function DirectoryPage() {")

# Add state
new_state = """
  const [walletSettings, setWalletSettings] = useState<WalletSettings | null>(null)
  const [walletInfo, setWalletInfo] = useState<WalletInfo | null>(null)
  
  // Wallet Modals
  const [isAllocateOpen, setIsAllocateOpen] = useState(false)
  const [isTopUpOpen, setIsTopUpOpen] = useState(false)
  const [selectedBranchId, setSelectedBranchId] = useState<string>("")
  const [creditAmount, setCreditAmount] = useState<string>("")
"""

content = content.replace("const [loading, setLoading] = useState(true)", "const [loading, setLoading] = useState(true)" + new_state)

# Update fetchData
fetch_replacement = """
      const [memRes, branchRes, deptRes, pendingRes, walletSettingsRes, walletsRes] = await Promise.all([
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
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallet-settings`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallets`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])
      
      if (memRes.ok) setMembers(await memRes.json())
      if (branchRes.ok) setBranches(await branchRes.json())
      if (deptRes.ok) setDepartments(await deptRes.json())
      if (pendingRes.ok) setPendingRequests(await pendingRes.json())
      if (walletSettingsRes.ok) setWalletSettings(await walletSettingsRes.json())
      if (walletsRes.ok) setWalletInfo(await walletsRes.json())
"""

# Replace the inner part of fetchData
content = re.sub(r'const \[memRes.*?if \(pendingRes.ok\) setPendingRequests\(await pendingRes.json\(\)\)', fetch_replacement, content, flags=re.DOTALL)


# Add wallet handlers
wallet_handlers = """
  const handlePolicyChange = async (newPolicy: string) => {
    if (!token || !activeOrgId || !walletSettings) return
    setActionLoading(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/wallet-settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...walletSettings, ai_wallet_policy: newPolicy })
      })
      if (res.ok) {
        toast({ title: "Wallet policy updated" })
        fetchData()
      } else {
        toast({ title: "Failed to update policy", variant: "destructive" })
      }
    } catch (e) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !activeOrgId || !selectedBranchId) return
    setActionLoading(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches/${selectedBranchId}/wallet/allocate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: parseFloat(creditAmount) })
      })
      if (res.ok) {
        toast({ title: "Credits allocated successfully" })
        setIsAllocateOpen(false)
        fetchData()
      } else {
        const errorData = await res.json()
        toast({ title: errorData.detail || "Failed to allocate credits", variant: "destructive" })
      }
    } catch (e) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleTopUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !activeOrgId || !selectedBranchId) return
    setActionLoading(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const res = await fetch(`${API_URL}/v1/organization-management/${activeOrgId}/branches/${selectedBranchId}/wallet/topup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: parseFloat(creditAmount) })
      })
      if (res.ok) {
        toast({ title: "Branch Wallet topped up successfully" })
        setIsTopUpOpen(false)
        fetchData()
      } else {
        const errorData = await res.json()
        toast({ title: errorData.detail || "Failed to top up branch wallet", variant: "destructive" })
      }
    } catch (e) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }
"""

content = content.replace("  const openTransfer = (member: Member) => {", wallet_handlers + "\n  const openTransfer = (member: Member) => {")

# Rewrite layout
# Replace everything from `return (` to the end of the file.
new_return = """  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Organization Console</h1>
        <p className="text-muted-foreground">Manage members, branches, and AI billing across your enterprise workspaces.</p>
      </div>

      <Tabs defaultValue="directory">
        <TabsList>
          <TabsTrigger value="directory">Directory & Members</TabsTrigger>
          <TabsTrigger value="billing">AI & Billing</TabsTrigger>
        </TabsList>
        
        <TabsContent value="directory" className="space-y-6 mt-6">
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

          <div className="rounded-md border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User ID</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Workspace</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[80px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No members found.
                    </TableCell>
                  </TableRow>
                ) : (
                  members.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium text-xs">
                        {m.user_id}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{m.role_id}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div>B: {branches.find(b => b.id === m.branch_id)?.name || m.branch_id || "Global"}</div>
                        <div>D: {departments.find(d => d.id === m.department_id)?.name || m.department_id || "Global"}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={m.status === "ACTIVE" ? "default" : "secondary"}>
                          {m.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            
                            <DropdownMenuItem onClick={() => openTransfer(m)}>
                              <ArrowRightLeft className="mr-2 h-4 w-4" />
                              Transfer Workspace
                            </DropdownMenuItem>
                            
                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger>
                                <UserCog className="mr-2 h-4 w-4" />
                                Change Role
                              </DropdownMenuSubTrigger>
                              <DropdownMenuPortal>
                                <DropdownMenuSubContent>
                                  <DropdownMenuItem onClick={() => handleUpdateRole(m.user_id, "recruiter")}>Recruiter</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleUpdateRole(m.user_id, "ADMIN")}>Admin</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleUpdateRole(m.user_id, "OWNER")}>Owner</DropdownMenuItem>
                                </DropdownMenuSubContent>
                              </DropdownMenuPortal>
                            </DropdownMenuSub>

                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger>
                                <ShieldAlert className="mr-2 h-4 w-4" />
                                Set Status
                              </DropdownMenuSubTrigger>
                              <DropdownMenuPortal>
                                <DropdownMenuSubContent>
                                  <DropdownMenuItem onClick={() => handleUpdateStatus(m.user_id, "ACTIVE")}>
                                    <CheckCircle2 className="mr-2 h-4 w-4" /> Activate
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleUpdateStatus(m.user_id, "SUSPENDED")}>
                                    <ShieldAlert className="mr-2 h-4 w-4" /> Suspend
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleUpdateStatus(m.user_id, "DISABLED")} className="text-destructive">
                                    <UserX className="mr-2 h-4 w-4" /> Disable
                                  </DropdownMenuItem>
                                </DropdownMenuSubContent>
                              </DropdownMenuPortal>
                            </DropdownMenuSub>

                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="billing" className="space-y-6 mt-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-md border bg-card p-6 shadow-sm">
              <h3 className="font-semibold text-lg mb-2">Organization Wallet Balance</h3>
              <div className="text-4xl font-bold text-primary mb-4">
                {walletInfo?.organization_wallet?.balance_credits.toFixed(2) || "0.00"} <span className="text-lg text-muted-foreground font-normal">Credits</span>
              </div>
              <p className="text-sm text-muted-foreground">Lifetime Consumed: {walletInfo?.organization_wallet?.lifetime_consumed.toFixed(2) || "0.00"} Credits</p>
            </div>
            
            <div className="rounded-md border bg-card p-6 shadow-sm">
              <h3 className="font-semibold text-lg mb-4">AI Wallet Policy</h3>
              <Select value={walletSettings?.ai_wallet_policy || ""} onValueChange={handlePolicyChange} disabled={actionLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Policy" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SHARED_ORGANIZATION">Shared Organization Wallet</SelectItem>
                  <SelectItem value="BRANCH_ALLOCATION">Branch Wallet Allocation</SelectItem>
                  <SelectItem value="SHARED_WITH_BRANCH_TOPUP">Shared Wallet + Branch Top-Ups</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                {walletSettings?.ai_wallet_policy === "SHARED_ORGANIZATION" && "All branches consume AI resources exclusively from the main Organization wallet."}
                {walletSettings?.ai_wallet_policy === "BRANCH_ALLOCATION" && "Branches consume only from their dedicated Branch Wallet. Organization must manually allocate credits below."}
                {walletSettings?.ai_wallet_policy === "SHARED_WITH_BRANCH_TOPUP" && "Branches consume from their Branch Wallet first. If empty, falls back to the Organization Wallet."}
              </p>
            </div>
          </div>

          <div className="rounded-md border bg-card">
            <div className="px-4 py-3 border-b flex items-center justify-between bg-muted/20">
              <h3 className="font-semibold">Branch AI Wallets</h3>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Branch Name</TableHead>
                  <TableHead>Current Balance</TableHead>
                  <TableHead>Lifetime Consumed</TableHead>
                  <TableHead className="text-right">Manage Credits</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {walletInfo?.branch_wallets?.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="h-24 text-center">No branch wallets found.</TableCell></TableRow>
                ) : (
                  walletInfo?.branch_wallets?.map((bw) => {
                    const branchName = branches.find(b => b.id === bw.branch_id)?.name || "Unknown Branch"
                    return (
                      <TableRow key={bw.branch_id}>
                        <TableCell className="font-medium">{branchName}</TableCell>
                        <TableCell className="font-semibold">{bw.balance_credits.toFixed(2)}</TableCell>
                        <TableCell className="text-muted-foreground">{bw.lifetime_consumed.toFixed(2)}</TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="outline" size="sm" onClick={() => { setSelectedBranchId(bw.branch_id); setCreditAmount(""); setIsAllocateOpen(true) }}>
                            Allocate
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => { setSelectedBranchId(bw.branch_id); setCreditAmount(""); setIsTopUpOpen(true) }}>
                            Top-Up
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Transfer Modal */}
      <Dialog open={isTransferOpen} onOpenChange={setIsTransferOpen}>
        <DialogContent>
          <form onSubmit={handleTransferSubmit}>
            <DialogHeader>
              <DialogTitle>Transfer Workspace</DialogTitle>
              <DialogDescription>Move this member to a different Branch or Department.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Branch</Label>
                <Select value={transferBranch} onValueChange={setTransferBranch}>
                  <SelectTrigger>
                    <SelectValue placeholder="Global Workspace (No Branch)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Global Workspace</SelectItem>
                    {branches.map(b => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Department</Label>
                <Select value={transferDept} onValueChange={setTransferDept}>
                  <SelectTrigger>
                    <SelectValue placeholder="Global Workspace (No Dept)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Global Workspace</SelectItem>
                    {departments
                      .filter(d => transferBranch === "none" || !transferBranch || d.branch_id === transferBranch)
                      .map(d => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsTransferOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={actionLoading}>{actionLoading ? "Transferring..." : "Confirm Transfer"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Allocate Modal */}
      <Dialog open={isAllocateOpen} onOpenChange={setIsAllocateOpen}>
        <DialogContent>
          <form onSubmit={handleAllocateSubmit}>
            <DialogHeader>
              <DialogTitle>Allocate AI Credits</DialogTitle>
              <DialogDescription>Transfer credits from the Organization Wallet to this Branch Wallet.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Amount (Credits)</Label>
                <Input type="number" step="0.01" min="0.01" value={creditAmount} onChange={e => setCreditAmount(e.target.value)} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAllocateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={actionLoading}>{actionLoading ? "Processing..." : "Allocate Credits"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* TopUp Modal */}
      <Dialog open={isTopUpOpen} onOpenChange={setIsTopUpOpen}>
        <DialogContent>
          <form onSubmit={handleTopUpSubmit}>
            <DialogHeader>
              <DialogTitle>Top-Up Branch Wallet</DialogTitle>
              <DialogDescription>Purchase AI Credits directly for this Branch (Mock Stripe flow).</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Amount (Credits)</Label>
                <Input type="number" step="0.01" min="0.01" value={creditAmount} onChange={e => setCreditAmount(e.target.value)} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsTopUpOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={actionLoading}>{actionLoading ? "Processing..." : "Purchase Credits"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  )
}
"""

content = re.sub(r'  return \(\n    <div className="space-y-6">.*', new_return, content, flags=re.DOTALL)

with open(filepath, "w", encoding="utf-8") as f:
    f.write(content)
print("Frontend updated")
