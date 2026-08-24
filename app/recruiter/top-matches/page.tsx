"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useUser } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  Bot,
  Briefcase,
  MapPin,
  Clock,
  Users,
  Star,
  FileText,
  Mail,
  Phone,
  GraduationCap,
  Award,
  ArrowLeft,
  Sparkles,
  Zap,
  MessageSquare,
  Copy,
  Check,
  ChevronRight,
  ExternalLink,
  ChevronDown,
  Building,
  X,
  UploadCloud,
} from "lucide-react"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"

interface MatchCandidate {
  match_id: string
  applicant_id: string
  applicant_name: string
  applicant_email: string
  applicant_phone?: string
  resume?: {
    file_name: string
    content: string
    uploaded_at: string
    file_url?: string
  } | null
  job_id: string
  job_title: string
  score: number
  score_decimal: number
  recommendation: "strong_match" | "good_match" | "maybe" | "reject"
  decision_status: "new" | "shortlisted" | "rejected" | "hold"
  reasons: string[]
  risks: string[]
  details: Record<string, any>
  skills: string[]
  experience: string
  years_experience?: number | null
  seniority: string
  projects: string[]
  education: string[]
  matched_at: string
}

export default function TopMatchesPage() {
  const router = useRouter()
  const { currentUser, token } = useUser()
  const [candidates, setCandidates] = useState<MatchCandidate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [selectedCandidate, setSelectedCandidate] = useState<MatchCandidate | null>(null)
  const [copiedText, setCopiedText] = useState<string | null>(null)

  // Standalone screening states
  const [files, setFiles] = useState<{ file: File; name: string; base64: string }[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState("")
  const [jobDescription, setJobDescription] = useState("")
  const [targetRole, setTargetRole] = useState("")
  const [experienceRequired, setExperienceRequired] = useState("")
  const [roleRequirements, setRoleRequirements] = useState("")
  const [screenedResults, setScreenedResults] = useState<any[]>([])
  const [isDragActive, setIsDragActive] = useState(false)
  const [activeTab, setActiveTab] = useState<"matches" | "screen">("matches")

  // Redirect if not recruiter
  useEffect(() => {
  }, [currentUser, router])

  // Drag and drop event handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true)
    } else if (e.type === "dragleave") {
      setIsDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(Array.from(e.dataTransfer.files))
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files))
    }
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, idx) => idx !== index))
  }

  const addFiles = (newFiles: File[]) => {
    const plan = ((currentUser?.profile as any)?.plan as string) || "free"
    let limit = 5
    if (plan === "pro") limit = 500
    else if (plan === "business") limit = 1000
    else if (plan === "enterprise") limit = 5000

    const currentCount = files.length
    const spaceLeft = limit - currentCount
    
    if (newFiles.length > spaceLeft) {
      alert(`Your plan (${plan.toUpperCase()}) limit is ${limit} resumes. You can only add ${spaceLeft} more resumes in this batch. Please remove files or upgrade your plan.`)
      newFiles = newFiles.slice(0, spaceLeft)
    }

    newFiles.forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (!['pdf', 'doc', 'docx', 'txt'].includes(ext || '')) {
        alert(`File type not supported for: ${file.name}. Please upload PDF, DOC, or DOCX.`)
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        setFiles((prev) => [
          ...prev,
          {
            file,
            name: file.name,
            base64: reader.result as string
          }
        ])
      }
      reader.readAsDataURL(file)
    })
  }

  const handleAnalyzeResumes = async () => {
    if (files.length === 0) return
    if (!targetRole.trim() || !experienceRequired.trim() || !roleRequirements.trim()) {
      setAnalysisError("All job description fields (Target Role, Required Experience, and Requirements) are compulsory.")
      return
    }
    setIsAnalyzing(true)
    setAnalysisError("")
    const combinedJobDesc = `Target Role / Job Title: ${targetRole.trim()}\nRequired Experience: ${experienceRequired.trim()}\nRequirements & Skills: ${roleRequirements.trim()}`
    try {
      const response = await fetch(`${API_URL}/ai/screen-resumes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({
          resumes: files.map(f => ({ file_name: f.name, content: f.base64 })),
          job_description: combinedJobDesc
        })
      })

      if (!response.ok) {
        if (response.status === 402) {
          const errData = await response.json().catch(() => null)
          throw new Error(errData?.detail || "You have reached your subscription plan limit. Please upgrade.")
        }
        throw new Error("Failed to process resumes. Please try again.")
      }

      const data = await response.json()
      setScreenedResults(data.candidates || [])
      setActiveTab("screen")
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Error analyzing resumes")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const openScreenedCandidateDetails = (candidate: any) => {
    const adaptedCandidate: MatchCandidate = {
      match_id: candidate.file_name,
      applicant_id: candidate.file_name,
      applicant_name: candidate.candidate_name || "Screened Candidate",
      applicant_email: candidate.email || "No email parsed",
      applicant_phone: candidate.phone,
      resume: {
        file_name: candidate.file_name,
        content: candidate.extracted_text || candidate.experience_summary || "No resume text content parsed.",
        uploaded_at: new Date().toISOString()
      },
      job_id: "standalone",
      job_title: jobDescription.trim() ? "Target Role" : "Standalone Screening",
      score: 0,
      score_decimal: 0.0,
      recommendation: candidate.recommendation || "maybe",
      decision_status: "new",
      reasons: candidate.strengths || [],
      risks: candidate.weaknesses || [],
      details: {},
      skills: candidate.skills || [],
      experience: candidate.experience_summary || "",
      years_experience: candidate.years_experience,
      seniority: candidate.seniority || "unknown",
      projects: candidate.projects || [],
      education: candidate.education || [],
      matched_at: new Date().toISOString()
    }
    setSelectedCandidate(adaptedCandidate)
  }

  const fetchTopMatches = async () => {
    if (!token) return
    setIsLoading(true)
    setError("")
    try {
      const response = await fetch(`${API_URL}/ai/matches/recruiter/top`, {
        headers: {
          },
      })

      if (!response.ok) {
        throw new Error("Failed to fetch top matching candidates")
      }

      const data: MatchCandidate[] = await response.json()
      setCandidates(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error fetching top matches")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (currentUser && currentUser.role === "recruiter" && token) {
      fetchTopMatches()
    }
  }, [currentUser, token])

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text)
    setCopiedText(type)
    setTimeout(() => setCopiedText(null), 2000)
  }



  const getRecommendationLabel = (recommendation: string) => {
    switch (recommendation) {
      case 'strong_match': return 'Strong Match';
      case 'good_match': return 'Good Match';
      case 'maybe': return 'Maybe';
      case 'reject': return 'Low Match';
      default: return 'Evaluated';
    }
  }

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'strong_match': return 'text-emerald-700 border-emerald-200 bg-emerald-50';
      case 'good_match': return 'text-blue-700 border-blue-200 bg-blue-50';
      case 'maybe': return 'text-amber-700 border-amber-200 bg-amber-50';
      case 'reject': return 'text-rose-700 border-rose-200 bg-rose-50';
      default: return 'text-gray-700 border-gray-250 bg-gray-50';
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <DashboardHeader type="recruiter" />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8 flex flex-col">


        {/* Standalone AI Screening Section */}
        <Card className="mb-8 border border-gray-250 shadow-sm rounded-2xl overflow-hidden bg-white">
          <CardHeader className="bg-gray-50/50 border-b border-gray-150 p-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-primary/10 text-primary rounded-xl shrink-0">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    Standalone Resume Screening Agent
                  </CardTitle>
                  <CardDescription className="text-xs text-gray-500 mt-0.5">
                    Screen, rank, and analyze candidates directly from uploaded files without posting a job.
                  </CardDescription>
                </div>
              </div>
              
              {/* Plan Badge and Limit info */}
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant="outline" className="px-3 py-1 bg-white border-gray-250 text-gray-700 text-xs font-bold shadow-sm flex items-center gap-1.5 rounded-lg">
                  <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>Plan: {(currentUser?.profile as any)?.plan ? (currentUser?.profile as any).plan.toUpperCase() : "FREE"}</span>
                </Badge>
                <Badge className="px-3 py-1 bg-primary/10 hover:bg-primary/15 text-primary border-none text-xs font-bold rounded-lg">
                  Limit: {(() => {
                    const plan = (currentUser?.profile as any)?.plan || "free"
                    if (plan === "pro") return "500"
                    if (plan === "business") return "1,000"
                    if (plan === "enterprise") return "5,000"
                    return "5"
                  })()} resumes
                </Badge>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-6 space-y-6">
            {/* Drag & Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => document.getElementById("file-input")?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer ${
                isDragActive
                  ? "border-primary bg-primary/5 text-primary scale-[0.99] shadow-inner"
                  : "border-gray-300 hover:border-primary bg-gray-50/30 hover:bg-gray-50/70"
              }`}
            >
              <input
                id="file-input"
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={handleFileChange}
              />
              <div className="p-4 bg-white border border-gray-150 rounded-2xl shadow-sm text-gray-500 mb-3 hover:scale-110 transition-transform">
                <UploadCloud className="w-8 h-8 text-primary" />
              </div>
              <p className="text-sm font-bold text-gray-900">Drag and drop resumes here, or click to browse</p>
              <p className="text-xs text-gray-400 mt-1 font-medium">Supports PDF, DOC, DOCX, and TXT files</p>
            </div>

            {/* List of uploaded files */}
            {files.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Uploaded Files ({files.length} / {(() => {
                      const plan = (currentUser?.profile as any)?.plan || "free"
                      if (plan === "pro") return "500"
                      if (plan === "business") return "1,000"
                      if (plan === "enterprise") return "5,000"
                      return "5"
                    })()})
                  </h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-semibold h-7"
                    onClick={() => setFiles([])}
                  >
                    Clear All
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="p-3 bg-white border border-gray-250 rounded-xl shadow-sm flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-xs font-semibold text-gray-800 truncate">{file.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 rounded-lg text-gray-400 hover:text-gray-600 shrink-0 hover:bg-gray-100"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeFile(index)
                        }}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Compulsory Job Details Form */}
            <div className="space-y-4 pt-2 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Compulsory Job Requirements Details</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Role Applied For */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                    Applied Position / Target Role <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Senior React Developer, Sales Manager"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full text-sm bg-white border border-gray-250 rounded-xl px-4 py-2.5 shadow-sm focus:ring-primary focus:border-primary focus:outline-none placeholder-gray-400"
                  />
                </div>

                {/* Experience Level */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                    Required Experience <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5+ years of experience, Mid-Senior level"
                    value={experienceRequired}
                    onChange={(e) => setExperienceRequired(e.target.value)}
                    className="w-full text-sm bg-white border border-gray-250 rounded-xl px-4 py-2.5 shadow-sm focus:ring-primary focus:border-primary focus:outline-none placeholder-gray-400"
                  />
                </div>
              </div>

              {/* Role Requirements / Skills */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                  Key Skills & Role Requirements <span className="text-rose-500">*</span>
                </label>
                <textarea
                  placeholder="Paste essential skills, qualifications, or requirements. e.g. React, Node.js, AWS, system design, agile development, Docker..."
                  rows={3}
                  value={roleRequirements}
                  onChange={(e) => setRoleRequirements(e.target.value)}
                  className="w-full text-sm bg-white border border-gray-250 rounded-xl p-4 shadow-sm focus:ring-primary focus:border-primary focus:outline-none placeholder-gray-400 resize-y"
                />
              </div>
            </div>

            {/* Error Message */}
            {analysisError && (
              <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs font-medium flex items-start gap-2">
                <Bot className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{analysisError}</span>
              </div>
            )}

            {/* Run Analysis Button */}
            <div className="flex justify-end">
              <Button
                onClick={handleAnalyzeResumes}
                disabled={files.length === 0 || !targetRole.trim() || !experienceRequired.trim() || !roleRequirements.trim() || isAnalyzing}
                className="w-full sm:w-auto px-6 py-2 h-10 font-bold bg-primary hover:bg-primary-hover text-white rounded-xl shadow-md gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Analyzing Resumes...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-white fill-white" />
                    Analyze Resumes
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tab switch / Toggle */}
        {screenedResults.length > 0 && (
          <div className="mb-6 flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab("screen")}
              className={`py-3 px-6 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
                activeTab === "screen"
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              AI Screened Resumes ({screenedResults.length})
            </button>
            <button
              onClick={() => setActiveTab("matches")}
              className={`py-3 px-6 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
                activeTab === "matches"
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <Briefcase className="w-4 h-4" />
              Database Job Matches ({candidates.length})
            </button>
          </div>
        )}

        {/* Screened results list */}
        {activeTab === "screen" && screenedResults.length > 0 && (
          <div className="space-y-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Standalone Screening Results</h2>
                <p className="text-xs text-gray-500 mt-0.5">Candidates ranked by AI matching agent based on uploaded resume content.</p>
              </div>
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-100 uppercase tracking-wide text-[10px] font-bold">
                Analysis Complete
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {screenedResults.map((candidate, idx) => {
                const score = candidate.score
                const initials = (candidate.candidate_name || "C")
                  .split(" ")
                  .map((n: string) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()

                return (
                  <Card 
                    key={idx} 
                    className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      {/* Header: Score & Badge */}
                      <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                        <div className="flex items-center gap-1 text-xs font-semibold text-gray-500">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span>Rank #{idx + 1}</span>
                        </div>
                        
                        <Badge variant="outline" className={`font-bold px-2.5 py-0.5 rounded-full border text-[11px] uppercase tracking-wider ${getRecommendationColor(candidate.recommendation)}`}>
                          {getRecommendationLabel(candidate.recommendation)}
                        </Badge>
                      </div>

                      {/* Body Info */}
                      <div className="p-6 space-y-4 flex-1">
                        <div className="flex items-start gap-4">
                          <Avatar className="w-12 h-12 border border-gray-150 shadow-sm shrink-0">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-gray-900 truncate leading-tight">
                              {candidate.candidate_name}
                            </h3>
                            <p className="text-xs text-primary font-semibold mt-0.5 truncate">
                              {candidate.title}
                            </p>
                            <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                              <Mail className="w-3 h-3 text-gray-300" />
                              <span className="truncate">{candidate.email || "No email parsed"}</span>
                            </p>
                          </div>
                        </div>

                        {/* Experience and Skills */}
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-1.5 text-xs text-gray-600">
                            <Briefcase className="w-4 h-4 text-gray-400 shrink-0" />
                            <span>
                              {candidate.years_experience !== null ? `${candidate.years_experience}+ years experience` : "Experience length unspecified"} ({candidate.seniority})
                            </span>
                          </div>

                          {candidate.skills && candidate.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {candidate.skills.slice(0, 4).map((skill: string, sIdx: number) => (
                                <span 
                                  key={sIdx}
                                  className="px-2 py-0.5 bg-gray-100 text-gray-800 rounded text-[11px] font-medium"
                                >
                                  {skill}
                                </span>
                              ))}
                              {candidate.skills.length > 4 && (
                                <span className="px-1.5 py-0.5 border border-gray-200 text-gray-500 rounded text-[10px]">
                                  +{candidate.skills.length - 4}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Matching Highlights */}
                        {candidate.summary && (
                          <div className="pt-2 border-t border-gray-100">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">AI Match Summary</p>
                            <p className="text-xs text-gray-650 leading-relaxed line-clamp-3">
                              {candidate.summary}
                            </p>
                          </div>
                        )}

                        {/* Strengths & Weaknesses (Mini View) */}
                        {candidate.strengths && candidate.strengths.length > 0 && (
                          <div className="pt-2">
                            <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Key Strength</p>
                            <p className="text-xs text-gray-600 truncate">
                              • {candidate.strengths[0]}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions footer */}
                    <div className="p-4 bg-gray-50/50 border-t border-gray-100 flex gap-2">
                      <Button 
                        onClick={() => openScreenedCandidateDetails(candidate)}
                        variant="outline" 
                        size="sm" 
                        className="w-full text-xs font-bold border-gray-250 bg-white hover:bg-gray-50 gap-1"
                      >
                        Watch Analysis Profile
                        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                      </Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          </div>
        )}

        {/* Database matches tab view */}
        {activeTab === "matches" && (
          <>
            {/* Loading State */}
            {isLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-gray-550">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-sm font-medium">Analyzing database and retrieving best matches...</p>
              </div>
            ) : error ? (
              <Card className="border-red-200 bg-red-50 p-6 text-center max-w-2xl mx-auto w-full my-8">
                <CardContent className="space-y-4">
                  <p className="text-red-700 font-semibold">{error}</p>
                  <Button onClick={fetchTopMatches}>Try Again</Button>
                </CardContent>
              </Card>
            ) : candidates.length === 0 ? (
              /* Empty State */
              <Card className="border-dashed border-gray-300 p-12 text-center max-w-2xl mx-auto w-full my-12 shadow-sm bg-white rounded-2xl">
                <CardContent className="flex flex-col items-center p-6 space-y-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
                    <Bot className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">No AI Matches Found Yet</h3>
                  <p className="text-gray-500 max-w-md text-sm leading-relaxed">
                    Matches are generated when candidates apply to your job postings and their resumes are processed by the AI matching engine. 
                  </p>
                  <div className="pt-4 flex flex-col sm:flex-row gap-3">
                    <Link href="/recruiter/ai-resume-selector">
                      <Button className="gap-1.5">
                        <Sparkles className="w-4 h-4" /> Run AI Resume Selector
                      </Button>
                    </Link>
                    <Link href="/recruiter/jobs">
                      <Button variant="outline" className="border-gray-250 bg-white">
                        View Job Postings
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ) : (
              /* Grid of top candidates */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {candidates.map((candidate, idx) => {
                  const score = candidate.score
                  const isHigh = score >= 85
                  const initials = candidate.applicant_name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()

                  return (
                    <Card 
                      key={candidate.match_id} 
                      className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                    >
                      <div>
                        {/* Header: Score & Badge */}
                        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                          <div className="flex items-center gap-1 text-xs font-semibold text-gray-500">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                            <span>Rank #{idx + 1}</span>
                          </div>
                          
                          <Badge variant="outline" className={`font-bold px-2.5 py-0.5 rounded-full border text-[11px] uppercase tracking-wider ${getRecommendationColor(candidate.recommendation)}`}>
                            {getRecommendationLabel(candidate.recommendation)}
                          </Badge>
                        </div>

                        {/* Body Info */}
                        <div className="p-6 space-y-4 flex-1">
                          <div className="flex items-start gap-4">
                            <Avatar className="w-12 h-12 border border-gray-150 shadow-sm shrink-0">
                              <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <h3 className="text-base font-bold text-gray-900 truncate leading-tight">
                                {candidate.applicant_name}
                              </h3>
                              <p className="text-xs text-primary font-semibold mt-0.5 truncate">
                                {candidate.seniority !== "unknown" ? `${candidate.seniority.toUpperCase()} ` : ""}
                                Professional
                              </p>
                              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                <Mail className="w-3 h-3 text-gray-300" />
                                <span className="truncate">{candidate.applicant_email}</span>
                              </p>
                            </div>
                          </div>

                          {/* Job Badge */}
                          <div className="p-3 bg-primary/5 rounded-xl border border-primary/10 flex items-center justify-between">
                            <div className="min-w-0">
                              <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Matched Position</p>
                              <p className="text-xs font-bold text-gray-800 truncate mt-0.5">{candidate.job_title}</p>
                            </div>
                            <Link href={`/jobs/${candidate.job_id}`} target="_blank">
                              <ExternalLink className="w-3.5 h-3.5 text-primary hover:text-primary-hover shrink-0 cursor-pointer" />
                            </Link>
                          </div>

                          {/* Experience and Skills */}
                          <div className="space-y-2.5">
                            <div className="flex items-center gap-1.5 text-xs text-gray-600">
                              <Briefcase className="w-4 h-4 text-gray-400 shrink-0" />
                              <span>
                                {candidate.years_experience !== null ? `${candidate.years_experience}+ years experience` : "Experience length unspecified"}
                              </span>
                            </div>

                            {candidate.skills.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {candidate.skills.slice(0, 4).map((skill, sIdx) => (
                                  <span 
                                    key={sIdx}
                                    className="px-2 py-0.5 bg-gray-100 text-gray-800 rounded text-[11px] font-medium"
                                  >
                                    {skill}
                                  </span>
                                ))}
                                {candidate.skills.length > 4 && (
                                  <span className="px-1.5 py-0.5 border border-gray-200 text-gray-500 rounded text-[10px]">
                                    +{candidate.skills.length - 4}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Matching Highlights */}
                          {candidate.reasons.length > 0 && (
                            <div className="pt-2 border-t border-gray-100">
                              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Match Reason</p>
                              <p className="text-xs text-gray-650 leading-relaxed line-clamp-2">
                                {candidate.reasons[0]}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions footer */}
                      <div className="p-4 bg-gray-50/50 border-t border-gray-100 flex gap-2">
                        <Link href={`/recruiter/candidates/${candidate.applicant_id}`} className="flex-1">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-full text-xs font-bold border-gray-250 bg-white hover:bg-gray-50 gap-1"
                          >
                            Watch Profile
                            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                          </Button>
                        </Link>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="sm" className="text-xs font-bold gap-1 shrink-0 px-3">
                              Contact
                              <ChevronDown className="w-3.5 h-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56 bg-white border border-gray-200 shadow-md">
                            <DropdownMenuItem asChild className="cursor-pointer">
                              <Link href={`mailto:${candidate.applicant_email}?subject=TalxBird Opportunity: ${encodeURIComponent(candidate.job_title)}`}>
                                <div className="flex items-center gap-2 w-full text-xs font-medium text-gray-700">
                                  <Mail className="w-4 h-4 text-gray-400" />
                                  <span>Email Candidate</span>
                                </div>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild className="cursor-pointer">
                              <Link href={`/messages?room=chat_${candidate.applicant_id}`}>
                                <div className="flex items-center gap-2 w-full text-xs font-medium text-gray-700">
                                  <MessageSquare className="w-4 h-4 text-gray-400" />
                                  <span>Start Live Chat</span>
                                </div>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-gray-100" />
                            <DropdownMenuItem 
                              onClick={() => copyToClipboard(candidate.applicant_email, `email-${candidate.match_id}`)}
                              className="cursor-pointer text-xs text-gray-700 flex justify-between items-center"
                            >
                              <span className="flex items-center gap-2">
                                <Copy className="w-4 h-4 text-gray-400" />
                                Copy Email
                              </span>
                              {copiedText === `email-${candidate.match_id}` && (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              )}
                            </DropdownMenuItem>
                            {candidate.applicant_phone && (
                              <DropdownMenuItem 
                                onClick={() => copyToClipboard(candidate.applicant_phone!, `phone-${candidate.match_id}`)}
                                className="cursor-pointer text-xs text-gray-700 flex justify-between items-center"
                              >
                                <span className="flex items-center gap-2">
                                  <Phone className="w-4 h-4 text-gray-400" />
                                  Copy Phone
                                </span>
                                {copiedText === `phone-${candidate.match_id}` && (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                )}
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Candidate Profile Details & Sticked Resume Modal */}
      {selectedCandidate && (
        <Dialog open={!!selectedCandidate} onOpenChange={() => setSelectedCandidate(null)}>
          <DialogContent className="max-w-4xl w-full h-[90vh] flex flex-col p-0 bg-white border border-gray-200 overflow-hidden shadow-2xl rounded-2xl">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-150 bg-gray-50/50 flex-shrink-0 flex justify-between items-start">
              <div>
                <DialogTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span>{selectedCandidate.applicant_name}</span>
                  <Badge variant="outline" className={`font-semibold ${getRecommendationColor(selectedCandidate.recommendation)}`}>
                    {getRecommendationLabel(selectedCandidate.recommendation)}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-gray-500 mt-1">
                  Matched for: <strong>{selectedCandidate.job_title}</strong>
                </DialogDescription>
              </div>
            </div>

            {/* Split Screen Modal Content */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden divide-y md:divide-y-0 md:divide-x divide-gray-200">
              
              {/* Left Column: Candidate parsed profile details (md:col-span-5) */}
              <div className="md:col-span-5 overflow-y-auto p-6 space-y-6">
                
                {/* Basic Contact Info */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Contact Details</h4>
                  <div className="space-y-1.5 text-sm">
                    <p className="flex items-center gap-2 text-gray-600">
                      <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="break-all">{selectedCandidate.applicant_email}</span>
                    </p>
                    {selectedCandidate.applicant_phone && (
                      <p className="flex items-center gap-2 text-gray-600">
                        <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                        <span>{selectedCandidate.applicant_phone}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Experience Summary info */}
                {selectedCandidate.experience && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Experience Summary</h4>
                    <p className="text-sm text-gray-700 leading-relaxed font-medium">
                      {selectedCandidate.years_experience !== null ? `${selectedCandidate.years_experience}+ years` : "Unknown years"} ({selectedCandidate.seniority})
                    </p>
                    <p className="text-xs text-gray-650 leading-relaxed whitespace-pre-line">
                      {selectedCandidate.experience}
                    </p>
                  </div>
                )}

                {/* Skills */}
                {selectedCandidate.skills.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Skills Highlight</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedCandidate.skills.map((skill, index) => (
                        <span 
                          key={index}
                          className="px-2.5 py-1 bg-gray-100 text-gray-850 rounded-lg text-xs font-semibold"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Recommendation Summary */}
                {(selectedCandidate as any).recruiter_summary && (
                  <div className="space-y-2 p-4 bg-emerald-50/50 rounded-xl border border-emerald-100/80">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      AI Recruiter Recommendation
                    </h4>
                    <p className="text-xs text-gray-700 leading-relaxed font-sans font-medium">
                      {(selectedCandidate as any).recruiter_summary}
                    </p>
                  </div>
                )}

                {/* AI Reasoning */}
                <div className="space-y-2 p-4 bg-primary/5 rounded-xl border border-primary/10">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Reasoning
                  </h4>
                  <ul className="text-xs text-gray-700 space-y-1.5">
                    {selectedCandidate.reasons.map((reason, index) => (
                      <li key={index} className="flex gap-2 items-start">
                        <div className="w-1.5 h-1.5 bg-primary rounded-full mt-1.5 shrink-0" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Review Risks if any */}
                {selectedCandidate.risks.length > 0 && (
                  <div className="space-y-2 p-4 bg-orange-50 rounded-xl border border-orange-100">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-orange-500" />
                      Review Points
                    </h4>
                    <ul className="text-xs text-gray-700 space-y-1.5">
                      {selectedCandidate.risks.map((risk, index) => (
                        <li key={index} className="flex gap-2 items-start">
                          <div className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-1.5 shrink-0" />
                          <span>{risk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Education */}
                {selectedCandidate.education.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Education</h4>
                    <ul className="text-xs text-gray-650 space-y-1">
                      {selectedCandidate.education.map((edu, index) => (
                        <li key={index} className="flex gap-1.5 items-center">
                          <GraduationCap className="w-4 h-4 text-gray-400 shrink-0" />
                          <span>{edu}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right Column: Full Resume Text document (md:col-span-7) */}
              <div className="md:col-span-7 bg-gray-50/70 p-6 flex flex-col overflow-hidden h-full">
                <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4 flex-shrink-0">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-primary" />
                    Resume Content
                  </h4>
                  {selectedCandidate.resume?.content && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(selectedCandidate.resume!.content, "resume_doc")}
                      className="h-7 px-2.5 text-[10px] bg-white border-gray-200 hover:bg-gray-50 flex items-center gap-1"
                    >
                      {copiedText === "resume_doc" ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-600">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-gray-500" />
                          <span>Copy Document Text</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* Document paper */}
                <div className="flex-1 bg-white border border-gray-200 rounded-xl p-5 shadow-inner overflow-y-auto max-h-none md:max-h-full">
                  {selectedCandidate.resume?.content ? (
                    <pre className="text-xs text-gray-800 leading-relaxed font-sans whitespace-pre-wrap">
                      {selectedCandidate.resume.content}
                    </pre>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 text-gray-400">
                      <FileText className="w-12 h-12 text-gray-300 mb-2" />
                      <p className="text-xs font-semibold">No Parsed Resume Document Stored</p>
                      <p className="text-[11px] text-gray-400 mt-1">This user created a profile without uploading a full parsed resume document.</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Actions Footer */}
            <div className="p-4 border-t border-gray-150 bg-gray-50/50 flex-shrink-0 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setSelectedCandidate(null)} className="text-xs border-gray-250 bg-white">
                Close
              </Button>
              <Button asChild className="text-xs gap-1.5">
                <Link href={`/messages?room=chat_${selectedCandidate.applicant_id}`}>
                  <MessageSquare className="w-3.5 h-3.5" /> Start Instant Chat
                </Link>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
