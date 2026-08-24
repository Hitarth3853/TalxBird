"use client"

/**
 * WorkspaceContext — Single source of truth for all organizational state.
 *
 * Owns:
 *  - Active organization, branch, department, team IDs
 *  - Active membership record (role within that workspace)
 *  - All user memberships across orgs
 *  - RBAC permissions derived from active role
 *  - switchWorkspace() — React-state-based workspace switching (no page reload)
 *  - refreshWorkspace() — force re-fetch from backend
 *
 * Integration:
 *  - Writes to workspaceManager singleton so apiClient injects correct X-Organization-ID
 *  - Subscribes to authManager so workspace state clears on logout
 *  - Replaces all ad-hoc localStorage reads and duplicate /workspaces/me fetches
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react"
import { authManager } from "./auth-manager"
import { workspaceManager } from "./workspace-manager"
import { apiClient } from "./api-client"

// ── Types ────────────────────────────────────────────────────────────────────

export interface Membership {
  id: string
  organization_id: string
  organization_name?: string
  branch_id: string | null
  branch_name: string | null
  department_id: string | null
  department_name: string | null
  team_id: string | null
  team_name?: string | null
  role: string
  role_id?: string
  status?: string
  is_independent?: boolean
}

export interface ActiveWorkspaceDetail {
  branch_id: string | null
  department_id: string | null
  team_id: string | null
}

// Permissions derived from role
const ROLE_PERMISSIONS: Record<string, string[]> = {
  OWNER: [
    "manage_members",
    "manage_roles",
    "manage_billing",
    "manage_branches",
    "manage_departments",
    "manage_teams",
    "view_wallet",
    "manage_wallet",
    "view_audit_logs",
    "manage_settings",
    "invite_members",
    "remove_members",
  ],
  ORG_ADMIN: [
    "manage_members",
    "manage_roles",
    "manage_branches",
    "manage_departments",
    "manage_teams",
    "view_wallet",
    "manage_wallet",
    "view_audit_logs",
    "manage_settings",
    "invite_members",
    "remove_members",
  ],
  ADMIN: [
    "manage_members",
    "manage_branches",
    "manage_departments",
    "view_wallet",
    "view_audit_logs",
    "invite_members",
  ],
  HIRING_MANAGER: [
    "manage_members",
    "invite_members",
    "view_audit_logs",
  ],
  MEMBER: [
    "view_wallet",
  ],
  VIEWER: [],
}

function derivePermissions(role: string): string[] {
  return ROLE_PERMISSIONS[role] ?? []
}

// ── Context shape ─────────────────────────────────────────────────────────────

export interface WorkspaceContextType {
  // Active workspace identity
  activeOrgId: string | null
  activeBranchId: string | null
  activeDepartmentId: string | null
  activeTeamId: string | null

  // Active membership
  activeMembership: Membership | null
  memberships: Membership[]

  // RBAC
  role: string | null
  permissions: string[]
  hasPermission: (permission: string) => boolean
  isOwnerOrAdmin: boolean
  isIndependent: boolean
  organizationMode: "independent" | "owner" | "member" | null

  // Loading state
  isOrgLoaded: boolean
  isOrgError: boolean

  // Actions
  switchWorkspace: (membership: Membership) => Promise<void>
  refreshWorkspace: () => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined)

// ── Provider ──────────────────────────────────────────────────────────────────

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null)
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null)
  const [activeDepartmentId, setActiveDepartmentId] = useState<string | null>(null)
  const [activeTeamId, setActiveTeamId] = useState<string | null>(null)
  const [activeMembership, setActiveMembership] = useState<Membership | null>(null)
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [role, setRole] = useState<string | null>(null)
  const [permissions, setPermissions] = useState<string[]>([])
  const [isOrgLoaded, setIsOrgLoaded] = useState(false)
  const [isOrgError, setIsOrgError] = useState(false)
  const [isIndependentUser, setIsIndependentUser] = useState(false)

  // ── Internal: apply workspace state atomically ────────────────────────────

  const applyWorkspace = useCallback(
    (
      orgId: string | null,
      allMemberships: Membership[],
      activeWorkspace?: ActiveWorkspaceDetail | null
    ) => {
      setMemberships(allMemberships)
      setActiveOrgId(orgId)

      if (!orgId) {
        setActiveBranchId(null)
        setActiveDepartmentId(null)
        setActiveTeamId(null)
        setActiveMembership(null)
        setRole(null)
        setPermissions([])
        workspaceManager.clearWorkspace()
        return
      }

      // Resolve branch/dept/team from active workspace detail
      const bId = activeWorkspace?.branch_id ?? null
      const dId = activeWorkspace?.department_id ?? null
      const tId = activeWorkspace?.team_id ?? null

      setActiveBranchId(bId)
      setActiveDepartmentId(dId)
      setActiveTeamId(tId)

      // Find the matching membership record
      const match =
        allMemberships.find(
          (m) =>
            m.organization_id === orgId &&
            m.branch_id === bId &&
            m.department_id === dId &&
            m.team_id === tId
        ) ??
        allMemberships.find((m) => m.organization_id === orgId) ??
        null

      setActiveMembership(match)
      const derivedRole = match?.role ?? null
      setRole(derivedRole)
      setPermissions(derivedRole ? derivePermissions(derivedRole) : [])

      // Sync to workspaceManager so apiClient injects the right headers
      workspaceManager.setActiveWorkspace({
        orgId,
        branchId: bId,
        departmentId: dId,
        teamId: tId,
        role: derivedRole,
        permissions: derivedRole ? derivePermissions(derivedRole) : [],
      })
    },
    []
  )

  // ── fetchWorkspaceState: primary load routine ─────────────────────────────

  const fetchWorkspaceState = useCallback(async () => {
    const token = authManager.getToken()
    if (!token) {
      setIsOrgLoaded(true)
      return
    }

    try {
      setIsOrgError(false)

      // Step 1: fetch all memberships
      const data = await apiClient.get("/v1/organization-management/workspaces/me")
      if (!data || !data.memberships) {
        applyWorkspace(null, [])
        setIsOrgLoaded(true)
        return
      }

      const allMemberships: Membership[] = data.memberships ?? []

      // Capture top-level is_independent flag from the API (most reliable signal)
      if (data.is_independent === true) {
        setIsIndependentUser(true)
      } else {
        setIsIndependentUser(false)
      }

      if (allMemberships.length === 0) {
        applyWorkspace(null, [])
        setIsOrgLoaded(true)
        return
      }

      // Step 2: resolve the active org (prefer localStorage value if still valid)
      const storedOrgId =
        typeof window !== "undefined"
          ? localStorage.getItem("talxbird_active_org")
          : null

      let resolvedOrgId: string | null = null

      if (storedOrgId && allMemberships.some((m) => m.organization_id === storedOrgId)) {
        resolvedOrgId = storedOrgId
      } else if (data.active_org_id && allMemberships.some((m) => m.organization_id === data.active_org_id)) {
        resolvedOrgId = data.active_org_id
      } else {
        // Fallback: use first membership's org
        resolvedOrgId = allMemberships[0].organization_id
      }

      // Step 3: fetch active workspace detail (branch/dept/team)
      let activeWorkspace: ActiveWorkspaceDetail | null = null
      try {
        const wsDetail = await apiClient.get(
          `/v1/organization-management/${resolvedOrgId}/workspace`
        )
        if (wsDetail?.active_workspace) {
          activeWorkspace = wsDetail.active_workspace
        }
      } catch {
        // Non-fatal — fall back to first membership in org
      }

      applyWorkspace(resolvedOrgId, allMemberships, activeWorkspace)
    } catch (err) {
      console.error("[WorkspaceContext] Failed to load workspace state:", err)
      setIsOrgError(true)
      applyWorkspace(null, [])
    } finally {
      setIsOrgLoaded(true)
    }
  }, [applyWorkspace])

  // ── Mount: load workspace, subscribe to auth changes ─────────────────────

  useEffect(() => {
    // Load on initial mount if a token exists
    fetchWorkspaceState()

    // When auth state changes (login / logout / token refresh), reload workspace
    const unsubscribe = authManager.subscribe((user) => {
      if (user) {
        // User just logged in or session refreshed — load workspace
        fetchWorkspaceState()
      } else {
        // User logged out — clear all workspace state
        setActiveOrgId(null)
        setActiveBranchId(null)
        setActiveDepartmentId(null)
        setActiveTeamId(null)
        setActiveMembership(null)
        setMemberships([])
        setRole(null)
        setPermissions([])
        setIsIndependentUser(false)
        setIsOrgLoaded(true)
        workspaceManager.clearWorkspace()
      }
    })

    return () => unsubscribe()
  }, [fetchWorkspaceState])

  // ── switchWorkspace: React-state workspace switch (no page reload) ─────────

  const switchWorkspace = useCallback(
    async (membership: Membership) => {
      try {
        // Call backend to set server-side session context
        await apiClient.post(
          `/v1/organization-management/${membership.organization_id}/workspace/switch`,
          {
            branch_id: membership.branch_id,
            department_id: membership.department_id,
            team_id: membership.team_id,
          },
          {
            headers: {
              "X-Organization-ID": membership.organization_id,
            },
          }
        )
      } catch (err) {
        // Non-fatal — apply state locally even if server call fails
        console.error("[WorkspaceContext] switchWorkspace backend call failed:", err)
      }

      // Apply new workspace state reactively — all consumers re-render automatically
      applyWorkspace(membership.organization_id, memberships, {
        branch_id: membership.branch_id,
        department_id: membership.department_id,
        team_id: membership.team_id,
      })
    },
    [applyWorkspace, memberships]
  )

  // ── refreshWorkspace: force re-fetch ─────────────────────────────────────

  const refreshWorkspace = useCallback(async () => {
    setIsOrgLoaded(false)
    await fetchWorkspaceState()
  }, [fetchWorkspaceState])

  // ── Derived state ─────────────────────────────────────────────────────────

  const hasPermission = useCallback(
    (permission: string) => permissions.includes(permission),
    [permissions]
  )

  const isOwnerOrAdmin =
    role === "OWNER" || role === "ORG_ADMIN" || role === "ADMIN"
    
  const organizationMode = activeMembership
    ? activeMembership.is_independent
      ? "independent"
      : activeMembership.role === "OWNER"
        ? "owner"
        : "member"
    : null

  // Expose isIndependent dynamic property resolved from the active workspace membership, with fallback to top-level API flag.
  const isIndependent = activeMembership
    ? !!activeMembership.is_independent
    : isIndependentUser

  // ── Context value ─────────────────────────────────────────────────────────

  return (
    <WorkspaceContext.Provider
      value={{
        activeOrgId,
        activeBranchId,
        activeDepartmentId,
        activeTeamId,
        activeMembership,
        memberships,
        role,
        permissions,
        hasPermission,
        isOwnerOrAdmin,
        isIndependent,
        organizationMode,
        isOrgLoaded,
        isOrgError,
        switchWorkspace,
        refreshWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useWorkspace(): WorkspaceContextType {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider")
  }
  return ctx
}
