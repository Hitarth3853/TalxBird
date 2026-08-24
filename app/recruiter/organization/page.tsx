"use client"

import { useState, useEffect } from "react"
import { apiClient } from "@/lib/api-client"
import { useOrganization } from "@/hooks/use-organization"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { MoreVertical, ShieldAlert, CheckCircle2, UserX, ArrowRightLeft, UserCog, FileBadge, Clock, AlertCircle } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Member {
  id: string
  user_id: string
  role_id: string
  status: string
  branch_id: string | null
  department_id: string | null
  team_id: string | null
}

interface Branch {
  id: string
  name: string
}

interface Department {
  id: string
  branch_id: string
  name: string
}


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

export default function DirectoryPage() {
  const { activeOrgId, loading: orgLoading } = useOrganization()
  const { toast } = useToast()
  
  const [members, setMembers] = useState<Member[]>([])
  const [pendingRequests, setPendingRequests] = useState<any[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [walletSettings, setWalletSettings] = useState<WalletSettings | null>(null)
  const [walletInfo, setWalletInfo] = useState<WalletInfo | null>(null)
  const [verificationData, setVerificationData] = useState<any>(null)
  const [verificationLoading, setVerificationLoading] = useState(false)
  
  // Wallet Modals
  const [isAllocateOpen, setIsAllocateOpen] = useState(false)
  const [isTopUpOpen, setIsTopUpOpen] = useState(false)
  const [selectedBranchId, setSelectedBranchId] = useState<string>("")
  const [creditAmount, setCreditAmount] = useState<string>("")


  // Transfer Modal
  const [isTransferOpen, setIsTransferOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [transferBranch, setTransferBranch] = useState<string>("")
  const [transferDept, setTransferDept] = useState<string>("")
  
  // Ownership Transfer Modal
  const [isOwnershipTransferOpen, setIsOwnershipTransferOpen] = useState(false)
  const [ownershipTransferTarget, setOwnershipTransferTarget] = useState<Member | null>(null)
  
  const [actionLoading, setActionLoading] = useState(false)

  const handleSubmitVerification = async (targetStatus: string) => {
    if (!activeOrgId) return
    setVerificationLoading(true)
    try {
      await apiClient.post(`/companies/${activeOrgId}/verify-request`, {
        target_status: targetStatus,
        supporting_docs: "Request submitted via Organization Profile Console."
      })
      toast({
        title: "Verification Request Active",
        description: "Your verification request has been successfully submitted."
      })
      const verifData = await apiClient.get(`/companies/${activeOrgId}/verification-status`)
      if (verifData) setVerificationData(verifData.active_request)
    } catch (err: any) {
      console.error(err)
      toast({
        title: "Submission Failed",
        description: err.data?.detail || err.message || "An error occurred.",
        variant: "destructive"
      })
    } finally {
      setVerificationLoading(false)
    }
  }

  const fetchData = async () => {
    if (!activeOrgId) return
    try {
      
      const [memData, branchData, deptData, pendingData, walletSettingsData, walletsData, verifData] = await Promise.all([
        apiClient.get(`/v1/organization-management/${activeOrgId}/directory`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/branches`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/departments`),
        apiClient.get(`/companies/${activeOrgId}/pending-requests`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/wallet-settings`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/wallets`),
        apiClient.get(`/companies/${activeOrgId}/verification-status`)
      ])
      
      if (memData) setMembers(memData)
      if (branchData) setBranches(branchData)
      if (deptData) setDepartments(deptData)
      if (pendingData) setPendingRequests(pendingData)
      if (walletSettingsData) setWalletSettings(walletSettingsData)
      if (walletsData) setWalletInfo(walletsData)
      if (verifData) setVerificationData(verifData.active_request)

    } catch (err) {
      console.error("Failed to fetch data:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!activeOrgId) {
      if (!orgLoading && !activeOrgId) setLoading(false)
      return
    }
    fetchData()
  }, [activeOrgId, orgLoading])

  const handleUpdateStatus = async (userId: string, newStatus: string) => {
    if (!activeOrgId) return
    try {
      await apiClient.put(`/v1/organization-management/${activeOrgId}/members/${userId}/status`, { status: newStatus })
      setMembers(prev => prev.map(m => m.user_id === userId ? { ...m, status: newStatus } : m))
      toast({ title: "Status updated" })
    } catch (err: any) {
      toast({ title: "Action Failed", description: err.message || "Failed to update status.", variant: "destructive" })
    }
  }

  const handleUpdateRole = async (userId: string, newRole: string) => {
    if (!activeOrgId) return
    try {
      await apiClient.put(`/v1/organization-management/${activeOrgId}/members/${userId}/role`, { role_id: newRole })
      setMembers(prev => prev.map(m => m.user_id === userId ? { ...m, role_id: newRole } : m))
      toast({ title: "Role updated" })
    } catch (err: any) {
      toast({ title: "Action Failed", description: err.message || "Failed to update role.", variant: "destructive" })
    }
  }


  const handleApprove = async (userId: string, role_id: string, branch_id: string, dept_id: string) => {
    if (!activeOrgId) return
    setActionLoading(true)
    try {
      await apiClient.post(`/companies/${activeOrgId}/requests/${userId}/approve`, {
        role_id,
        branch_id,
        department_id: dept_id
      })
      toast({ title: "Request approved" })
      fetchData()
    } catch (err) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async (userId: string) => {
    if (!activeOrgId) return
    setActionLoading(true)
    try {
      await apiClient.post(`/companies/${activeOrgId}/requests/${userId}/reject`)
      toast({ title: "Request rejected" })
      fetchData()
    } catch (err) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }


  const handlePolicyChange = async (newPolicy: string) => {
    if (!activeOrgId || !walletSettings) return
    setActionLoading(true)
    try {
      await apiClient.put(`/v1/organization-management/${activeOrgId}/wallet-settings`, {
        ...walletSettings,
        ai_wallet_policy: newPolicy
      })
      toast({ title: "Wallet policy updated" })
      fetchData()
    } catch (e) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrgId || !selectedBranchId) return
    setActionLoading(true)
    try {
      await apiClient.post(`/v1/organization-management/${activeOrgId}/branches/${selectedBranchId}/wallet/allocate`, {
        amount: parseFloat(creditAmount)
      })
      toast({ title: "Credits allocated successfully" })
      setIsAllocateOpen(false)
      fetchData()
    } catch (e) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleTopUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrgId || !selectedBranchId) return
    setActionLoading(true)
    try {
      await apiClient.post(`/v1/organization-management/${activeOrgId}/branches/${selectedBranchId}/wallet/topup`, {
        amount: parseFloat(creditAmount)
      })
      toast({ title: "Branch Wallet topped up successfully" })
      setIsTopUpOpen(false)
      fetchData()
    } catch (e) {
      toast({ title: "Error", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const openTransfer = (member: Member) => {
    setSelectedMember(member)
    setTransferBranch(member.branch_id || "")
    setTransferDept(member.department_id || "")
    setIsTransferOpen(true)
  }

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrgId || !selectedMember) return
    setActionLoading(true)
    try {
      await apiClient.put(`/v1/organization-management/${activeOrgId}/members/${selectedMember.user_id}/transfer`, {
        branch_id: transferBranch || null,
        department_id: transferDept || null
      })
      toast({ title: "Member transferred successfully!" })
      setIsTransferOpen(false)
      fetchData()
    } catch (err: any) {
      toast({ title: "Failed to transfer member", description: err.message, variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleOwnershipTransferSubmit = async () => {
    if (!activeOrgId || !ownershipTransferTarget) return
    setActionLoading(true)
    try {
      await apiClient.post(`/v1/organization-management/${activeOrgId}/members/transfer-ownership`, {
        target_user_id: ownershipTransferTarget.user_id
      })
      toast({ title: "Ownership transferred successfully" })
      setIsOwnershipTransferOpen(false)
      fetchData()
    } catch (err: any) {
      toast({ title: "Transfer Failed", description: err.message || "Could not transfer ownership.", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  if (loading || orgLoading) return <div className="p-8">Loading directory...</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Organization Console</h1>
        <p className="text-muted-foreground">Manage members, branches, and AI billing across your enterprise workspaces.</p>
      </div>

      <Tabs defaultValue="directory">
        <TabsList>
          <TabsTrigger value="directory">Directory & Members</TabsTrigger>
          <TabsTrigger value="billing">AI & Billing</TabsTrigger>
          <TabsTrigger value="verification">Verification & Trust</TabsTrigger>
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
                            
                            <DropdownMenuItem onClick={() => {
                              setOwnershipTransferTarget(m)
                              setIsOwnershipTransferOpen(true)
                            }} className="text-amber-600 focus:text-amber-700 font-medium">
                              <ShieldAlert className="mr-2 h-4 w-4" />
                              Transfer Ownership
                            </DropdownMenuItem>

                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger>
                                <UserCog className="mr-2 h-4 w-4" />
                                Change Role
                              </DropdownMenuSubTrigger>
                              <DropdownMenuPortal>
                                <DropdownMenuSubContent>
                                  <DropdownMenuItem onClick={() => handleUpdateRole(m.user_id, "RECRUITER")}>Recruiter</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleUpdateRole(m.user_id, "ADMIN")}>Admin</DropdownMenuItem>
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

        <TabsContent value="verification" className="space-y-6 mt-6">
          <div className="rounded-md border bg-card p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileBadge className="h-5 w-5 text-primary" />
              Enterprise Verification
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
              Establish trust with candidates and unlock higher visibility by verifying your organization.
            </p>

            {verificationData ? (
              <div className="border rounded-md p-6 bg-slate-50 dark:bg-slate-900">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h4 className="font-semibold text-lg">Verification Request Active</h4>
                    <p className="text-sm text-muted-foreground mt-1">Requested Tier: {verificationData.target_status}</p>
                  </div>
                  <Badge variant={verificationData.status === 'APPROVED' ? 'default' : verificationData.status === 'REJECTED' ? 'destructive' : 'secondary'} className="text-sm px-3 py-1">
                    {verificationData.status}
                  </Badge>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>Estimated Processing: 1-3 Business Days</span>
                  </div>
                  
                  {verificationData.review_notes && (
                    <div className="bg-white dark:bg-slate-800 p-4 rounded-md border text-sm mt-4">
                      <div className="font-medium mb-1 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-500" />
                        Admin Review Notes
                      </div>
                      <p className="text-muted-foreground">{verificationData.review_notes}</p>
                    </div>
                  )}
                  
                  <div className="text-xs text-muted-foreground pt-4 border-t">
                    Submitted: {new Date(verificationData.created_at).toLocaleString()}
                    {verificationData.updated_at && ` • Last Updated: ${new Date(verificationData.updated_at).toLocaleString()}`}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border rounded-md p-6 flex flex-col items-start hover:border-primary transition-colors cursor-pointer" onClick={() => handleSubmitVerification('VERIFIED')}>
                  <Badge variant="outline" className="mb-4 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">Verified Badge</Badge>
                  <h4 className="font-semibold mb-2">Verified Organization</h4>
                  <p className="text-sm text-muted-foreground mb-6 flex-grow">Standard verification for established businesses. Requires basic incorporation documents.</p>
                  <Button variant="outline" className="w-full" disabled={verificationLoading}>Request Standard Verification</Button>
                </div>
                <div className="border rounded-md p-6 flex flex-col items-start hover:border-primary transition-colors cursor-pointer" onClick={() => handleSubmitVerification('ENTERPRISE')}>
                  <Badge variant="default" className="mb-4 bg-indigo-600">Enterprise Verified</Badge>
                  <h4 className="font-semibold mb-2">Enterprise Organization</h4>
                  <p className="text-sm text-muted-foreground mb-6 flex-grow">Premium verification for large-scale operations. Requires tax ID, domain ownership, and identity verification.</p>
                  <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white" disabled={verificationLoading}>Request Enterprise Verification</Button>
                </div>
              </div>
            )}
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
      
      {/* Ownership Transfer Modal */}
      <Dialog open={isOwnershipTransferOpen} onOpenChange={setIsOwnershipTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <ShieldAlert className="w-5 h-5" />
              Transfer Organization Ownership
            </DialogTitle>
            <DialogDescription className="pt-2">
              You are about to transfer complete ownership of this organization to another member. 
              <strong> You will be demoted to an Administrator.</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm">Target Owner ID: <span className="font-mono bg-muted px-1 py-0.5 rounded text-xs">{ownershipTransferTarget?.user_id}</span></p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsOwnershipTransferOpen(false)}>Cancel</Button>
            <Button type="button" variant="destructive" onClick={handleOwnershipTransferSubmit} disabled={actionLoading}>
              {actionLoading ? "Transferring..." : "I understand, transfer ownership"}
            </Button>
          </DialogFooter>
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
