"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { NavigationService } from "@/lib/navigation-service"
import { Loader2, ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"

interface RoleGuardProps {
  children: React.ReactNode
  allowedRoles: string[]
  requireOnboarding?: boolean
}

export function RoleGuard({ children, allowedRoles, requireOnboarding = false }: RoleGuardProps) {
  const { user, isLoaded, isAuthenticated } = useUser()
  const router = useRouter()
  const pathname = usePathname()
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)

  useEffect(() => {
    if (!isLoaded) return

    if (!isAuthenticated || !user) {
      // Not logged in -> redirect to login with returnUrl
      // Use 'returnUrl' param consistently (login page must read this same key)
      router.push(`/login?returnUrl=${encodeURIComponent(pathname)}`)
      return
    }

    const hasAccess = NavigationService.isRoleAllowed(user, allowedRoles)
    
    if (!hasAccess) {
      setIsAuthorized(false)
      return
    }

    // Role is allowed, check onboarding
    if (requireOnboarding) {
      const hasProfile = user.profile != null
      const profile = user.profile as any
      const onboardingCompleted = hasProfile && profile.onboardingCompleted === true

      if (!onboardingCompleted) {
        // Safe redirect to their onboarding route to prevent infinite loops
        const onboardingRoute = NavigationService.getOnboardingRoute(user)
        if (pathname !== onboardingRoute) {
          router.push(onboardingRoute)
          return
        }
      }
    }

    setIsAuthorized(true)
  }, [user, isLoaded, isAuthenticated, allowedRoles, requireOnboarding, pathname, router])

  // Loading state
  if (!isLoaded || isAuthorized === null) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] bg-transparent">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  // Access Denied State (Deterministic, prevents redirect loops)
  if (isAuthorized === false) {
    const defaultRoute = NavigationService.getDefaultRoute(user)
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 text-center">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-border max-w-md w-full">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldAlert className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Access Denied</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-8">
            Your current account type ({user?.role?.replace(/_/g, " ")}) does not have permission to view this page.
          </p>
          <Button 
            onClick={() => router.push(defaultRoute)}
            className="w-full h-11 text-base font-semibold"
          >
            Return to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  // Authorized
  return <>{children}</>
}
