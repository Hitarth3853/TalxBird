/**
 * useOrganization — compatibility shim
 *
 * All organization resolution is now owned by WorkspaceContext.
 * This hook delegates to useWorkspace() to maintain backward compatibility
 * with all existing pages that call useOrganization().
 *
 * Pages should prefer useWorkspace() directly for new code.
 */
import { useWorkspace } from "@/lib/workspace-context"

export function useOrganization() {
  const { activeOrgId, isOrgLoaded } = useWorkspace()
  return {
    activeOrgId,
    loading: !isOrgLoaded,
  }
}
