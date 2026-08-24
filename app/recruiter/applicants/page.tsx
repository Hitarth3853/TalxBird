"use client"

import { useEffect, useMemo, useState, Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useUser, ApplicantProfile, Application, User } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/ui/page-header"
import { SearchEmptyState } from "@/components/ui/empty-states"
import { StatusBadge } from "@/components/ui/status-badge"
import { AIHiringSheetView } from "./components/ai-hiring-sheet"
import { AIHiringSheet } from "./components/resume-selection-agent"
import { ApplicantPortfolioDocument } from "@/components/ApplicantPortfolioDocument"
import {
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Filter,
  LucideIcon,
  Mail,
  MapPin,
  MessageSquare,
  PhoneCall,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Briefcase,
  Users,
  UserCheck,
  BadgeCheck
} from "lucide-react"
import {
  APPLICATION_STATUSES,
  PIPELINE_STAGES,
  PipelineStage,
  buildPipelineCounts,
  getAvatarUrl,
  getCandidateContactLink,
  getHiringDate,
  getEmploymentStatus,
  getResumeScore,
  getSkillsSummary,
  normalizePipelineStatus,
  stageLabel,
  statusBadgeClass,
  statusLabel,
  statusToStage,
} from "@/lib/hiring-pipeline"

type SortOption = "newest" | "match" | "resume" | "name" | "location"

const STATUS_DROPDOWN_OPTIONS = [
  { value: "all", label: "All Applicants" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "interviewed", label: "Interviewed" },
  { value: "selected", label: "Selected" },
  { value: "hired", label: "Hired Candidates" },
] as const

const UPDATE_STATUS_OPTIONS = [
  "applied",
  "shortlisted",
  "interviewed",
  "selected",
  "rejected",
  "hired",
] as const

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Newest First" },
  { value: "match", label: "Best Match" },
  { value: "resume", label: "Resume Score" },
  { value: "name", label: "Candidate Name" },
  { value: "location", label: "Location" },
]

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })


const getResumeFileName = (candidateName: string) =>
  `${candidateName.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") || "candidate"}_resume.txt`

function ApplicantsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const {
    currentUser,
    jobs,
    applications,
    users,
    updateApplicationStatus,
    updateApplicationRecord,
    token,
  } = useUser()

  const [selectedJobId, setSelectedJobId] = useState<string>("all")
  const [stageFilter, setStageFilter] = useState<PipelineStage>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [skillFilter, setSkillFilter] = useState("all")
  const [locationFilter, setLocationFilter] = useState("all")
  const [sortBy, setSortBy] = useState<SortOption>("newest")
  const [matchScores, setMatchScores] = useState<Record<string, number>>({})
  const [matchRecommendations, setMatchRecommendations] = useState<Record<string, string>>({})
  const [notesOpen, setNotesOpen] = useState(false)
  const [notesTarget, setNotesTarget] = useState<Application | null>(null)
  const [recruiterNotes, setRecruiterNotes] = useState("")
  const [hiringManagerNotes, setHiringManagerNotes] = useState("")
  const [isSavingNotes, setIsSavingNotes] = useState(false)
  const [focusedApplicationId, setFocusedApplicationId] = useState<string | null>(
    searchParams.get("applicationId") || searchParams.get("candidate_id")
  )

  // AI Sheet State
  const [generatedSheets, setGeneratedSheets] = useState<Record<string, AIHiringSheet>>({})
  const [drawerApplicantPortfolio, setDrawerApplicantPortfolio] = useState<any>(null)
  const [isLoadingPortfolio, setIsLoadingPortfolio] = useState(false)
  const [portfolioError, setPortfolioError] = useState<string | null>(null)
  
  // Drawer State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [drawerApplicant, setDrawerApplicant] = useState<any>(null)
  const [drawerActiveTab, setDrawerActiveTab] = useState("ai-sheet")
  const [isRegeneratingSheet, setIsRegeneratingSheet] = useState(false)

  useEffect(() => {
  }, [currentUser, router])

  const myJobs = useMemo(
    () => (currentUser ? jobs.filter((job) => job.recruiterId === currentUser.id) : []),
    [currentUser, jobs]
  )

  const myJobIdsKey = useMemo(() => myJobs.map((job) => job.id).join("|"), [myJobs])

  useEffect(() => {
    if (myJobs.length > 0 && selectedJobId !== "all" && !myJobs.some((job) => job.id === selectedJobId)) {
      setSelectedJobId("all")
    }
  }, [myJobs, selectedJobId])

  useEffect(() => {
    const applicationId = focusedApplicationId
    if (!applicationId || applications.length === 0) return

    const found = applications.find(
      (application) => application.id === applicationId || application.applicantId === applicationId
    )

    if (!found) return

    setSelectedJobId(found.jobId)
    setStageFilter(statusToStage(found.status))

    if (typeof window !== "undefined") {
      const nextUrl = new URL(window.location.href)
      nextUrl.searchParams.delete("applicationId")
      nextUrl.searchParams.delete("candidate_id")
      window.history.replaceState({}, "", nextUrl.pathname + nextUrl.search)
    }

    setFocusedApplicationId(null)
  }, [focusedApplicationId, applications])

  useEffect(() => {
    if (!token || myJobs.length === 0) {
      setMatchScores({})
      setMatchRecommendations({})
      return
    }

    let cancelled = false

    const loadMatchScores = async () => {
      const scoreEntries = await Promise.all(
        myJobs.map(async (job) => {
          try {
            const response = await fetch(`${API_URL}/ai/candidates/job/${job.id}`, {
            })
            if (!response.ok) return [] as Array<{ key: string; rec: string; score: number }>

            const data = (await response.json()) as Array<{ applicant_id: string; recommendation?: string; score?: number }>
            return data.map((item) => {
              return {
                key: `${job.id}:${item.applicant_id}`,
                rec: item.recommendation || "maybe",
                score: item.score || 0
              }
            })
          } catch {
            return []
          }
        })
      )

      if (!cancelled) {
        const flattened = scoreEntries.flat()
        const newRecs: Record<string, string> = {}
        const newScores: Record<string, number> = {}
        for (const item of flattened) {
          if (item && typeof item === "object" && "key" in item) {
            newRecs[item.key] = item.rec
            newScores[item.key] = item.score
          }
        }
        setMatchRecommendations(newRecs)
        setMatchScores(newScores)
      }
    }

    loadMatchScores()

    return () => {
      cancelled = true
    }
  }, [myJobIdsKey, token])

  const selectedJob = selectedJobId === "all" ? null : myJobs.find((job) => job.id === selectedJobId) || null
  const scopeApplications = selectedJob
    ? applications.filter((application) => application.jobId === selectedJob.id)
    : applications.filter((application) => myJobs.some((job) => job.id === application.jobId))

  const { counts, conversion } = buildPipelineCounts(scopeApplications)

  const jobOptions = [
    { value: "all", label: "All Job Positions" },
    ...myJobs.map((job) => ({ value: job.id, label: job.title })),
  ]

  const uniqueSkills = Array.from(
    new Set(
      scopeApplications.flatMap((application) => {
        const candidate = users.find((user) => user.id === application.applicantId)
        const profile = candidate?.profile as ApplicantProfile | undefined
        return profile?.skills || []
      })
    )
  ).sort((a, b) => a.localeCompare(b))

  const uniqueLocations = Array.from(
    new Set(
      scopeApplications.map((application) => {
        const candidate = users.find((user) => user.id === application.applicantId)
        const profile = candidate?.profile as ApplicantProfile | undefined
        return profile?.location || jobs.find((job) => job.id === application.jobId)?.location || ""
      })
    )
  )
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))

  const enrichedApplications = useMemo(() => {
    return scopeApplications.map((application) => {
      const candidate = users.find((user) => user.id === application.applicantId)
      const profile = candidate?.profile as ApplicantProfile | undefined
      const job = jobs.find((entry) => entry.id === application.jobId)
      const canonicalStatus = normalizePipelineStatus(application.status)
      const key = `${application.jobId}:${application.applicantId}`
      const rec = matchRecommendations[key]
      
      return {
        application,
        candidate,
        profile,
        job,
        status: canonicalStatus,
        matchScore: matchScores[key] || 0,
        recommendation: rec || "maybe",
        resumeScore: getResumeScore(application, profile),
        location: profile?.location || job?.location || "Remote",
        role: profile?.title || job?.title || "Applicant",
        skills: profile?.skills || [],
        resume: application.resume || profile?.resume,
        avatarUrl: getAvatarUrl(candidate?.name || "Candidate"),
      }
    })
  }, [scopeApplications, users, jobs, matchRecommendations])

  const filteredApplications = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()

    return enrichedApplications
      .filter((entry) => {
        if (stageFilter !== "all" && entry.status !== stageFilter) return false
        if (selectedJobId !== "all" && entry.job?.id !== selectedJobId) return false
        if (skillFilter !== "all" && !entry.skills.some((skill) => skill.toLowerCase() === skillFilter.toLowerCase())) {
          return false
        }
        if (locationFilter !== "all" && entry.location.toLowerCase() !== locationFilter.toLowerCase()) {
          return false
        }
        if (!query) return true

        const searchBlob = [
          entry.candidate?.name || "",
          entry.candidate?.email || "",
          entry.role,
          entry.location,
          entry.skills.join(" "),
        ]
          .join(" ")
          .toLowerCase()

        return searchBlob.includes(query)
      })
      .sort((left, right) => {
        switch (sortBy) {
          case "match":
            const priority = (r: string) => r === "strong_match" ? 3 : (r === "good_match" ? 2 : (r === "maybe" ? 1 : 0))
            return priority(right.recommendation) - priority(left.recommendation)
          case "resume":
            return right.resumeScore - left.resumeScore
          case "name":
            return (left.candidate?.name || "").localeCompare(right.candidate?.name || "")
          case "location":
            return left.location.localeCompare(right.location)
          case "newest":
          default:
            return new Date(right.application.appliedAt).getTime() - new Date(left.application.appliedAt).getTime()
        }
      })
  }, [enrichedApplications, searchQuery, selectedJobId, stageFilter, skillFilter, locationFilter, sortBy])

  const selectedCount = filteredApplications.length

  const handleStatusChange = (applicationId: string, status: (typeof APPLICATION_STATUSES)[number]) => {
    updateApplicationStatus(applicationId, status)
  }

  const openNotesDialog = (application: Application) => {
    setNotesTarget(application)
    setRecruiterNotes(application.recruiterNotes || "")
    setHiringManagerNotes(application.hiringManagerNotes || "")
    setNotesOpen(true)
  }

  const saveNotes = async () => {
    if (!notesTarget) return
    setIsSavingNotes(true)
    try {
      await updateApplicationRecord(notesTarget.id, {
        recruiterNotes,
        hiringManagerNotes,
      })
      setNotesOpen(false)
    } finally {
      setIsSavingNotes(false)
    }
  }

  const downloadResume = (candidateName: string, resume?: ApplicantProfile["resume"]) => {
    if (!resume) return

    if (resume.fileUrl) {
      const link = document.createElement("a")
      link.href = resume.fileUrl
      link.target = "_blank"
      link.rel = "noreferrer"
      link.download = getResumeFileName(candidateName)
      document.body.appendChild(link)
      link.click()
      link.remove()
      return
    }

    const blob = new Blob([resume.content || ""], { type: "text/plain;charset=utf-8" })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = getResumeFileName(candidateName)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  }

  const handleOpenDrawer = (entry: any) => {
    setDrawerApplicant(entry)
    setDrawerActiveTab("ai-sheet")
    setIsDrawerOpen(true)
  }


  const handleRegenerateSheet = async (applicationId: string) => {
    // Left empty for now, in a real system this would call a POST /applications/{id}/regenerate-sheet
    alert("Manual regeneration is handled by the backend pipeline.")
  }

  // Handle Drawer open and fetch portfolio and AI sheet
  useEffect(() => {
    if (drawerApplicant && isDrawerOpen) {
      setIsLoadingPortfolio(true)
      setPortfolioError(null)
      setDrawerApplicantPortfolio(null)
      
      // Fetch AI Career Portfolio
      fetch(`${API_URL}/applications/${drawerApplicant.application.id}/portfolio`, {
      })
      .then(async (res) => {
        if (!res.ok) {
          if (res.status === 403) throw new Error("Requires Pro or Recruiter Plus subscription to view AI Career Portfolio.")
          if (res.status === 404) throw new Error("No AI Career Portfolio available for this application.")
          throw new Error("Failed to load portfolio")
        }
        return res.json()
      })
      .then(data => {
        setDrawerApplicantPortfolio(data)
      })
      .catch(err => {
        setPortfolioError(err.message)
      })
      .finally(() => setIsLoadingPortfolio(false))

      // Fetch AI Hiring Sheet
      if (!generatedSheets[drawerApplicant.application.id]) {
        fetch(`${API_URL}/applications/${drawerApplicant.application.id}/hiring-sheet`, {
        })
        .then(async (res) => {
          if (res.ok) {
            const sheet = await res.json()
            setGeneratedSheets(prev => ({ ...prev, [drawerApplicant.application.id]: sheet }))
          }
        })
        .catch(err => console.error("Failed to load AI Hiring Sheet", err))
      }
    }
  }, [drawerApplicant, isDrawerOpen])

  const renderActionMenu = (
    application: Application,
    status: string,
    recruiterName?: string | null,
    jobTitle?: string
  ) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200">
          Update Status
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {UPDATE_STATUS_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option}
            onClick={() => handleStatusChange(application.id, option)}
            className="text-sm"
          >
            {statusLabel(option)}
            {status === option && <CheckCircle2 className="ml-auto h-4 w-4 text-emerald-600" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  const renderQuickActions = (entry: (typeof enrichedApplications)[number]) => {
    const profile = entry.profile
    const application = entry.application
    const candidateName = entry.candidate?.name || "Candidate"
    const resume = entry.resume

    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button 
          variant="outline" 
          size="sm" 
          className="h-9 gap-2 border-slate-200"
          onClick={() => handleOpenDrawer(entry)}
        >
          <Eye className="h-4 w-4" />
          View Profile
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-2 border-slate-200"
          onClick={() => downloadResume(candidateName, resume)}
          disabled={!resume}
        >
          <Download className="h-4 w-4" />
          Download Resume
        </Button>
        <Link href="/recruiter/settings?tab=interviews">
          <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200">
            <Calendar className="h-4 w-4" />
            Schedule Interview
          </Button>
        </Link>
        <a href={getCandidateContactLink(entry.candidate, entry.role)}>
          <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200">
            <Mail className="h-4 w-4" />
            Contact Candidate
          </Button>
        </a>
        <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200" onClick={() => openNotesDialog(application)}>
          <MessageSquare className="h-4 w-4" />
          Add Notes
        </Button>
        {renderActionMenu(application, entry.status, null, entry.role)}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.12),_transparent_35%),linear-gradient(180deg,_#f7faf7_0%,_#f1f8f3_100%)]">
      <DashboardHeader type="recruiter" />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8">
        <PageHeader 
          title="Applicant Management" 
          description="Manage candidates from application to hire with a structured pipeline, live status changes, recruiter notes, and automatic workspace sync."
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700 mr-4">
            <Sparkles className="h-3.5 w-3.5" />
            ATS pipeline
          </div>
          <Link href="/recruiter/post-job">
            <Button variant="outline" className="h-11 gap-2 border-slate-200">
              <Briefcase className="h-4 w-4" />
              Post New Job
            </Button>
          </Link>
        </PageHeader>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <Card className="border-emerald-200/70 bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Applications Received</p>
                  <p className="mt-2 text-3xl font-black text-slate-950">{scopeApplications.length}</p>
                  <p className="mt-1 text-xs text-slate-500">Baseline pipeline volume</p>
                </div>
                <Users className="h-9 w-9 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/70 bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Shortlisted</p>
                  <p className="mt-2 text-3xl font-black text-slate-950">{counts.shortlisted}</p>
                  <p className="mt-1 text-xs text-emerald-700">
                    {conversion.appliedToShortlisted}% conversion from applications
                  </p>
                </div>
                <BadgeCheck className="h-9 w-9 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/70 bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Interviewed</p>
                  <p className="mt-2 text-3xl font-black text-slate-950">{counts.interviewed}</p>
                  <p className="mt-1 text-xs text-emerald-700">
                    {conversion.shortlistedToInterviewed}% conversion from shortlisted
                  </p>
                </div>
                <PhoneCall className="h-9 w-9 text-teal-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/70 bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected</p>
                  <p className="mt-2 text-3xl font-black text-slate-950">{counts.selected}</p>
                  <p className="mt-1 text-xs text-emerald-700">
                    {conversion.interviewedToSelected}% conversion from interviews
                  </p>
                </div>
                <UserCheck className="h-9 w-9 text-sky-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/70 bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Hired</p>
                  <p className="mt-2 text-3xl font-black text-slate-950">{counts.hired}</p>
                  <p className="mt-1 text-xs text-emerald-700">
                    {conversion.selectedToHired}% conversion from selected
                  </p>
                </div>
                <CheckCircle2 className="h-9 w-9 text-emerald-700" />
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                <Filter className="h-4 w-4 text-emerald-600" />
                Pipeline filter
              </div>
              <h2 className="text-xl font-black text-slate-950">{stageLabel(stageFilter)}</h2>
              <p className="text-sm text-slate-500">
                {selectedCount} candidate{selectedCount !== 1 ? "s" : ""} in view
              </p>
            </div>

            <div className="grid w-full gap-3 xl:grid-cols-5">
              <div className="xl:col-span-1">
                <Label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Stage
                </Label>
                <Select value={stageFilter} onValueChange={(value: string) => setStageFilter(value as PipelineStage)}>
                  <SelectTrigger className="h-11 border-slate-200 bg-slate-50">
                    <SelectValue placeholder="Select stage" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_DROPDOWN_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="xl:col-span-1">
                <Label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Job position
                </Label>
                <Select value={selectedJobId} onValueChange={setSelectedJobId}>
                  <SelectTrigger className="h-11 border-slate-200 bg-slate-50">
                    <SelectValue placeholder="Select job" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="xl:col-span-1">
                <Label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Skill
                </Label>
                <Select value={skillFilter} onValueChange={setSkillFilter}>
                  <SelectTrigger className="h-11 border-slate-200 bg-slate-50">
                    <SelectValue placeholder="Select skill" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All skills</SelectItem>
                    {uniqueSkills.map((skill) => (
                      <SelectItem key={skill} value={skill}>
                        {skill}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="xl:col-span-1">
                <Label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Location
                </Label>
                <Select value={locationFilter} onValueChange={setLocationFilter}>
                  <SelectTrigger className="h-11 border-slate-200 bg-slate-50">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All locations</SelectItem>
                    {uniqueLocations.map((location) => (
                      <SelectItem key={location} value={location}>
                        {location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="xl:col-span-1">
                <Label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Sort
                </Label>
                <Select value={sortBy} onValueChange={(value: string) => setSortBy(value as SortOption)}>
                  <SelectTrigger className="h-11 border-slate-200 bg-slate-50">
                    <SelectValue placeholder="Sort candidates" />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by candidate, role, email, or skill"
                className="h-11 border-slate-200 bg-slate-50 pl-10"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold">
                {filteredApplications.length} matched
              </span>
              {stageFilter !== "all" && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
                  {stageLabel(stageFilter)}
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="space-y-4">
          {filteredApplications.length === 0 ? (
            <SearchEmptyState 
              title="No candidates found"
              description="Try adjusting the stage, job, skill, location, or search filters."
              onClear={() => {
                setSearchQuery("")
                setStageFilter("all")
                setSelectedJobId("all")
                setSkillFilter("all")
                setLocationFilter("all")
              }}
            />
          ) : stageFilter === "hired" ? (
            <div className="grid gap-4">
              {filteredApplications.map((entry) => {
                const candidate = entry.candidate
                const profile = entry.profile
                const hiredDate = formatDate(getHiringDate(entry.application))
                const employmentStatus = getEmploymentStatus(entry.application.hiredAt)
                const candidatePhone = profile?.phone || "Not shared"
                const jobTitle = entry.job?.title || entry.role

                return (
                  <Card
                    key={entry.application.id}
                    className="overflow-hidden border-emerald-200/70 bg-white shadow-[0_18px_50px_rgba(16,185,129,0.08)]"
                  >
                    <CardContent className="p-5">
                      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                        <div className="flex items-start gap-4 lg:w-80">
                          <Avatar className="h-16 w-16 border border-emerald-200">
                            <AvatarImage src={entry.avatarUrl} alt={candidate?.name || "Candidate"} />
                            <AvatarFallback className="bg-emerald-50 text-lg font-black text-emerald-700">
                              {(candidate?.name || "C")
                                .split(" ")
                                .map((part) => part[0])
                                .slice(0, 2)
                                .join("")
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>

                          <div className="space-y-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-xl font-black text-slate-950">{candidate?.name || "Unknown candidate"}</h3>
                                <Badge className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase ${statusBadgeClass(entry.status)}`}>
                                  {statusLabel(entry.status)}
                                </Badge>
                              </div>
                              <p className="text-sm font-semibold text-emerald-700">{jobTitle}</p>
                            </div>

                            <div className="space-y-1 text-sm text-slate-600">
                              <p className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-slate-400" />
                                Joining date: <span className="font-semibold text-slate-900">{hiredDate}</span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-slate-400" />
                                {candidate?.email || "No email"}
                              </p>
                              <p className="flex items-center gap-2">
                                <PhoneCall className="h-4 w-4 text-slate-400" />
                                {candidatePhone}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="grid flex-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Employment status</p>
                            <p className="mt-2 text-lg font-black text-slate-950">{employmentStatus}</p>
                            <p className="mt-1 text-sm text-slate-500">Hired candidates stay synced with your workspace dashboard.</p>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Recruiter notes</p>
                            <p className="mt-2 line-clamp-4 text-sm leading-6 text-slate-700">
                              {entry.application.recruiterNotes || "No recruiter notes added yet."}
                            </p>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Hiring manager notes</p>
                            <p className="mt-2 line-clamp-4 text-sm leading-6 text-slate-700">
                              {entry.application.hiringManagerNotes || "No hiring manager notes added yet."}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-col gap-4 border-t border-slate-200 pt-4 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200" onClick={() => downloadResume(candidate?.name || "candidate", entry.resume)}>
                            <Download className="h-4 w-4" />
                            Resume Access
                          </Button>
                          <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200" onClick={() => openNotesDialog(entry.application)}>
                            <MessageSquare className="h-4 w-4" />
                            Add Notes
                          </Button>
                          <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200" onClick={() => handleStatusChange(entry.application.id, "selected")}>
                            <UserCheck className="h-4 w-4" />
                            Update Stage
                          </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <Badge className="rounded-full border border-emerald-250 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase text-emerald-700">
                            {entry.recommendation.replace("_", " ")}
                          </Badge>
                          <Badge className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold uppercase text-slate-700">
                            Resume score {entry.resumeScore}%
                          </Badge>
                          <Link href={`/recruiter/candidates/${entry.application.applicantId}`}>
                            <Button className="h-9 bg-emerald-600 text-white hover:bg-emerald-700">
                              View Full Profile
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {filteredApplications.map((entry) => {
                const candidate = entry.candidate
                const profile = entry.profile
                const status = entry.status
                const appliedDate = formatDate(entry.application.appliedAt)
                const resume = entry.resume
                const candidateName = candidate?.name || "Unknown candidate"
                const jobTitle = entry.job?.title || entry.role

                return (
                  <Card
                    key={entry.application.id}
                    className="group overflow-hidden border-slate-200/80 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_50px_rgba(16,24,40,0.08)]"
                  >
                    <CardContent className="p-5">
                      <div className="flex flex-col gap-5">
                        <div className="flex items-start gap-4">
                          <Avatar className="h-14 w-14 border border-emerald-200/70">
                            <AvatarImage src={entry.avatarUrl} alt={candidateName} />
                            <AvatarFallback className="bg-emerald-50 font-black text-emerald-700">
                              {candidateName
                                .split(" ")
                                .map((part) => part[0])
                                .slice(0, 2)
                                .join("")
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>

                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-lg font-black text-slate-950">{candidateName}</h3>
                              <Badge className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase ${statusBadgeClass(status)}`}>
                                {statusLabel(status)}
                              </Badge>
                            </div>
                            <p className="text-sm font-semibold text-emerald-700">{jobTitle}</p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-500">
                              <span className="flex items-center gap-1.5">
                                <MapPin className="h-4 w-4 text-slate-400" />
                                {entry.location}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Calendar className="h-4 w-4 text-slate-400" />
                                Applied {appliedDate}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Briefcase className="h-4 w-4 text-slate-400" />
                                Resume score {entry.resumeScore}%
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">AI match rating</p>
                            <div className="mt-2 flex items-end gap-2">
                              <span className="text-xl font-black text-slate-950 uppercase">{entry.recommendation.replace("_", " ")}</span>
                            </div>
                          </div>
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Skills summary</p>
                            <p className="mt-2 text-sm leading-6 text-slate-700">{getSkillsSummary(profile)}</p>
                          </div>
                        </div>

                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Resume access</p>
                            <p className="mt-2 text-sm text-slate-700">
                              {resume ? resume.fileName || "Candidate resume attached" : "No resume uploaded"}
                            </p>
                          </div>
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Current stage</p>
                            <p className="mt-2 text-sm font-semibold text-slate-900">{statusLabel(status)}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link href={`/recruiter/candidates/${entry.application.applicantId}`}>
                              <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200">
                                <Eye className="h-4 w-4" />
                                View Profile
                              </Button>
                            </Link>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-9 gap-2 border-slate-200"
                              onClick={() => downloadResume(candidateName, resume)}
                              disabled={!resume}
                            >
                              <Download className="h-4 w-4" />
                              Download Resume
                            </Button>
                            <Link href="/recruiter/settings?tab=interviews">
                              <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200">
                                <Calendar className="h-4 w-4" />
                                Schedule Interview
                              </Button>
                            </Link>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200" onClick={() => openNotesDialog(entry.application)}>
                              <MessageSquare className="h-4 w-4" />
                              Add Notes
                            </Button>
                            <a href={getCandidateContactLink(candidate || undefined, jobTitle)}>
                              <Button variant="outline" size="sm" className="h-9 gap-2 border-slate-200">
                                <Mail className="h-4 w-4" />
                                Contact Candidate
                              </Button>
                            </a>
                            {renderActionMenu(entry.application, status, candidate?.name, jobTitle)}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </section>
      </main>

      <Dialog open={notesOpen} onOpenChange={setNotesOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Recruiter Notes</DialogTitle>
            <DialogDescription>
              Add structured notes for the candidate record. These notes sync into the hiring pipeline and the
              company workspace hired feed.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Recruiter notes</Label>
              <Textarea
                value={recruiterNotes}
                onChange={(event) => setRecruiterNotes(event.target.value)}
                placeholder="Assessment notes, follow-up reminders, interview observations..."
                className="min-h-32"
              />
            </div>

            <div className="space-y-2">
              <Label>Hiring manager notes</Label>
              <Textarea
                value={hiringManagerNotes}
                onChange={(event) => setHiringManagerNotes(event.target.value)}
                placeholder="Leadership feedback, team fit notes, onboarding remarks..."
                className="min-h-32"
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setNotesOpen(false)}>
                Cancel
              </Button>
              <Button
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={saveNotes}
                disabled={isSavingNotes}
              >
                {isSavingNotes ? "Saving..." : "Save Notes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Right-Side Candidate Drawer */}
      <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
        <SheetContent className="w-full sm:max-w-xl md:max-w-2xl overflow-y-auto sm:border-l-slate-200 border-l-0 p-0">
          {drawerApplicant ? (
            <div className="h-full flex flex-col bg-slate-50">
              <div className="p-6 bg-white border-b border-slate-100 shrink-0">
                <div className="flex items-start gap-4">
                  <Avatar className="h-16 w-16 border border-emerald-200">
                    <AvatarImage src={drawerApplicant.avatarUrl} alt={drawerApplicant.candidate?.name || "Candidate"} />
                    <AvatarFallback className="bg-emerald-50 text-lg font-black text-emerald-700">
                      {(drawerApplicant.candidate?.name || "C")
                        .split(" ")
                        .map((part: string) => part[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h2 className="text-xl font-bold text-slate-900">{drawerApplicant.candidate?.name || "Candidate"}</h2>
                      <Badge className={`rounded-full border px-2 py-0.5 text-[10px] uppercase ${statusBadgeClass(drawerApplicant.status)}`}>
                        {statusLabel(drawerApplicant.status)}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium text-emerald-700 mb-1">{drawerApplicant.job?.title || drawerApplicant.role}</p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {drawerApplicant.candidate?.email}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {drawerApplicant.location}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-hidden flex flex-col">
                <Tabs value={drawerActiveTab} onValueChange={setDrawerActiveTab} className="flex-1 flex flex-col">
                  <div className="px-6 bg-white border-b border-slate-200 shrink-0">
                    <TabsList className="bg-transparent h-auto p-0 border-b-0 space-x-6">
                      <TabsTrigger 
                        value="ai-sheet" 
                        className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-600 data-[state=active]:shadow-none data-[state=active]:bg-transparent py-3 px-0 font-semibold"
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        AI Hiring Sheet
                      </TabsTrigger>
                      <TabsTrigger 
                        value="portfolio" 
                        className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-600 data-[state=active]:shadow-none data-[state=active]:bg-transparent py-3 px-0 font-semibold"
                      >
                        <Bot className="w-4 h-4 mr-2" />
                        AI Career Portfolio
                      </TabsTrigger>
                      <TabsTrigger 
                        value="profile" 
                        className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-600 data-[state=active]:shadow-none data-[state=active]:bg-transparent py-3 px-0 font-semibold"
                      >
                        <UserCheck className="w-4 h-4 mr-2" />
                        Applicant Profile
                      </TabsTrigger>
                      <TabsTrigger 
                        value="resume" 
                        className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-600 data-[state=active]:shadow-none data-[state=active]:bg-transparent py-3 px-0 font-semibold"
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Original Resume
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-6">
                    <TabsContent value="ai-sheet" className="mt-0 h-full">
                      {generatedSheets[drawerApplicant.application.id] ? (
                        <AIHiringSheetView 
                          sheet={generatedSheets[drawerApplicant.application.id]} 
                          isOutdated={false /* We could check against application.updatedAt here */}
                          onRegenerate={() => handleRegenerateSheet(drawerApplicant.application.id)}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                          <Bot className="w-12 h-12 text-slate-300 mb-4" />
                          <h3 className="text-lg font-bold text-slate-900 mb-2">No AI Sheet Generated</h3>
                          <p className="text-sm text-slate-500 mb-6 max-w-sm">
                            Generate an executive AI Hiring Sheet for this candidate to review their qualifications.
                          </p>
                          <Button 
                            onClick={() => handleRegenerateSheet(drawerApplicant.application.id)}
                            disabled={isRegeneratingSheet}
                            className="bg-emerald-600 hover:bg-emerald-700"
                          >
                            {isRegeneratingSheet ? "Generating..." : "Generate Sheet Now"}
                          </Button>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="portfolio" className="mt-0 h-full">
                      {isLoadingPortfolio ? (
                        <div className="flex justify-center items-center h-64 text-slate-500">
                          Loading AI Career Portfolio...
                        </div>
                      ) : portfolioError ? (
                        <div className="flex flex-col justify-center items-center h-64 text-center">
                          <Bot className="w-12 h-12 text-slate-300 mb-4" />
                          <h3 className="text-lg font-bold text-slate-900 mb-2">Access Restricted</h3>
                          <p className="text-sm text-slate-500 max-w-sm">
                            {portfolioError}
                          </p>
                          {portfolioError.includes("subscription") && (
                            <Link href="/recruiter/settings?tab=subscription">
                              <Button className="mt-4 bg-emerald-600 hover:bg-emerald-700">Upgrade Subscription</Button>
                            </Link>
                          )}
                        </div>
                      ) : drawerApplicantPortfolio ? (
                        <ApplicantPortfolioDocument portfolio={drawerApplicantPortfolio} />
                      ) : null}
                    </TabsContent>

                    <TabsContent value="profile" className="mt-0 space-y-6">
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 border-b pb-2">Experience Summary</h3>
                        <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                          {drawerApplicant.profile?.about || drawerApplicant.profile?.experience || "No details provided."}
                        </p>
                      </div>
                      
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 border-b pb-2">Skills</h3>
                        <div className="flex flex-wrap gap-2">
                          {drawerApplicant.skills.length > 0 ? (
                            drawerApplicant.skills.map((skill: string) => (
                              <Badge key={skill} variant="secondary" className="bg-slate-100">{skill}</Badge>
                            ))
                          ) : (
                            <span className="text-sm text-slate-500">No skills listed.</span>
                          )}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="resume" className="mt-0">
                      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm min-h-[400px]">
                        {drawerApplicant.resume ? (
                          drawerApplicant.resume.fileUrl ? (
                            <div className="flex flex-col items-center justify-center h-full">
                              <FileText className="w-12 h-12 text-emerald-500 mb-4" />
                              <h3 className="text-base font-semibold mb-2 text-slate-900">PDF Resume Available</h3>
                              <Button 
                                variant="outline" 
                                onClick={() => downloadResume(drawerApplicant.candidate?.name || "candidate", drawerApplicant.resume)}
                              >
                                <Download className="w-4 h-4 mr-2" /> Download Document
                              </Button>
                            </div>
                          ) : (
                            <pre className="text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                              {drawerApplicant.resume.content}
                            </pre>
                          )
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full text-slate-400">
                            <FileText className="w-12 h-12 mb-2" />
                            <p>No resume uploaded</p>
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-500">
              Loading...
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function ApplicantsPageContent() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <div className="animate-pulse text-slate-500">Loading...</div>
        </div>
      }
    >
      <ApplicantsContent />
    </Suspense>
  )
}


export default function ApplicantsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><p className="text-slate-500">Loading...</p></div>}>
      <ApplicantsPageContent />
    </Suspense>
  )
}
