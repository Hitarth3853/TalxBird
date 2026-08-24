"use client"
import { TalxBirdIcon } from "@/components/ui/talxbird-logo"

import { useState, Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { ROUTES } from "@/lib/routes"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FileText, Eye, EyeOff, AlertCircle } from "lucide-react"
import { apiClient } from "@/lib/api-client"

function LoginPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTarget = searchParams.get("returnUrl") || searchParams.get("redirect")
  const { login } = useUser()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      if (!email || !password) {
        setError("Please fill in all fields")
        setIsLoading(false)
        return
      }

      const result = await login(email, password)
      
      if (result.success) {
        const { NavigationService } = require("@/lib/navigation-service")
        const defaultRoute = NavigationService.getDefaultRoute(result.user)
        const isForcedOnboarding = 
          (result.user?.role === "recruiter" && defaultRoute.includes("/setup")) ||
          (result.user?.role === "advertiser" && defaultRoute.includes("/onboarding"))

        if (redirectTarget && !isForcedOnboarding) {
          router.push(redirectTarget)
        } else {
          // Handle recruiter workspace selection as a special case just for login
          if (["recruiter", "independent_recruiter", "org_owner", "org_admin", "recruiter_member"].includes(result.user?.role || "")) {
            try {
              const data = await apiClient.get("/v1/organization-management/workspaces/me")
              if (data && data.memberships && data.memberships.length > 1) {
                router.push(ROUTES.SELECT_WORKSPACE)
                setIsLoading(false)
                return
              } else if (data && data.memberships && data.memberships.length === 1) {
                const { workspaceManager } = require("@/lib/workspace-manager")
                workspaceManager.setActiveWorkspace({ orgId: data.memberships[0].organization_id })
              }
            } catch (e) {
              // Ignore failure, NavigationService will route them to dashboard
            }
          }
          
          // Delegate all other routing to the centralized Navigation Service
          router.push(defaultRoute)
        }
      } else {
        setError(result.message)
      }
    } catch (err: any) {
      console.error("Login failure:", err)
      setError(err?.message || "An unexpected error occurred during login. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSocialLogin = (platform: string) => {
    setError("")
    setIsLoading(true)
    // Mock social login by logging in as the default demo applicant
    setTimeout(async () => {
      const result = await login("applicant@talxbird.com", "password")
      if (result.success) {
        if (redirectTarget) {
          router.push(redirectTarget)
        } else {
          router.push(ROUTES.APPLICANT.DASHBOARD)
        }
      } else {
        setError(`Simulated ${platform} sign-in failed.`)
        setIsLoading(false)
      }
    }, 1200)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6 group">
            <TalxBirdIcon className="h-10 w-10" />
            <span className="text-2xl font-bold text-foreground">
              Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
            </span>
          </Link>
        </div>

        <Card className="bg-card border-border shadow-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-foreground">Welcome Back</CardTitle>
            <CardDescription className="text-muted-foreground">
              Sign in to your account to continue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email" className="text-foreground">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-foreground">Password</Label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const emailParam = email.trim() ? `?email=${encodeURIComponent(email)}` : ""
                        router.push(`${ROUTES.AUTH.FORGOT_PASSWORD}${emailParam}`)
                      }}
                      className="text-xs text-primary hover:underline font-semibold bg-transparent border-none p-0 cursor-pointer focus:outline-none"
                    >
                      Forgot password?
                    </button>
                    <span className="text-muted-foreground/30 text-[10px] select-none">•</span>
                    <button
                      type="button"
                      onClick={() => {
                        router.push(`${ROUTES.AUTH.FORGOT_PASSWORD}?mode=details`)
                      }}
                      className="text-xs text-primary hover:underline font-semibold bg-transparent border-none p-0 cursor-pointer focus:outline-none"
                    >
                      Forgot details?
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-input border-border text-foreground placeholder:text-muted-foreground pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full font-bold h-10 mt-2" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            {/* Social Separator */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2.5 text-muted-foreground font-bold tracking-wider text-[10px]">Or continue with</span>
              </div>
            </div>

            {/* Social Authentication Grid */}
            <div className="space-y-2.5">
              <Button 
                variant="outline" 
                onClick={() => handleSocialLogin("Google")}
                disabled={isLoading}
                className="w-full border-border hover:bg-secondary flex items-center justify-center gap-2.5 h-10 px-4 font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                </svg>
                <span>Login with Google</span>
              </Button>

              <Button 
                variant="outline" 
                onClick={() => handleSocialLogin("GitHub")}
                disabled={isLoading}
                className="w-full border-border hover:bg-secondary flex items-center justify-center gap-2.5 h-10 px-4 font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 fill-foreground flex-shrink-0" viewBox="0 0 24 24">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.162 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
                </svg>
                <span>Login with GitHub</span>
              </Button>

              <Button 
                variant="outline" 
                onClick={() => handleSocialLogin("Apple")}
                disabled={isLoading}
                className="w-full border-border hover:bg-secondary flex items-center justify-center gap-2.5 h-10 px-4 font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 fill-foreground flex-shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.7-1.13 1.84-.99 2.94.1.08 2.16-.52 2.82-1.33z"/>
                </svg>
                <span>Continue with Apple</span>
              </Button>
            </div>

            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">{"Don't have an account? "}</span>
              <Link href={`${ROUTES.AUTH.REGISTER}${redirectTarget ? `?redirect=${encodeURIComponent(redirectTarget)}` : ''}`} className="text-primary hover:underline">
                Sign up
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground font-semibold animate-pulse">Loading login...</div>}>
      <LoginPageContent />
    </Suspense>
  )
}
