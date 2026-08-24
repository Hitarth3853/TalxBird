"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Building2, User, ArrowRight, CheckCircle2, Loader2, Search } from "lucide-react"
import { OrganizationSearch } from "./components/OrganizationSearch"
import { OrganizationPreview } from "./components/OrganizationPreview"

export default function RecruiterSetupPage() {
  const router = useRouter()
  const { currentUser, refreshUser } = useUser()
  const { activeOrgId, isIndependent } = useWorkspace()
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<"choose" | "processing" | "search_org" | "org_preview" | "pending_approval">("choose")
  const [selectedOrg, setSelectedOrg] = useState<any>(null)

  useEffect(() => {
    // If they already have a full enterprise company context, take them to their workspace
    if (activeOrgId && !isIndependent) {
      router.push("/recruiter/settings/organization/profile")
    }
    
    // Check if they have a pending request
    const checkPending = async () => {
      try {
        // This is a naive check. A better approach would be checking context or specific API endpoint.
        const res = await apiClient.get('/users/me')
        // We can inspect memberships here if available, or just rely on them continuing.
        // Assuming we rely on them staying on pending if they just requested.
      } catch(e) {}
    }
    
    if (step === "choose") checkPending()
  }, [currentUser, router, step])

  if (!currentUser) return null

  const handleIndependentPath = async () => {
    setLoading(true)
    setStep("processing")
    
    try {
      // The backend already auto-provisioned the independent workspace upon registration.
      // We just need to refresh their context to ensure all permissions are loaded and route them to their profile.
      await refreshUser()
      
      // Redirect to profile setup
      router.push("/recruiter/settings/organization/profile")
    } catch (error) {
      console.error("Failed to proceed with independent organization:", error)
      setStep("choose")
      setLoading(false)
    }
  }

  const handleCompanyPath = () => {
    router.push("/recruiter/settings/organization/profile?action=create")
  }
  
  const handleJoinCompanyPath = () => {
    setStep("search_org")
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="max-w-5xl w-full space-y-8">
        
        {step === "choose" && (
          <>
            <div className="text-center space-y-4 mb-8">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto text-primary">
                <Building2 className="w-8 h-8" />
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-foreground">Welcome to TalxBird</h1>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Join an existing organization, set up a new one, or continue as an independent recruiter.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {/* Join Existing Path */}
              <Card 
                className="border-border/60 hover:border-blue-500/50 hover:shadow-md transition-all cursor-pointer group bg-white"
                onClick={handleJoinCompanyPath}
              >
                <CardContent className="p-8 space-y-6 flex flex-col h-full">
                  <div className="w-12 h-12 bg-blue-500/10 text-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Search className="w-6 h-6" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h3 className="text-xl font-bold text-foreground">Join Organization</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      My company is already on TalxBird and I want to join their workspace.
                    </p>
                    <ul className="text-sm text-muted-foreground space-y-2 pt-4">
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Search verified companies</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Request access to join</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Share jobs & talent pools</li>
                    </ul>
                  </div>
                  <Button className="w-full gap-2 group-hover:bg-blue-600 group-hover:text-white transition-colors mt-auto" variant="outline" onClick={(e) => { e.stopPropagation(); handleJoinCompanyPath(); }}>
                    Search Companies <ArrowRight className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>

              {/* Organization / Agency Path */}
              <Card 
                className="border-border/60 hover:border-emerald-500/50 hover:shadow-md transition-all cursor-pointer group bg-white"
                onClick={handleCompanyPath}
              >
                <CardContent className="p-8 space-y-6 flex flex-col h-full">
                  <div className="w-12 h-12 bg-emerald-500/10 text-emerald-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h3 className="text-xl font-bold text-foreground">Create Organization</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      I am registering my company or agency on TalxBird for the first time.
                    </p>
                    <ul className="text-sm text-muted-foreground space-y-2 pt-4">
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Build Employer Brand</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Invite your team</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Access enterprise tools</li>
                    </ul>
                  </div>
                  <Button className="w-full gap-2 hover:bg-emerald-700 bg-emerald-600 text-white border-none mt-auto" onClick={(e) => { e.stopPropagation(); handleCompanyPath(); }}>
                    Create New <ArrowRight className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
              
              {/* Independent Recruiter Path */}
              <Card 
                className="border-border/60 hover:border-violet-500/50 hover:shadow-md transition-all cursor-pointer group bg-white"
                onClick={handleIndependentPath}
              >
                <CardContent className="p-8 space-y-6 flex flex-col h-full">
                  <div className="w-12 h-12 bg-violet-500/10 text-violet-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <User className="w-6 h-6" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h3 className="text-xl font-bold text-foreground">Independent</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      I am a freelance recruiter, headhunter, or independent consultant.
                    </p>
                    <ul className="text-sm text-muted-foreground space-y-2 pt-4">
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Personal branding</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Lightweight workspace</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Upgrade anytime</li>
                    </ul>
                  </div>
                  <Button className="w-full gap-2 group-hover:bg-violet-600 group-hover:text-white transition-colors mt-auto" variant="outline">
                    Go Independent <ArrowRight className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {step === "search_org" && (
          <div className="space-y-6">
            <div className="text-center space-y-2 mb-8">
              <h2 className="text-3xl font-bold">Find Your Organization</h2>
              <p className="text-muted-foreground">Search to request access to an existing workspace.</p>
            </div>
            <OrganizationSearch onSelectOrganization={(org) => {
              setSelectedOrg(org)
              setStep("org_preview")
            }} />
            <div className="text-center mt-6">
              <Button variant="ghost" onClick={() => setStep("choose")}>
                Cancel and go back
              </Button>
            </div>
          </div>
        )}

        {step === "org_preview" && selectedOrg && (
          <OrganizationPreview 
            organization={selectedOrg} 
            onBack={() => setStep("search_org")}
            onRequestSuccess={() => setStep("pending_approval")}
          />
        )}
        
        {step === "pending_approval" && (
          <Card className="border-border shadow-lg max-w-lg mx-auto">
            <CardContent className="p-12 flex flex-col items-center justify-center space-y-6 text-center">
              <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mb-2 border-4 border-amber-50">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Request Submitted!</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Your request to join <strong>{selectedOrg?.name}</strong> has been sent to the organization owners for review.
                </p>
              </div>
              <div className="bg-slate-50 p-4 rounded-lg text-sm text-slate-600 border w-full">
                You will be notified via email once they approve your access.
              </div>
              <Button variant="outline" className="mt-4" onClick={() => router.push("/")}>
                Return to Home
              </Button>
            </CardContent>
          </Card>
        )}

        {step === "processing" && (
          <Card className="border-border shadow-lg max-w-md mx-auto">
            <CardContent className="p-12 flex flex-col items-center justify-center space-y-4 text-center">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <h3 className="text-xl font-bold">Setting up your workspace</h3>
              <p className="text-muted-foreground">Provisioning your independent recruiter profile...</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
