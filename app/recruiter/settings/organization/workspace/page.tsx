"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { 
  Briefcase, 
  CheckCircle2, 
  AlertTriangle, 
  Save, 
  Layers,
  MapPin
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function WorkspaceSettingsPage() {
  const { currentUser, updateProfile } = useUser()
  const { activeOrgId } = useWorkspace()
  const [isSaving, setIsSaving] = useState(false)
  const [savedMessage, setSavedMessage] = useState("")
  const [errorMsg, setErrorMsg] = useState("")

  const [workspaceData, setWorkspaceData] = useState({
    defaultBranch: "none",
    defaultDepartment: "none",
    regionalFormat: "US"
  })

  // In reality, this would fetch from a /branches API
  const mockBranches = [
    { id: "b1", name: "New York HQ" },
    { id: "b2", name: "London Office" },
    { id: "b3", name: "Remote Team" }
  ]

  const mockDepartments = [
    { id: "d1", name: "Engineering" },
    { id: "d2", name: "Sales" },
    { id: "d3", name: "Human Resources" }
  ]

  useEffect(() => {
    if (currentUser) {
      const p = currentUser.profile as any
      setWorkspaceData({
        defaultBranch: p?.defaultBranch || "none",
        defaultDepartment: p?.defaultDepartment || "none",
        regionalFormat: p?.regionalFormat || "US"
      })
    }
  }, [currentUser])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setErrorMsg("")
    setSavedMessage("")

    try {
      await updateProfile({
        defaultBranch: workspaceData.defaultBranch,
        defaultDepartment: workspaceData.defaultDepartment,
        regionalFormat: workspaceData.regionalFormat
      })
      setSavedMessage("Workspace settings updated successfully!")
      setTimeout(() => setSavedMessage(""), 3000)
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update workspace settings")
    } finally {
      setIsSaving(false)
    }
  }

  if (!activeOrgId) {
    return (
      <div className="p-8 text-center bg-secondary/30 rounded-xl border border-border/60">
        <Briefcase className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-bold mb-2">No Workspace Active</h2>
        <p className="text-muted-foreground mb-4">You must be part of an organization to manage workspace settings.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="text-muted-foreground mt-1">Configure your default environment and contextual behaviors.</p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-destructive/20 bg-destructive/10 text-destructive flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}

      {savedMessage && (
        <div className="p-4 rounded-xl border border-success/20 bg-success/10 text-success flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{savedMessage}</p>
        </div>
      )}

      <form onSubmit={handleSave}>
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" />
              Default Context
            </CardTitle>
            <CardDescription>
              Set which branch and department you want to automatically load when logging into TalxBird.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Default Branch (Location)</Label>
                <Select 
                  value={workspaceData.defaultBranch} 
                  onValueChange={(val: string) => setWorkspaceData({...workspaceData, defaultBranch: val})}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select default branch..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Global / All Branches</SelectItem>
                    {mockBranches.map(b => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">This applies to your personal view only.</p>
              </div>
              
              <div className="space-y-2">
                <Label>Default Department</Label>
                <Select 
                  value={workspaceData.defaultDepartment} 
                  onValueChange={(val: string) => setWorkspaceData({...workspaceData, defaultDepartment: val})}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select default department..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">All Departments</SelectItem>
                    {mockDepartments.map(d => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="pt-4 border-t border-border/40">
              <div className="space-y-2 max-w-sm">
                <Label>Regional Format Settings</Label>
                <Select 
                  value={workspaceData.regionalFormat} 
                  onValueChange={(val: string) => setWorkspaceData({...workspaceData, regionalFormat: val})}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select region..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="US">United States (USD, MM/DD/YYYY)</SelectItem>
                    <SelectItem value="UK">United Kingdom (GBP, DD/MM/YYYY)</SelectItem>
                    <SelectItem value="EU">European Union (EUR, DD/MM/YYYY)</SelectItem>
                    <SelectItem value="IN">India (INR, DD/MM/YYYY)</SelectItem>
                    <SelectItem value="AU">Australia (AUD, DD/MM/YYYY)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

          </CardContent>
          <CardFooter className="bg-secondary/20 border-t border-border/40 py-4">
            <Button type="submit" disabled={isSaving} className="w-full sm:w-auto ml-auto">
              {isSaving ? "Saving..." : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Workspace Settings
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
