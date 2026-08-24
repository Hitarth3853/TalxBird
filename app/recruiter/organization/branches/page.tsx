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
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, MoreVertical, Edit, Trash2, Sparkles } from "lucide-react"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface Branch {
  id: string
  name: string
  location: string
  timezone: string
  created_at: string
}

export default function BranchesPage() {
  const { getToken } = useUser()
  const token = getToken()
  const { activeOrgId, loading: orgLoading } = useOrganization()
  const { toast } = useToast()
  
  const [branches, setBranches] = useState<Branch[]>([])
  const [branchWallets, setBranchWallets] = useState<any[]>([])
  const [walletPolicy, setWalletPolicy] = useState("")
  const [loading, setLoading] = useState(true)

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)

  // Form state
  const [formData, setFormData] = useState({ name: "", location: "", timezone: "UTC" })
  const [actionLoading, setActionLoading] = useState(false)

  const fetchBranches = async () => {
    if (!token || !activeOrgId) return
    setLoading(true)
    try {
      const branchData = await apiClient.get(`/v1/organization-management/${activeOrgId}/branches`)
      if (branchData) setBranches(branchData)
    } catch (err) {
      console.error("Failed to fetch branches:", err)
    }

    try {
      const wData = await apiClient.get(`/v1/organization-management/${activeOrgId}/wallets`)
      if (wData && wData.branch_wallets) {
        setBranchWallets(wData.branch_wallets)
      }
    } catch (err) {
      console.warn("Failed to fetch branch wallets:", err)
    }

    try {
      const sData = await apiClient.get(`/v1/organization-management/${activeOrgId}/wallet-settings`)
      if (sData && sData.ai_wallet_policy) {
        setWalletPolicy(sData.ai_wallet_policy)
      }
    } catch (err) {
      console.warn("Failed to fetch wallet settings:", err)
    }

    setLoading(false)
  }

  useEffect(() => {
    if (!token || !activeOrgId) {
      if (!orgLoading && !activeOrgId) setLoading(false)
      return
    }
    fetchBranches()
  }, [activeOrgId, orgLoading])

  const openAdd = () => {
    setFormData({ name: "", location: "", timezone: "UTC" })
    setIsAddOpen(true)
  }

  const openEdit = (branch: Branch) => {
    setSelectedBranch(branch)
    setFormData({ name: branch.name, location: branch.location, timezone: branch.timezone })
    setIsEditOpen(true)
  }

  const openDelete = (branch: Branch) => {
    setSelectedBranch(branch)
    setIsDeleteOpen(true)
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !activeOrgId) return
    setActionLoading(true)
    try {
      await apiClient.post(`/v1/organization-management/${activeOrgId}/branches`, formData)
      toast({ title: "Branch created!" })
      setIsAddOpen(false)
      fetchBranches()
    } catch (err) {
      toast({ title: "Failed to create branch", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !activeOrgId || !selectedBranch) return
    setActionLoading(true)
    try {
      await apiClient.put(`/v1/organization-management/${activeOrgId}/branches/${selectedBranch.id}`, formData)
      toast({ title: "Branch updated!" })
      setIsEditOpen(false)
      fetchBranches()
    } catch (err) {
      toast({ title: "Failed to update branch", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!token || !activeOrgId || !selectedBranch) return
    setActionLoading(true)
    try {
      await apiClient.delete(`/v1/organization-management/${activeOrgId}/branches/${selectedBranch.id}`)
      toast({ title: "Branch deleted!" })
      setIsDeleteOpen(false)
      fetchBranches()
    } catch (err) {
      toast({ title: "Failed to delete branch", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  if (loading || orgLoading) return <div className="p-8">Loading branches...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Branches</h1>
          <p className="text-muted-foreground">Manage your physical office locations.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Add Branch
        </Button>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Branch ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Timezone</TableHead>
              <TableHead className="text-right">AI Wallet</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {branches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No branches found.
                </TableCell>
              </TableRow>
            ) : (
              branches.map((b) => {
                const wallet = branchWallets.find((w: any) => w.branch_id === b.id)
                return (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium text-xs">{b.id}</TableCell>
                    <TableCell>{b.name}</TableCell>
                    <TableCell>{b.location}</TableCell>
                    <TableCell>{b.timezone}</TableCell>
                    <TableCell className="text-right">
                      {walletPolicy === 'SHARED_ORGANIZATION' ? (
                        <Badge variant="secondary">Shared Org Pool</Badge>
                      ) : (
                        <Badge variant={wallet?.balance_credits > 0 ? "default" : "secondary"}>
                          {wallet?.balance_credits?.toLocaleString() || 0} CR
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{b.created_at ? new Date(b.created_at).toLocaleDateString() : "Active"}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            toast({ title: "Purchase AI Credits", description: "Redirecting to secure purchase flow..." })
                          }}>
                            <Sparkles className="mr-2 h-4 w-4 text-purple-500" />
                            Buy AI Credits
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(b)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit Branch
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openDelete(b)} className="text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Branch
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add Modal */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <form onSubmit={handleAddSubmit}>
            <DialogHeader>
              <DialogTitle>Add New Branch</DialogTitle>
              <DialogDescription>Create a new branch for your organization.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Branch Name</Label>
                <Input id="name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. New York Office" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} placeholder="e.g. NY, USA" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Input id="timezone" required value={formData.timezone} onChange={e => setFormData({...formData, timezone: e.target.value})} placeholder="e.g. America/New_York" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={actionLoading}>{actionLoading ? "Saving..." : "Add Branch"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <form onSubmit={handleEditSubmit}>
            <DialogHeader>
              <DialogTitle>Edit Branch</DialogTitle>
              <DialogDescription>Update branch details.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Branch Name</Label>
                <Input id="edit-name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-location">Location</Label>
                <Input id="edit-location" required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-timezone">Timezone</Label>
                <Input id="edit-timezone" required value={formData.timezone} onChange={e => setFormData({...formData, timezone: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={actionLoading}>{actionLoading ? "Saving..." : "Save Changes"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Branch</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the branch <strong>{selectedBranch?.name}</strong>? This action cannot be undone, and will fail if departments are still assigned to this branch.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={actionLoading} onClick={handleDelete}>
              {actionLoading ? "Deleting..." : "Delete Branch"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
