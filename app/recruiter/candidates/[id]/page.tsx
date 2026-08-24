"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { useUser, ApplicantProfile, Application, Job, User } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog"
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Briefcase,
  GraduationCap,
  Award,
  ShieldCheck,
  CheckCircle2,
  Star,
  FileText,
  ExternalLink,
  ChevronRight,
  Download,
  UserPlus,
  Bookmark,
  Share2,
  AlertTriangle,
  Heart,
  Calendar,
  DollarSign,
  Globe,
  Code,
  ThumbsUp,
  Check,
  Search,
  Bot,
  Sparkles,
  ArrowLeft,
  MessageSquare,
  Shield,
  Zap,
  TrendingUp,
  Users,
  Eye,
  CheckSquare
} from "lucide-react"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"

export default function CandidateProfilePage() {
  const params = useParams()
  const router = useRouter()
  const candidateId = params?.id as string
  
  const { currentUser, token, applications, updateApplicationStatus, jobs } = useUser()
  
  const [candidate, setCandidate] = useState<User | null>(null)
  const [careerDNA, setCareerDNA] = useState<any>(null)
  const [profileHealth, setProfileHealth] = useState<any>(null)
  const [matchScore, setMatchScore] = useState<number | null>(null)
  
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  
  // Recruiter action states
  const [isSaved, setIsSaved] = useState(false)
  const [isShortlisted, setIsShortlisted] = useState(false)
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState("")
  const [recruiterProjects, setRecruiterProjects] = useState<any[]>([])
  const [isInviting, setIsInviting] = useState(false)
  const [inviteSuccess, setInviteSuccess] = useState(false)
  
  // Contact States
  const [contactDialogOpen, setContactDialogOpen] = useState(false)
  const [contactMessage, setContactMessage] = useState("")
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  
  // Share States
  const [copiedLink, setCopiedLink] = useState(false)
  
  // Report States
  const [reportDialogOpen, setReportDialogOpen] = useState(false)
  const [reportReason, setReportReason] = useState("spam")
  const [reportDescription, setReportDescription] = useState("")
  const [isReporting, setIsReporting] = useState(false)
  const [reportSuccess, setReportSuccess] = useState(false)

  // Fetch applicant details
  useEffect(() => {
    const fetchCandidateData = async () => {
      if (!candidateId || !token) return
      setIsLoading(true)
      setError("")
      try {
        // Fetch User Profile
        const res = await fetch(`${API_URL}/auth/users/${candidateId}`, {
          headers: {
            "Authorization": `Bearer ${token}`
          }
        })
        
        if (!res.ok) {
          if (res.status === 404) throw new Error("Candidate profile not found")
          throw new Error("Failed to fetch candidate details")
        }
        
        const data = await res.json()
        
        const profile = data.profile || {}
        const normalizedUser: User = {
          id: data.id,
          name: data.name,
          email: data.email,
          role: data.role,
          createdAt: data.created_at || data.createdAt,
          profile: {
            ...profile,
            skills: profile.skills || [],
            projects: profile.projects || [],
            certifications: profile.certifications || [],
            resume: profile.resume ? {
              fileName: profile.resume.file_name ?? profile.resume.fileName ?? "",
              content: profile.resume.content ?? "",
              uploadedAt: profile.resume.uploaded_at ?? profile.resume.uploadedAt ?? "",
              fileUrl: profile.resume.file_url ?? profile.resume.fileUrl
            } : undefined,
            ai_agent: profile.ai_agent || {}
          }
        }
        
        setCandidate(normalizedUser)
        
        // Fetch Career DNA
        try {
          const dnaRes = await fetch(`${API_URL}/agent-lifecycle/recruiter/candidates/${candidateId}/career-dna`, {
            headers: { "Authorization": `Bearer ${token}` }
          })
          if (dnaRes.ok) {
            setCareerDNA(await dnaRes.json())
          }
        } catch(e) { console.error("Could not fetch DNA", e) }

        // Fetch Profile Health
        try {
          const healthRes = await fetch(`${API_URL}/agent-lifecycle/recruiter/candidates/${candidateId}/health`, {
            headers: { "Authorization": `Bearer ${token}` }
          })
          if (healthRes.ok) {
            setProfileHealth(await healthRes.json())
          }
        } catch(e) { console.error("Could not fetch Health", e) }
        
        // Match Score Calculation based on recruiter's jobs and applications
        const relevantApp = applications.find(
          a => a.applicantId === candidateId
        )
        if (relevantApp) {
          if (relevantApp.status === "shortlisted") setIsShortlisted(true)
          // Find match
          try {
            const matchRes = await fetch(`${API_URL}/agent-lifecycle/matches`, {
              headers: { "Authorization": `Bearer ${token}` }
            })
            if (matchRes.ok) {
                const matches = await matchRes.json()
                const match = matches.find((m: any) => m.job_id === relevantApp.jobId)
                if (match) setMatchScore(Math.round(match.score * 100))
            }
          } catch(e) { console.error("Could not fetch matches", e) }
        }
      } catch (err: any) {
        setError(err.message || "An error occurred while loading profile")
      } finally {
        setIsLoading(false)
      }
    }
    
    fetchCandidateData()
  }, [candidateId, token, applications])

  const fetchRecruiterProjects = async () => {
    if (!token) return
    try {
      const res = await fetch(`${API_URL}/projects/recruiter`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setRecruiterProjects(data)
      }
    } catch (err) {
      console.error("Failed to load recruiter projects", err)
    }
  }

  useEffect(() => {
    if (inviteDialogOpen) {
      fetchRecruiterProjects()
    }
  }, [inviteDialogOpen, token])

  // Redirect non-recruiters
  useEffect(() => {
    if (currentUser && currentUser.role !== "recruiter" && currentUser.role !== "admin") {
      router.push("/applicant")
    }
  }, [currentUser, router])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <DashboardHeader type="recruiter" />
        <div className="flex-1 flex flex-col items-center justify-center p-12">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-600 font-medium">Loading candidate profile...</p>
        </div>
      </div>
    )
  }

  if (error || !candidate) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <DashboardHeader type="recruiter" />
        <div className="flex-1 flex flex-col items-center justify-center p-12">
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl max-w-md text-center">
            <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-gray-900">Profile Loading Failed</h3>
            <p className="text-gray-500 text-sm mt-1 mb-4">{error || "Could not retrieve the applicant details."}</p>
            <Button onClick={() => router.back()} className="w-full">
              Go Back
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const profile = candidate.profile as any
  const resume = profile?.resume
  const skills = profile?.skills || []
  const projects = profile?.projects || []
  const certifications = profile?.certifications || []
  
  // Parse experience and education text if it exists
  const parsedExperience = (profile?.experience || "").split("\n").filter((x: string) => x.trim())
  const parsedEducation = (profile?.education || "").split("\n").filter((x: string) => x.trim())
  
  const hasIncompleteProfile = skills.length === 0 && !profile.experience && !careerDNA

  // Helper actions
  const handleShortlistToggle = () => {
    setIsShortlisted(!isShortlisted)
    const activeApp = applications.find(a => a.applicantId === candidate.id)
    if (activeApp) {
      updateApplicationStatus(activeApp.id, isShortlisted ? "reviewed" : "shortlisted")
    }
  }

  const handleShareProfile = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <DashboardHeader type="recruiter" />

      {/* Hero Banner / Navigation Header */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-950 text-white py-6 flex-shrink-0 shadow-inner">
        <div className="max-w-7xl mx-auto w-full px-4 flex items-center justify-between">
          <Button 
            onClick={() => router.back()} 
            variant="ghost" 
            className="text-white/80 hover:text-white hover:bg-white/10 gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>
          <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-semibold tracking-wider uppercase bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-500/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            Live Production Data View
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Profile Header section */}
            <Card className="border-0 shadow-sm overflow-hidden bg-white/80 backdrop-blur-md rounded-3xl relative">
              <div className="h-28 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border-b border-gray-100" />
              <CardContent className="p-6 md:p-8 pt-0 relative -mt-14">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
                  {/* Left Side: Avatar, Name, headline */}
                  <div className="flex flex-col md:flex-row gap-5 items-center md:items-start text-center md:text-left">
                    <div className="relative shrink-0">
                      <div className="w-28 h-28 bg-emerald-50 rounded-full flex items-center justify-center border-4 border-white shadow-lg text-emerald-700 font-black text-4xl overflow-hidden ring-4 ring-emerald-500/10">
                        {candidate.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="absolute bottom-1 right-2 w-6 h-6 bg-emerald-500 border-2 border-white rounded-full flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-white" />
                      </span>
                    </div>
                    
                    <div className="space-y-1.5 mt-2 md:mt-0">
                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                        <h1 className="text-2xl font-black text-slate-900 tracking-tight">{candidate.name}</h1>
                      </div>
                      
                      <p className="text-sm font-bold text-emerald-600 uppercase tracking-wide">
                        {profile?.title || "Applicant"}
                      </p>
                      
                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-y-1.5 gap-x-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {profile?.location || "Remote / Unspecified"}
                        </span>
                        <span className="text-slate-300">&bull;</span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {candidate.email}
                        </span>
                        {profile?.phone && (
                          <>
                            <span className="text-slate-300">&bull;</span>
                            <span className="flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              {profile.phone}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Health & Match */}
                  <div className="flex flex-col items-center justify-center md:items-end shrink-0 gap-3">
                    {profileHealth && (
                       <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-xl flex items-center gap-3 md:text-right w-full md:w-auto">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Profile Health</p>
                          <p className="text-xs text-slate-600 font-medium mt-0.5">{profileHealth.status}</p>
                        </div>
                        <Badge variant="outline" className="border-emerald-200 text-emerald-700 font-extrabold px-2 py-1 text-xs bg-white">
                          {profileHealth.score}%
                        </Badge>
                      </div>
                    )}
                    {matchScore !== null && (
                      <div className="bg-emerald-50/50 border border-emerald-100 p-3 rounded-xl flex items-center gap-3 md:text-right w-full md:w-auto">
                        <div>
                          <p className="text-[10px] text-emerald-600 uppercase font-black tracking-wider">AI Match Score</p>
                        </div>
                        <Badge className="bg-emerald-500 text-white font-extrabold px-2 py-1 text-xs">
                          {matchScore}% Match
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {hasIncompleteProfile ? (
              <Card className="border-0 shadow-sm rounded-3xl bg-white/85">
                <CardContent className="p-12 text-center">
                   <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                     <AlertTriangle className="w-8 h-8 text-slate-400" />
                   </div>
                   <h3 className="text-lg font-bold text-slate-900">Incomplete Profile</h3>
                   <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto">
                     This candidate has not provided enough information to construct a full profile. They may need to upload a resume or sync a data source.
                   </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Professional Summary */}
                {profile?.about && (
                  <Card className="border-0 shadow-sm rounded-3xl bg-white/85">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-emerald-600" />
                        Professional Profile
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <p className="text-sm text-slate-700 leading-relaxed font-sans font-medium whitespace-pre-wrap bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        {profile.about}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Career DNA */}
                {careerDNA && careerDNA.core_skills && (
                  <Card className="border-0 shadow-sm rounded-3xl bg-white/85">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-emerald-600" />
                        Career DNA Matrix
                      </CardTitle>
                      <CardDescription>Extracted and verified skills</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {careerDNA.core_skills.map((skill: any, idx: number) => (
                           <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                             <div className="font-semibold text-sm text-slate-800">{skill.name}</div>
                             <div className="flex gap-2 items-center">
                               <Badge variant="secondary" className="text-[10px]">{skill.years_experience} Yrs</Badge>
                               {skill.verified && <CheckSquare className="w-4 h-4 text-emerald-600" />}
                             </div>
                           </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* fallback skills */}
                {(!careerDNA || !careerDNA.core_skills) && skills.length > 0 && (
                  <Card className="border-0 shadow-sm rounded-3xl bg-white/85">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Star className="w-5 h-5 text-emerald-600" />
                        Skills
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill: string, i: number) => (
                          <span key={i} className="px-3 py-1 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-xs font-semibold">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Experience */}
                {parsedExperience.length > 0 && (
                  <Card className="border-0 shadow-sm rounded-3xl bg-white/85">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-emerald-600" />
                        Experience
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <ul className="space-y-3">
                        {parsedExperience.map((exp: string, idx: number) => (
                          <li key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-sm text-slate-700">
                            {exp}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {/* Education */}
                {parsedEducation.length > 0 && (
                  <Card className="border-0 shadow-sm rounded-3xl bg-white/85">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-emerald-600" />
                        Education
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <ul className="space-y-3">
                        {parsedEducation.map((edu: string, idx: number) => (
                          <li key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-sm text-slate-700">
                            {edu}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {/* Projects */}
                {projects.length > 0 && (
                   <Card className="border-0 shadow-sm rounded-3xl bg-white/85">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Code className="w-5 h-5 text-emerald-600" />
                        Projects
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <ul className="space-y-3">
                        {projects.map((proj: string, idx: number) => (
                          <li key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-sm text-slate-700 font-medium">
                            {proj}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Action Panel */}
            <Card className="border-0 shadow-sm rounded-3xl bg-white overflow-hidden sticky top-8">
              <div className="h-1.5 w-full bg-emerald-500" />
              <CardContent className="p-6 space-y-6">
                
                <div className="space-y-3">
                  <Button 
                    onClick={handleShortlistToggle} 
                    className={`w-full py-6 rounded-xl font-bold transition-all shadow-sm ${
                      isShortlisted 
                      ? "bg-white border-2 border-emerald-500 text-emerald-700 hover:bg-emerald-50" 
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                    }`}
                  >
                    {isShortlisted ? (
                      <><CheckCircle2 className="w-4 h-4 mr-2 text-emerald-500" /> Shortlisted Candidate</>
                    ) : (
                      <><ThumbsUp className="w-4 h-4 mr-2" /> Shortlist for Review</>
                    )}
                  </Button>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <Button 
                      variant="outline" 
                      className="rounded-xl border-slate-200 text-slate-700 bg-white hover:bg-slate-50"
                      onClick={() => setContactDialogOpen(true)}
                    >
                      <MessageSquare className="w-4 h-4 mr-2 text-emerald-600" /> Contact
                    </Button>
                    <Button 
                      variant="outline" 
                      className={`rounded-xl ${isSaved ? "bg-slate-100 border-slate-300 text-slate-800" : "border-slate-200 text-slate-700 bg-white hover:bg-slate-50"}`}
                      onClick={() => setIsSaved(!isSaved)}
                    >
                      <Bookmark className={`w-4 h-4 mr-2 ${isSaved ? "fill-slate-700 text-slate-700" : "text-emerald-600"}`} /> 
                      {isSaved ? "Saved" : "Save"}
                    </Button>
                  </div>
                </div>

                {resume && (
                  <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-wider mb-3">Documents</h4>
                    <Button variant="secondary" className="w-full justify-between bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700" asChild>
                      <a href={resume.fileUrl || "#"} target="_blank" rel="noopener noreferrer">
                        <span className="flex items-center gap-2 truncate max-w-[200px]">
                          <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                          <span className="truncate">{resume.fileName || "Resume.pdf"}</span>
                        </span>
                        <Download className="w-4 h-4 opacity-50 shrink-0" />
                      </a>
                    </Button>
                  </div>
                )}
                
                {profile?.portfolio_link || profile?.github_profile || profile?.linkedin_profile ? (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                     <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-wider mb-3">Links</h4>
                     {profile?.portfolio_link && (
                        <a href={profile.portfolio_link} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-emerald-600 hover:underline mb-2">
                           <Globe className="w-4 h-4" /> Portfolio Website
                        </a>
                     )}
                     {profile?.github_profile && (
                        <a href={profile.github_profile} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-emerald-600 hover:underline mb-2">
                           <Code className="w-4 h-4" /> GitHub Profile
                        </a>
                     )}
                     {profile?.linkedin_profile && (
                        <a href={profile.linkedin_profile} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-emerald-600 hover:underline mb-2">
                           <Briefcase className="w-4 h-4" /> LinkedIn Profile
                        </a>
                     )}
                  </div>
                ) : null}

                <div className="pt-4 border-t border-slate-100">
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" className="flex-1 text-xs text-slate-500" onClick={handleShareProfile}>
                      <Share2 className="w-3.5 h-3.5 mr-1.5" />
                      {copiedLink ? "Copied!" : "Share"}
                    </Button>
                    <Button variant="ghost" size="sm" className="flex-1 text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50" onClick={() => setReportDialogOpen(true)}>
                      <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />
                      Report
                    </Button>
                  </div>
                </div>

              </CardContent>
            </Card>

          </div>
        </div>
      </main>
      
      {/* Contact Dialog */}
      <Dialog open={contactDialogOpen} onOpenChange={setContactDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Message {candidate.name}</DialogTitle>
            <DialogDescription>Send a direct email via TalxBird platform.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <textarea
              className="w-full p-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none text-sm"
              rows={5}
              placeholder="Hi there, I saw your profile and..."
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setContactDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setContactDialogOpen(false)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              Send Message
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
