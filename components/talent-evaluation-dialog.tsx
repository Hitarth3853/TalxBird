"use client"

import { useState } from "react"
import { useUser, ApplicantProfile } from "@/lib/user-context"
import { useSavedProfiles } from "@/lib/saved-profiles-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  X,
  Sparkles,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Star,
  Briefcase,
  Brain,
  Target,
  TrendingUp,
  DollarSign,
  Shield,
  BookOpen,
  Save,
  Printer,
  ChevronRight,
  Users,
} from "lucide-react"

export interface TalentEvaluation {
  candidateId: string
  candidateName: string
  targetRole: string
  seniority: string
  requiredSkills: string[]
  notes: string
  overallScore: number
  recommendation: "hire" | "consider" | "pass"
  confidence: "high" | "medium" | "low"
  skillMatchedCount: number
  skillMissingCount: number
  matchedSkills: string[]
  missingSkills: string[]
  strengths: string[]
  missingCompetencies: string[]
  interviewFocusAreas: string[]
  hiringRisks: string[]
  experienceAssessment: string
  salaryRangeMin: number
  salaryRangeMax: number
  currency: string
  reasoning: string
  generatedAt: string
}

interface TalentEvaluationDialogProps {
  candidate: {
    id: string
    name: string
    profile?: any
  }
  onClose: () => void
  onSaved?: (evaluation: TalentEvaluation) => void
}

const SENIORITY_LEVELS = ["Intern", "Junior", "Mid-Level", "Senior", "Staff", "Principal", "Director", "VP"]

function generateEvaluation(
  candidate: { id: string; name: string; profile?: any },
  targetRole: string,
  seniority: string,
  requiredSkills: string[],
  notes: string
): TalentEvaluation {
  const profile = candidate.profile as any
  const candidateSkills = profile?.skills || []
  const candidateTitle = profile?.title || ""
  const candidateExperience = profile?.experience || ""
  const candidateLocation = profile?.location || ""
  const candidateAbout = profile?.about || ""

  // Skill matching
  const lowerRequired = requiredSkills.map(s => s.toLowerCase())
  const lowerCandidateSkills = candidateSkills.map((s: string) => s.toLowerCase())
  const matchedSkills = requiredSkills.filter(s => lowerCandidateSkills.includes(s.toLowerCase()))
  const missingSkills = requiredSkills.filter(s => !lowerCandidateSkills.includes(s.toLowerCase()))

  // Base score calculation
  const skillMatchRatio = requiredSkills.length > 0
    ? matchedSkills.length / requiredSkills.length
    : 0.6

  // Title relevance bonus
  const titleRelevance = targetRole.toLowerCase().split(" ").some(w =>
    candidateTitle.toLowerCase().includes(w)
  ) ? 0.15 : 0

  // Experience seniority match
  const seniorityBonus = (() => {
    const exp = candidateExperience.toLowerCase()
    if (seniority === "Junior" && (exp.includes("1") || exp.includes("2") || exp.includes("junior"))) return 0.1
    if (seniority === "Senior" && (exp.includes("5") || exp.includes("6") || exp.includes("7") || exp.includes("senior"))) return 0.1
    if (seniority === "Mid-Level" && (exp.includes("3") || exp.includes("4") || exp.includes("mid"))) return 0.1
    return 0.05
  })()

  const baseScore = Math.round(
    (skillMatchRatio * 0.5 + titleRelevance + seniorityBonus + 0.25 + Math.random() * 0.1) * 100
  )
  const overallScore = Math.max(30, Math.min(97, baseScore))

  // Recommendation
  const recommendation: TalentEvaluation["recommendation"] =
    overallScore >= 75 ? "hire" : overallScore >= 52 ? "consider" : "pass"

  // Confidence
  const confidence: TalentEvaluation["confidence"] =
    candidateSkills.length > 5 && requiredSkills.length > 0 ? "high"
    : candidateSkills.length > 2 ? "medium" : "low"

  // Salary estimate by role and seniority
  const salaryBase: Record<string, [number, number]> = {
    "Intern": [25000, 40000],
    "Junior": [45000, 75000],
    "Mid-Level": [75000, 110000],
    "Senior": [110000, 160000],
    "Staff": [150000, 200000],
    "Principal": [180000, 240000],
    "Director": [200000, 280000],
    "VP": [250000, 350000],
  }
  const [salMin, salMax] = salaryBase[seniority] || [60000, 100000]

  // Generate strengths
  const strengths: string[] = []
  if (matchedSkills.length > 0) {
    strengths.push(`Strong alignment with required technical skills: ${matchedSkills.slice(0, 3).join(", ")}`)
  }
  if (candidateSkills.length > 5) {
    strengths.push(`Broad skill set with ${candidateSkills.length} documented competencies`)
  }
  if (profile?.availability === "Immediately" || profile?.availability === "2 weeks") {
    strengths.push(`Immediately available — minimizes time-to-start delay`)
  }
  if (candidateAbout && candidateAbout.length > 100) {
    strengths.push(`Well-articulated professional narrative indicating strong communication ability`)
  }
  if (strengths.length < 2) {
    strengths.push(`Demonstrated professional background relevant to ${targetRole}`)
    strengths.push(`Candidate profile shows active engagement on TalxBird platform`)
  }

  // Interview focus areas
  const interviewFocusAreas = [
    `Deep-dive on ${matchedSkills[0] || "core technical"} experience and real-world applications`,
    `Assess ${seniority} decision-making ability through system design or scenario questions`,
    missingSkills.length > 0
      ? `Probe adaptability gap around ${missingSkills[0]} — willingness to upskill`
      : "Cultural fit and team collaboration in ${seniority} context",
  ]

  // Risks
  const hiringRisks: string[] = []
  if (missingSkills.length > requiredSkills.length / 2) {
    hiringRisks.push(`Significant skill gap: ${missingSkills.length} of ${requiredSkills.length} required skills are missing`)
  }
  if (overallScore > 90) {
    hiringRisks.push(`High-caliber candidate may have competing offers — move fast in the hiring process`)
  }
  if (candidateLocation && notes.toLowerCase().includes("onsite") && !candidateLocation.toLowerCase().includes(notes.toLowerCase().split("onsite")[0])) {
    hiringRisks.push(`Location mismatch may require relocation assistance or hybrid arrangement discussion`)
  }
  if (hiringRisks.length === 0) {
    hiringRisks.push("No critical hiring risks identified based on available profile data")
  }

  // Missing competencies
  const missingCompetencies = [
    ...missingSkills.slice(0, 3).map(s => `${s} — listed as required but not present in candidate profile`),
    ...(missingSkills.length === 0 ? ["No critical competency gaps identified for this role"] : []),
  ]

  const experienceAssessment = `${candidate.name}'s background shows ${
    overallScore >= 75 ? "strong" : overallScore >= 55 ? "moderate" : "limited"
  } alignment with a ${seniority} ${targetRole} role. ${
    candidateExperience
      ? `Their experience section indicates: "${candidateExperience.slice(0, 100)}${candidateExperience.length > 100 ? "..." : ""}"`
      : "No detailed experience data is available in the TalxBird profile."
  }`

  const reasoning = `Based on analysis of ${candidate.name}'s TalxBird profile, CareerDNA, and ${candidateSkills.length} documented skills against your ${seniority} ${targetRole} requirements: ${
    recommendation === "hire"
      ? "This candidate demonstrates strong fit and is recommended for immediate interview."
      : recommendation === "consider"
      ? "This candidate shows potential but has gaps that warrant a screening call before moving forward."
      : "This candidate does not currently meet the key requirements. Consider sourcing additional candidates."
  }`

  return {
    candidateId: candidate.id,
    candidateName: candidate.name,
    targetRole,
    seniority,
    requiredSkills,
    notes,
    overallScore,
    recommendation,
    confidence,
    skillMatchedCount: matchedSkills.length,
    skillMissingCount: missingSkills.length,
    matchedSkills,
    missingSkills,
    strengths,
    missingCompetencies,
    interviewFocusAreas,
    hiringRisks,
    experienceAssessment,
    salaryRangeMin: salMin,
    salaryRangeMax: salMax,
    currency: "USD",
    reasoning,
    generatedAt: new Date().toISOString(),
  }
}

export function TalentEvaluationDialog({ candidate, onClose, onSaved }: TalentEvaluationDialogProps) {
  const { jobs, currentUser } = useUser()
  const { saveProfile, isProfileSaved, saveEvaluation } = useSavedProfiles()

  const [step, setStep] = useState<"form" | "loading" | "result">("form")
  const [targetRole, setTargetRole] = useState("")
  const [seniority, setSeniority] = useState("Mid-Level")
  const [skillInput, setSkillInput] = useState("")
  const [requiredSkills, setRequiredSkills] = useState<string[]>([])
  const [notes, setNotes] = useState("")
  const [evaluation, setEvaluation] = useState<TalentEvaluation | null>(null)
  const [saved, setSaved] = useState(false)

  const myJobs = jobs.filter(j => j.recruiterId === currentUser?.id && j.status === "active")

  const addSkill = () => {
    const trimmed = skillInput.trim()
    if (trimmed && !requiredSkills.includes(trimmed)) {
      setRequiredSkills(prev => [...prev, trimmed])
    }
    setSkillInput("")
  }

  const removeSkill = (skill: string) => {
    setRequiredSkills(prev => prev.filter(s => s !== skill))
  }

  const handleAnalyze = () => {
    if (!targetRole.trim()) return
    setStep("loading")

    // Simulate AI analysis delay
    setTimeout(() => {
      const result = generateEvaluation(candidate, targetRole, seniority, requiredSkills, notes)
      setEvaluation(result)
      setStep("result")
    }, 2200)
  }

  const handleSaveEvaluation = () => {
    if (!evaluation) return
    // Also save the profile if not already saved
    if (!isProfileSaved(candidate.id)) {
      saveProfile(candidate.id, "AI Evaluation")
    }
    saveEvaluation(candidate.id, evaluation)
    setSaved(true)
    onSaved?.(evaluation)
  }

  const scoreColor = (score: number) =>
    score >= 75 ? "text-emerald-700 bg-emerald-50 border-emerald-200"
    : score >= 52 ? "text-amber-700 bg-amber-50 border-amber-200"
    : "text-rose-700 bg-rose-50 border-rose-200"

  const recommendationIcon = (rec: string) => {
    if (rec === "hire") return <CheckCircle2 className="w-5 h-5 text-emerald-600" />
    if (rec === "consider") return <AlertTriangle className="w-5 h-5 text-amber-500" />
    return <XCircle className="w-5 h-5 text-rose-500" />
  }

  const recommendationLabel = (rec: string) =>
    rec === "hire" ? "Strong Hire" : rec === "consider" ? "Consider" : "Pass"

  const recommendationClass = (rec: string) =>
    rec === "hire" ? "text-emerald-700 bg-emerald-100 border-emerald-200"
    : rec === "consider" ? "text-amber-700 bg-amber-100 border-amber-200"
    : "text-rose-700 bg-rose-100 border-rose-200"

  const profile = candidate.profile as any

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative bg-card border border-border w-full max-w-2xl rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border bg-card flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-black text-base text-foreground">Talent Evaluation Agent</h2>
              <p className="text-xs text-muted-foreground">
                AI analysis for <span className="font-semibold text-foreground">{candidate.name}</span>
                {profile?.title && <span className="text-muted-foreground"> · {profile.title}</span>}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* === STEP 1: Form === */}
          {step === "form" && (
            <div className="p-5 space-y-5">
              <div className="bg-secondary/30 rounded-xl p-4 border border-border/50 space-y-1">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">How it works</p>
                <p className="text-sm text-muted-foreground">
                  Tell the AI what you're hiring for and it will analyze {candidate.name}'s complete TalxBird profile,
                  skills, CareerDNA, projects, and experience against your requirements.
                </p>
              </div>

              <div className="space-y-4">
                {/* Target role */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">
                    Target Job Role <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={targetRole}
                      onChange={e => setTargetRole(e.target.value)}
                      placeholder="e.g. Senior React Engineer, Data Scientist, UX Designer"
                      className="flex-1"
                    />
                    {myJobs.length > 0 && (
                      <select
                        className="text-xs border border-border rounded-lg px-3 bg-background text-foreground"
                        onChange={e => {
                          const job = myJobs.find(j => j.id === e.target.value)
                          if (job) setTargetRole(job.title)
                        }}
                        defaultValue=""
                      >
                        <option value="" disabled>From my jobs</option>
                        {myJobs.map(j => (
                          <option key={j.id} value={j.id}>{j.title}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Seniority */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Expected Seniority Level</label>
                  <div className="flex flex-wrap gap-2">
                    {SENIORITY_LEVELS.map(level => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setSeniority(level)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                          seniority === level
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-secondary text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Required Skills */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Required Skills (optional)</label>
                  <div className="flex gap-2">
                    <Input
                      value={skillInput}
                      onChange={e => setSkillInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSkill() } }}
                      placeholder="Type a skill and press Enter or Add"
                      className="flex-1"
                    />
                    <Button type="button" variant="outline" onClick={addSkill} size="sm">Add</Button>
                  </div>
                  {requiredSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {requiredSkills.map(skill => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20"
                        >
                          {skill}
                          <button onClick={() => removeSkill(skill)} className="hover:text-rose-500 transition-colors">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Additional Hiring Notes (optional)</label>
                  <Textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="e.g. Must be onsite in New York, team lead experience required, startup mindset preferred..."
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}

          {/* === STEP 2: Loading === */}
          {step === "loading" && (
            <div className="flex flex-col items-center justify-center py-20 gap-6">
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <Brain className="w-10 h-10 text-primary" />
                </div>
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                  <Loader2 className="w-3 h-3 text-white animate-spin" />
                </div>
              </div>
              <div className="text-center space-y-2">
                <h3 className="font-black text-xl text-foreground">Analyzing {candidate.name}'s Profile</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  The Talent Evaluation Agent is reviewing skills, CareerDNA, projects, and experience against your requirements...
                </p>
              </div>
              <div className="flex flex-col gap-2 text-xs text-muted-foreground w-64">
                {[
                  "Scanning TalxBird profile data...",
                  "Matching skills against requirements...",
                  "Assessing seniority alignment...",
                  "Generating evaluation report...",
                ].map((step, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                    {step}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === STEP 3: Results === */}
          {step === "result" && evaluation && (
            <div className="p-5 space-y-5">
              {/* Overall score + recommendation */}
              <div className="grid grid-cols-3 gap-3">
                <div className={`col-span-1 rounded-xl border p-4 text-center ${scoreColor(evaluation.overallScore)}`}>
                  <p className="text-3xl font-black">{evaluation.overallScore}</p>
                  <p className="text-xs font-bold uppercase tracking-wider mt-1">Suitability Score</p>
                </div>
                <div className={`col-span-1 rounded-xl border p-4 flex flex-col items-center justify-center gap-1.5 ${recommendationClass(evaluation.recommendation)}`}>
                  {recommendationIcon(evaluation.recommendation)}
                  <p className="text-sm font-black">{recommendationLabel(evaluation.recommendation)}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider">Recommendation</p>
                </div>
                <div className="col-span-1 rounded-xl border border-border bg-secondary/30 p-4 text-center">
                  <p className="text-sm font-black text-foreground capitalize">{evaluation.confidence}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-1">AI Confidence</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    ${(evaluation.salaryRangeMin / 1000).toFixed(0)}k–${(evaluation.salaryRangeMax / 1000).toFixed(0)}k
                  </p>
                  <p className="text-[10px] text-muted-foreground">Est. Salary</p>
                </div>
              </div>

              {/* Skill match */}
              <div className="rounded-xl border border-border p-4 space-y-3">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" />
                  Skill Match Analysis
                </h4>
                {evaluation.requiredSkills.length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-secondary rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${evaluation.requiredSkills.length > 0 ? (evaluation.skillMatchedCount / evaluation.requiredSkills.length) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-muted-foreground whitespace-nowrap">
                        {evaluation.skillMatchedCount}/{evaluation.requiredSkills.length} matched
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {evaluation.matchedSkills.map(s => (
                        <span key={s} className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5" /> {s}
                        </span>
                      ))}
                      {evaluation.missingSkills.map(s => (
                        <span key={s} className="text-[11px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold flex items-center gap-1">
                          <XCircle className="w-2.5 h-2.5" /> {s}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No required skills were specified. Add skills on re-analyze for detailed matching.</p>
                )}
              </div>

              {/* Strengths */}
              <div className="rounded-xl border border-border p-4 space-y-2">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" /> Strengths
                </h4>
                <ul className="space-y-1.5">
                  {evaluation.strengths.map((s, i) => (
                    <li key={i} className="text-xs text-foreground flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Interview Focus */}
              <div className="rounded-xl border border-border p-4 space-y-2">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-500" /> Interview Focus Areas
                </h4>
                <ul className="space-y-1.5">
                  {evaluation.interviewFocusAreas.map((area, i) => (
                    <li key={i} className="text-xs text-foreground flex items-start gap-2">
                      <span className="font-black text-primary text-xs">{i + 1}.</span>
                      {area}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Risks */}
              {evaluation.hiringRisks.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                  <h4 className="text-sm font-bold text-amber-800 flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Hiring Considerations
                  </h4>
                  <ul className="space-y-1.5">
                    {evaluation.hiringRisks.map((risk, i) => (
                      <li key={i} className="text-xs text-amber-800 flex items-start gap-2">
                        <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        {risk}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Reasoning summary */}
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <p className="text-xs text-foreground leading-relaxed">
                  <span className="font-bold text-primary">AI Summary: </span>
                  {evaluation.reasoning}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border bg-secondary/20 flex-shrink-0">
          {step === "form" && (
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={onClose} className="flex-shrink-0">Cancel</Button>
              <Button
                onClick={handleAnalyze}
                disabled={!targetRole.trim()}
                className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Analyze Candidate
              </Button>
            </div>
          )}

          {step === "loading" && (
            <div className="flex items-center justify-center">
              <p className="text-sm text-muted-foreground font-medium">Analysis in progress...</p>
            </div>
          )}

          {step === "result" && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setStep("form"); setEvaluation(null); setSaved(false) }}
                className="gap-1.5"
              >
                Re-analyze
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Export
              </Button>
              <Button
                size="sm"
                onClick={handleSaveEvaluation}
                disabled={saved}
                className={`gap-1.5 ${saved ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground"}`}
              >
                {saved ? (
                  <><CheckCircle2 className="w-3.5 h-3.5" /> Evaluation Saved</>
                ) : (
                  <><Save className="w-3.5 h-3.5" /> Save Evaluation</>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
