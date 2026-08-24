"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { ROUTES } from "@/lib/routes"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Building2, ArrowRight, Loader2, LogOut } from "lucide-react"

export default function SelectWorkspacePage() {
  const router = useRouter()
  const { currentUser, logout } = useUser()
  const { memberships, switchWorkspace, isOrgLoaded } = useWorkspace()
  const [selectingId, setSelectingId] = useState<string | null>(null)

  useEffect(() => {
    if (!isOrgLoaded) return

    if (!currentUser) {
      router.push(ROUTES.AUTH.LOGIN)
      return
    }

    if (currentUser.role !== "recruiter") {
      router.push(currentUser.role === "admin" ? ROUTES.ADMIN.ROOT : ROUTES.APPLICANT.DASHBOARD)
      return
    }

    // Auto-redirect based on membership count
    if (memberships.length === 1) {
      // Auto-select single workspace and navigate
      handleSelect(memberships[0])
    } else if (memberships.length === 0) {
      // No workspace at all — go to dashboard (will show setup prompt)
      router.push(ROUTES.RECRUITER.DASHBOARD)
    }
    // If > 1 memberships, render the selection UI below
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, isOrgLoaded, memberships])

  const handleSelect = async (membership: typeof memberships[0]) => {
    setSelectingId(membership.id)
    try {
      // WorkspaceContext handles localStorage write + apiClient header update
      await switchWorkspace(membership)
      router.push(ROUTES.RECRUITER.DASHBOARD)
    } catch (err) {
      console.error("Failed to switch workspace", err)
      setSelectingId(null)
    }
  }

  const formatMembershipName = (m: typeof memberships[0]) => {
    const parts: string[] = []
    if (m.branch_name) parts.push(m.branch_name)
    if (m.department_name) parts.push(m.department_name)
    if (parts.length === 0) return "Global Workspace"
    return parts.join(" – ")
  }

  if (!isOrgLoaded || memberships.length <= 1) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex w-12 h-12 bg-primary/10 rounded-xl items-center justify-center mb-4">
            <Building2 className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Choose Your Workspace</h1>
          <p className="text-muted-foreground">Select an organization to continue to your dashboard</p>
        </div>

        <Card className="bg-card border-border shadow-xl">
          <CardContent className="p-6">
            <div className="grid gap-4">
              {memberships.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleSelect(m)}
                  disabled={!!selectingId}
                  className="flex items-center justify-between p-4 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-secondary/50 transition-all group text-left w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center border border-border group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground text-lg">
                        {m.organization_name || `Org ${m.organization_id.split("-")[0]}`}
                      </h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <span className="capitalize">{m.role.replace(/_/g, " ").toLowerCase()}</span>
                        <span>•</span>
                        <span>{formatMembershipName(m)}</span>
                      </div>
                    </div>
                  </div>
                  {selectingId === m.id ? (
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  ) : (
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors group-hover:translate-x-1" />
                  )}
                </button>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-border flex justify-center">
              <Button
                variant="ghost"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => { logout(ROUTES.AUTH.LOGIN) }}
              >
                <LogOut className="w-4 h-4 mr-2" /> Sign out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
