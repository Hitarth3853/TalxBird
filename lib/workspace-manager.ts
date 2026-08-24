/**
 * WorkspaceManager — Non-React singleton
 *
 * This module-level singleton mirrors the active organization ID from
 * WorkspaceContext so that api-client.ts can inject X-Organization-ID headers
 * without needing to import React hooks (which would cause circular imports).
 *
 * WorkspaceContext is the sole writer of this state.
 * ApiClient is the sole reader.
 */

const STORAGE_KEY = "talxbird_active_org"

class WorkspaceManager {
  private _activeOrgId: string | null = null
  private _activeBranchId: string | null = null
  private _activeDepartmentId: string | null = null
  private _activeTeamId: string | null = null
  private _role: string | null = null
  private _permissions: string[] = []

  /** Called exclusively by WorkspaceContext on mount and workspace switch */
  setActiveWorkspace(params: {
    orgId: string | null
    branchId?: string | null
    departmentId?: string | null
    teamId?: string | null
    role?: string | null
    permissions?: string[]
  }) {
    this._activeOrgId = params.orgId
    this._activeBranchId = params.branchId ?? null
    this._activeDepartmentId = params.departmentId ?? null
    this._activeTeamId = params.teamId ?? null
    this._role = params.role ?? null
    this._permissions = params.permissions ?? []

    // Mirror to localStorage so the legacy fetch interceptor in user-context.tsx
    // also picks up the correct org on any raw fetch calls
    if (typeof window !== "undefined") {
      if (params.orgId) {
        localStorage.setItem(STORAGE_KEY, params.orgId)
      } else {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }

  /** Called exclusively by WorkspaceContext on logout / session clear */
  clearWorkspace() {
    this._activeOrgId = null
    this._activeBranchId = null
    this._activeDepartmentId = null
    this._activeTeamId = null
    this._role = null
    this._permissions = []
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  // ── Getters (read by api-client.ts) ────────────────────────────────────

  getActiveOrgId(): string | null {
    // Prefer in-memory state; fall back to localStorage for SSR-edge cases
    if (this._activeOrgId) return this._activeOrgId
    if (typeof window !== "undefined") {
      return localStorage.getItem(STORAGE_KEY)
    }
    return null
  }

  getActiveBranchId(): string | null {
    return this._activeBranchId
  }

  getActiveDepartmentId(): string | null {
    return this._activeDepartmentId
  }

  getActiveTeamId(): string | null {
    return this._activeTeamId
  }

  getRole(): string | null {
    return this._role
  }

  getPermissions(): string[] {
    return this._permissions
  }

  hasPermission(permission: string): boolean {
    return this._permissions.includes(permission)
  }

  isOwnerOrAdmin(): boolean {
    return (
      this._role === "OWNER" ||
      this._role === "ORG_ADMIN" ||
      this._role === "ADMIN"
    )
  }
}

// Export singleton instance — this is the only instance across the app
export const workspaceManager = new WorkspaceManager()
