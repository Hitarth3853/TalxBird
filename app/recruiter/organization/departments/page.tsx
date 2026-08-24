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
import { Plus, MoreVertical, Edit, Trash2 } from "lucide-react"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Branch {
  id: string
  name: string
}

interface Department {
  id: string
  branch_id: string
  name: string
  budget_allocation: number
  created_at: string
}

export default function DepartmentsPage() {
  const { getToken } = useUser()
  const token = getToken()
  const { activeOrgId, loading: orgLoading } = useOrganization()
  const { toast } = useToast()
  
  const [departments, setDepartments] = useState<Department[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selectedDept, setSelectedDept] = useState<Department | null>(null)

  // Form state
  const [formData, setFormData] = useState({ name: "", branch_id: "", budget_allocation: 0 })
  const [actionLoading, setActionLoading] = useState(false)

  const fetchData = async () => {
    if (!token || !activeOrgId) return
    setLoading(true)
    try {
      const [depsData, branchData] = await Promise.all([
        apiClient.get(`/v1/organization-management/${activeOrgId}/departments`),
        apiClient.get(`/v1/organization-management/${activeOrgId}/branches`)
      ])
      if (depsData) setDepartments(depsData)
      if (branchData) setBranches(branchData)
    } catch (err) {
      console.error("Failed to fetch data:", err)
      toast({
        title: "Error loading departments",
        description: "Failed to retrieve organization departments or branches.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!token || !activeOrgId) {
      if (!orgLoading && !activeOrgId) setLoading(false)
      return
    }
    fetchData()
  }, [activeOrgId, orgLoading])

  const openAdd = () => {
    setFormData({ name: "", branch_id: "", budget_allocation: 0 })
    setIsAddOpen(true)
  }

  const openEdit = (dept: Department) => {
    setSelectedDept(dept)
    setFormData({ name: dept.name, branch_id: dept.branch_id, budget_allocation: dept.budget_allocation })
    setIsEditOpen(true)
  }

  const openDelete = (dept: Department) => {
    setSelectedDept(dept)
    setIsDeleteOpen(true)
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !activeOrgId || !formData.branch_id) {
      toast({ title: "Please select a branch", variant: "destructive" })
      return
    }
    setActionLoading(true)
    try {
      await apiClient.post(
        `/v1/organization-management/${activeOrgId}/branches/${formData.branch_id}/departments`,
        { name: formData.name, budget_allocation: formData.budget_allocation }
      )
      toast({ title: "Department created!" })
      setIsAddOpen(false)
      fetchData()
    } catch (err) {
      toast({ title: "Failed to create department", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !activeOrgId || !selectedDept) return
    setActionLoading(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      await apiClient.put(`/v1/organization-management/${activeOrgId}/departments/${selectedDept.id}`, formData)
      toast({ title: "Department updated!" })
      setIsEditOpen(false)
      fetchData()
    } catch (err) {
      toast({ title: "Failed to update department", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!token || !activeOrgId || !selectedDept) return
    setActionLoading(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      await apiClient.delete(`/v1/organization-management/${activeOrgId}/departments/${selectedDept.id}`)
      toast({ title: "Department deleted!" })
      setIsDeleteOpen(false)
      fetchData()
    } catch (err) {
      toast({ title: "Failed to delete department", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  if (loading || orgLoading) return <div className="p-8">Loading departments...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Departments</h1>
          <p className="text-muted-foreground">Manage your organizational departments.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-2 h-4 w-4" />
          Add Department
        </Button>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dept ID</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Budget</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No departments found.
                </TableCell>
              </TableRow>
            ) : (
              departments.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium text-xs">{d.id}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {branches.find(b => b.id === d.branch_id)?.name || d.branch_id}
                  </TableCell>
                  <TableCell>{d.name}</TableCell>
                  <TableCell>${d.budget_allocation?.toFixed(2) || "0.00"}</TableCell>
                  <TableCell className="text-muted-foreground">{new Date(d.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(d)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Dept
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openDelete(d)} className="text-destructive">
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Dept
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add Modal */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <form onSubmit={handleAddSubmit}>
            <DialogHeader>
              <DialogTitle>Add New Department</DialogTitle>
              <DialogDescription>Create a new department under a specific branch.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="branch">Branch</Label>
                <Select value={formData.branch_id} onValueChange={(val: string) => setFormData({...formData, branch_id: val})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a branch" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map(b => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="name">Department Name</Label>
                <Input id="name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Engineering" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="budget">Budget Allocation</Label>
                <Input id="budget" type="number" step="0.01" required value={formData.budget_allocation} onChange={e => setFormData({...formData, budget_allocation: parseFloat(e.target.value) || 0})} placeholder="e.g. 150000" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={actionLoading}>{actionLoading ? "Saving..." : "Add Department"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <form onSubmit={handleEditSubmit}>
            <DialogHeader>
              <DialogTitle>Edit Department</DialogTitle>
              <DialogDescription>Update department details.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-branch">Branch</Label>
                <Select value={formData.branch_id} onValueChange={(val: string) => setFormData({...formData, branch_id: val})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a branch" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map(b => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Department Name</Label>
                <Input id="edit-name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-budget">Budget Allocation</Label>
                <Input id="edit-budget" type="number" step="0.01" required value={formData.budget_allocation} onChange={e => setFormData({...formData, budget_allocation: parseFloat(e.target.value) || 0})} />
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
            <DialogTitle>Delete Department</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the department <strong>{selectedDept?.name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={actionLoading} onClick={handleDelete}>
              {actionLoading ? "Deleting..." : "Delete Department"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
