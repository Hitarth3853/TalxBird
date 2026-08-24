"use client"

import React, { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  Building2, 
  MapPin, 
  Globe, 
  Mail, 
  Phone, 
  Users, 
  ArrowLeft,
  Briefcase,
  Award,
  Heart,
  TrendingUp,
  Cpu,
  Target,
  Settings,
  ArrowRight,
  Check,
  Linkedin as LinkedinIcon,
  FileText,
  Edit3,
  User
} from "lucide-react"
import { apiClient } from "@/lib/api-client"

export default function RecruiterProfilePage() {
  const { currentUser } = useUser()
  const { activeOrgId, isIndependent } = useWorkspace()
  const [company, setCompany] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (activeOrgId) {
      loadCompany()
    } else {
      setLoading(false)
    }
  }, [currentUser, activeOrgId])

  const loadCompany = async () => {
    try {
      const data = await apiClient.get(`/companies/${activeOrgId}`)
      setCompany(data)
    } catch (err: any) {
      if (err?.message !== "Failed to fetch") {
        console.error("Failed to load company", err)
      }
    } finally {
      setLoading(false)
    }
  }

  if (!currentUser || currentUser.role !== "recruiter") {
    return (
      <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-muted-foreground animate-pulse">Loading Profile...</p>
      </div>
    )
  }

  const profile = currentUser.profile as any

  const techTags = company?.tech_stack
    ? company.tech_stack.split(',').map((t: string) => t.trim()).filter((t: string) => t !== "")
    : []

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20 relative">
      {/* Top Header Actions */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl py-3 flex items-center justify-between">
          <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground font-semibold gap-1.5 -ml-3">
            <Link href="/recruiter">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
          </Button>
          
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" size="sm" className="font-bold gap-2">
              <Link href="/recruiter/settings/profile">
                <Edit3 className="w-4 h-4" />
                Edit My Profile
              </Link>
            </Button>
            {company && !isIndependent && (
              <Button asChild size="sm" className="font-bold gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                <Link href="/recruiter/settings/organization/profile">
                  <Building2 className="w-4 h-4" />
                  Edit Company Profile
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl mt-6 space-y-6">
        
        {/* Recruiter Personal Profile Card */}
        <Card className="overflow-hidden border-border/80 shadow-sm rounded-2xl bg-white">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              {/* Avatar */}
              <div className="w-20 h-20 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center font-bold text-3xl text-primary uppercase overflow-hidden flex-shrink-0">
                {profile?.avatar ? (
                  <img src={profile.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                ) : (
                  currentUser.name?.charAt(0) || "R"
                )}
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <h1 className="text-2xl font-black text-foreground">{currentUser.name}</h1>
                  <p className="text-muted-foreground font-medium">{profile?.jobTitle || "Recruiter"}</p>
                  {company && (
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" />
                      {company.name}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold uppercase bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                    <Check className="w-3.5 h-3.5 mr-1" /> Active Recruiter
                  </span>
                </div>

                {profile?.bio && (
                  <p className="text-sm text-muted-foreground leading-relaxed">{profile.bio}</p>
                )}

                {/* Contact info */}
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-blue-500" />
                    {currentUser.email}
                  </span>
                  {profile?.phone && (
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-purple-500" />
                      {profile.phone}
                    </span>
                  )}
                  {profile?.linkedIn && (
                    <a href={profile.linkedIn} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-blue-600 transition-colors">
                      <LinkedinIcon className="w-4 h-4 text-blue-600" />
                      LinkedIn Profile
                    </a>
                  )}
                </div>
              </div>

              {/* Edit profile shortcut */}
              <div className="flex flex-col gap-2 min-w-[180px]">
                <div className="bg-secondary/40 rounded-xl p-4 border border-border/40 space-y-2">
                  <p className="text-xs font-bold text-foreground uppercase tracking-wide">Edit Your Profile</p>
                  <p className="text-xs text-muted-foreground">Update personal info in Settings.</p>
                  <Button asChild variant="outline" size="sm" className="w-full gap-1.5 text-xs">
                    <Link href="/recruiter/settings/profile">
                      <Settings className="w-3.5 h-3.5" />
                      Settings → Profile
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Company Profile Section */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : isIndependent ? (
          /* Independent Recruiter State */
          <Card className="border-border/80 shadow-sm rounded-2xl bg-white bg-gradient-to-br from-blue-50/50 to-transparent">
            <CardContent className="p-8 space-y-6">
              <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
                <div className="space-y-4 max-w-2xl">
                  <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground">Independent Recruiter Workspace</h2>
                    <p className="text-muted-foreground mt-2 leading-relaxed text-sm">
                      You are currently recruiting under your personal professional brand. Candidates will see your personal profile when applying to your jobs. 
                    </p>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-border shadow-sm min-w-[250px] space-y-3">
                  <h3 className="text-sm font-bold text-foreground">Launch an Agency?</h3>
                  <p className="text-xs text-muted-foreground">If you start hiring for a company or launch an agency, you can upgrade your workspace to a full Employer Brand.</p>
                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link href="/recruiter/settings/organization">
                      Upgrade Workspace
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : company ? (
          <>
            {/* Company Hero */}
            <Card className="overflow-hidden border-border/80 shadow-sm rounded-2xl bg-white">
              <div className="relative group">
                <div 
                  className="h-40 md:h-52 w-full bg-cover bg-center bg-gradient-to-r from-emerald-600 to-teal-800"
                  style={company.banner ? { backgroundImage: `url(${company.banner})` } : {}}
                />
              </div>
              
              <CardContent className="p-6 sm:p-8 relative">
                {/* Logo */}
                <div className="absolute -top-12 left-6 sm:left-8 w-24 h-24 rounded-2xl bg-white border-4 border-white shadow-lg flex items-center justify-center overflow-hidden">
                  {company.logo ? (
                    <img src={company.logo} alt="Company Logo" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-emerald-500 flex items-center justify-center text-4xl font-black text-white">
                      {company.name?.charAt(0)?.toUpperCase() || "C"}
                    </div>
                  )}
                </div>

                <div className="mt-14 flex flex-col md:flex-row gap-6 md:items-start justify-between">
                  <div className="space-y-3 flex-1">
                    <div>
                      <h2 className="text-2xl font-black text-foreground">{company.name || "Unnamed Company"}</h2>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground font-medium">
                        <span className="flex items-center gap-1"><Building2 className="w-4 h-4" /> {company.industry || "Industry not set"}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {company.team_size || "Size not set"}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {company.location || "Location not set"}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold uppercase bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                        <Check className="w-3.5 h-3.5 mr-1" /> Verified Employer
                      </span>
                      {company.established_year && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold uppercase bg-secondary text-secondary-foreground border border-border">
                          Est. {company.established_year}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Contact sidebar */}
                  <div className="space-y-2 bg-secondary/30 p-4 rounded-xl border border-border/50 min-w-[200px]">
                    <h3 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3">Contact Information</h3>
                    {company.website && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Globe className="w-4 h-4 text-emerald-600" />
                        <a href={company.website} target="_blank" rel="noopener noreferrer" className="hover:underline font-semibold text-emerald-700 truncate">
                          {company.website.replace(/^https?:\/\//, "")}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* About */}
                <Card className="border-border/80 shadow-sm rounded-2xl bg-white">
                  <CardHeader className="pb-3 border-b border-border/40">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      <FileText className="w-5 h-5 text-primary" />
                      About the Company
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: company.description || '<span class="italic opacity-70">No description provided yet.</span>' }} />
                  </CardContent>
                </Card>

                {/* Mission & Vision */}
                {(company.mission || company.vision) && (
                  <div className="grid sm:grid-cols-2 gap-6">
                    {company.mission && (
                      <Card className="border-border/80 shadow-sm rounded-2xl bg-white">
                        <CardHeader className="pb-3 border-b border-border/40">
                          <CardTitle className="text-base font-bold flex items-center gap-2">
                            <Target className="w-5 h-5 text-emerald-600" />
                            Mission
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                          <div className="prose prose-sm max-w-none text-muted-foreground" dangerouslySetInnerHTML={{ __html: company.mission }} />
                        </CardContent>
                      </Card>
                    )}
                    {company.vision && (
                      <Card className="border-border/80 shadow-sm rounded-2xl bg-white">
                        <CardHeader className="pb-3 border-b border-border/40">
                          <CardTitle className="text-base font-bold flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-blue-500" />
                            Vision
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                          <div className="prose prose-sm max-w-none text-muted-foreground" dangerouslySetInnerHTML={{ __html: company.vision }} />
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}

                {/* Culture */}
                {company.culture && (
                  <Card className="border-border/80 shadow-sm rounded-2xl bg-white">
                    <CardHeader className="pb-3 border-b border-border/40">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <Heart className="w-5 h-5 text-rose-500" />
                        Culture & Values
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: company.culture }} />
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Tech Stack */}
                {techTags.length > 0 && (
                  <Card className="border-border/80 shadow-sm rounded-2xl bg-white">
                    <CardHeader className="pb-3 border-b border-border/40">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-indigo-500" />
                        Tech Stack
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-5">
                      <div className="flex flex-wrap gap-2">
                        {techTags.map((tech: string, i: number) => (
                          <span key={i} className="px-3 py-1 bg-secondary text-secondary-foreground text-xs font-semibold rounded-lg border border-border/60">
                            {tech}
                          </span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Benefits */}
                {company.benefits && (
                  <Card className="border-border/80 shadow-sm rounded-2xl bg-white">
                    <CardHeader className="pb-3 border-b border-border/40">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-500" />
                        Benefits & Perks
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-5">
                      <div className="prose prose-sm max-w-none text-muted-foreground" dangerouslySetInnerHTML={{ __html: company.benefits }} />
                    </CardContent>
                  </Card>
                )}

                {/* Quick Edit CTA */}
                <Card className="border-emerald-500/20 bg-emerald-50/50 shadow-sm rounded-2xl">
                  <CardContent className="p-5 space-y-3">
                    <p className="text-xs font-bold text-emerald-800 uppercase tracking-wide">Update Company Info</p>
                    <p className="text-xs text-emerald-700/80">All edits are done from Organization Profile Settings.</p>
                    <Button asChild size="sm" className="w-full gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white">
                      <Link href="/recruiter/settings/organization/profile">
                        <Settings className="w-3.5 h-3.5" />
                        Organization Settings
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        ) : (
          /* Organization Profile Unavailable (error state) */
          <Card className="border-border/80 shadow-sm rounded-2xl bg-white">
            <CardContent className="p-8 text-center space-y-4">
              <Building2 className="w-12 h-12 text-muted-foreground/40 mx-auto" />
              <h2 className="text-lg font-bold">Organization Profile Unavailable</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Your organization profile could not be loaded. Please try again later.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
