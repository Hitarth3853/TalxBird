"use client"

import { useState, useEffect } from "react"
import { useWorkspace } from "@/lib/workspace-context"
import { useUser } from "@/lib/user-context"
import { useToast } from "@/components/ui/use-toast"
import { apiClient } from "@/lib/api-client"
import { PageHeader } from "@/components/ui/page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageLoader } from "@/components/ui/loading-states"
import { EmptyState } from "@/components/ui/empty-states"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Users, UserPlus, UserMinus, Shield, MoreVertical, Check, X, ShieldAlert, Briefcase } from "lucide-react"

interface PendingRequest {
  user_id: string
  name: string
  email: string
  requested_role: string
  branch_id: string | null
  department_id: string | null
  status: string
  message: string
  resume_url: string | null
  linkedin_url: string | null
  portfolio_url: string | null
  current_job_title: string | null
  current_employer: string | null
  years_of_experience: number | null
  employee_id: string | null
  work_location: string | null
  confidence_score: string | null
  confidence_signals: any
  review_notes: string | null
  created_at: string | null
}

interface OrgMember {
  id: string
  user_id: string
  branch_id: string | null
  department_id: string | null
  team_id: string | null
  role_id: string
  status: string
  user: {
    id: string
    name: string
    email: string
  }
}

interface Branch {
  id: string
  name: string
}

interface Department {
  id: string
  name: string
}

const ROLES = [
  { id: "MEMBER", label: "Member" },
  { id: "HIRING_MANAGER", label: "Hiring Manager" },
  { id: "ADMIN", label: "Administrator" },
  { id: "ORG_ADMIN", label: "Organization Admin" }
]

export default function MembershipRequestCenter() {
  const { activeOrgId, isOwnerOrAdmin, role, refreshWorkspace } = useWorkspace()
  const { currentUser } = useUser()
  const { toast } = useToast()
  
  const [activeTab, setActiveTab] = useState("active")
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  
  const [activeMembers, setActiveMembers] = useState<OrgMember[]>([])
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([])
  const [archivedMembers, setArchivedMembers] = useState<OrgMember[]>([])
  
  const [branches, setBranches] = useState<Branch[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  
  // Modals state
  const [selectedRequest, setSelectedRequest] = useState<PendingRequest | null>(null)
  const [approvalData, setApprovalData] = useState({ role_id: "MEMBER", branch_id: "none", department_id: "none" })
  const [infoModalOpen, setInfoModalOpen] = useState(false)
  const [reviewNotes, setReviewNotes] = useState("")
  
  const [selectedMember, setSelectedMember] = useState<OrgMember | null>(null)
  const [roleData, setRoleData] = useState({ role_id: "" })
  const [transferMember, setTransferMember] = useState<OrgMember | null>(null)

  useEffect(() => {
    if (activeOrgId) {
      fetchData()
    } else {
      setLoading(false)
    }
  }, [activeOrgId])

  const fetchData = async () => {
    setLoading(true)
    try {
      // Parallel fetches for speed
      const [dirReq, pendingReq, branchReq, deptReq] = await Promise.allSettled([
        apiClient.get(`/v1/organization-management/${activeOrgId}/directory`),
        apiClient.get(`/companies/${activeOrgId}/pending-requests`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/branches`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/departments`),
      ])

      if (dirReq.status === "fulfilled") {
        // Filter out malformed entries where the user account has been deleted or is missing
        const members = (dirReq.value || []).filter((m: OrgMember) => m.user != null)
        setActiveMembers(members.filter((m: OrgMember) => m.status === "ACTIVE"))
        setArchivedMembers(members.filter((m: OrgMember) => m.status === "SUSPENDED" || m.status === "ARCHIVED"))
      }
      
      if (pendingReq.status === "fulfilled") {
        setPendingRequests(pendingReq.value || [])
      }

      if (branchReq.status === "fulfilled") setBranches(branchReq.value || [])
      if (deptReq.status === "fulfilled") setDepartments(deptReq.value || [])

    } catch (err) {
      console.error("Failed to load request center data", err)
    } finally {
      setLoading(false)
    }
  }

  // --- ACTIONS ---

  const handleApprove = async () => {
    if (!selectedRequest || !activeOrgId) return
    setProcessing(true)
    try {
      await apiClient.post(`/companies/${activeOrgId}/requests/${selectedRequest.user_id}/approve`, {
        role_id: approvalData.role_id,
        branch_id: approvalData.branch_id === "none" ? null : approvalData.branch_id,
        department_id: approvalData.department_id === "none" ? null : approvalData.department_id
      })
      toast({
        title: "Request Approved",
        description: `${selectedRequest.name} has been added to the organization.`
      })
      setSelectedRequest(null)
      fetchData()
    } catch (err: any) {
      console.error(err)
      toast({
        title: "Action Failed",
        description: err.data?.detail || err.message || "Failed to approve request.",
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleRequestInfo = async () => {
    if (!selectedRequest || !activeOrgId) return
    setProcessing(true)
    try {
      await apiClient.post(`/companies/${activeOrgId}/requests/${selectedRequest.user_id}/request-info`, {
        review_notes: reviewNotes
      })
      toast({
        title: "Information Requested",
        description: "The recruiter has been notified to provide additional information."
      })
      setInfoModalOpen(false)
      setSelectedRequest(null)
      fetchData()
    } catch (err: any) {
      console.error(err)
      toast({
        title: "Action Failed",
        description: err.data?.detail || err.message || "Failed to request information.",
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async (userId: string) => {
    if (!activeOrgId) return
    setProcessing(true)
    try {
      await apiClient.post(`/companies/${activeOrgId}/requests/${userId}/reject`)
      toast({
        title: "Request Rejected",
        description: "The join request has been rejected."
      })
      if (selectedRequest?.user_id === userId) setSelectedRequest(null)
      fetchData()
    } catch (err: any) {
      console.error(err)
      toast({
        title: "Action Failed",
        description: err.data?.detail || err.message || "Failed to reject request.",
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleChangeStatus = async (userId: string, status: string) => {
    if (!activeOrgId) return
    setProcessing(true)
    try {
      await apiClient.put(`/v1/organization-management/${activeOrgId}/members/${userId}/status`, { status })
      toast({
        title: "Status Updated",
        description: `Member status has been changed to ${status}.`
      })
      fetchData()
    } catch (err: any) {
      console.error(err)
      toast({
        title: "Action Failed",
        description: typeof err.data?.detail === "string" ? err.data.detail : err.message || "An error occurred.",
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleChangeRole = async () => {
    if (!selectedMember || !activeOrgId) return
    setProcessing(true)
    try {
      await apiClient.put(`/v1/organization-management/${activeOrgId}/members/${selectedMember.user_id}/role`, {
        role_id: roleData.role_id
      })
      toast({
        title: "Role Updated",
        description: `${selectedMember.user.name} is now a ${roleData.role_id}.`
      })
      setSelectedMember(null)
      fetchData()
    } catch (err: any) {
      console.error(err)
      toast({
        title: "Action Failed",
        description: typeof err.data?.detail === "string" ? err.data.detail : err.message || "An error occurred.",
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleTransferOwnership = async () => {
    if (!transferMember || !activeOrgId) return
    setProcessing(true)
    try {
      await apiClient.post(`/v1/organization-management/${activeOrgId}/members/transfer-ownership`, {
        target_user_id: transferMember.user_id
      })
      toast({
        title: "Ownership Transferred",
        description: `Complete ownership has been transferred to ${transferMember.user.name}.`
      })
      setTransferMember(null)
      await refreshWorkspace() // User is demoted, refresh context
      fetchData()
    } catch (err: any) {
      console.error(err)
      toast({
        title: "Transfer Failed",
        description: typeof err.data?.detail === "string" ? err.data.detail : err.message || "An error occurred.",
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  if (!activeOrgId) {
    return (
      <div className="p-8 text-center bg-secondary/30 rounded-xl border border-border/60">
        <Briefcase className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-bold mb-2">No Workspace Active</h2>
        <p className="text-muted-foreground mb-4">You must be part of an organization to manage members.</p>
      </div>
    )
  }

  if (loading) {
    return <PageLoader text="Loading directory and requests..." />
  }

  if (!isOwnerOrAdmin) {
    return (
      <div className="p-8 text-center bg-destructive/10 rounded-xl border border-destructive/20 text-destructive">
        <ShieldAlert className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-bold mb-2">Access Denied</h2>
        <p>You do not have permission to manage organization members.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Members & Requests</h1>
        <p className="text-muted-foreground mt-1">Manage recruiters, review pending join requests, and handle roles.</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-muted/50 p-1">
          <TabsTrigger value="active" className="gap-2">
            <Users className="w-4 h-4" />
            Active Directory
            <Badge variant="secondary" className="ml-1 bg-background text-[10px] h-5 px-1.5">{activeMembers.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-2">
            <UserPlus className="w-4 h-4" />
            Pending Requests
            {pendingRequests.length > 0 && (
              <Badge variant="default" className="ml-1 text-[10px] h-5 px-1.5 bg-primary text-primary-foreground">{pendingRequests.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="archived" className="gap-2">
            <UserMinus className="w-4 h-4" />
            Suspended
            {archivedMembers.length > 0 && (
              <Badge variant="secondary" className="ml-1 bg-background text-[10px] h-5 px-1.5">{archivedMembers.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Active Members</CardTitle>
              <CardDescription>Recruiters who have access to this workspace.</CardDescription>
            </CardHeader>
            <CardContent>
              {activeMembers.length === 0 ? (
                <EmptyState icon={<Users className="w-8 h-8" />} title="No Active Members" description="This workspace has no active recruiters." />
              ) : (
                <div className="rounded-md border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50 text-muted-foreground">
                         <th className="h-10 px-4 text-left font-medium">Name</th>
                        <th className="h-10 px-4 text-left font-medium">Role</th>
                        <th className="h-10 px-4 text-left font-medium">Branch</th>
                        <th className="h-10 px-4 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeMembers.map((member) => (
                        <tr key={member.id} className="border-b last:border-0 hover:bg-muted/50">
                          <td className="p-4">
                            <div className="font-medium text-foreground flex items-center gap-2">
                              {member.user?.name ?? "Unknown User"}
                              {currentUser?.id === member.user_id && <Badge variant="outline" className="text-[9px] uppercase bg-secondary/50">You</Badge>}
                            </div>
                            <div className="text-xs text-muted-foreground">{member.user?.email ?? "—"}</div>
                          </td>
                          <td className="p-4">
                            <Badge 
                              variant={member.role_id === 'OWNER' ? 'default' : 'secondary'} 
                              className={member.role_id === 'OWNER' ? 'bg-amber-500 hover:bg-amber-600 font-bold text-[10px] uppercase' : 'font-normal text-[10px] uppercase'}
                            >
                              {member.role_id}
                            </Badge>
                          </td>
                          <td className="p-4 text-muted-foreground text-xs">
                            {branches.find(b => b.id === member.branch_id)?.name || "Global"}
                          </td>
                          <td className="p-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => {
                                  setSelectedMember(member)
                                  setRoleData({ role_id: member.role_id })
                                }}>
                                  <Shield className="w-4 h-4 mr-2" />
                                  Change Role
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => handleChangeStatus(member.user_id, "SUSPENDED")}
                                >
                                  <UserMinus className="w-4 h-4 mr-2" />
                                  Suspend User
                                </DropdownMenuItem>
                                
                                {role === "OWNER" && currentUser?.id !== member.user_id && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      className="text-amber-600 focus:text-amber-700 font-medium"
                                      onClick={() => setTransferMember(member)}
                                    >
                                      <ShieldAlert className="w-4 h-4 mr-2" />
                                      Transfer Ownership
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Join Requests</CardTitle>
              <CardDescription>Review and approve users requesting access to your organization.</CardDescription>
            </CardHeader>
            <CardContent>
              {pendingRequests.length === 0 ? (
                <EmptyState icon={<UserPlus className="w-8 h-8" />} title="No Pending Requests" description="You're all caught up!" />
              ) : (
                <div className="rounded-md border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50 text-muted-foreground">
                        <th className="h-10 px-4 text-left font-medium">Requester</th>
                        <th className="h-10 px-4 text-left font-medium">Requested Role</th>
                        <th className="h-10 px-4 text-left font-medium">Confidence</th>
                        <th className="h-10 px-4 text-left font-medium">Status</th>
                        <th className="h-10 px-4 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingRequests.map((req) => (
                        <tr key={req.user_id} className="border-b last:border-0 hover:bg-muted/50">
                          <td className="p-4">
                            <div className="font-medium text-foreground">{req.name}</div>
                            <div className="text-xs text-muted-foreground">{req.email}</div>
                          </td>
                          <td className="p-4">
                            <Badge variant="outline" className="font-normal text-[10px] uppercase bg-primary/5">{req.requested_role}</Badge>
                          </td>
                          <td className="p-4">
                            {req.confidence_score === 'VERY_HIGH' && <Badge className="bg-emerald-500 hover:bg-emerald-600">Very High</Badge>}
                            {req.confidence_score === 'HIGH' && <Badge className="bg-emerald-400 hover:bg-emerald-500">High</Badge>}
                            {req.confidence_score === 'MEDIUM' && <Badge className="bg-amber-400 hover:bg-amber-500">Medium</Badge>}
                            {req.confidence_score === 'LOW' && <Badge variant="destructive">Low</Badge>}
                            {req.confidence_score === 'VERY_LOW' && <Badge variant="destructive">Very Low</Badge>}
                          </td>
                          <td className="p-4">
                            <Badge variant="secondary" className="font-normal text-[10px] uppercase">{req.status}</Badge>
                          </td>
                          <td className="p-4 text-right space-x-2">
                            <Button 
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              onClick={() => {
                                setSelectedRequest(req)
                                setApprovalData({
                                  role_id: req.requested_role || "MEMBER",
                                  branch_id: req.branch_id || "none",
                                  department_id: req.department_id || "none"
                                })
                              }}
                              disabled={processing}
                            >
                              Review Request
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="archived" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Suspended & Archived</CardTitle>
              <CardDescription>Users who have been deactivated or removed from the workspace.</CardDescription>
            </CardHeader>
            <CardContent>
              {archivedMembers.length === 0 ? (
                <EmptyState icon={<ShieldAlert className="w-8 h-8" />} title="Clean Slate" description="There are no suspended users in this workspace." />
              ) : (
                <div className="rounded-md border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50 text-muted-foreground">
                        <th className="h-10 px-4 text-left font-medium">Name</th>
                        <th className="h-10 px-4 text-left font-medium">Status</th>
                        <th className="h-10 px-4 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {archivedMembers.map((member) => (
                        <tr key={member.id} className="border-b last:border-0 hover:bg-muted/50 opacity-80">
                          <td className="p-4">
                            <div className="font-medium text-foreground line-through">{member.user?.name ?? "Unknown User"}</div>
                            <div className="text-xs text-muted-foreground">{member.user?.email ?? "—"}</div>
                          </td>
                          <td className="p-4">
                            <Badge variant="destructive" className="font-normal text-[10px] uppercase">{member.status}</Badge>
                          </td>
                          <td className="p-4 text-right">
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => handleChangeStatus(member.user_id, "ACTIVE")}
                              disabled={processing}
                            >
                              Restore Access
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Detailed Review Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={(open: boolean) => !open && setSelectedRequest(null)}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Membership Review Panel</DialogTitle>
            <DialogDescription>
              Review {selectedRequest?.name}'s request to join the organization.
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-6 py-4">
              {/* Trust Score Header */}
              <div className="flex flex-col sm:flex-row gap-4 justify-between bg-muted/30 p-4 rounded-xl border border-border">
                <div>
                  <div className="text-sm font-semibold mb-1">Confidence Score</div>
                  <div className="flex items-center gap-2">
                    {selectedRequest.confidence_score === 'VERY_HIGH' && <Badge className="bg-emerald-500">Very High Confidence</Badge>}
                    {selectedRequest.confidence_score === 'HIGH' && <Badge className="bg-emerald-400">High Confidence</Badge>}
                    {selectedRequest.confidence_score === 'MEDIUM' && <Badge className="bg-amber-400">Medium Confidence</Badge>}
                    {selectedRequest.confidence_score === 'LOW' && <Badge variant="destructive">Low Confidence</Badge>}
                    {selectedRequest.confidence_score === 'VERY_LOW' && <Badge variant="destructive">Very Low Confidence</Badge>}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground flex flex-col gap-1 justify-center">
                  <div className="flex items-center gap-2">
                    {selectedRequest.confidence_signals?.email_domain_match ? <Check className="w-3 h-3 text-emerald-500" /> : <X className="w-3 h-3 text-destructive" />}
                    Email Domain Match
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedRequest.confidence_signals?.employer_match ? <Check className="w-3 h-3 text-emerald-500" /> : <X className="w-3 h-3 text-muted-foreground" />}
                    Employer Listed in Profile
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedRequest.confidence_signals?.linkedin_provided ? <Check className="w-3 h-3 text-emerald-500" /> : <X className="w-3 h-3 text-muted-foreground" />}
                    LinkedIn Provided
                  </div>
                </div>
              </div>

              {/* Applicant Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Applicant Name</div>
                  <div className="font-medium">{selectedRequest.name}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Email Address</div>
                  <div className="font-medium">{selectedRequest.email}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Current Job Title</div>
                  <div className="font-medium">{selectedRequest.current_job_title || "Not provided"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Current Employer</div>
                  <div className="font-medium">{selectedRequest.current_employer || "Not provided"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Work Location</div>
                  <div className="font-medium">{selectedRequest.work_location || "Not provided"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase mb-1">Experience</div>
                  <div className="font-medium">{selectedRequest.years_of_experience ? `${selectedRequest.years_of_experience} years` : "Not provided"}</div>
                </div>
              </div>

              {/* Message */}
              <div>
                <div className="text-xs text-muted-foreground uppercase mb-2">Request Message</div>
                <div className="bg-slate-50 p-4 rounded-lg text-sm border whitespace-pre-wrap">
                  {selectedRequest.message || "No message provided."}
                </div>
              </div>

              {/* Links */}
              <div className="flex flex-wrap gap-3">
                {selectedRequest.linkedin_url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={selectedRequest.linkedin_url} target="_blank" rel="noopener noreferrer">View LinkedIn</a>
                  </Button>
                )}
                {selectedRequest.resume_url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={selectedRequest.resume_url} target="_blank" rel="noopener noreferrer">View Resume</a>
                  </Button>
                )}
                {selectedRequest.portfolio_url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={selectedRequest.portfolio_url} target="_blank" rel="noopener noreferrer">View Portfolio</a>
                  </Button>
                )}
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold mb-4">Official Assignment</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="grid gap-2">
                    <Label>Role Assignment</Label>
                    <Select value={approvalData.role_id} onValueChange={(val: string) => setApprovalData({...approvalData, role_id: val})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map(r => <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  {branches.length > 0 && (
                    <div className="grid gap-2">
                      <Label>Branch Placement</Label>
                      <Select value={approvalData.branch_id} onValueChange={(val: string) => setApprovalData({...approvalData, branch_id: val})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Global (No Branch)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Global (No Branch)</SelectItem>
                          {branches.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {departments.length > 0 && (
                    <div className="grid gap-2">
                      <Label>Department Assignment</Label>
                      <Select value={approvalData.department_id} onValueChange={(val: string) => setApprovalData({...approvalData, department_id: val})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Global (No Department)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Global (No Department)</SelectItem>
                          {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex justify-between items-center sm:justify-between">
            <Button variant="destructive" onClick={() => handleReject(selectedRequest!.user_id)} disabled={processing}>
              Reject Request
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setInfoModalOpen(true)} disabled={processing}>
                Request Info
              </Button>
              <Button onClick={handleApprove} disabled={processing} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                Approve & Add Member
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Request Info Dialog */}
      <Dialog open={infoModalOpen} onOpenChange={setInfoModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Request Additional Information</DialogTitle>
            <DialogDescription>
              Specify what information {selectedRequest?.name} needs to provide before you can approve their request.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label className="mb-2 block">Review Notes</Label>
            <Textarea 
              placeholder="e.g. Please provide a link to your LinkedIn profile so we can verify your current employment."
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              className="min-h-[100px]"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInfoModalOpen(false)} disabled={processing}>Cancel</Button>
            <Button onClick={handleRequestInfo} disabled={processing || !reviewNotes.trim()}>Send Request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Role Change Dialog */}
      <Dialog open={!!selectedMember} onOpenChange={(open: boolean) => !open && setSelectedMember(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Change Member Role</DialogTitle>
            <DialogDescription>
              Update permissions for {selectedMember?.user?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>New Role</Label>
              <Select value={roleData.role_id} onValueChange={(val: string) => setRoleData({ role_id: val })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map(r => <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedMember(null)} disabled={processing}>Cancel</Button>
            <Button onClick={handleChangeRole} disabled={processing}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer Ownership Dialog */}
      <Dialog open={!!transferMember} onOpenChange={(open: boolean) => !open && setTransferMember(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Transfer Ownership</DialogTitle>
            <DialogDescription className="text-destructive font-medium mt-2">
              Warning: This is a permanent action.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm">
              You are about to transfer complete ownership of this organization to <span className="font-bold">{transferMember?.user?.name}</span>.
            </p>
            <p className="text-sm mt-4">
              If you proceed, you will be demoted to an Organization Admin and will lose the ability to manage billing or transfer ownership in the future.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferMember(null)} disabled={processing}>Cancel</Button>
            <Button onClick={handleTransferOwnership} disabled={processing} variant="destructive">
              Confirm Transfer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
