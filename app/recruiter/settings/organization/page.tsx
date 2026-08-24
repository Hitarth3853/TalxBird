"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useWorkspace } from "@/lib/workspace-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Building2, Search, ArrowRight, User } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { OrganizationSearch } from "@/app/recruiter/setup/components/OrganizationSearch"
import { OrganizationPreview } from "@/app/recruiter/setup/components/OrganizationPreview"

export default function OrganizationSettingsUpgradePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isIndependent, isOrgLoaded } = useWorkspace()
  const [step, setStep] = useState<"choose" | "search_org" | "org_preview">("choose")
  const [selectedOrg, setSelectedOrg] = useState<any>(null)

  useEffect(() => {
    // If they somehow land here but are already in a full enterprise organization, redirect them to the proper profile page
    if (isOrgLoaded && !isIndependent) {
      router.replace("/recruiter/settings/organization/profile")
      return
    }

    const action = searchParams.get("action")
    if (action === "join") {
      setStep("search_org")
    } else if (action === "create") {
      router.replace("/recruiter/settings/organization/profile?action=create")
    }
  }, [isOrgLoaded, isIndependent, router, searchParams])

  if (!isOrgLoaded || !isIndependent) return null

  if (step === "search_org") {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Join Existing Organization</h2>
          <p className="text-muted-foreground mt-2">
            Search for your company to request access to their workspace.
          </p>
        </div>
        <Card>
          <CardContent className="p-6 space-y-4">
            <OrganizationSearch 
              onSelectOrganization={(org) => {
                setSelectedOrg(org)
                setStep("org_preview")
              }}
            />
            <div className="flex justify-end pt-2">
              <Button variant="ghost" onClick={() => setStep("choose")}>
                Cancel and go back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (step === "org_preview" && selectedOrg) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Request Access</h2>
          <p className="text-muted-foreground mt-2">
            Review the organization details and submit your request.
          </p>
        </div>
        <OrganizationPreview 
          organization={selectedOrg}
          onBack={() => setStep("search_org")}
          onRequestSuccess={() => {
            // After requesting, take them back to dashboard to wait
            router.push("/recruiter")
          }}
        />
      </div>
    )
  }

  // Default step: "choose"
  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Organization Workspace</h2>
        <p className="text-muted-foreground mt-2">
          You are currently operating as an <span className="font-semibold text-foreground">Independent Recruiter</span>. Upgrade your workspace to collaborate with your team, manage branches, and unlock enterprise features.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 pt-4">
        <Card className="border-border hover:border-emerald-500/50 hover:shadow-md transition-all cursor-pointer group bg-white" onClick={() => router.push("/recruiter/settings/organization/profile?action=create")}>
          <CardContent className="p-8 space-y-6 flex flex-col h-full">
            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Building2 className="w-6 h-6" />
            </div>
            <div className="flex-1 space-y-2">
              <h3 className="text-xl font-bold text-foreground">Create Organization</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Register your company or agency on TalxBird to build your employer brand and invite your team.
              </p>
            </div>
            <Button className="w-full gap-2 group-hover:bg-emerald-600 group-hover:text-white transition-colors mt-auto" variant="outline">
              Create New <ArrowRight className="w-4 h-4" />
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border hover:border-blue-500/50 hover:shadow-md transition-all cursor-pointer group bg-white" onClick={() => setStep("search_org")}>
          <CardContent className="p-8 space-y-6 flex flex-col h-full">
            <div className="w-12 h-12 bg-blue-500/10 text-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Search className="w-6 h-6" />
            </div>
            <div className="flex-1 space-y-2">
              <h3 className="text-xl font-bold text-foreground">Join Organization</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                My company is already on TalxBird and I want to request access to join their workspace.
              </p>
            </div>
            <Button className="w-full gap-2 group-hover:bg-blue-600 group-hover:text-white transition-colors mt-auto" variant="outline">
              Search Companies <ArrowRight className="w-4 h-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
