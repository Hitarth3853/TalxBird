"use client"

import { useState, useEffect } from "react"
import { useUser, RecruiterProfile } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { 
  Building2, 
  ShieldCheck, 
  Settings, 
  ArrowRight,
  User as UserIcon,
  Clock,
  Sparkles
} from "lucide-react"

import { PageHeader } from "@/components/ui/page-header"

export default function SettingsDashboardPage() {
  const { currentUser } = useUser()
  const { isIndependent, activeOrgId } = useWorkspace()
  const [company, setCompany] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (activeOrgId && !isIndependent) {
      const fetchCompany = async () => {
        try {
          const data = await apiClient.get(`/companies/${activeOrgId}`)
          setCompany(data)
        } catch (err: any) {
          if (err?.message !== "Failed to fetch") {
            console.error("Failed to load company settings overview", err)
          }
        } finally {
          setLoading(false)
        }
      }
      fetchCompany()
    } else {
      setLoading(false)
    }
  }, [activeOrgId, isIndependent])

  if (!currentUser) return null

  const profile = currentUser.profile as any
  const companyName = company?.name || profile?.companyName || "My Company"
  const role = profile?.jobTitle || "Recruiter"

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Settings Overview"
        description="Manage your recruiter profile and organization environment."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Recruiter Summary Card */}
        <Card className="col-span-1 border-border/60 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-border/40">
            <CardTitle className="text-lg flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-primary" />
              Recruiter Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center font-bold text-xl text-primary uppercase">
                {currentUser.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-bold text-lg">{currentUser.name}</h3>
                <p className="text-sm text-muted-foreground">{currentUser.email}</p>
                <div className="flex items-center gap-1 mt-1 text-xs font-medium text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-md w-fit">
                  <ShieldCheck className="w-3 h-3" />
                  {profile?.verificationStatus === 'verified' || profile?.verified ? 'Verified Account' : 'Unverified Account'}
                </div>
              </div>
            </div>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-border/40">
                <span className="text-muted-foreground">Role</span>
                <span className="font-medium">{role}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border/40">
                <span className="text-muted-foreground">Active Sessions</span>
                <span className="font-medium flex items-center gap-1">
                  1 Device <Link href="/recruiter/settings/security" className="text-primary hover:underline ml-1">Manage</Link>
                </span>
              </div>
            </div>
            <div className="mt-6">
              <Button asChild variant="outline" className="w-full">
                <Link href="/recruiter/settings/profile">
                  Edit Profile <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {isIndependent ? (
          /* Independent Recruiter organization state */
          <Card className="col-span-1 border-border/60 shadow-sm bg-white bg-gradient-to-br from-indigo-50/30 to-transparent">
            <CardHeader className="pb-3 border-b border-border/40">
              <CardTitle className="text-lg flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-600" />
                Recruiter Organization
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Current Status</div>
                <div className="text-base font-extrabold text-indigo-600">Independent Recruiter</div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                You are currently recruiting independently. Candidates will see your personal recruiter profile. Upgrade or request access if you start hiring for a company or agency.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3 pt-2">
                <Button asChild variant="default" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white border-none">
                  <Link href="/recruiter/settings/organization?action=create">
                    Create Org
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/recruiter/settings/organization?action=join">
                    Join Existing
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          /* Corporate Organization Card */
          <Card className="col-span-1 border-border/60 shadow-sm bg-white">
            <CardHeader className="pb-3 border-b border-border/40">
              <CardTitle className="text-lg flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                Organization & Workspace
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 rounded-xl bg-secondary border border-border/80 flex items-center justify-center font-bold text-xl uppercase shadow-sm">
                      {companyName.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{companyName}</h3>
                      <p className="text-sm text-muted-foreground">Active Workspace</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b border-border/40">
                      <span className="text-muted-foreground">Subscription Plan</span>
                      <span className="font-medium flex items-center gap-1 capitalize text-emerald-600">
                        <Sparkles className="w-3 h-3 text-emerald-500" /> {company?.subscription_plan || 'basic'}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-border/40">
                      <span className="text-muted-foreground">Team Size</span>
                      <span className="font-medium">{company?.team_size || '1-10'}</span>
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <Button asChild variant="default" className="w-full">
                      <Link href="/recruiter/organization">
                        Manage Org
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/recruiter/settings/organization/profile">
                        Org Settings
                      </Link>
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
