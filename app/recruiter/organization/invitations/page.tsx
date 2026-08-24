"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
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
import { Button } from "@/components/ui/button"
import { Plus, XCircle, RotateCcw } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Invitation {
  id: string
  email: string
  role_id: string
  status: string
  branch_id: string | null
  department_id: string | null
  expires_at: string
  created_at: string
}

export default function InvitationsPage() {
  const { getToken } = useUser()
  const token = getToken()
  const { activeOrgId, loading: orgLoading } = useOrganization()
  const { toast } = useToast()
  
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [isInviteOpen, setIsInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("recruiter")
  const [inviteLoading, setInviteLoading] = useState(false)

  const fetchInvitations = async () => {
    if (!token || !activeOrgId) return
    try {
      const data = await apiClient.get(`/v1/invitations?organization_id=${activeOrgId}`)
      if (data) setInvitations(data)
    } catch (err) {
      console.error("Failed to fetch invitations:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!token || !activeOrgId) {
      if (!orgLoading && !activeOrgId) setLoading(false)
      return
    }
    fetchInvitations()
  }, [activeOrgId, orgLoading, token])

  const handleRevoke = async (id: string) => {
    if (!token) return
    try {
      await apiClient.post(`/v1/invitations/${id}/status`, { status: "REVOKED" })
      toast({ title: "Invitation revoked." })
      fetchInvitations()
    } catch (err) {
      toast({ title: "Failed to revoke", variant: "destructive" })
    }
  }

  const handleResend = async (id: string) => {
    if (!token) return
    try {
      await apiClient.post(`/v1/invitations/${id}/status`, { status: "PENDING" })
      toast({ title: "Invitation resent." })
      fetchInvitations()
    } catch (err) {
      toast({ title: "Failed to resend", variant: "destructive" })
    }
  }

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !activeOrgId) return
    setInviteLoading(true)
    try {
      await apiClient.post(`/v1/invitations`, {
        organization_id: activeOrgId,
        email: inviteEmail,
        role_id: inviteRole,
      })
      toast({ title: "Invitation sent!" })
      setIsInviteOpen(false)
      setInviteEmail("")
      setInviteRole("recruiter")
      fetchInvitations()
    } catch (err) {
      toast({ title: "Failed to send invitation", variant: "destructive" })
    } finally {
      setInviteLoading(false)
    }
  }

  if (loading || orgLoading) return <div className="p-8">Loading invitations...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invitations</h1>
          <p className="text-muted-foreground">Manage pending invitations for your organization.</p>
        </div>
        
        <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Invite Member
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleInviteSubmit}>
              <DialogHeader>
                <DialogTitle>Invite Member</DialogTitle>
                <DialogDescription>
                  Send an invitation to join your organization.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email address</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    required 
                    value={inviteEmail} 
                    onChange={(e) => setInviteEmail(e.target.value)} 
                    placeholder="name@example.com" 
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="role">Role</Label>
                  <Select value={inviteRole} onValueChange={setInviteRole}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recruiter">Recruiter</SelectItem>
                      <SelectItem value="ADMIN">Administrator</SelectItem>
                      <SelectItem value="OWNER">Owner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsInviteOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={inviteLoading}>
                  {inviteLoading ? "Sending..." : "Send Invitation"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invitations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No invitations found.
                </TableCell>
              </TableRow>
            ) : (
              invitations.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-medium">{inv.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{inv.role_id}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={
                        inv.status === "PENDING" ? "default" : 
                        inv.status === "ACCEPTED" ? "secondary" : "destructive"
                      }
                    >
                      {inv.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(inv.expires_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    {inv.status === "PENDING" && (
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleResend(inv.id)}>
                          <RotateCcw className="h-4 w-4 mr-1" />
                          Resend
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleRevoke(inv.id)}>
                          <XCircle className="h-4 w-4 mr-1" />
                          Revoke
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
