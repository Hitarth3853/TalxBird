"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { useWorkspace } from "@/lib/workspace-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSearch } from "@/components/dashboard-search"
import { SavedProfilesFeed } from "@/components/saved-profiles-feed"
import { ShareJobModal } from "@/components/share-job-modal"
import { EmptyState, ActionEmptyState } from "@/components/ui/empty-states"
import { PageLoader } from "@/components/ui/loading-states"
import { StatusBadge } from "@/components/ui/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  Briefcase, 
  Users, 
  FileCheck, 
  Clock,
  CheckCircle2,
  ArrowRight,
  Building2,
  Plus,
  TrendingUp,
  Eye,
  FileText,
  Sparkles,
  Bot,
  MapPin,
  DollarSign,
  Sliders,
  Award,
  PhoneCall,
  BadgeCheck,
  UserCheck,
  Megaphone, 
  BarChart, 
  ExternalLink, 
  Play, 
  Pause, 
  XCircle,
  X,
  ChevronRight,
  Share2
} from "lucide-react"
import {
  buildPipelineCounts,
  getAvatarUrl,
  getEmploymentStatus,
  getHiringDate,
  normalizePipelineStatus,
  statusLabel,
} from "@/lib/hiring-pipeline"

export default function RecruiterDashboard() {
  const router = useRouter()
  const { currentUser, jobs, applications, users, isLoaded } = useUser()
  const { activeOrgId, isOrgLoaded } = useWorkspace()
  const [activeTab, setActiveTab] = useState<"jobs" | "applications" | "ads" | "saved">("jobs")
  const [showShareModal, setShowShareModal] = useState(false)
  const [selectedShareJob, setSelectedShareJob] = useState<any>(null)

  const [myAds, setMyAds] = useState<any[]>([])
  
  useEffect(() => {
    if (isLoaded && (!currentUser || currentUser.role !== "recruiter")) {
      router.push("/login")
    }
  }, [currentUser, isLoaded, router])

  useEffect(() => {
    if (currentUser?.role === "recruiter") {
      const fetchAds = async () => {
        try {
          const data = await apiClient.get(`/ads/recruiter/${currentUser.id}`)
          if (data) {
            setMyAds(data)
          }
        } catch (e) {}
      }
      fetchAds()
    }
  }, [currentUser])

  const toggleAdStatus = async (adId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === "active" ? "paused" : "active";
      await apiClient.put(`/ads/${adId}/status`, { status: newStatus })
      setMyAds(myAds.map(ad => ad.id === adId ? { ...ad, status: newStatus } : ad))
    } catch (e) {
      console.error(e)
    }
  }

  // Sponsored Ads State (Platform Ads)
  const [platformAds, setPlatformAds] = useState<any[]>([])
  const [currentAdIndex, setCurrentAdIndex] = useState(0)
  const [selectedAd, setSelectedAd] = useState<any | null>(null)
  
  // Live Dashboard Stats
  const [stats, setStats] = useState<any>({
    applied: 0, shortlisted: 0, interviewed: 0, selected: 0, hired: 0, rejected: 0,
    total_applications: 0, avg_hiring_time_days: 0, conversion_rate: 0
  })

  useEffect(() => {
    if (currentUser?.role === "recruiter") {
      apiClient.get('/applications/recruiter/stats').then(data => {
        if (data) setStats(data)
      }).catch(e => console.error(e))
    }
  }, [currentUser])

  useEffect(() => {
    const fetchPlatformAds = async () => {
      try {
        const data = await apiClient.get("/advertisements/serve?placement=recruiter_dashboard")
        if (data && data.advertisement) {
          setPlatformAds([data.advertisement])
          return
        }
        setPlatformAds([])
      } catch (err) {
        setPlatformAds([])
      }
    }
    fetchPlatformAds()
  }, [])

  useEffect(() => {
    if (platformAds.length <= 1) return
    const timer = setInterval(() => {
      setCurrentAdIndex(prev => (prev + 1) % platformAds.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [platformAds])

  if (!isLoaded || !currentUser || currentUser.role !== "recruiter") {
    return <PageLoader text="Loading dashboard..." />
  }

  const myJobs = jobs.filter(j => j.recruiterId === currentUser.id)
  const myJobIds = myJobs.map(j => j.id)
  const myApplications = applications.filter(a => myJobIds.includes(a.jobId))
  
  const activeJobs = myJobs.filter(j => j.status === "active").length
  
  // Live Aggregated KPIs from backend API
  const totalApplicants = stats.total_applications || 0
  const appliedCount = stats.applied || 0
  const shortlisted = stats.shortlisted || 0
  const interviewed = stats.interviewed || 0
  const selected = stats.selected || 0
  const hiredCount = stats.hired || 0
  const hiresThisMonth = stats.hired || 0
  const hiresThisYear = stats.hired || 0
  const averageHiringTimeDays = stats.avg_hiring_time_days || 0
  const hiringConversionRate = stats.conversion_rate || 0
  
  const hiredCandidates = myApplications
    .filter(a => normalizePipelineStatus(a.status) === "hired")
    .sort((a, b) => new Date((b.hiredAt || b.appliedAt)).getTime() - new Date((a.hiredAt || a.appliedAt)).getTime())
  const recentHires = hiredCandidates.slice(0, 4)
  
  // Pipeline counts for UI visualization (still using local state for immediate list responsiveness)
  const { counts: pipelineCounts } = buildPipelineCounts(myApplications)

  const hasProfile = currentUser.profile && Object.keys(currentUser.profile).length > 0

  const getApplicantName = (applicantId: string) => {
    const applicant = users.find(u => u.id === applicantId)
    return applicant?.name || "Unknown"
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <DashboardHeader type="recruiter" />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT COLUMN: Main Content Feed (2/3 width) */}
          <div className="lg:col-span-2 space-y-6">
            

            <DashboardSearch type="recruiter" />

            {/* Complete Setup Alert */}
            {!activeOrgId && isOrgLoaded && (
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">Set up your workspace</h3>
                      <p className="text-sm text-muted-foreground">
                        Create an organization or independent recruiter profile to start hiring.
                      </p>
                    </div>
                  </div>
                  <Link href="/recruiter/setup">
                    <Button className="whitespace-nowrap">Complete Setup</Button>
                  </Link>
                </CardContent>
              </Card>
            )}

            {/* Job Board Feed */}
            <div className="space-y-6">
              {/* Header with Navigation Tabs */}
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-foreground">Talent Sourcing Feed</h3>
                
                <div className="border-b border-border pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-6 overflow-x-auto">
                    <button
                      onClick={() => setActiveTab("jobs")}
                      className={`pb-2.5 text-sm font-semibold transition-all duration-200 whitespace-nowrap border-b-2 -mb-[10px] ${
                        activeTab === "jobs"
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Your Job Postings
                    </button>
                    <button
                      onClick={() => setActiveTab("applications")}
                      className={`pb-2.5 text-sm font-semibold transition-all duration-200 whitespace-nowrap border-b-2 -mb-[10px] ${
                        activeTab === "applications"
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Recent Applications
                    </button>
                    <button
                      onClick={() => setActiveTab("ads")}
                      className={`pb-2.5 text-sm font-semibold transition-all duration-200 whitespace-nowrap border-b-2 -mb-[10px] ${
                        activeTab === "ads"
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Ad Campaigns
                    </button>
                    <button
                      onClick={() => setActiveTab("saved")}
                      className={`pb-2.5 text-sm font-semibold transition-all duration-200 whitespace-nowrap border-b-2 -mb-[10px] ${
                        activeTab === "saved"
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Saved Profiles
                    </button>
                  </div>
                  <div className="text-xs text-muted-foreground font-semibold whitespace-nowrap pb-1">
                    {activeTab === "jobs" 
                      ? `Showing ${myJobs.length} active postings` 
                      : activeTab === "applications"
                      ? `Showing ${myApplications.length} total applications`
                      : activeTab === "saved"
                      ? `Viewing your Talent CRM`
                      : `Showing ${myAds.length} campaigns`}
                  </div>
                </div>
              </div>

              {/* Feed Content: Clean Divider List Style (No separate outer boxes!) */}
              <div className="divide-y divide-border">
                {activeTab === "saved" ? (
                  <SavedProfilesFeed />
                ) : activeTab === "jobs" ? (
                  myJobs.length === 0 ? (
                    <ActionEmptyState 
                      title="No jobs posted yet" 
                      description="Post a job using the AI Resume Selector to start matching with candidate resumes."
                      actionLabel="Post a Job"
                      onAction={() => router.push("/recruiter/post-job")}
                    />
                  ) : (
                    myJobs.map((job) => {
                      const jobApplicants = applications.filter(a => a.jobId === job.id).length
                      return (
                        <div
                          key={job.id}
                          className="group py-5 hover:bg-secondary/30 transition-colors duration-200 cursor-pointer relative rounded-xl px-2"
                          onClick={() => router.push(`/jobs/${job.id}`)}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1 flex-1">
                              <h4 className="font-bold text-lg md:text-xl text-foreground group-hover:text-primary transition-colors flex items-center gap-2 flex-wrap">
                                {job.title}
                              </h4>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground font-medium">
                                <span className="flex items-center gap-1.5">
                                  <MapPin className="w-4 h-4 text-muted-foreground/75" />
                                  {job.location}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1.5">
                                  <DollarSign className="w-4 h-4 text-muted-foreground/75" />
                                  {job.salary}
                                </span>
                                <span>•</span>
                                <span className="text-xs font-semibold bg-gray-100 text-gray-800 px-2 py-0.5 rounded-md">
                                  {jobApplicants} applicant{jobApplicants !== 1 ? "s" : ""}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <StatusBadge status={job.status === "active" ? "success" : "default"}>
                                {job.status}
                              </StatusBadge>
                              {job.status === "active" && (
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  className="h-7 text-[10px] px-2 gap-1 rounded-md"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedShareJob(job)
                                    setShowShareModal(true)
                                  }}
                                >
                                  <Share2 className="w-3 h-3" /> Share
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )
                ) : activeTab === "applications" ? (
                  myApplications.length === 0 ? (
                    <EmptyState 
                      icon={<Users className="w-8 h-8" />}
                      title="No applications yet" 
                      description="Your posted jobs will show candidate applications here once they apply."
                    />
                  ) : (
                    myApplications.map((app) => {
                      const job = jobs.find(j => j.id === app.jobId)
                      return (
                        <div
                          key={app.id}
                          className="group py-5 hover:bg-secondary/30 transition-colors duration-200 cursor-pointer relative rounded-xl px-2"
                          onClick={() => router.push(`/recruiter/applicants?applicationId=${app.id}`)}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1 flex-1">
                              <h4 className="font-bold text-lg md:text-xl text-foreground group-hover:text-primary transition-colors flex items-center gap-2 flex-wrap">
                                {getApplicantName(app.applicantId)}
                              </h4>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground font-medium">
                                <span className="flex items-center gap-1.5">
                                  <Briefcase className="w-4 h-4 text-muted-foreground/75" />
                                  {job?.title || "Unknown Position"}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-muted-foreground/75" />
                                  Applied {new Date(app.appliedAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                            <StatusBadge status={
                              normalizePipelineStatus(app.status) === "hired" || normalizePipelineStatus(app.status) === "selected" || normalizePipelineStatus(app.status) === "shortlisted" ? "success" :
                              normalizePipelineStatus(app.status) === "interviewed" ? "info" :
                              normalizePipelineStatus(app.status) === "applied" ? "warning" : "error"
                            }>
                              {statusLabel(normalizePipelineStatus(app.status))}
                            </StatusBadge>
                          </div>
                        </div>
                      )
                    })
                  )
                ) : activeTab === "ads" ? (
                  myAds.length === 0 ? (
                    <ActionEmptyState
                      title="No ad campaigns"
                      description="Create sponsored campaigns to attract more candidates to your company profile and jobs."
                      actionLabel="Create Campaign"
                      onAction={() => router.push("/recruiter/ads/create")}
                    />
                  ) : (
                    <div className="space-y-4 pt-4">
                      <div className="flex justify-end px-2">
                        <Button onClick={() => router.push("/recruiter/ads/create")} size="sm" className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white border-none">
                          <Plus className="w-4 h-4" /> New Campaign
                        </Button>
                      </div>
                      {myAds.map((ad) => (
                        <div
                          key={ad.id}
                          className="group py-5 px-4 bg-secondary/10 border border-border hover:bg-secondary/30 transition-colors duration-200 relative rounded-xl"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2 flex-1">
                              <div className="flex items-center gap-3">
                                <h4 className="font-bold text-lg text-foreground">{ad.title}</h4>
                                <StatusBadge status={ad.status === "active" ? "success" : ad.status === "paused" ? "warning" : "default"}>
                                  {ad.status}
                                </StatusBadge>
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-1">{ad.description}</p>
                              
                              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2">
                                <div className="flex items-center gap-2">
                                  <Eye className="w-4 h-4 text-muted-foreground" />
                                  <span className="text-sm font-semibold">{ad.impressions || 0} <span className="text-xs text-muted-foreground font-normal">Views</span></span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <ExternalLink className="w-4 h-4 text-muted-foreground" />
                                  <span className="text-sm font-semibold">{ad.clicks || 0} <span className="text-xs text-muted-foreground font-normal">Clicks</span></span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <BarChart className="w-4 h-4 text-muted-foreground" />
                                  <span className="text-sm font-semibold">
                                    {ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(1) : 0}% <span className="text-xs text-muted-foreground font-normal">CTR</span>
                                  </span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex flex-col gap-2">
                              {ad.status === "active" ? (
                                <Button size="sm" variant="outline" onClick={() => toggleAdStatus(ad.id, "active")} className="h-8 gap-1 border-amber-200 text-amber-700 hover:bg-amber-50">
                                  <Pause className="w-3 h-3" /> Pause
                                </Button>
                              ) : ad.status === "paused" ? (
                                <Button size="sm" variant="outline" onClick={() => toggleAdStatus(ad.id, "paused")} className="h-8 gap-1 border-emerald-200 text-emerald-700 hover:bg-emerald-50">
                                  <Play className="w-3 h-3" /> Resume
                                </Button>
                              ) : (
                                <Button size="sm" variant="outline" disabled className="h-8 gap-1">
                                  <XCircle className="w-3 h-3" /> {ad.status}
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : null}
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Sidebar Widgets (1/3 width) */}
          <div className="space-y-6">
            
                        {/* SPONSORED ADVERTISEMENT ROTATING CARD */}
            {platformAds.length > 0 ? (
              <Card 
                onClick={() => {
                  setSelectedAd(platformAds[currentAdIndex]);
                  // Track Impression
                  try {
                    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4001/api";
                    fetch(`${API_URL}/ads/${platformAds[currentAdIndex].id}/impression`, { method: "POST" });
                  } catch(e) {}
                }}
                className="bg-white border-slate-200 shadow-sm cursor-pointer hover:border-slate-350 hover:shadow-md transition-all duration-300 relative overflow-hidden rounded-3xl"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded-full select-none">
                      Sponsored
                    </span>
                    <div className="flex gap-1.5">
                      {platformAds.map((_, idx) => (
                        <span 
                          key={idx} 
                          className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                            currentAdIndex === idx ? "bg-emerald-500 w-3.5" : "bg-slate-200"
                          }`} 
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-lg bg-slate-50 border border-slate-100 p-2 flex items-center justify-center shrink-0">
                      <img src={platformAds[currentAdIndex].image} alt={platformAds[currentAdIndex].company} className="w-full h-full object-contain" />
                    </div>
                    <div className="space-y-1 min-w-0 flex-1">
                      <h5 className="font-extrabold text-sm text-slate-900 leading-tight truncate">
                        {platformAds[currentAdIndex].title}
                      </h5>
                      <p className="text-[10px] font-bold text-slate-500">{platformAds[currentAdIndex].company}</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-550 line-clamp-2 leading-relaxed">
                    {platformAds[currentAdIndex].description}
                  </p>

                  <div className="pt-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black text-emerald-655 hover:text-emerald-700 transition flex items-center gap-1">
                      {platformAds[currentAdIndex].cta}
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-slate-50/50 border-slate-200 border-dashed shadow-sm">
                <CardContent className="p-8 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                    <Megaphone className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-700">No Active Campaigns</h4>
                    <p className="text-xs text-slate-500 mt-1">There are currently no sponsored advertisements running in this placement.</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* AD DETAIL POPUP MODAL */}
            {selectedAd && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setSelectedAd(null)}>
                <div className="relative bg-white border border-slate-200 w-full max-w-4xl rounded-3xl shadow-2xl p-8 md:p-12 animate-in fade-in zoom-in-95 duration-200 flex flex-col md:flex-row gap-8" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => setSelectedAd(null)}
                    className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-all cursor-pointer border-none bg-transparent"
                  >
                    <X className="w-6 h-6" />
                  </button>
                  
                  {/* Left Column: Visuals & Branding */}
                  <div className="flex-shrink-0 w-full md:w-1/3 text-center space-y-6 pt-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100 pb-6 md:pb-0 pr-0 md:pr-6">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-3 py-1 rounded-full select-none inline-block">
                      Sponsored Campaign
                    </span>
                    <div className="w-32 h-32 rounded-3xl bg-slate-50 border border-slate-150 p-4 mx-auto flex items-center justify-center shadow-inner">
                      <img src={selectedAd.image} alt={selectedAd.company} className="max-w-full max-h-full object-contain drop-shadow-sm" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-extrabold text-slate-500 uppercase tracking-wider">{selectedAd.company}</p>
                    </div>
                  </div>

                  {/* Right Column: Content & Actions */}
                  <div className="flex-1 flex flex-col justify-center space-y-6">
                    <h3 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight tracking-tight">{selectedAd.title}</h3>
                    <p className="text-sm md:text-base text-slate-600 leading-relaxed font-medium">
                      {selectedAd.description}
                    </p>

                    <div className="pt-4 flex flex-col sm:flex-row gap-3">
                    <a 
                      href={selectedAd.target_url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      onClick={() => {
                        try {
                          const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4001/api";
                          fetch(`${API_URL}/ads/${selectedAd.id}/click`, { method: "POST" });
                        } catch(e) {}
                      }}
                      className="flex-1 text-center py-3 md:py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-sm font-extrabold shadow-lg shadow-emerald-600/20 transition block cursor-pointer"
                    >
                      {selectedAd.cta || "Visit Campaign Website"}
                    </a>
                    <button 
                      onClick={() => setSelectedAd(null)} 
                      className="flex-1 text-center py-3 md:py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-sm font-extrabold transition cursor-pointer border-none"
                    >
                      Dismiss
                    </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 1. Recruitment Overview (Stats) widget */}
            <Card className="bg-card border-border shadow-sm">
              <CardContent className="p-6 space-y-4">
                <h4 className="font-bold text-sm text-foreground uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b border-border">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Recruitment Overview
                </h4>
                <div className="space-y-3.5 pt-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <Briefcase className="w-4.5 h-4.5 text-gray-400" />
                      Active Job Postings
                    </span>
                    <span className="font-bold text-foreground">{activeJobs}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <Users className="w-4.5 h-4.5 text-gray-400" />
                      Total Candidates
                    </span>
                    <span className="font-bold text-foreground">{totalApplicants}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <Clock className="w-4.5 h-4.5 text-gray-400" />
                      Applied Candidates
                    </span>
                    <span className="font-bold text-warning">{appliedCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <CheckCircle2 className="w-4.5 h-4.5 text-gray-400" />
                      Shortlisted Matches
                    </span>
                    <span className="font-bold text-emerald-600">{shortlisted}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <PhoneCall className="w-4.5 h-4.5 text-gray-400" />
                      Interviewed Candidates
                    </span>
                    <span className="font-bold text-teal-600">{interviewed}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <BadgeCheck className="w-4.5 h-4.5 text-gray-400" />
                      Selected Candidates
                    </span>
                    <span className="font-bold text-sky-600">{selected}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <UserCheck className="w-4.5 h-4.5 text-gray-400" />
                      Hired Candidates
                    </span>
                    <span className="font-bold text-emerald-700">{pipelineCounts.hired}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border shadow-sm">
              <CardContent className="p-6 space-y-4">
                <h4 className="font-bold text-sm text-foreground uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b border-border">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Hiring Success Metrics
                </h4>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl border border-border bg-secondary/30 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Hires This Month</p>
                    <p className="mt-2 text-2xl font-black text-foreground">{hiresThisMonth}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/30 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Hires This Year</p>
                    <p className="mt-2 text-2xl font-black text-foreground">{hiresThisYear}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/30 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Avg Hiring Time</p>
                    <p className="mt-2 text-2xl font-black text-foreground">{averageHiringTimeDays}d</p>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/30 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Conversion Rate</p>
                    <p className="mt-2 text-2xl font-black text-foreground">{hiringConversionRate}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border shadow-sm">
              <CardContent className="p-6 space-y-4">
                <h4 className="font-bold text-sm text-foreground uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b border-border">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  Recently Hired Candidates
                </h4>
                {recentHires.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No hires yet. Candidates marked as Hired will appear here automatically.</p>
                ) : (
                  <div className="space-y-3">
                    {recentHires.map((application) => {
                      const candidate = users.find((user) => user.id === application.applicantId)
                      const avatar = getAvatarUrl(candidate?.name || "Candidate")

                      return (
                        <div key={application.id} className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/20 p-3">
                          <img
                            src={avatar}
                            alt={candidate?.name || "Candidate"}
                            className="h-11 w-11 rounded-full border border-border object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-bold text-foreground">{candidate?.name || "Unknown"}</p>
                              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-extrabold uppercase text-emerald-600">
                                Hired
                              </span>
                            </div>
                            <p className="truncate text-xs text-muted-foreground">{myJobs.find((job) => job.id === application.jobId)?.title || "Role"}</p>
                            <p className="truncate text-[10px] text-muted-foreground">Joined {new Date(getHiringDate(application)).toLocaleDateString()}</p>
                            <p className="truncate text-[10px] text-muted-foreground">Hiring recruiter: {currentUser.name}</p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <span className="text-[10px] font-bold text-muted-foreground">
                              {getEmploymentStatus(application.hiredAt)}
                            </span>
                            <Link href={`/recruiter/candidates/${application.applicantId}`}>
                              <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold">
                                View Profile
                              </Button>
                            </Link>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 2. Quick Actions widget */}
            <Card className="bg-card border-border shadow-sm">
              <CardContent className="p-6 space-y-4">
                <h4 className="font-bold text-sm text-foreground uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b border-border">
                  <Sliders className="w-4 h-4 text-primary" />
                  Quick Actions
                </h4>
                <div className="space-y-3">
                  <Link href="/recruiter/applicants" className="block w-full">
                    <Button variant="outline" className="w-full justify-start gap-2 text-sm border-border hover:bg-secondary font-semibold">
                      <Users className="w-4 h-4 text-primary" />
                      View Applicants
                    </Button>
                  </Link>
                  <Link href="/recruiter/project-contributions" className="block w-full">
                    <Button variant="outline" className="w-full justify-start gap-2 text-sm border-border hover:bg-secondary font-semibold">
                      <Award className="w-4 h-4 text-primary" />
                      Project Contributions
                    </Button>
                  </Link>
                  <Link href="/recruiter/post-job" className="block w-full">
                    <Button variant="outline" className="w-full justify-start gap-2 text-sm border-border hover:bg-secondary font-semibold">
                      <Plus className="w-4 h-4 text-primary" />
                      Post a New Job
                    </Button>
                  </Link>
                  <Link href="/recruiter/analytics" className="block w-full">
                    <Button variant="outline" className="w-full justify-start gap-2 text-sm border-border hover:bg-secondary font-semibold">
                      <BarChart className="w-4 h-4 text-primary" />
                      Workspace Analytics
                    </Button>
                  </Link>
                  <Link href="/pricing" className="block w-full">
                    <Button className="w-full justify-start gap-2 text-sm bg-primary hover:bg-primary/95 text-white font-semibold">
                      <TrendingUp className="w-4 h-4 text-white" />
                      Manage Subscription
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

          </div>
          
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8 mt-auto">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-primary rounded-lg flex items-center justify-center">
                <FileText className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-semibold text-foreground">TalxBird</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <Link href="/recruiter/jobs" className="hover:text-foreground transition-colors">My Jobs</Link>
              <Link href="/recruiter/profile" className="hover:text-foreground transition-colors">Profile</Link>
              <Link href="/recruiter/settings" className="hover:text-foreground transition-colors">Settings</Link>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2026 TalxBird. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
      <ShareJobModal 
        job={selectedShareJob} 
        isOpen={showShareModal} 
        onClose={() => setShowShareModal(false)} 
      />
    </div>
  )
}
