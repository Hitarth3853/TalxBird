"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { useOrganization } from "@/hooks/use-organization"
import { apiClient } from "@/lib/api-client"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PageHeader } from "@/components/ui/page-header"
import { PageLoader } from "@/components/ui/loading-states"
import { PageErrorState } from "@/components/ui/error-states"
import { SearchEmptyState } from "@/components/ui/empty-states"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { 
  Building2, 
  Users, 
  Eye, 
  UserCheck, 
  Briefcase, 
  FolderGit2, 
  Search, 
  Mail, 
  Copy, 
  Check, 
  Calendar, 
  TrendingUp, 
  Download,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Loader2,
  AlertTriangle
} from "lucide-react"
import { Progress } from "@/components/ui/progress"


interface TalentPoolMember {
  candidate_id: string
  name: string
  email: string
  skills: string[]
  interest_notes: string
  joined_at: string
}

interface AnalyticsData {
  profile_views: number
  followers_count: number
  talent_pool_count: number
  job_applications_count: number
  project_interest_count: number
  monthly_metrics: Array<{ month: string; views: number; followers: number }>
}

export default function RecruiterAnalyticsPage() {
  const router = useRouter()
  const { currentUser } = useUser()
  const { activeOrgId, loading: orgLoading } = useOrganization()

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [talentPool, setTalentPool] = useState<TalentPoolMember[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState("")

  // Search/Filter states for Talent Pool
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSkill, setSelectedSkill] = useState("all")
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (!currentUser) {
      router.push("/login")
      return
    }
    if (currentUser.role === "admin") {
      router.push("/admin")
      return
    }
    if (currentUser.role !== "recruiter") {
      router.push("/applicant")
      return
    }

    if (!activeOrgId && !orgLoading) {
      setErrorMsg("Please select an organization to view workspace analytics.")
      setIsLoading(false)
      return
    }
    
    if (orgLoading) return;

    const fetchData = async () => {
      setIsLoading(true)
      setErrorMsg("")
      try {
        const [anaData, poolData] = await Promise.all([
          apiClient.get(`/companies/${activeOrgId}/analytics`),
          apiClient.get(`/companies/${activeOrgId}/talent-pool`)
        ])
        setAnalytics(anaData)
        setTalentPool(poolData)
      } catch (err) {
        setErrorMsg("Network error occurred loading analytics data.")
      } finally {
        setIsLoading(false)
      }
    }

    if (activeOrgId) {
      fetchData()
    }
  }, [currentUser, activeOrgId, orgLoading, router])

  const handleCopyEmail = (email: string, id: string) => {
    navigator.clipboard.writeText(email)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // Get all unique skills from talent pool members for filtering
  const allSkills = Array.from(
    new Set(talentPool.flatMap(member => member.skills || []))
  ).sort()

  // Filtered talent pool list
  const filteredTalentPool = talentPool.filter(member => {
    const matchesSearch = 
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (member.interest_notes || "").toLowerCase().includes(searchQuery.toLowerCase())
    
    const matchesSkill = selectedSkill === "all" || member.skills.includes(selectedSkill)
    
    return matchesSearch && matchesSkill
  })

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardHeader type="recruiter" />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <PageHeader 
          title="Sourcing Workspace & Talent Analytics" 
          description="Evaluate profile outreach, subscriber metrics, and discover candidate pools interested in your organization."
        >
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => router.push("/recruiter/profile")}
              className="bg-card border-border hover:bg-muted text-foreground"
            >
              Configure Company Profile
            </Button>
            <Button
              onClick={() => router.push("/recruiter/project-contributions")}
              className="bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5"
            >
              <FolderGit2 className="w-4 h-4" />
              Manage Gig Projects
            </Button>
          </div>
        </PageHeader>

        {errorMsg ? (
          <PageErrorState 
            title="Analytics Error"
            description={errorMsg} 
            onRetry={!activeOrgId ? () => router.push("/recruiter/profile") : undefined}
          />
        ) : isLoading ? (
          <PageLoader text="Aggregating real-time follower data and application pipelines..." />
        ) : (
          <div className="space-y-8">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <Card className="bg-card/50 border-border shadow-sm backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Profile Views</span>
                    <Eye className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="text-2xl font-bold">{analytics?.profile_views}</div>
                  <p className="text-[10px] text-success mt-1 flex items-center gap-0.5">
                    <TrendingUp className="w-3 h-3" />
                    +12% vs last month
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-card/50 border-border shadow-sm backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Followers</span>
                    <Users className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div className="text-2xl font-bold">{analytics?.followers_count}</div>
                  <p className="text-[10px] text-success mt-1 flex items-center gap-0.5">
                    <TrendingUp className="w-3 h-3" />
                    +8% organic growth
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-card/50 border-border shadow-sm backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Talent Pool</span>
                    <UserCheck className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="text-2xl font-bold">{analytics?.talent_pool_count}</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Opt-in candidates</p>
                </CardContent>
              </Card>

              <Card className="bg-card/50 border-border shadow-sm backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Job Applications</span>
                    <Briefcase className="w-4 h-4 text-purple-500" />
                  </div>
                  <div className="text-2xl font-bold">{analytics?.job_applications_count}</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Direct postings submissions</p>
                </CardContent>
              </Card>

              <Card className="bg-card/50 border-border shadow-sm backdrop-blur-sm col-span-2 lg:col-span-1">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Project Pitches</span>
                    <FolderGit2 className="w-4 h-4 text-pink-500" />
                  </div>
                  <div className="text-2xl font-bold">{analytics?.project_interest_count}</div>
                  <p className="text-[10px] text-muted-foreground mt-1">Gigs expressions of interest</p>
                </CardContent>
              </Card>
            </div>

            {/* Middle Section - Analytics Charts / Insights & Preferences */}
            <div className="grid md:grid-cols-3 gap-8">
              {/* Views growth trend */}
              <Card className="bg-card border-border shadow-md md:col-span-2">
                <CardHeader>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Outreach Traffic Trend
                  </CardTitle>
                  <CardDescription>Monthly profile views and organic subscriber gains.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 pt-2">
                    {analytics?.monthly_metrics.map((metric, i) => (
                      <div key={i} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-semibold text-foreground">{metric.month}</span>
                          <span className="text-muted-foreground">{metric.views} views • {metric.followers} new followers</span>
                        </div>
                        <div className="relative w-full h-2 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, (metric.views / Math.max(1, analytics.profile_views)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Follower Preferences Breakdown */}
              <Card className="bg-card border-border shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-500" />
                    Subscriber Preferences
                  </CardTitle>
                  <CardDescription>Event categories your followers are subscribed to.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center text-xs mb-1">
                        <span className="text-muted-foreground">New Job Openings</span>
                        <span className="font-semibold">85%</span>
                      </div>
                      <Progress value={85} className="h-1.5 bg-muted" />
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-xs mb-1">
                        <span className="text-muted-foreground">Gig Projects / Hackathons</span>
                        <span className="font-semibold">70%</span>
                      </div>
                      <Progress value={70} className="h-1.5 bg-muted" />
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-xs mb-1">
                        <span className="text-muted-foreground">Internships & Co-ops</span>
                        <span className="font-semibold">60%</span>
                      </div>
                      <Progress value={60} className="h-1.5 bg-muted" />
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-xs mb-1">
                        <span className="text-muted-foreground">Company Updates & Tech Blogs</span>
                        <span className="font-semibold">45%</span>
                      </div>
                      <Progress value={45} className="h-1.5 bg-muted" />
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs">
                    Posting a new Job or Public Project automatically broadcasts to matching active company followers.
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Talent Pool Directory Workspace */}
            <Card className="bg-card border-border shadow-md">
              <CardHeader className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-emerald-500" />
                    Opt-In Talent Pool
                  </CardTitle>
                  <CardDescription>Browse candidates who voluntarily registered interest to work with your organization.</CardDescription>
                </div>
                
                {/* Filters */}
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                  <div className="relative flex-1 md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search name, skills, bio..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 bg-background border-border text-foreground h-9 text-xs"
                    />
                  </div>
                  
                  <Select value={selectedSkill} onValueChange={setSelectedSkill}>
                    <SelectTrigger className="bg-background border-border text-xs h-9 w-44">
                      <SelectValue placeholder="All Skills" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      <SelectItem value="all">All Skills</SelectItem>
                      {allSkills.map(skill => (
                        <SelectItem key={skill} value={skill}>{skill}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {filteredTalentPool.length === 0 ? (
                  <SearchEmptyState 
                    title="No talent pool members match filters"
                    description="Try adjusting your search queries or skill parameters."
                    onClear={() => {
                      setSearchQuery("")
                      setSelectedSkill("all")
                    }}
                  />
                ) : (
                  <div className="overflow-x-auto border-t border-border">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-muted/30 border-b border-border text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                          <th className="px-6 py-3.5">Candidate</th>
                          <th className="px-6 py-3.5">Interest Notes</th>
                          <th className="px-6 py-3.5">Skills</th>
                          <th className="px-6 py-3.5">Joined Date</th>
                          <th className="px-6 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border text-xs">
                        {filteredTalentPool.map(member => (
                          <tr key={member.candidate_id} className="hover:bg-muted/10 transition-colors">
                            <td className="px-6 py-4">
                              <div className="font-bold text-foreground">{member.name}</div>
                              <div className="text-[11px] text-muted-foreground font-mono flex items-center gap-1.5 mt-0.5">
                                <Mail className="w-3.5 h-3.5" />
                                {member.email}
                              </div>
                            </td>
                            <td className="px-6 py-4 max-w-sm truncate text-muted-foreground">
                              {member.interest_notes || "No custom notes submitted."}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-wrap gap-1">
                                {member.skills.slice(0, 4).map(skill => (
                                  <span key={skill} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-primary/10 text-primary border border-primary/20">
                                    {skill}
                                  </span>
                                ))}
                                {member.skills.length > 4 && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-muted text-muted-foreground">
                                    +{member.skills.length - 4} more
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-muted-foreground font-mono text-[11px]">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(member.joined_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-1.5">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleCopyEmail(member.email, member.candidate_id)}
                                  className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                  title="Copy Email Address"
                                >
                                  {copiedId === member.candidate_id ? (
                                    <Check className="w-4 h-4 text-success" />
                                  ) : (
                                    <Copy className="w-4 h-4" />
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => router.push(`/recruiter/applicants?candidate_id=${member.candidate_id}`)}
                                  className="h-8 px-3 text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-foreground transition-all flex items-center gap-1"
                                >
                                  Evaluate
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  )
}
