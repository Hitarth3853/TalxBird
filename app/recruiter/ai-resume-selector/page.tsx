"use client"

import { useEffect, useState, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useUser } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AIHiringSheetView } from "../applicants/components/ai-hiring-sheet"
import { AIHiringSheet as AIHiringSheetType } from "../applicants/components/resume-selection-agent"
import { Checkbox } from "@/components/ui/checkbox"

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
  Lock
} from "lucide-react"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"

interface AICandidate {
  match_id: string
  applicant_id: string
  applicant_name: string
  applicant_email: string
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
  detailed_evaluation?: AIHiringSheetType

}

interface RecruiterAgentCandidate {
  applicant_id: string
  name: string
  recommendation: "strong_yes" | "yes" | "maybe" | "no"
  confidence: number
  why: string[]
  risks: string[]
  next_step: string
  interview_questions: string[]
}

interface RecruiterAgentReport {
  job_fit_summary: string
  hiring_recommendation: string
  top_candidates: AIHiringSheetType[]
  missing_signals: string[]
  shortlist_strategy: string[]
  outreach_message: string
  model: string
  candidate_count: number
  generated_at: string
}

interface ProcessingJob {
  id: string
  job_id: string
  status: "queued" | "processing" | "running" | "completed" | "failed" | "cancelled"
  total: number
  processed: number
  matched: number
  failed: number
  progress: number
  error?: string | null
  created_at?: string | null
  started_at?: string | null
  completed_at?: string | null
  estimated_completion_time?: string | null
  retry_count?: number
  execution_duration?: number | null
  ai_token_usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  } | null
  queue_wait_time?: number | null
  ai_latency?: number | null
  success_rate?: number | null
  failure_reasons?: Record<string, string> | null
  results?: RecruiterAgentReport | null
}

function AIResumeSelectorPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { currentUser, jobs, getToken } = useUser()
  const [selectedJobId, setSelectedJobId] = useState<string>(searchParams.get("jobId") || "")
  const [limitOption, setLimitOption] = useState<string>("25") // Default to 25
  const [selectedCandidates, setSelectedCandidates] = useState<Set<string>>(new Set())
  const [candidates, setCandidates] = useState<AICandidate[]>([])
  const [agentReport, setAgentReport] = useState<RecruiterAgentReport | null>(null)
  const [processingJob, setProcessingJob] = useState<ProcessingJob | null>(null)
  const [agentProcessingJob, setAgentProcessingJob] = useState<ProcessingJob | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isRunningAgent, setIsRunningAgent] = useState(false)
  const [error, setError] = useState("")
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false)

  useEffect(() => {
  }, [currentUser, router])

  const fetchCandidates = async (jobId: string) => {
    if (!getToken()) return

    const response = await fetch(`${API_URL}/ai/candidates/job/${jobId}`, {
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    })

    if (!response.ok) {
      throw new Error("Failed to fetch candidates from AI matching engine")
    }

    const data: AICandidate[] = await response.json()
    setCandidates(data)
  }

  // Restore page state (active jobs and completed results) when job is changed
  useEffect(() => {
    if (!selectedJobId || !getToken()) {
      setCandidates([])
      setAgentReport(null)
      setAgentProcessingJob(null)
      setIsRunningAgent(false)
      return
    }

    fetchCandidates(selectedJobId)
    setAgentReport(null)
    setAgentProcessingJob(null)
    setIsRunningAgent(false)
    setError("")

    const checkActiveAgentJob = async () => {
      try {
        const response = await fetch(`${API_URL}/ai/recruiter-agent/job/${selectedJobId}/latest-job`, {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        })
        if (response.ok) {
          const jobData: ProcessingJob = await response.json()
          if (["queued", "processing", "running"].includes(jobData.status)) {
            setAgentProcessingJob(jobData)
            setIsRunningAgent(true)
          } else if (jobData.status === "completed") {
            const resResponse = await fetch(`${API_URL}/ai/recruiter-agent/job/${selectedJobId}/results`, {
              headers: {
                Authorization: `Bearer ${getToken()}`,
              },
            })
            if (resResponse.ok) {
              const reportData: RecruiterAgentReport = await resResponse.json()
              setAgentReport(reportData)
              if (reportData.top_candidates) {
                setCandidates(prev => prev.map(c => {
                  const evalReport = reportData.top_candidates.find(tc => tc.applicant_id === c.applicant_id)
                  if (evalReport) {
                    return { ...c, detailed_evaluation: evalReport }
                  }
                  return c
                }))
              }
            }
          }
        }
      } catch (e) {
        console.error("Error checking active agent job:", e)
      }
    }
    checkActiveAgentJob()
  }, [selectedJobId, currentUser])

  // Poll bulk matching job
  useEffect(() => {
    if (!processingJob || !getToken()) return
    if (processingJob.status === "completed" || processingJob.status === "failed") return

    const pollProcessingJob = async () => {
      try {
        const response = await fetch(`${API_URL}/ai/processing-jobs/${processingJob.id}`, {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        })

        if (!response.ok) {
          throw new Error("Failed to fetch processing status")
        }

        const data: ProcessingJob = await response.json()
        setProcessingJob(data)

        if (data.status === "completed") {
          await fetchCandidates(data.job_id)
          setIsAnalyzing(false)
        } else if (data.status === "failed") {
          setError(data.error || "Bulk resume matching failed")
          setIsAnalyzing(false)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error checking processing status")
        setIsAnalyzing(false)
      }
    }

    const interval = window.setInterval(pollProcessingJob, 1500)
    pollProcessingJob()

    return () => window.clearInterval(interval)
  }, [processingJob])

  // Poll recruiter agent job
  useEffect(() => {
    if (!agentProcessingJob || !getToken()) return
    if (agentProcessingJob.status === "completed" || agentProcessingJob.status === "failed" || agentProcessingJob.status === "cancelled") return

    const pollAgentProcessingJob = async () => {
      try {
        const response = await fetch(`${API_URL}/ai/processing-jobs/${agentProcessingJob.id}`, {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        })

        if (!response.ok) {
          throw new Error("Failed to fetch agent processing status")
        }

        const data: ProcessingJob = await response.json()
        setAgentProcessingJob(data)

        if (data.status === "completed") {
          setIsRunningAgent(false)
          // Fetch final report results
          const resResponse = await fetch(`${API_URL}/ai/recruiter-agent/job/${data.job_id}/results`, {
            headers: {
              Authorization: `Bearer ${getToken()}`,
            },
          })
          if (resResponse.ok) {
            const reportData: RecruiterAgentReport = await resResponse.json()
            setAgentReport(reportData)
            // Refresh candidates to show the detailed evaluations
            await fetchCandidates(data.job_id)
            if (reportData.top_candidates) {
              setCandidates(prev => prev.map(c => {
                const evalReport = reportData.top_candidates.find(tc => tc.applicant_id === c.applicant_id)
                if (evalReport) {
                  return { ...c, detailed_evaluation: evalReport }
                }
                return c
              }))
            }
          }
        } else if (data.status === "failed") {
          setError(data.error || "Recruiter Agent processing failed")
          setIsRunningAgent(false)
        } else if (data.status === "cancelled") {
          setError("Recruiter Agent processing was cancelled")
          setIsRunningAgent(false)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error checking agent status")
        setIsRunningAgent(false)
      }
    }

    const interval = window.setInterval(pollAgentProcessingJob, 1500)
    pollAgentProcessingJob()

    return () => window.clearInterval(interval)
  }, [agentProcessingJob])

  const myJobs = jobs.filter(j => currentUser && j.recruiterId === currentUser.id)
  const selectedJob = myJobs.find(j => j.id === selectedJobId)

  const analyzeCandidates = async () => {
    if (!selectedJobId || !getToken()) return

    setIsAnalyzing(true)
    setError("")
    setCandidates([])
    setAgentReport(null)
    setProcessingJob(null)

    try {
      const runResponse = await fetch(`${API_URL}/ai/matches/job/${selectedJobId}/run`, {
        method: "POST",
        headers: {
          },
      })

      if (!runResponse.ok) {
        const errorData = await runResponse.json().catch(() => null)
        throw new Error(errorData?.detail || "Failed to run AI matching engine")
      }

      const data: { processing_job: ProcessingJob } = await runResponse.json()
      setProcessingJob(data.processing_job)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error analyzing candidates")
      setCandidates([])
      setIsAnalyzing(false)
    }
  }

  const runRecruiterAgent = async () => {
    if (!selectedJobId || !getToken()) return

    const userProfile = currentUser?.profile as any
    const userPlan = userProfile?.plan || "free"

    if (userPlan !== "pro" && userPlan !== "enterprise") {
      setShowUpgradeDialog(true)
      return
    }

    setIsRunningAgent(true)
    setError("")
    setAgentReport(null)
    setAgentProcessingJob(null)

    try {
      const response = await fetch(`${API_URL}/ai/recruiter-agent/job/${selectedJobId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ 
          max_candidates: limitOption === "all" ? 50 : Number(limitOption),
          applicant_ids: selectedCandidates.size > 0 ? Array.from(selectedCandidates) : undefined
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.detail || "Failed to run LLM recruiter agent")
      }

      const data: { processing_job: ProcessingJob, message: string } = await response.json()
      setAgentProcessingJob(data.processing_job)
      setSelectedCandidates(new Set())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error running recruiter agent")
      setIsRunningAgent(false)
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600"
    if (score >= 60) return "text-yellow-600"
    return "text-orange-600"
  }

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-green-100"
    if (score >= 60) return "bg-yellow-100"
    return "bg-orange-100"
  }

  const getRecommendationLabel = (recommendation: RecruiterAgentCandidate["recommendation"]) => {
    return {
      strong_yes: "Strong yes",
      yes: "Yes",
      maybe: "Maybe",
      no: "No",
    }[recommendation]
  }

  const getMatchRecommendationLabel = (recommendation: AICandidate["recommendation"]) => {
    return {
      strong_match: "Strong Match",
      good_match: "Good Match",
      maybe: "Maybe",
      reject: "Reject",
    }[recommendation]
  }

  const updateDecision = async (matchId: string, status: AICandidate["decision_status"]) => {
    if (!getToken()) return

    try {
      const response = await fetch(`${API_URL}/ai/matches/${matchId}/decision`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        throw new Error(errorData?.detail || "Failed to update decision")
      }

      setCandidates(prev => prev.map(candidate => (
        candidate.match_id === matchId ? { ...candidate, decision_status: status } : candidate
      )))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error updating candidate decision")
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader type="recruiter" />

      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/recruiter/jobs">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Jobs
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
              <Bot className="w-8 h-8 text-primary" />
              AI Resume Selector
            </h1>
            <p className="text-muted-foreground">
              Semantic matching with multi-factor scoring powered by embeddings
            </p>
          </div>
        </div>

        {/* Job Selection and Analysis Controls */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Intelligent Candidate Matching
            </CardTitle>
            <CardDescription>
              Uses semantic embeddings, skills matching, role alignment, and experience analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1">
                <label className="text-sm font-medium mb-2 block">Select Job</label>
                <Select value={selectedJobId} onValueChange={setSelectedJobId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a job posting" />
                  </SelectTrigger>
                  <SelectContent>
                    {myJobs.map((job) => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.title} - {job.company}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full md:w-[200px]">
                <label className="text-sm font-medium mb-2 block">Number of Resumes</label>
                <Select value={limitOption} onValueChange={setLimitOption}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select limit" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    <SelectItem value="5">Top 5 matches</SelectItem>
                    <SelectItem value="10">Top 10 matches</SelectItem>
                    <SelectItem value="25">Top 25 matches</SelectItem>
                    <SelectItem value="50">Top 50 matches</SelectItem>
                    <SelectItem value="all">All matches</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={analyzeCandidates}
                disabled={!selectedJobId || isAnalyzing}
                className="gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Run AI Matching
                  </>
                )}
              </Button>

              <Button
                onClick={runRecruiterAgent}
                disabled={!selectedJobId || isRunningAgent}
                variant="outline"
                className="gap-2"
              >
                {isRunningAgent ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    Thinking...
                  </>
                ) : (
                  <>
                    {currentUser?.profile && !["pro", "enterprise"].includes((currentUser.profile as any).plan) ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <Bot className="w-4 h-4" />
                    )}
                    Run LLM Agent
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Selected Job Info */}
        {selectedJob && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Selected Job: {selectedJob.title}</CardTitle>
              <CardDescription>{selectedJob.company} • {selectedJob.location}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div>
                  <strong>Key Requirements:</strong>
                  <ul className="mt-1 space-y-1">
                    {selectedJob.requirements.slice(0, 5).map((req, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                        {req}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-sm"><strong>Semantic Matching:</strong> Enabled</p>
                  <p className="text-sm"><strong>Multi-Factor Scoring:</strong> Enabled</p>
                  <p className="text-sm"><strong>Experience Analysis:</strong> Enabled</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {processingJob && (
          <Card className="mb-8 border-primary/20 bg-primary/5">
            <CardHeader>
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-primary" />
                    Bulk Resume Processing
                  </CardTitle>
                  <CardDescription>
                    {processingJob.status === "queued" && "Queued for background matching"}
                    {processingJob.status === "processing" && `Processing ${processingJob.total.toLocaleString()} candidate resumes`}
                    {processingJob.status === "completed" && "Matching completed"}
                    {processingJob.status === "failed" && "Matching failed"}
                  </CardDescription>
                </div>
                <Badge variant={processingJob.status === "completed" ? "default" : processingJob.status === "failed" ? "destructive" : "secondary"} className="capitalize">
                  {processingJob.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={processingJob.progress} className="h-2" />
              <div className="grid gap-3 text-sm md:grid-cols-4">
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Progress</p>
                  <p className="font-semibold text-foreground">{processingJob.progress}%</p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Processed</p>
                  <p className="font-semibold text-foreground">
                    {processingJob.processed.toLocaleString()} / {processingJob.total.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Matched</p>
                  <p className="font-semibold text-foreground">{processingJob.matched.toLocaleString()}</p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Failed</p>
                  <p className="font-semibold text-foreground">{processingJob.failed.toLocaleString()}</p>
                </div>
              </div>
              {processingJob.error && (
                <p className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-700">
                  Last processing issue: {processingJob.error}
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {agentProcessingJob && (agentProcessingJob.status === "queued" || agentProcessingJob.status === "processing" || agentProcessingJob.status === "running") && (
          <Card className="mb-8 border-primary/30 bg-primary/5">
            <CardHeader>
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-primary animate-bounce" />
                    AI Recruiter Agent Processing
                  </CardTitle>
                  <CardDescription>
                    {agentProcessingJob.status === "queued" && "Queued for AI evaluation..."}
                    {agentProcessingJob.status === "running" && `Analyzing candidates... (${agentProcessingJob.processed}/${agentProcessingJob.total})`}
                    {agentProcessingJob.status === "processing" && `Analyzing candidates... (${agentProcessingJob.processed}/${agentProcessingJob.total})`}
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="capitalize">
                  {agentProcessingJob.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={agentProcessingJob.progress} className="h-2" />
              <div className="grid gap-3 text-sm md:grid-cols-4">
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Progress</p>
                  <p className="font-semibold text-foreground">{agentProcessingJob.progress}%</p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Candidates Evaluated</p>
                  <p className="font-semibold text-foreground">
                    {agentProcessingJob.processed} / {agentProcessingJob.total}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">Estimated Time Remaining</p>
                  <p className="font-semibold text-foreground">
                    {agentProcessingJob.estimated_completion_time ? (
                      (() => {
                        const seconds = Math.max(0, Math.round((new Date(agentProcessingJob.estimated_completion_time).getTime() - Date.now()) / 1000))
                        if (seconds <= 0) return "Calculating..."
                        const mins = Math.floor(seconds / 60)
                        const secs = seconds % 60
                        return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`
                      })()
                    ) : "Calculating..."}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-xs text-muted-foreground">AI Token Estimate</p>
                  <p className="font-semibold text-foreground">
                    {agentProcessingJob.ai_token_usage?.total_tokens ? agentProcessingJob.ai_token_usage.total_tokens.toLocaleString() : "Pending..."}
                  </p>
                </div>
              </div>
              {agentProcessingJob.failed > 0 && (
                <p className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-700">
                  Skipped {agentProcessingJob.failed} candidate evaluation(s) due to processing limits. Remaining candidate evaluations will continue.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="mb-8 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-700">{error}</p>
            </CardContent>
          </Card>
        )}

        {selectedJobId && !agentReport && !isRunningAgent && (!currentUser?.profile || !["pro", "enterprise"].includes((currentUser.profile as any).plan)) && (
          <Card className="mb-8 border-primary/30 bg-gradient-to-br from-[#1c1c24] to-[#121218] overflow-hidden relative group">
            <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:20px_20px]" />
            <div className="absolute -inset-px bg-gradient-to-t from-primary/10 via-transparent to-transparent rounded-lg pointer-events-none" />
            <CardContent className="p-8 relative z-10">
              <div className="flex flex-col lg:flex-row items-center gap-8">
                <div className="flex-1 space-y-4 text-center lg:text-left">
                  <Badge className="bg-primary/20 text-primary border-primary/30 px-3 py-1 hover:bg-primary/30">
                    <Sparkles className="w-3.5 h-3.5 mr-1 animate-pulse" />
                    Premium Feature
                  </Badge>
                  <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
                    Unlock the LLM Recruiter Agent
                  </h2>
                  <p className="text-white/60 max-w-xl text-sm leading-relaxed">
                    Take applicant evaluation to the next level. Let our advanced LLM agent analyze all matched resumes in-depth, summarize job fit, flag potential hiring risks, compile personalized interview questions, and draft outreach messages.
                  </p>
                  <div className="flex flex-wrap justify-center lg:justify-start gap-4 pt-2">
                    <Button onClick={() => setShowUpgradeDialog(true)} className="gap-2 bg-primary hover:bg-primary/95 text-white font-medium">
                      <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                      Upgrade Plan
                    </Button>
                    <Link href="/pricing">
                      <Button variant="outline" className="border-white/10 hover:bg-white/5 text-white hover:text-white">
                        View Pricing
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="w-full lg:w-[400px] shrink-0 border border-white/10 rounded-xl bg-black/40 p-4 space-y-3 relative overflow-hidden select-none pointer-events-none">
                  {/* Blurred mock agent report content */}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/40 to-black/90 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center p-4">
                    <Lock className="w-8 h-8 text-primary mb-2 animate-bounce" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">Locked Feature</span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <div className="flex items-center gap-2">
                      <Bot className="w-4 h-4 text-primary" />
                      <span className="text-xs font-bold text-white/80">Recruiter Agent Report</span>
                    </div>
                    <Badge variant="outline" className="text-[10px] py-0 border-white/10">Just now</Badge>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 w-1/3 bg-white/10 rounded" />
                    <div className="h-2 w-full bg-white/5 rounded" />
                    <div className="h-2 w-5/6 bg-white/5 rounded" />
                  </div>
                  <div className="space-y-2 pt-2 border-t border-white/5">
                    <div className="h-3 w-1/2 bg-white/10 rounded" />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="h-12 bg-white/5 rounded" />
                      <div className="h-12 bg-white/5 rounded" />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {agentReport && (
          <Card className="mb-8 border-primary/30 bg-primary/5">
            <CardHeader>
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <Bot className="w-5 h-5 text-primary" />
                    LLM Recruiter Agent Report
                  </CardTitle>
                  <CardDescription>
                    Generated with {agentReport.model} from {agentReport.candidate_count} matched candidates
                  </CardDescription>
                </div>
                <Badge variant="outline">
                  {new Date(agentReport.generated_at).toLocaleString()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-card p-4">
                  <h3 className="mb-2 font-semibold text-foreground">Job fit summary</h3>
                  <p className="text-sm text-muted-foreground">{agentReport.job_fit_summary}</p>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <h3 className="mb-2 font-semibold text-foreground">Hiring recommendation</h3>
                  <p className="text-sm text-muted-foreground">{agentReport.hiring_recommendation}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-card p-4">
                  <h3 className="mb-3 font-semibold text-foreground">Shortlist strategy</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {agentReport.shortlist_strategy.map((item, index) => (
                      <li key={`strategy-${index}`} className="flex gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <h3 className="mb-3 font-semibold text-foreground">Missing signals</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {agentReport.missing_signals.map((item, index) => (
                      <li key={`signal-${index}`} className="flex gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold text-foreground">Candidate decisions</h3>
                {agentReport.top_candidates.map((cand) => {
                  const candidate = cand as any
                  return (
                  <div key={candidate.applicant_id} className="rounded-lg border border-border bg-card p-4">
                    <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                      <div>
                        <h4 className="text-lg font-semibold text-foreground">{candidate.name}</h4>
                        <p className="text-sm text-muted-foreground">{candidate.next_step}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={candidate.recommendation === "strong_yes" || candidate.recommendation === "yes" ? "default" : "secondary"}>
                          {getRecommendationLabel(candidate.recommendation)}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {Math.round((candidate.confidence || 0) * 100)}% confidence
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <div>
                        <p className="mb-2 text-sm font-medium text-foreground">Why</p>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          {(candidate.why || []).map((item: string, index: number) => <li key={`why-${candidate.applicant_id}-${index}`}>{item}</li>)}
                        </ul>
                      </div>
                      <div>
                        <p className="mb-2 text-sm font-medium text-foreground">Risks</p>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          {(candidate.risks || []).map((item: string, index: number) => <li key={`risk-${candidate.applicant_id}-${index}`}>{item}</li>)}
                        </ul>
                      </div>
                      <div>
                        <p className="mb-2 text-sm font-medium text-foreground">Interview questions</p>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          {(candidate.interview_questions || []).map((item: string, index: number) => <li key={`question-${candidate.applicant_id}-${index}`}>{item}</li>)}
                        </ul>
                      </div>
                    </div>
                  </div>
                )})}
              </div>

              <div className="rounded-lg border border-border bg-card p-4">
                <h3 className="mb-2 font-semibold text-foreground">Suggested outreach</h3>
                <p className="whitespace-pre-line text-sm text-muted-foreground">{agentReport.outreach_message}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* AI Results */}
        {candidates.length > 0 && (() => {
          const displayedCandidates = limitOption === "all" 
            ? candidates 
            : candidates.slice(0, Number(limitOption))
          return (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-foreground">
                  {displayedCandidates.length} Top Candidates
                </h2>
                <Badge variant="secondary" className="gap-1">
                  <Zap className="w-3 h-3" />
                  AI Ranked by Semantic Match
                </Badge>
              </div>

              <div className="space-y-4">
                {displayedCandidates.map((candidate, index) => (
                <Card key={candidate.match_id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                      {/* Candidate Info */}
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-4">
                            <Checkbox 
                              checked={selectedCandidates.has(candidate.applicant_id)}
                              onCheckedChange={(checked: boolean) => {
                                const newSet = new Set(selectedCandidates)
                                if (checked) newSet.add(candidate.applicant_id)
                                else newSet.delete(candidate.applicant_id)
                                setSelectedCandidates(newSet)
                              }}
                            />
                            <Avatar className="w-12 h-12">
                              <AvatarFallback>
                                {candidate.applicant_name.split(" ").map(n => n[0]).join("")}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="text-lg font-semibold text-foreground">
                                {candidate.applicant_name}
                              </h3>
                              <p className="text-muted-foreground flex items-center gap-1">
                                <Mail className="w-4 h-4" />
                                {candidate.applicant_email}
                              </p>
                            </div>
                          </div>

                          <div className="text-right">
                            <Badge variant={candidate.recommendation === "strong_match" || candidate.recommendation === "good_match" ? "default" : "secondary"} className="text-xs uppercase px-2.5 py-1">
                              {getMatchRecommendationLabel(candidate.recommendation)}
                            </Badge>
                          </div>
                        </div>

                        {/* Scoring Breakdown */}
                        {candidate.details && (
                          <div className="grid md:grid-cols-2 gap-3 mb-4 text-sm">
                            {candidate.details.role_aligned && (
                              <div className="bg-green-50 p-3 rounded-lg">
                                <p className="text-muted-foreground text-xs">Role Alignment</p>
                                <p className="font-semibold text-foreground">Aligned ✓</p>
                              </div>
                            )}
                            {candidate.details.semantic_strength && (
                              <div className="bg-purple-50 p-3 rounded-lg">
                                <p className="text-muted-foreground text-xs">Semantic Match</p>
                                <p className="font-semibold text-foreground capitalize">
                                  {candidate.details.semantic_strength}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                        
                        {/* Detailed AI Evaluation */}
                        {candidate.detailed_evaluation && (
                          <div className="mb-6 mt-4 pt-4 border-t border-border/50">
                            <AIHiringSheetView sheet={candidate.detailed_evaluation} />
                          </div>
                        )}

                        {/* Profile Details */}
                        {candidate.experience && (
                          <div className="grid md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <h4 className="font-medium mb-2 flex items-center gap-2">
                                <Briefcase className="w-4 h-4" />
                                Experience
                              </h4>
                              <p className="mb-1 text-xs text-muted-foreground">
                                {candidate.years_experience != null ? `${candidate.years_experience}+ years` : "Years unknown"} - {candidate.seniority}
                              </p>
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {candidate.experience}
                              </p>
                            </div>

                            {candidate.education.length > 0 && (
                              <div>
                                <h4 className="font-medium mb-2 flex items-center gap-2">
                                  <GraduationCap className="w-4 h-4" />
                                  Education
                                </h4>
                                <p className="text-sm text-muted-foreground">
                                  {candidate.education.join(", ")}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Skills */}
                        {candidate.skills.length > 0 && (
                          <div className="mb-4">
                            <h4 className="font-medium mb-2">Top Skills</h4>
                            <div className="flex flex-wrap gap-2">
                              {candidate.skills.slice(0, 8).map((skill, skillIndex) => (
                                <Badge key={skillIndex} variant="secondary" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                              {candidate.skills.length > 8 && (
                                <Badge variant="outline" className="text-xs">
                                  +{candidate.skills.length - 8} more
                                </Badge>
                              )}
                            </div>
                          </div>
                        )}

                        {/* AI Reasoning */}
                        <div className="mb-4">
                          <h4 className="font-medium mb-2 flex items-center gap-2">
                            <Sparkles className="w-4 h-4" />
                            Why This Match
                          </h4>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            {candidate.reasons.slice(0, 3).map((reason, reasonIndex) => (
                              <li key={reasonIndex} className="flex items-start gap-2">
                                <div className="w-1 h-1 bg-primary rounded-full mt-2 flex-shrink-0" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {candidate.risks.length > 0 && (
                          <div className="mb-4">
                            <h4 className="font-medium mb-2">Review Points</h4>
                            <ul className="text-sm text-muted-foreground space-y-1">
                              {candidate.risks.slice(0, 3).map((risk, riskIndex) => (
                                <li key={riskIndex} className="flex items-start gap-2">
                                  <div className="w-1 h-1 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                                  <span>{risk}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Projects */}
                        {candidate.projects.length > 0 && (
                          <div>
                            <h4 className="font-medium mb-2 flex items-center gap-2">
                              <Award className="w-4 h-4" />
                              Notable Projects
                            </h4>
                            <p className="text-sm text-muted-foreground">
                              {candidate.projects.slice(0, 2).join(", ")}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2 lg:min-w-[200px]">
                        <Link href={`/recruiter/applicants?applicationId=${candidate.applicant_id}`}>
                          <Button className="w-full gap-2">
                            <Users className="w-4 h-4" />
                            View Full Profile
                          </Button>
                        </Link>
                        <Button
                          variant={candidate.decision_status === "shortlisted" ? "default" : "outline"}
                          className="w-full"
                          onClick={() => updateDecision(candidate.match_id, "shortlisted")}
                        >
                          Shortlist
                        </Button>
                        <Button
                          variant={candidate.decision_status === "hold" ? "default" : "outline"}
                          className="w-full"
                          onClick={() => updateDecision(candidate.match_id, "hold")}
                        >
                          Hold
                        </Button>
                        <Button
                          variant={candidate.decision_status === "rejected" ? "destructive" : "outline"}
                          className="w-full"
                          onClick={() => updateDecision(candidate.match_id, "rejected")}
                        >
                          Reject
                        </Button>
                        <p className="text-xs text-muted-foreground text-center">
                          {candidate.decision_status} - Matched {new Date(candidate.matched_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                ))}
              </div>
            </div>
          )
        })()}

        {/* Empty State */}
        {selectedJobId && candidates.length === 0 && !isAnalyzing && !error && (
          <div className="text-center py-16">
            <Bot className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">No Matches Found</h3>
            <p className="text-muted-foreground mb-4">
              No candidates met the matching threshold (45%+). Try adjusting the job requirements or wait for more applications.
            </p>
            <Button onClick={analyzeCandidates} disabled={!selectedJobId}>
              Try Again
            </Button>
          </div>
        )}

        {/* Upgrade Paywall Dialog */}
        <Dialog open={showUpgradeDialog} onOpenChange={setShowUpgradeDialog}>
          <DialogContent className="bg-[#111111] text-white border-white/10 max-w-md">
            <DialogHeader className="text-center">
              <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bot className="w-8 h-8 text-primary" />
              </div>
              <DialogTitle className="text-2xl font-bold text-white">Unlock AI Recruiter Agent</DialogTitle>
              <DialogDescription className="text-white/60 mt-2">
                The LLM Recruiter Agent is a premium feature that performs deep analysis on matching candidates, highlights hiring risks, and generates personalized outreach emails.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="rounded-lg bg-white/5 border border-white/10 p-4 text-sm text-white/70 space-y-2">
                <p className="font-semibold text-white">Pro & Enterprise Plan Benefits:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Detailed AI Candidate Fit reports</li>
                  <li>Hiring risk assessment & warning flags</li>
                  <li>Custom generated interview questions</li>
                  <li>Drafted personalized outreach emails</li>
                  <li>Unlimited bulk matchmaking processing</li>
                </ul>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Link href="/pricing" className="w-full">
                <Button className="w-full gap-2">
                  <Sparkles className="w-4 h-4" />
                  Upgrade to Premium
                </Button>
              </Link>
              <Button variant="ghost" onClick={() => setShowUpgradeDialog(false)} className="w-full hover:bg-white/10 hover:text-white">
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  )
}

export default function AIResumeSelectorPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><p className="text-slate-500">Loading AI Resume Selector...</p></div>}>
      <AIResumeSelectorPageContent />
    </Suspense>
  )
}
