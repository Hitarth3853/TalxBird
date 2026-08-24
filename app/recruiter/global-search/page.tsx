"use client"

import { useState, useMemo, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { useUser, ApplicantProfile } from "@/lib/user-context"
import { useSavedProfiles } from "@/lib/saved-profiles-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { TalentEvaluationDialog } from "@/components/talent-evaluation-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Search,
  MapPin,
  Briefcase,
  Star,
  CheckCircle2,
  Bookmark,
  BookmarkCheck,
  MessageSquare,
  ArrowLeft,
  Filter,
  Brain,
  Send,
  Share2,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
  Sparkles,
  GraduationCap,
  TrendingUp,
  Users,
  Eye,
  Zap,
  Check,
} from "lucide-react"

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────
function candidateAvatar(name: string, avatarUrl?: string) {
  if (avatarUrl && avatarUrl.startsWith("http")) return avatarUrl
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=10b981&color=fff&size=128`
}

const EXPERIENCE_LEVELS = ["Any", "Entry Level", "Mid-Level", "Senior", "Lead", "Director"]
const AVAILABILITY_OPTIONS = ["Any", "Immediately", "2 weeks", "1 month", "3 months"]
const SORT_OPTIONS = [
  { value: "match", label: "Best Match" },
  { value: "recent", label: "Most Recent" },
  { value: "availability", label: "Availability" },
  { value: "name", label: "Name A–Z" },
]
const QUICK_FILTERS = [
  "React", "Python", "Node.js", "TypeScript", "Design", "AI/ML",
  "Product", "DevOps", "Java", "Data Science", "Mobile", "Backend",
]
const PAGE_SIZE = 12

// ─────────────────────────────────────────────────────────────────
// Main Page Content
// ─────────────────────────────────────────────────────────────────
function GlobalSearchPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get("q") || ""

  const { currentUser, users, jobs } = useUser()
  const { saveProfile, removeProfile, isProfileSaved, saveEvaluation, getEvaluation } = useSavedProfiles()

  // ── Search state ──────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  // KEY FIX: activeQuery starts as initialQuery — no second click needed
  const [activeQuery, setActiveQuery] = useState(initialQuery)

  // ── Filter state ──────────────────────────────────────────
  const [showFilters, setShowFilters] = useState(false)
  const [filterLocation, setFilterLocation] = useState("")
  const [filterExperience, setFilterExperience] = useState("Any")
  const [filterAvailability, setFilterAvailability] = useState("Any")
  const [filterSkill, setFilterSkill] = useState("")
  const [sortBy, setSortBy] = useState("match")
  const [currentPage, setCurrentPage] = useState(1)

  // ── UI state ──────────────────────────────────────────────
  const [evaluationCandidate, setEvaluationCandidate] = useState<any | null>(null)
  const [inviteCandidate, setInviteCandidate] = useState<string | null>(null)
  const [sharedCandidate, setSharedCandidate] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // ── Auth guard ────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser || currentUser.role !== "recruiter") {
      router.push("/")
    }
  }, [currentUser, router])

  // ── Sync searchQuery → activeQuery when URL changes ───────
  // This handles browser back/forward navigation
  useEffect(() => {
    const q = searchParams.get("q") || ""
    setSearchQuery(q)
    setActiveQuery(q)
    setCurrentPage(1)
  }, [searchParams])

  // ── Candidate pool ────────────────────────────────────────
  const applicants = useMemo(() => {
    return users.filter(u => u.role === "applicant")
  }, [users])

  // ── Search + filter + sort ────────────────────────────────
  const searchResults = useMemo(() => {
    let results = [...applicants]

    // Text search
    if (activeQuery.trim()) {
      const lowerQ = activeQuery.toLowerCase()
      results = results.filter(applicant => {
        const profile = applicant.profile as any
        const searchBlob = [
          applicant.name,
          applicant.email || "",
          profile?.title || "",
          profile?.location || "",
          profile?.about || "",
          profile?.experience || "",
          profile?.education || "",
          profile?.university || "",
          profile?.company || "",
          ...(profile?.skills || []),
          ...(profile?.languages || []),
          ...(profile?.certifications?.map((c: any) => c.name || c) || []),
        ].join(" ").toLowerCase()
        return searchBlob.includes(lowerQ)
      })
    }

    // Location filter
    if (filterLocation.trim()) {
      const lLoc = filterLocation.toLowerCase()
      results = results.filter(a => {
        const loc = ((a.profile as ApplicantProfile)?.location || "").toLowerCase()
        return loc.includes(lLoc)
      })
    }

    // Experience level filter
    if (filterExperience !== "Any") {
      results = results.filter(a => {
        const level = ((a.profile as ApplicantProfile)?.experience_level || "").toLowerCase()
        return level.includes(filterExperience.toLowerCase())
      })
    }

    // Availability filter
    if (filterAvailability !== "Any") {
      results = results.filter(a => {
        const avail = ((a.profile as any)?.availability || "")
        return avail === filterAvailability
      })
    }

    // Skill filter
    if (filterSkill.trim()) {
      const lSkill = filterSkill.toLowerCase()
      results = results.filter(a => {
        const skills = ((a.profile as any)?.skills || []) as string[]
        return skills.some(s => s.toLowerCase().includes(lSkill))
      })
    }

    // Sort
    results.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name)
      if (sortBy === "availability") {
        const order = ["Immediately", "2 weeks", "1 month", "3 months"]
        const aIdx = order.indexOf((a.profile as any)?.availability || "") 
        const bIdx = order.indexOf((b.profile as any)?.availability || "")
        return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx)
      }
      if (sortBy === "match") {
        return getMatchScore(b.id) - getMatchScore(a.id)
      }
      return 0
    })

    return results
  }, [applicants, activeQuery, filterLocation, filterExperience, filterAvailability, filterSkill, sortBy])

  // ── Pagination ────────────────────────────────────────────
  const totalPages = Math.ceil(searchResults.length / PAGE_SIZE)
  const paginatedResults = searchResults.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // ── Handlers ──────────────────────────────────────────────
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    setActiveQuery(trimmed)
    setCurrentPage(1)
    const url = new URL(window.location.href)
    url.searchParams.set("q", trimmed)
    window.history.replaceState({}, "", url)
  }

  const handleQuickFilter = (keyword: string) => {
    setSearchQuery(keyword)
    setActiveQuery(keyword)
    setCurrentPage(1)
    const url = new URL(window.location.href)
    url.searchParams.set("q", keyword)
    window.history.replaceState({}, "", url)
  }

  const toggleSave = (candidateId: string) => {
    if (isProfileSaved(candidateId)) {
      removeProfile(candidateId)
    } else {
      saveProfile(candidateId, "Global Search")
    }
  }

  const handleShareProfile = (candidateId: string) => {
    const url = `${window.location.origin}/recruiter/candidates/${candidateId}`
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(candidateId)
      setTimeout(() => setCopiedId(null), 2000)
    })
  }

  const clearFilters = () => {
    setFilterLocation("")
    setFilterExperience("Any")
    setFilterAvailability("Any")
    setFilterSkill("")
  }

  const hasActiveFilters = filterLocation || filterExperience !== "Any" || filterAvailability !== "Any" || filterSkill

  // Match score (deterministic pseudo-random per candidate)
  const getMatchScore = (candidateId: string) => {
    let base = 60
    base += (candidateId.charCodeAt(0) + candidateId.charCodeAt(candidateId.length - 1)) % 35
    return Math.min(99, base)
  }

  if (!currentUser || currentUser.role !== "recruiter") return null

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <DashboardHeader type="recruiter" />

      <main className="container mx-auto px-4 py-8 max-w-7xl space-y-6">

        {/* ── Page Header ── */}
        <div className="flex items-center gap-4">
          <Link href="/recruiter">
            <Button variant="ghost" size="icon" className="h-9 w-9 border border-border">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-black tracking-tight text-foreground">Global Talent Search</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1">
                <Zap className="w-3 h-3" /> AI-Powered
              </span>
            </div>
            <p className="text-muted-foreground text-sm">
              Discover and source candidates across the entire TalxBird network.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
            <Users className="w-4 h-4" />
            <span><strong className="text-foreground">{applicants.length}</strong> candidates in network</span>
          </div>
        </div>

        {/* ── Search Bar ── */}
        <Card className="bg-card border-border shadow-sm">
          <CardContent className="p-4 md:p-5">
            <form onSubmit={handleSearch} className="flex flex-col gap-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Refine search: name, skill, title, company, university..."
                    className="pl-12 h-12 text-base bg-secondary/30 border-border"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-12 px-4 border-border gap-2 ${hasActiveFilters ? "border-primary/50 text-primary bg-primary/5" : ""}`}
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                  {hasActiveFilters && (
                    <span className="w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                      !
                    </span>
                  )}
                </Button>
                <Button type="submit" className="h-12 px-6 text-base bg-emerald-600 hover:bg-emerald-700 text-white font-bold border-none gap-2">
                  <Search className="w-4 h-4" />
                  Search
                </Button>
              </div>

              {/* Quick filters */}
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" /> Quick:
                </span>
                {QUICK_FILTERS.map(kw => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => handleQuickFilter(kw)}
                    className={`text-[11px] px-2.5 py-1 rounded-full border font-medium transition-all ${
                      activeQuery === kw
                        ? "bg-primary text-white border-primary"
                        : "bg-secondary/50 text-muted-foreground hover:bg-primary/10 hover:text-primary border-border/40"
                    }`}
                  >
                    {kw}
                  </button>
                ))}
                {activeQuery && (
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(""); setActiveQuery(""); setCurrentPage(1) }}
                    className="text-[11px] px-2.5 py-1 rounded-full border border-rose-200 text-rose-600 hover:bg-rose-50 font-medium transition-all flex items-center gap-1 ml-auto"
                  >
                    <X className="w-3 h-3" /> Clear
                  </button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* ── Advanced Filters Panel ── */}
        {showFilters && (
          <Card className="bg-card border-border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Filter className="w-4 h-4 text-primary" />
                  Advanced Filters
                </h3>
                {hasActiveFilters && (
                  <button onClick={clearFilters} className="text-xs text-rose-500 hover:text-rose-600 font-semibold flex items-center gap-1">
                    <X className="w-3 h-3" /> Clear all
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Location */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Location
                  </label>
                  <Input
                    value={filterLocation}
                    onChange={e => setFilterLocation(e.target.value)}
                    placeholder="City, country, remote..."
                    className="h-9 text-sm"
                  />
                </div>

                {/* Experience Level */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Experience Level
                  </label>
                  <select
                    value={filterExperience}
                    onChange={e => setFilterExperience(e.target.value)}
                    className="w-full h-9 rounded-md border border-border bg-background text-sm px-3 text-foreground"
                  >
                    {EXPERIENCE_LEVELS.map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>

                {/* Availability */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Star className="w-3 h-3" /> Availability
                  </label>
                  <select
                    value={filterAvailability}
                    onChange={e => setFilterAvailability(e.target.value)}
                    className="w-full h-9 rounded-md border border-border bg-background text-sm px-3 text-foreground"
                  >
                    {AVAILABILITY_OPTIONS.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>

                {/* Skill */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Skill Filter
                  </label>
                  <Input
                    value={filterSkill}
                    onChange={e => setFilterSkill(e.target.value)}
                    placeholder="e.g. Kubernetes, Figma..."
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              {/* Sort */}
              <div className="mt-4 flex items-center gap-3 flex-wrap border-t border-border pt-4">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Sort by:</span>
                <div className="flex gap-2 flex-wrap">
                  {SORT_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setSortBy(opt.value)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-semibold border transition-all ${
                        sortBy === opt.value
                          ? "bg-primary text-white border-primary"
                          : "bg-secondary text-muted-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── Results Header ── */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {activeQuery ? (
              <span>
                Found <strong className="text-foreground">{searchResults.length}</strong> candidate{searchResults.length !== 1 ? "s" : ""} matching{" "}
                <span className="font-semibold text-primary">"{activeQuery}"</span>
              </span>
            ) : (
              <span>
                Showing <strong className="text-foreground">{searchResults.length}</strong> candidates in the TalxBird network
              </span>
            )}
          </div>
          {totalPages > 1 && (
            <span className="text-xs text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
          )}
        </div>

        {/* ── Candidate Grid ── */}
        {paginatedResults.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginatedResults.map(candidate => {
                const profile = candidate.profile as any
                const saved = isProfileSaved(candidate.id)
                const score = getMatchScore(candidate.id)
                const hasEvaluation = !!getEvaluation(candidate.id)
                const evaluation = getEvaluation(candidate.id)

                return (
                  <Card
                    key={candidate.id}
                    className="bg-card border-border shadow-sm hover:shadow-md hover:border-primary/20 transition-all flex flex-col h-full relative overflow-hidden group"
                  >
                    {/* Top accent bar */}
                    <div className={`absolute top-0 inset-x-0 h-0.5 ${
                      score >= 85 ? "bg-gradient-to-r from-emerald-400 to-teal-400"
                      : score >= 70 ? "bg-gradient-to-r from-blue-400 to-indigo-400"
                      : "bg-gradient-to-r from-amber-400 to-orange-400"
                    }`} />

                    <CardContent className="p-5 flex flex-col flex-1 pt-6">

                      {/* Candidate header */}
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <img
                              src={candidateAvatar(candidate.name, profile?.avatar)}
                              alt={candidate.name}
                              className="w-12 h-12 rounded-full border border-border bg-secondary object-cover"
                            />
                            {profile?.availability === "Immediately" && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-card" title="Available immediately" />
                            )}
                          </div>
                          <div>
                            <h3 className="font-bold text-base text-foreground leading-tight flex items-center gap-1.5">
                              {candidate.name}
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                            </h3>
                            <p className="text-xs font-medium text-muted-foreground mt-0.5 line-clamp-1">
                              {profile?.title || "Professional"}
                            </p>
                          </div>
                        </div>

                        {/* AI Match + Evaluation badge */}
                        <div className="flex flex-col items-end gap-1">
                          <div className={`flex flex-col items-center justify-center rounded-lg px-2 py-1 border ${
                            score >= 85 ? "bg-emerald-50 border-emerald-100"
                            : score >= 70 ? "bg-blue-50 border-blue-100"
                            : "bg-amber-50 border-amber-100"
                          }`}>
                            <span className={`font-black text-sm ${
                              score >= 85 ? "text-emerald-700" : score >= 70 ? "text-blue-700" : "text-amber-700"
                            }`}>{score}%</span>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Match</span>
                          </div>
                          {hasEvaluation && evaluation && (
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                              evaluation.recommendation === "hire" ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : evaluation.recommendation === "consider" ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}>
                              {evaluation.recommendation === "hire" ? "✓ Hire" : evaluation.recommendation === "consider" ? "~ Consider" : "✗ Pass"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Meta info */}
                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-3">
                        {profile?.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {profile.location}
                          </span>
                        )}
                        {profile?.experience_level && (
                          <span className="flex items-center gap-1">
                            <Briefcase className="w-3 h-3" />
                            {profile.experience_level}
                          </span>
                        )}
                        {profile?.availability && (
                          <span className={`flex items-center gap-1 font-semibold px-1.5 py-0.5 rounded ${
                            profile.availability === "Immediately"
                              ? "text-emerald-700 bg-emerald-50"
                              : "text-muted-foreground bg-secondary/50"
                          }`}>
                            <Star className="w-3 h-3" />
                            {profile.availability}
                          </span>
                        )}
                        {profile?.university && (
                          <span className="flex items-center gap-1">
                            <GraduationCap className="w-3 h-3" />
                            {profile.university}
                          </span>
                        )}
                      </div>

                      {/* Skills */}
                      {profile?.skills && profile.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-4 flex-1">
                          {profile.skills.slice(0, 4).map((skill: string) => (
                            <Badge key={skill} variant="secondary" className="bg-secondary/60 font-normal text-xs hover:bg-secondary">
                              {skill}
                            </Badge>
                          ))}
                          {profile.skills.length > 4 && (
                            <Badge variant="secondary" className="bg-secondary/40 font-normal text-xs text-muted-foreground">
                              +{profile.skills.length - 4} more
                            </Badge>
                          )}
                        </div>
                      )}

                      {/* Evaluation summary if exists */}
                      {hasEvaluation && evaluation && (
                        <div className="mb-3 p-2.5 rounded-lg bg-primary/5 border border-primary/15 text-xs text-muted-foreground">
                          <span className="font-semibold text-primary">AI Eval:</span> {evaluation.overallScore}/100 for{" "}
                          <span className="font-medium">{evaluation.targetRole}</span>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div className="mt-auto pt-3 border-t border-border space-y-2">
                        {/* Row 1: Primary actions */}
                        <div className="flex items-center gap-2">
                          <Link href={`/recruiter/candidates/${candidate.id}`} className="flex-1">
                            <Button variant="outline" size="sm" className="w-full h-8 text-xs font-semibold border-border gap-1.5">
                              <Eye className="w-3.5 h-3.5" />
                              View Profile
                            </Button>
                          </Link>
                          <Button
                            variant={saved ? "default" : "outline"}
                            size="sm"
                            className={`h-8 px-3 text-xs font-semibold gap-1.5 transition-all ${
                              saved
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white border-none"
                                : "border-border hover:border-emerald-400 hover:text-emerald-600"
                            }`}
                            onClick={() => toggleSave(candidate.id)}
                          >
                            {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                            {saved ? "Saved" : "Save"}
                          </Button>
                        </div>

                        {/* Row 2: Secondary actions */}
                        <div className="flex items-center gap-1.5">
                          {/* AI Analyze */}
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 h-8 text-xs font-semibold border-border hover:border-primary/40 hover:text-primary hover:bg-primary/5 gap-1.5 transition-all"
                            onClick={() => setEvaluationCandidate(candidate)}
                          >
                            <Brain className="w-3.5 h-3.5" />
                            AI Analyze
                          </Button>

                          {/* Invite to Apply */}
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 h-8 text-xs font-semibold border-border hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 gap-1.5 transition-all"
                            onClick={() => setInviteCandidate(inviteCandidate === candidate.id ? null : candidate.id)}
                          >
                            <Send className="w-3.5 h-3.5" />
                            Invite
                          </Button>

                          {/* Message */}
                          <Link href={`/recruiter/candidates/${candidate.id}?action=message`}>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 border border-border hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
                              title="Message candidate"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </Button>
                          </Link>

                          {/* Share */}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 border border-border hover:border-teal-300 hover:text-teal-600 hover:bg-teal-50 transition-all"
                            onClick={() => handleShareProfile(candidate.id)}
                            title="Copy profile link"
                          >
                            {copiedId === candidate.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                          </Button>
                        </div>

                        {/* Invite panel */}
                        {inviteCandidate === candidate.id && (
                          <div className="bg-secondary/30 rounded-lg p-3 border border-border space-y-2 animate-in slide-in-from-bottom-2 duration-200">
                            <p className="text-xs font-bold text-foreground">Invite to apply for:</p>
                            <div className="space-y-1 max-h-32 overflow-y-auto">
                              {jobs.filter(j => j.recruiterId === currentUser?.id && j.status === "active")
                                .slice(0, 5)
                                .map(job => (
                                  <button
                                    key={job.id}
                                    className="w-full text-left text-xs p-2 rounded-md hover:bg-primary/10 hover:text-primary border border-transparent hover:border-primary/20 transition-all font-medium"
                                    onClick={() => {
                                      // In production: POST /invitations { candidateId, jobId }
                                      setInviteCandidate(null)
                                    }}
                                  >
                                    {job.title}
                                  </button>
                                ))}
                              {jobs.filter(j => j.recruiterId === currentUser?.id && j.status === "active").length === 0 && (
                                <p className="text-xs text-muted-foreground p-1">No active job postings. <Link href="/recruiter/post-job" className="text-primary underline">Post a job</Link></p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* ── Pagination ── */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => { setCurrentPage(p => p - 1); window.scrollTo({ top: 0, behavior: "smooth" }) }}
                  className="gap-1"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </Button>

                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let page = i + 1
                    if (totalPages > 5) {
                      if (currentPage > 3) page = currentPage - 2 + i
                      page = Math.min(page, totalPages - 4 + i)
                      page = Math.max(page, i + 1)
                    }
                    return (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        className={`w-9 h-9 p-0 ${currentPage === page ? "bg-primary text-white" : ""}`}
                        onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: "smooth" }) }}
                      >
                        {page}
                      </Button>
                    )
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages}
                  onClick={() => { setCurrentPage(p => p + 1); window.scrollTo({ top: 0, behavior: "smooth" }) }}
                  className="gap-1"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-24 bg-card border border-border rounded-xl shadow-sm">
            <Search className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-foreground">No candidates found</h3>
            <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
              {activeQuery
                ? `No candidates match "${activeQuery}". Try different keywords, or clear filters.`
                : "Start searching to discover candidates across the TalxBird network."}
            </p>
            {activeQuery && (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => { setSearchQuery(""); setActiveQuery(""); clearFilters() }}
              >
                Clear Search
              </Button>
            )}
          </div>
        )}

        {/* Share copied toast */}
        {copiedId && (
          <div className="fixed bottom-6 right-6 bg-foreground text-background px-4 py-3 rounded-xl shadow-xl text-sm font-semibold flex items-center gap-2 z-50 animate-in slide-in-from-bottom-4 duration-300">
            <Check className="w-4 h-4 text-emerald-400" />
            Profile link copied to clipboard!
          </div>
        )}
      </main>

      {/* ── Talent Evaluation Dialog ── */}
      {evaluationCandidate && (
        <TalentEvaluationDialog
          candidate={evaluationCandidate}
          onClose={() => setEvaluationCandidate(null)}
          onSaved={(evaluation) => {
            // Profile is already saved inside dialog
          }}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// Export with Suspense (required for useSearchParams)
// ─────────────────────────────────────────────────────────────────
export default function GlobalSearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Search className="w-6 h-6 text-primary" />
          </div>
          <p className="text-muted-foreground text-sm font-medium">Loading Talent Search...</p>
        </div>
      </div>
    }>
      <GlobalSearchPageContent />
    </Suspense>
  )
}
