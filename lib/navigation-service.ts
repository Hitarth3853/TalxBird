import { ROUTES } from "./routes"
import { User } from "./user-context"

/**
 * Centralized Role Navigation Service
 * Determines the correct destination for a user based on their role, onboarding status, and workspace context.
 * Prevents hardcoded redirects spread across UI components and prevents infinite redirect loops.
 */
export class NavigationService {
  /**
   * Returns the primary dashboard route for a given user role.
   */
  static getDashboardRoute(user: User | null): string {
    if (!user) return ROUTES.AUTH.LOGIN

    const role = user.role as string
    switch (role) {
      case "admin":
      case "super_admin":
      case "ops_support":
      case "moderator":
        return ROUTES.ADMIN.ROOT
      case "recruiter":
      case "independent_recruiter":
      case "org_owner":
      case "org_admin":
      case "recruiter_member":
        return ROUTES.RECRUITER.DASHBOARD
      case "advertiser":
        return ROUTES.ADVERTISER.DASHBOARD
      case "applicant":
      default:
        return ROUTES.APPLICANT.DASHBOARD
    }
  }

  /**
   * Returns the appropriate onboarding flow route based on user role.
   */
  static getOnboardingRoute(user: User | null): string {
    if (!user) return ROUTES.AUTH.LOGIN

    const role = user.role as string
    switch (role) {
      case "advertiser":
        return ROUTES.ADVERTISER.ONBOARDING
      case "recruiter":
      case "independent_recruiter":
      case "org_owner":
      case "org_admin":
      case "recruiter_member":
        const recruiterRoutes = ROUTES.RECRUITER as any
        return recruiterRoutes.SETUP || "/recruiter/setup"
      case "applicant":
      default:
        // By default, applicants setup their profile directly on the dashboard/profile
        return ROUTES.APPLICANT.DASHBOARD
    }
  }

  /**
   * Evaluates the current state of the user and returns the deterministic 
   * route they should currently be on.
   */
  static getDefaultRoute(user: User | null): string {
    if (!user) return ROUTES.AUTH.LOGIN

    // Check if onboarding is required and not completed
    const profile = user.profile as any
    const hasProfile = profile != null
    const onboardingCompleted = hasProfile && profile.onboardingCompleted === true

    if (user.role === "recruiter" && hasProfile && profile.intent === "create_org" && !onboardingCompleted) {
       return this.getOnboardingRoute(user)
    }

    // Special case for recruiters needing workspace selection
    // Note: The actual login page might still check `memberships.length` before pushing to SELECT_WORKSPACE.
    // This default route serves as the ultimate fallback.
    
    return this.getDashboardRoute(user)
  }

  /**
   * Helper to determine if a user has access to a specific role namespace.
   * Gracefully handles role hierarchy (e.g., admin can access some recruiter views if needed, though usually restricted).
   */
  static isRoleAllowed(user: User | null, allowedRoles: string[]): boolean {
    if (!user) return false
    if (allowedRoles.length === 0) return true // Public or any authenticated
    
    // Normalize user role mapping for generic checks
    let normalizedRole = user.role as string
    if (["independent_recruiter", "org_owner", "org_admin", "recruiter_member"].includes(normalizedRole)) {
      normalizedRole = "recruiter"
    }
    if (["super_admin", "ops_support", "moderator"].includes(normalizedRole)) {
      normalizedRole = "admin"
    }

    return allowedRoles.includes(user.role) || allowedRoles.includes(normalizedRole)
  }
}
