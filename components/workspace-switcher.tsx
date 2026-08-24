"use client"

import { useUser } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { Button } from "@/components/ui/button"
import { Building2, ChevronDown, Check, Loader2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useState } from "react"

export function WorkspaceSwitcher() {
  const { currentUser } = useUser()
  const {
    memberships,
    activeMembership,
    switchWorkspace,
    isOrgLoaded,
    isIndependent,
  } = useWorkspace()

  const [switching, setSwitching] = useState(false)

  if (!currentUser || currentUser.role !== "recruiter" && (currentUser.role as string) !== "org_owner" && (currentUser.role as string) !== "org_admin" && (currentUser.role as string) !== "recruiter_member") return null
  // Hide switcher for independent recruiters (workspace flag is the authoritative source of truth)
  if (!isOrgLoaded || memberships.length === 0 || isIndependent) return null

  const formatMembershipName = (m: typeof memberships[0]) => {
    const parts: string[] = []
    if (m.branch_name) parts.push(m.branch_name)
    if (m.department_name) parts.push(m.department_name)
    if (parts.length === 0) return "Global Workspace"
    return parts.join(" – ")
  }

  const handleSwitch = async (m: typeof memberships[0]) => {
    if (activeMembership?.id === m.id) return
    setSwitching(true)
    try {
      // switchWorkspace updates React state atomically — no page reload needed
      await switchWorkspace(m)
    } catch (err) {
      console.error("Failed to switch workspace", err)
    } finally {
      setSwitching(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-9 gap-2 font-medium" disabled={switching}>
          {switching ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : (
            <Building2 className="h-4 w-4 text-muted-foreground" />
          )}
          <span className="max-w-[250px] truncate text-xs sm:text-sm">
            {activeMembership
              ? formatMembershipName(activeMembership)
              : "Select Workspace"}
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[240px]">
        <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wider">
          Your Workspaces
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {memberships.map((m) => {
          const isActive = activeMembership?.id === m.id
          return (
            <DropdownMenuItem
              key={m.id}
              onClick={() => handleSwitch(m)}
              disabled={switching}
              className="flex items-center justify-between cursor-pointer"
            >
              <div className="flex flex-col gap-0.5">
                <span className={`text-sm ${isActive ? "font-semibold" : ""}`}>
                  {formatMembershipName(m)}
                </span>
                <span className="text-[10px] text-muted-foreground uppercase">
                  {m.role.replace(/_/g, " ")}
                </span>
              </div>
              {isActive && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
