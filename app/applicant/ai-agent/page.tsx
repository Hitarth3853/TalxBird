"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
import { 
  Bot, Sparkles, Sliders, ChevronDown, ChevronRight, CheckCircle2, 
  AlertTriangle, Clock, ArrowRight, Eye, Edit2, Check, RotateCcw,
  History, ShieldAlert, Award, Compass, Heart, Settings, Briefcase,
  TrendingUp, FileText, Activity, Lock, Cpu, Globe, Users, Plus, X, Upload, User
} from "lucide-react"

import { CareerAgentService } from "./services"
import { DashboardHeader } from "./components/DashboardHeader"
import { ActionCenter } from "./components/ActionCenter"
import { OpportunityFeed } from "./components/OpportunityFeed"
import { ActivityTimeline } from "./components/ActivityTimeline"
import { ProfileHealthWidget } from "./components/ProfileHealthWidget"
import { RecentApplicationsWidget } from "./components/RecentApplicationsWidget"
import { AIApplicationPipeline } from "./components/AIApplicationPipeline"
import { PanelProvider } from "./components/panels/PanelProvider"
import { AgentControlPanel } from "./components/AgentControlPanel"
import { ProactiveInsightsWidget } from "./components/ProactiveInsightsWidget"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip 
} from "recharts"

const COLORS = ['#67e8f9', '#a855f7', '#f973c6', '#3b82f6', '#10b981', '#f59e0b']

export default function PremiumAIAgentPage() {
  const { currentUser, updateProfile, refreshUser } = useUser()
  const [loading, setLoading] = useState(true)

  const isProfileComplete = !!(currentUser?.profile as any)?.resume;

  const [state, setState] = useState<any>(null)
  const [actions, setActions] = useState<any[]>([])
  const [opportunities, setOpportunities] = useState<any[]>([])
  const [timeline, setTimeline] = useState<any[]>([])
  const [recentApplications, setRecentApplications] = useState<any[]>([])
  const [pipeline, setPipeline] = useState<any[]>([])
  const [profileHealth, setProfileHealth] = useState<any>(null)
  const [insights, setInsights] = useState<any>(null)

  // Career DNA Studio States
  const [currentTab, setCurrentTab] = useState<"dashboard" | "dnaStudio">("dashboard")
  const [dnaData, setDnaData] = useState<any>(null)
  const [dnaHistory, setDnaHistory] = useState<any[]>([])
  const [isRecruiterView, setIsRecruiterView] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [isApproving, setIsApproving] = useState(false)
  
  // Inline Edit states
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editSection, setEditSection] = useState("")
  const [editedSkills, setEditedSkills] = useState("")
  const [editedAbout, setEditedAbout] = useState("")
  const [editedExperience, setEditedExperience] = useState("")

  const fetchDna = async () => {
    try {
      const res = await CareerAgentService.getCareerDna()
      if (res) {
        setDnaData(res)
        setDnaHistory(res.semantic_components?.history || [])
      }
    } catch (e) {
      console.error("Failed to fetch Career DNA", e)
    }
  }

  const fetchData = async () => {
    setLoading(true)
    try {
      const [stateRes, actionsRes, oppsRes, timelineRes, recentRes, summaryRes, matchesRes, insightsRes] = await Promise.all([
        CareerAgentService.getLifecycleState(),
        CareerAgentService.getPendingApprovals(),
        CareerAgentService.getOpportunityFeed(),
        CareerAgentService.getTimeline(),
        CareerAgentService.getRecentApplications(currentUser?.id),
        CareerAgentService.getDashboardSummary(),
        CareerAgentService.getMatches(currentUser?.id as string),
        CareerAgentService.getInsights()
      ])
      
      setState(stateRes)
      setActions(actionsRes || [])
      setOpportunities([...(oppsRes || []), ...(matchesRes || [])])
      setTimeline(timelineRes || [])
      setRecentApplications(recentRes || [])
      setPipeline(summaryRes?.pipeline || [])
      setProfileHealth(summaryRes?.profileHealth || null)
      setInsights(insightsRes || null)
      
      await fetchDna()
    } catch (e) {
      console.error("Failed to fetch agent workspace data", e)
    }
    setLoading(false)
  }

  useEffect(() => {
    refreshUser()
  }, [])

  useEffect(() => {
    if (currentUser?.id) {
      fetchData()
    } else {
      setLoading(false)
    }
  }, [currentUser])

  const handleRegenerate = async () => {
    setIsRegenerating(true)
    try {
      const res = await CareerAgentService.regenerateCareerDna()
      if (res) {
        setDnaData(res)
        setDnaHistory(res.semantic_components?.history || [])
        // Refresh timeline & dashboard summary
        const [timelineRes, summaryRes] = await Promise.all([
          CareerAgentService.getTimeline(),
          CareerAgentService.getDashboardSummary()
        ])
        setTimeline(timelineRes || [])
        setProfileHealth(summaryRes?.profileHealth || null)
      }
    } catch (e) {
      console.error("Failed to regenerate Career DNA", e)
    }
    setIsRegenerating(false)
  }

  const handleApprove = async () => {
    setIsApproving(true)
    try {
      const res = await CareerAgentService.approveCareerDna()
      if (res) {
        setDnaData(res)
        setDnaHistory(res.semantic_components?.history || [])
        // Refresh timeline
        const timelineRes = await CareerAgentService.getTimeline()
        setTimeline(timelineRes || [])
      }
    } catch (e) {
      console.error("Failed to approve Career DNA", e)
    }
    setIsApproving(false)
  }

  const handleOpenEdit = (section: string) => {
    setEditSection(section)
    const profile = currentUser?.profile as any
    if (section === "skills") {
      setEditedSkills((profile?.skills || []).join(", "))
    } else if (section === "about") {
      setEditedAbout(profile?.about || "")
    } else if (section === "experience") {
      setEditedExperience(profile?.experience || "")
    }
    setEditModalOpen(true)
  }

  const handleSaveEdit = async () => {
    const profile = currentUser?.profile as any
    let updatedProfile = { ...profile }

    if (editSection === "skills") {
      updatedProfile.skills = editedSkills.split(",").map(s => s.trim()).filter(Boolean)
    } else if (editSection === "about") {
      updatedProfile.about = editedAbout
    } else if (editSection === "experience") {
      updatedProfile.experience = editedExperience
    }

    try {
      const res = await updateProfile(updatedProfile)
      if (res.success) {
        setEditModalOpen(false)
        // Refresh DNA (backend will detect change & mark as outdated)
        await fetchDna()
      }
    } catch (e) {
      console.error("Failed to update profile", e)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-[#0a0a14]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <Bot className="w-16 h-16 text-[#67e8f9]" />
            <span className="absolute top-0 right-0 w-4 h-4 bg-green-500 border-2 border-[#0a0a14] rounded-full animate-ping" />
          </div>
          <h2 className="text-xl font-bold text-white">Initializing AI Workspace...</h2>
          <p className="text-slate-400">Syncing with event streams</p>
        </div>
      </div>
    )
  }

  if (!isProfileComplete) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-[#0a0a14] p-4">
        <div className="bg-white/4 backdrop-blur-[24px] border border-white/10 max-w-xl w-full rounded-3xl p-12 text-center shadow-2xl">
          <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-indigo-500/20">
            <Sparkles className="w-10 h-10 text-[#67e8f9]" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">AI Workspace Inactive</h2>
          <p className="text-slate-400 leading-relaxed mb-8">
            Your CareerAgent requires a completed profile and resume to begin scanning the market, monitoring companies, and finding opportunities. 
          </p>
          <a href="/applicant/profile" className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-bold rounded-xl text-black bg-[#67e8f9] hover:bg-[#67e8f9]/90 hover:scale-105 transition-all">
            Upload Resume
          </a>
        </div>
      </div>
    )
  }

  const dna = dnaData?.semantic_components || {}
  const hasOutdatedDna = dnaData?.semantic_components?.outdated === true

  return (
    <PanelProvider>
      <div className="min-h-screen bg-[#0a0a14] text-white pb-24 relative overflow-hidden">
        
        {/* Soft Background Radial Glows */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#67e8f9]/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#a855f7]/5 blur-[120px] pointer-events-none" />

        <DashboardHeader state={state} />

        {/* Tab Switcher & Preview Mode Toggles */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex bg-white/4 backdrop-blur-[24px] border border-white/8 p-1.5 rounded-2xl w-fit gap-2">
            <button
              onClick={() => setCurrentTab("dashboard")}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                currentTab === "dashboard"
                  ? "bg-gradient-to-r from-[#67e8f9] to-[#a855f7] text-black shadow-lg"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              AI Control Dashboard
            </button>
            <button
              onClick={() => setCurrentTab("dnaStudio")}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                currentTab === "dnaStudio"
                  ? "bg-gradient-to-r from-[#67e8f9] to-[#a855f7] text-black shadow-lg"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Sparkles className={`w-4.5 h-4.5 ${currentTab === "dnaStudio" ? "text-black" : "text-[#67e8f9]"}`} />
              Career DNA Studio
            </button>
          </div>

          {currentTab === "dnaStudio" && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-400">View Mode:</span>
              <div className="flex bg-white/4 backdrop-blur-[24px] border border-white/8 p-1 rounded-xl">
                <button
                  onClick={() => setIsRecruiterView(false)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                    !isRecruiterView ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  My View
                </button>
                <button
                  onClick={() => setIsRecruiterView(true)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    isRecruiterView ? "bg-white/10 text-[#67e8f9]" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Recruiter Preview
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tab Content Box */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          {currentTab === "dashboard" ? (
            <div>
              <AgentControlPanel agentType="ApplicantCareerAgent" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left Column: Proactive & Actionable */}
                <div className="lg:col-span-7 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {insights && <ProactiveInsightsWidget insights={insights} />}
                  <ActionCenter actions={actions} />
                  <OpportunityFeed opportunities={opportunities} />
                </div>
                
                {/* Right Column: Context & Analytics */}
                <div className="lg:col-span-5 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
                  <ProfileHealthWidget health={profileHealth} />
                  <RecentApplicationsWidget applications={recentApplications} />
                  <ActivityTimeline timeline={timeline} />
                </div>
                
              </div>

              {/* Full Width Section: Pipeline */}
              <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200">
                <AIApplicationPipeline pipeline={pipeline} />
              </div>
            </div>
          ) : (
            // CAREER DNA STUDIO VIEW
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              
              {/* Alert Status for Outdated Hash */}
              {hasOutdatedDna && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
                  <div className="flex gap-3">
                    <div className="shrink-0 bg-amber-500/15 p-2 rounded-xl text-amber-400">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Career DNA Outdated</h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Your profile was modified after the last AI run. The matching engine and recruiters are currently reading your previous approved DNA snapshot.
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={handleRegenerate}
                    disabled={isRegenerating}
                    className="shrink-0 bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs h-10 px-5 rounded-xl shadow-md transition"
                  >
                    {isRegenerating ? "Running Analysis..." : "Regenerate DNA Now"}
                  </Button>
                </div>
              )}

              {/* Top Overview Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                
                <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                  <CardContent className="pt-6">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Profile Health</span>
                    <div className="text-2xl font-black text-white mt-1">{dna.overallScore || 75}%</div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${dna.overallScore || 75}%` }} />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                  <CardContent className="pt-6">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">DNA Completion</span>
                    <div className="text-2xl font-black text-white mt-1">{dna.completion || 80}%</div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                      <div className="bg-[#67e8f9] h-full rounded-full" style={{ width: `${dna.completion || 80}%` }} />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                  <CardContent className="pt-6">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Resume Status</span>
                    <div className="text-xs font-bold text-emerald-400 mt-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {dna.resume_status || "Parsed & Synced"}
                    </div>
                    <span className="text-[10px] text-slate-500 block truncate mt-2">resume.pdf</span>
                  </CardContent>
                </Card>

                <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                  <CardContent className="pt-6">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Last AI Analysis</span>
                    <div className="text-sm font-extrabold text-white mt-2 leading-tight">
                      {dna.last_analysis_timestamp ? new Date(dna.last_analysis_timestamp).toLocaleDateString() : "Just now"}
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-2">V{dnaData?.version || 1} Active</span>
                  </CardContent>
                </Card>

                <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                  <CardContent className="pt-6">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">AI Confidence Score</span>
                    <div className="text-2xl font-black text-indigo-400 mt-1">{Math.round((dna.confidence || 0.85) * 100)}%</div>
                    <span className="text-[10px] text-slate-500 block mt-2">High Trust Engine</span>
                  </CardContent>
                </Card>

                <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                  <CardContent className="pt-6">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Verification Status</span>
                    <div className={`text-xs font-bold mt-2 flex items-center gap-1 ${
                      (currentUser as any)?.verification_status === "VERIFIED" ? "text-emerald-400" : "text-amber-400"
                    }`}>
                      <Award className="w-4 h-4 shrink-0" />
                      {(currentUser as any)?.verification_status || "UNVERIFIED"}
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-2">Identity match check</span>
                  </CardContent>
                </Card>

              </div>

              {/* Main Workspace Panels (Splits into Chart and Inferred Properties) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* 1. Radar Skill DNA Visualization */}
                <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-xl lg:col-span-2">
                  <CardHeader className="border-b border-white/5 pb-4">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      <Activity className="w-5 h-5 text-[#67e8f9]" />
                      Skill DNA Visualizer
                    </CardTitle>
                    <CardDescription>Multi-dimensional analysis across profile and platform activities</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[360px] flex items-center justify-center pt-6">
                    {dna.radarData ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={dna.radarData}>
                          <PolarGrid stroke="rgba(255, 255, 255, 0.08)" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }} />
                          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                          <Radar name={currentUser?.name} dataKey="A" stroke="#67e8f9" fill="url(#cosmic-radar-gradient)" fillOpacity={0.5} />
                          <defs>
                            <linearGradient id="cosmic-radar-gradient" x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor="#67e8f9" />
                              <stop offset="100%" stopColor="#a855f7" />
                            </linearGradient>
                          </defs>
                          <Tooltip contentStyle={{ backgroundColor: '#0c0a1f', borderColor: 'rgba(255,255,255,0.1)', color: 'white' }} />
                        </RadarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-slate-550 text-xs">No chart metrics available. Please regenerate DNA.</div>
                    )}
                  </CardContent>
                </Card>

                {/* 2. Suitably & work preferences */}
                <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div>
                    <CardHeader className="border-b border-white/5 pb-4">
                      <CardTitle className="text-lg font-bold flex items-center gap-2">
                        <Sliders className="w-5 h-5 text-[#a855f7]" />
                        AI Inferred Attributes
                      </CardTitle>
                      <CardDescription>Outcome preferences mapped to matching engines</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-5">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Work Style</span>
                          <span className="text-[8px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-black uppercase">Inferred by AI</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">{dna.work_style}</p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Target Workplaces</span>
                          <span className="text-[8px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-black uppercase">Inferred by AI</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">{dna.preferred_environments}</p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Hiring Suitability</span>
                          <span className="text-[8px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-black uppercase">Inferred by AI</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">{dna.role_suitability}</p>
                      </div>
                    </CardContent>
                  </div>

                  {!isRecruiterView && (
                    <div className="p-6 pt-0">
                      <Button
                        onClick={handleRegenerate}
                        disabled={isRegenerating}
                        className="w-full bg-[#67e8f9] hover:bg-[#67e8f9]/90 text-black font-extrabold text-xs h-11 rounded-xl shadow-lg transition"
                      >
                        {isRegenerating ? "Running AI Pipeline..." : "Sync & Recalculate Profile"}
                      </Button>
                    </div>
                  )}
                </Card>

              </div>

              {/* Recruiter Preview / My View Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left Panel: Content fields */}
                <div className="lg:col-span-8 space-y-6">
                  
                  {/* Strengths & growth list */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                      <CardHeader className="pb-3 flex flex-row items-center justify-between border-b border-white/5">
                        <CardTitle className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                          <Check className="w-4 h-4" /> Core Verified Strengths
                        </CardTitle>
                        <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-black uppercase">Resume Extracted</span>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-2">
                        {(dna.strengths || []).map((s: string, i: number) => (
                          <div key={i} className="flex gap-2 text-xs text-slate-300 leading-relaxed font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                            <span>{s}</span>
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                      <CardHeader className="pb-3 flex flex-row items-center justify-between border-b border-white/5">
                        <CardTitle className="text-sm font-bold text-amber-400 flex items-center gap-1.5">
                          <Compass className="w-4 h-4" /> Developmental Opportunities
                        </CardTitle>
                        <span className="text-[8px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-black uppercase">Inferred by AI</span>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-2">
                        {(dna.growth || []).map((g: string, i: number) => (
                          <div key={i} className="flex gap-2 text-xs text-slate-300 leading-relaxed font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                            <span>{g}</span>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Core Technical Stack Mastery */}
                  <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                    <CardHeader className="border-b border-white/5 pb-4 flex flex-row items-center justify-between">
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <Cpu className="w-4.5 h-4.5 text-[#67e8f9]" />
                        Mastered Technical Stack
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-black uppercase">Resume</span>
                        {!isRecruiterView && (
                          <button onClick={() => handleOpenEdit("skills")} className="text-xs font-bold text-[#67e8f9] hover:underline flex items-center gap-1 border-none bg-transparent cursor-pointer">
                            <Edit2 className="w-3.5 h-3.5" /> Edit
                          </button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="pt-5">
                      <div className="flex flex-wrap gap-2.5">
                        {(dna.techExpertise || []).map((tech: any, i: number) => (
                          <div key={i} className="flex items-center bg-white/5 border border-white/8 rounded-xl px-3 py-1.5 text-xs font-extrabold gap-2">
                            <span>{tech.name}</span>
                            <Badge className="bg-[#67e8f9]/10 text-[#67e8f9] text-[9px] font-black border-none rounded">
                              {tech.level}%
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Candidate Professional Identity Summary */}
                  <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                    <CardHeader className="border-b border-white/5 pb-4 flex flex-row items-center justify-between">
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <User className="w-4.5 h-4.5 text-[#a855f7]" />
                        Professional Summary
                      </CardTitle>
                      {!isRecruiterView && (
                        <button onClick={() => handleOpenEdit("about")} className="text-xs font-bold text-[#67e8f9] hover:underline flex items-center gap-1 border-none bg-transparent cursor-pointer">
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                      )}
                    </CardHeader>
                    <CardContent className="pt-5">
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {(currentUser?.profile as any)?.about || "A results-oriented professional with a strong technical background. Complete your profile about to construct this summary."}
                      </p>
                      <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl mt-4">
                        <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-2">Recruiter-facing AI Summary Snippet</span>
                        <p className="text-xs text-slate-450 italic leading-relaxed">
                          "{dna.ai_review?.recruiter_facing_summary}"
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Recruiter View Specific Sections: experience, education, portfolio */}
                  {isRecruiterView && (
                    <div className="space-y-6">
                      
                      {/* Work Experience */}
                      <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                        <CardHeader className="border-b border-white/5 pb-4">
                          <CardTitle className="text-sm font-bold flex items-center gap-2">
                            <Briefcase className="w-4.5 h-4.5 text-[#67e8f9]" />
                            Work History Timeline
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6">
                          <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                            {(currentUser?.profile as any)?.experience || "No work history listed."}
                          </p>
                        </CardContent>
                      </Card>

                      {/* Education & Certs */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                          <CardHeader className="border-b border-white/5 pb-4">
                            <CardTitle className="text-sm font-bold flex items-center gap-2">
                              <Award className="w-4.5 h-4.5 text-[#a855f7]" /> Education
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-6">
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {(currentUser?.profile as any)?.education || "No education listed."}
                            </p>
                          </CardContent>
                        </Card>

                        <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                          <CardHeader className="border-b border-white/5 pb-4">
                            <CardTitle className="text-sm font-bold flex items-center gap-2">
                              <Award className="w-4.5 h-4.5 text-[#f973c6]" /> Certifications
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-6">
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {(currentUser?.profile as any)?.certifications || "No certifications listed."}
                            </p>
                          </CardContent>
                        </Card>
                      </div>

                    </div>
                  )}

                  {/* Detailed AI Review Section */}
                  <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                    <CardHeader className="border-b border-white/5 pb-4">
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <Cpu className="w-4.5 h-4.5 text-[#67e8f9]" />
                        Deep AI Extraction Review
                      </CardTitle>
                      <CardDescription>Everything detected, matched, and recommended by the AI Engine</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-6">
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-2">Detected Skill Taxonomy</span>
                          <div className="flex flex-wrap gap-1.5">
                            {(dna.ai_review?.detected_skills || []).map((skill: string, i: number) => (
                              <Badge key={i} className="bg-white/5 hover:bg-white/10 text-slate-300 border border-white/8 text-[9px] font-bold rounded px-2.5 py-1">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-2">Inferred Competency Gaps</span>
                          <div className="flex flex-wrap gap-1.5">
                            {(dna.ai_review?.missing_competencies || []).map((skill: string, i: number) => (
                              <Badge key={i} className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-bold rounded px-2.5 py-1">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="h-px bg-white/5" />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-2">Recommended Certifications</span>
                          <div className="space-y-1.5">
                            {(dna.ai_review?.recommended_certifications || []).map((cert: string, i: number) => (
                              <div key={i} className="text-xs text-indigo-400 font-bold flex items-center gap-1.5">
                                <Award className="w-3.5 h-3.5 shrink-0" />
                                <span>{cert}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-2">Target Career Paths</span>
                          <div className="flex flex-wrap gap-1.5">
                            {(dna.ai_review?.suggested_career_paths || []).map((path: string, i: number) => (
                              <Badge key={i} className="bg-indigo-500/15 text-[#a855f7] border border-indigo-500/20 text-[9px] font-bold rounded px-2.5 py-1">
                                {path}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="h-px bg-white/5" />

                      <div>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-2">AI Extraction Confidence Indicators</span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {(dna.ai_review?.confidence_indicators || []).map((indicator: any, i: number) => (
                            <div key={i} className="bg-slate-900/40 border border-white/5 p-3 rounded-xl flex items-center justify-between">
                              <div>
                                <span className="text-[10px] text-slate-400 font-bold block">{indicator.category}</span>
                                <span className="text-[9px] text-slate-500 block mt-0.5">{indicator.source}</span>
                              </div>
                              <span className="text-sm font-black text-[#67e8f9]">{Math.round(indicator.score * 100)}%</span>
                            </div>
                          ))}
                        </div>
                      </div>

                    </CardContent>
                  </Card>

                </div>

                {/* Right Panel: Approval Banner, History Log */}
                <div className="lg:col-span-4 space-y-6">
                  
                  {/* Approval State Card */}
                  <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#67e8f9] to-[#a855f7]" />
                    <CardHeader className="pt-6">
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <Lock className="w-4.5 h-4.5 text-[#67e8f9]" />
                        Matching Security Gate
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-slate-400 leading-relaxed">
                        To maintain data integrity and guarantee matching accuracy, candidates must explicitly approve their AI DNA before matching pipelines consume the profile.
                      </p>

                      {dna.is_approved ? (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-center space-y-2">
                          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto animate-bounce" />
                          <h4 className="text-xs font-black text-emerald-400 uppercase tracking-widest">Active & Approved</h4>
                          <span className="text-[9px] text-slate-500 block">
                            Approved: {dna.approved_at ? new Date(dna.approved_at).toLocaleString() : "Just now"}
                          </span>
                        </div>
                      ) : (
                        <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl text-center space-y-3">
                          <ShieldAlert className="w-8 h-8 text-amber-400 mx-auto" />
                          <h4 className="text-xs font-black text-amber-400 uppercase tracking-widest">Approval Required</h4>
                          <span className="text-[9px] text-slate-500 block leading-tight">
                            The matching engine is currently blocked from recommending you until you approve this DNA.
                          </span>
                          <Button
                            onClick={handleApprove}
                            disabled={isApproving || hasOutdatedDna}
                            className="w-full bg-[#67e8f9] hover:bg-[#67e8f9]/90 text-black font-extrabold text-xs h-9 rounded-lg transition"
                          >
                            {isApproving ? "Locking Profile..." : "Approve & Activate DNA"}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* History timelines */}
                  <Card className="bg-white/4 backdrop-blur-[24px] border border-white/8 rounded-2xl shadow-lg">
                    <CardHeader className="border-b border-white/5 pb-4 flex flex-row items-center justify-between">
                      <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <History className="w-4.5 h-4.5 text-[#a855f7]" />
                        Version History Log
                      </CardTitle>
                      <Badge className="bg-[#a855f7]/10 text-[#a855f7] border-none font-bold text-[9px] px-2 py-0.5 rounded">
                        V{dnaData?.version || 1} Active
                      </Badge>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="space-y-6 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/5">
                        {dnaHistory.map((log: any, idx: number) => (
                          <div key={idx} className="flex gap-4 relative">
                            <span className="w-6 h-6 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center shrink-0 z-10 text-[9px] font-black text-indigo-400">
                              {log.version}
                            </span>
                            <div className="space-y-1">
                              <div className="text-xs font-bold text-white flex items-center justify-between w-full">
                                <span>{log.event}</span>
                              </div>
                              <span className="text-[9px] text-slate-500 block">
                                {new Date(log.timestamp).toLocaleString()}
                              </span>
                              <p className="text-[10px] text-slate-400 leading-tight">
                                {log.details}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                </div>

              </div>

            </div>
          )}
        </div>

        {/* Global Glass Edit Overlay Dialog Modal */}
        {editModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-[#0c0a1f]/95 border border-white/12 w-full max-w-xl rounded-3xl shadow-2xl p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200 space-y-6">
              
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-[#67e8f9]" />
                  Edit {editSection === "skills" ? "Skills Taxonomy" : editSection === "about" ? "Professional Summary" : "Work History"}
                </h3>
                <button
                  onClick={() => setEditModalOpen(false)}
                  className="p-1 rounded-full hover:bg-white/5 text-slate-400 hover:text-white border-none bg-transparent cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {editSection === "skills" && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 block">Skills (comma separated list)</label>
                    <Input
                      value={editedSkills}
                      onChange={(e) => setEditedSkills(e.target.value)}
                      className="bg-slate-900/60 border-white/8 text-white focus:border-[#67e8f9]"
                    />
                    <p className="text-[10px] text-slate-500">Updating this profile field immediately marks your active Career DNA as outdated.</p>
                  </div>
                )}

                {editSection === "about" && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 block">Personal Statement</label>
                    <Textarea
                      rows={5}
                      value={editedAbout}
                      onChange={(e) => setEditedAbout(e.target.value)}
                      className="bg-slate-900/60 border-white/8 text-white focus:border-[#a855f7]"
                    />
                  </div>
                )}

                {editSection === "experience" && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 block">Work History Timeline</label>
                    <Textarea
                      rows={6}
                      value={editedExperience}
                      onChange={(e) => setEditedExperience(e.target.value)}
                      className="bg-slate-900/60 border-white/8 text-white focus:border-[#67e8f9]"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 justify-end pt-2 border-t border-white/5">
                <Button
                  onClick={() => setEditModalOpen(false)}
                  variant="outline"
                  className="border-white/8 text-slate-300 hover:bg-white/5 font-bold text-xs px-5 rounded-xl cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveEdit}
                  className="bg-[#67e8f9] hover:bg-[#67e8f9]/90 text-black font-extrabold text-xs px-5 rounded-xl cursor-pointer"
                >
                  Save Changes
                </Button>
              </div>

            </div>
          </div>
        )}

      </div>
    </PanelProvider>
  )
}
