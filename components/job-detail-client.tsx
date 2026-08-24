"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useParams, useSearchParams } from "next/navigation"
import { useUser, RecruiterProfile, ApplicantProfile, ResumeData } from "@/lib/user-context"
import { formatRelativeTime, apiRequest } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  ArrowLeft, MapPin, Briefcase, Clock, Building2, DollarSign, Calendar, Share2,
  CheckCircle2, AlertCircle, FileText, Users, Flag, Bookmark, BookmarkCheck,
  Sparkles, Globe, ChevronRight, Star, Shield, Zap, Award, Target,
  GraduationCap, ListChecks, Gift, Timer, ClipboardList, Info, TrendingUp,
  ExternalLink, Mail, Phone, Eye, BarChart3, X, Check, Plus, Minus
} from "lucide-react"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { ReportModal } from "@/components/report-modal"
import { ShareJobModal } from "@/components/share-job-modal"

// ── helpers ─────────────────────────────────────────────────────────────────
const getCompanyLogo = (name: string) => {
  const n = name.toLowerCase()
  if (n.includes("google")) return "https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg"
  if (n.includes("microsoft")) return "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg"
  if (n.includes("nvidia")) return "https://upload.wikimedia.org/wikipedia/commons/2/21/Nvidia_logo.svg"
  if (n.includes("adobe")) return "https://upload.wikimedia.org/wikipedia/commons/8/8d/Adobe_Corporate_Logo.svg"
  if (n.includes("amazon")) return "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg"
  if (n.includes("apple")) return "https://upload.wikimedia.org/wikipedia/commons/1/1b/Apple_logo_grey.svg"
  if (n.includes("meta") || n.includes("facebook")) return "https://upload.wikimedia.org/wikipedia/commons/7/7b/Meta_Platforms_Inc._logo.svg"
  if (n.includes("netflix")) return "https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg"
  if (n.includes("uber")) return "https://upload.wikimedia.org/wikipedia/commons/c/cc/Uber_logo_2018.png"
  return null
}

const fmt = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })



// ── sub-components ───────────────────────────────────────────────────────────
const Section = ({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) => (
  <div className="py-7 border-b border-slate-100 last:border-0">
    <div className="flex items-center gap-2.5 mb-4">
      <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
        <Icon className="w-3.5 h-3.5 text-slate-600" />
      </div>
      <h2 className="text-[15px] font-bold text-slate-900 tracking-tight">{title}</h2>
    </div>
    {children}
  </div>
)

const Chip = ({ label, matched }: { label: string; matched?: boolean }) => (
  <span className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
    matched === true
      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
      : matched === false
      ? "bg-red-50 border-red-200 text-red-600"
      : "bg-slate-50 border-slate-200 text-slate-700"
  }`}>
    {matched === true && <Check className="w-3 h-3" />}
    {matched === false && <X className="w-3 h-3" />}
    {label}
  </span>
)

const MetaPill = ({ icon: Icon, text }: { icon: any; text: string }) => (
  <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-600 font-medium">
    <Icon className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
    {text}
  </span>
)

const SideCard = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm ${className}`}>
    {children}
  </div>
)

const SideCardHeader = ({ title }: { title: string }) => (
  <div className="px-5 py-4 border-b border-slate-100">
    <h3 className="text-[13px] font-bold text-slate-900 uppercase tracking-wider">{title}</h3>
  </div>
)

// ── main ─────────────────────────────────────────────────────────────────────
export function JobDetailClient({ initialJob }: { initialJob: any }) {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const { currentUser, jobs, applications, matches, users, applyToJob, updateResume } = useUser()

  const [coverLetter, setCoverLetter] = useState("")
  const [isApplying, setIsApplying] = useState(false)
  const [applyResult, setApplyResult] = useState<{ success: boolean; message: string } | null>(null)
  const [showApplyDialog, setShowApplyDialog] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showReportDialog, setShowReportDialog] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [tempResumeData, setTempResumeData] = useState<ResumeData | null>(null)
  const [resumeUploadError, setResumeUploadError] = useState("")

  const jobId = params.id as string
  const job = jobs.find(j => j.id === jobId) || initialJob

  // Track job view
  useEffect(() => {
    if (!job) return;
    
    // Attempt to grab source/campaign or use legacy 'ref'
    const sourceParam = searchParams.get("source") || searchParams.get("ref") || null
    const campaignParam = searchParams.get("campaign") || null
    
    if (sourceParam) sessionStorage.setItem("tb_job_source", sourceParam)
    if (campaignParam) sessionStorage.setItem("tb_job_campaign", campaignParam)
    
    // Hash IP/Agent locally or just rely on backend? We'll pass a random session hash if none exists
    let visitorHash = localStorage.getItem("tb_visitor_hash")
    if (!visitorHash) {
      visitorHash = Math.random().toString(36).substring(2) + Date.now().toString(36)
      localStorage.setItem("tb_visitor_hash", visitorHash)
    }

    const savedSource = sessionStorage.getItem("tb_job_source") || "Direct"
    const savedCampaign = sessionStorage.getItem("tb_job_campaign") || ""
    
    // Record view
    apiRequest(`/jobs/${jobId}/views`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: savedSource,
        campaign: savedCampaign,
        visitor_hash: visitorHash
      })
    }).catch(err => console.error("Failed to track view:", err))
  }, [jobId, job, searchParams])

  const hasApplied = currentUser
    ? applications.some(a => a.jobId === jobId && a.applicantId === currentUser.id)
    : false

  const hasResume = !!(currentUser?.profile as ApplicantProfile | undefined)?.resume?.fileName
  const recruiter = job ? users.find(u => u.id === job.recruiterId) : null
  const recruiterProfile = recruiter?.profile as RecruiterProfile | undefined
  const profile = currentUser?.profile as ApplicantProfile | undefined

  // ── AI Match computation ────────────────────────────────────────────────
  const realMatch = currentUser ? matches?.find(m => m.jobId === jobId) : null
  
  const userSkills = profile?.skills || []
  const mustHave = job?.mustHaveSkills || []
  const niceToHave = job?.niceToHaveSkills || []
  const allRequired = [...mustHave, ...niceToHave]
  
  // Real match returns a 0-1 score, we convert to percentage
  const aiScore = realMatch ? Math.round(realMatch.score * 100) : null
  
  let matchPct = aiScore
  if (matchPct === null) {
    const matchedFallback = userSkills.filter(s => allRequired.some(r => r.toLowerCase() === s.toLowerCase()))
    matchPct = allRequired.length > 0
      ? Math.min(97, Math.round((matchedFallback.length / allRequired.length) * 100))
      : 75
  }

  const matched = userSkills.filter((s: string) => allRequired.some((r: string) => r.toLowerCase() === s.toLowerCase()))
  const missing = mustHave.filter(s => !userSkills.some(u => u.toLowerCase() === s.toLowerCase()))
  
  const aiReason = realMatch?.reason?.overall_fit
  
  const isDeadlinePassed = job ? new Date() > new Date(job.deadline) : false
  const isFull = job?.maxApplicants ? (job.applicantsCount || 0) >= job.maxApplicants : false

  const currentJobMustHave = job?.mustHaveSkills || [];
  const currentTitleWords = (job?.title || "").toLowerCase().split(/\s+/).filter((w: string) => w.length > 3);
  
  const similarJobs = jobs
    .filter(j => j.id !== jobId && j.status === "active")
    .map(j => {
      let score = 0;
      
      // Match department and type
      if (j.department === job?.department) score += 2;
      if (j.type === job?.type) score += 1;
      
      // Match skills
      const jMustHave = j.mustHaveSkills || [];
      const sharedSkills = jMustHave.filter((s: string) => currentJobMustHave.some((cs: string) => cs.toLowerCase() === s.toLowerCase()));
      score += sharedSkills.length;
      
      // Match title keywords (e.g. 'Engineer', 'Manager')
      const jTitleWords = (j.title || "").toLowerCase().split(/\s+/);
      const sharedTitleWords = jTitleWords.filter(w => currentTitleWords.includes(w));
      score += sharedTitleWords.length * 2;
      
      return { job: j, score };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(item => item.job);

  const applicantCount = job?.applicants_count ?? applications.filter(a => a.jobId === jobId).length

  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setResumeUploadError("")
    if (file.size > 5 * 1024 * 1024) { setResumeUploadError("File must be under 5MB"); return }
    const reader = new FileReader()
    reader.onload = () => {
      setTempResumeData({ fileName: file.name, content: typeof reader.result === "string" ? reader.result : "", uploadedAt: new Date().toISOString() })
    }
    file.type.startsWith("text/") || file.name.endsWith(".txt") ? reader.readAsText(file) : reader.readAsDataURL(file)
  }

  const handleApply = async () => {
    if (!currentUser) { router.push("/login"); return }
    if (!hasResume && !tempResumeData) { setResumeUploadError("Please upload a resume to apply."); return }
    setIsApplying(true); setApplyResult(null)
    try {
      if (!hasResume && tempResumeData) await updateResume(tempResumeData)
      const result = await applyToJob(jobId, coverLetter)
      setApplyResult(result)
      if (result.success) { setShowApplyDialog(false); setCoverLetter(""); setTempResumeData(null) }
    } catch (err: any) {
      setApplyResult({ success: false, message: err?.message || "Failed to submit application." })
    } finally { setIsApplying(false) }
  }

  const handleShare = () => {
    setShowShareModal(true)
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center bg-white rounded-3xl p-12 shadow-sm border border-slate-200 max-w-sm">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-8 h-8 text-slate-400" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">Job Not Found</h1>
          <p className="text-sm text-slate-500 mb-6">This posting may have been removed or expired.</p>
          <Link href={currentUser?.role === 'recruiter' ? '/recruiter' : currentUser?.role === 'applicant' ? '/applicant' : '/jobs'}>
            <Button className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl">
              {currentUser?.role === 'recruiter' || currentUser?.role === 'applicant' ? 'Back to Dashboard' : 'Explore Jobs'}
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const logoUrl = getCompanyLogo(job.company)

  return (
    <div className="min-h-screen bg-slate-50/70">
      {/* ── Slim sticky nav bar ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-100 transition cursor-pointer bg-transparent"
            >
              <ArrowLeft className="w-4 h-4 text-slate-600" />
            </button>
            <Link href="/" className="flex items-center gap-2">
              <div className="w-7 h-7 bg-slate-900 rounded-lg flex items-center justify-center">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <span className="text-base font-bold text-slate-900">TalxBird</span>
            </Link>
          </div>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            <Link href="/applicant" className="px-3 py-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition font-medium">Dashboard</Link>
            <Link href="/applicant/jobs" className="px-3 py-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition font-medium">Find Jobs</Link>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSaved(p => !p)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer bg-white"
            >
              {isSaved ? <BookmarkCheck className="w-3.5 h-3.5 text-slate-900" /> : <Bookmark className="w-3.5 h-3.5" />}
              {isSaved ? "Saved" : "Save"}
            </button>
            <button onClick={handleShare} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer bg-white">
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-7">

          {/* ════════════════════════════════════════════════════════════════
              LEFT COLUMN
          ════════════════════════════════════════════════════════════════ */}
          <div className="min-w-0 space-y-5">

            {/* ── Hero Card ─────────────────────────────────────────────── */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              {/* Top strip */}
              <div className="h-1.5 bg-gradient-to-r from-slate-900 via-slate-700 to-slate-500" />

              <div className="p-7">
                {/* Company logo + title */}
                <div className="flex items-start gap-4 mb-5">
                  <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {logoUrl
                      ? <img src={logoUrl} alt={job.company} className="w-10 h-10 object-contain" />
                      : <span className="text-xl font-black text-slate-700">{job.company.charAt(0)}</span>
                    }
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <button
                        onClick={() => router.push(`/company/${encodeURIComponent(job.company.toLowerCase().replace(/ /g, '-'))}`)}
                        className="text-sm font-semibold text-slate-500 hover:text-slate-900 transition bg-transparent border-none cursor-pointer p-0"
                      >
                        {job.company}
                      </button>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                        <Shield className="w-2.5 h-2.5" /> Verified
                      </span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 leading-tight mb-3">{job.title}</h1>

                    {/* Meta pills */}
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      <MetaPill icon={MapPin} text={job.location} />
                      <MetaPill icon={Briefcase} text={job.type} />
                      <MetaPill icon={DollarSign} text={job.salary} />
                      <MetaPill icon={Users} text={`${applicantCount} applicants`} />
                      <MetaPill icon={Calendar} text={`Posted ${formatRelativeTime(job.postedAt)}`} />
                      {job.deadline && <MetaPill icon={Clock} text={`Deadline ${fmt(job.deadline)}`} />}
                    </div>
                  </div>
                </div>

                {/* Tags row */}
                <div className="flex flex-wrap gap-2 mb-6">
                  <span className="px-3 py-1 bg-slate-900 text-white text-xs font-bold rounded-full">{job.department}</span>
                  <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                    job.status === "active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-500"
                  }`}>
                    {job.status === "active" ? "🟢 Actively Hiring" : "Closed"}
                  </span>
                  {job.type === "Internship" && (
                    <span className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-full">Internship</span>
                  )}
                  {job.location.toLowerCase().includes("remote") && (
                    <span className="px-3 py-1 bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold rounded-full">🌐 Remote</span>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                  {currentUser?.role === "recruiter" ? null : 
                   isDeadlinePassed ? (
                    <button disabled className="px-6 py-2.5 bg-slate-100 text-slate-400 border border-slate-200 font-bold text-sm rounded-xl flex items-center gap-2 cursor-default">
                      Deadline Passed
                    </button>
                  ) : isFull ? (
                    <button disabled className="px-6 py-2.5 bg-slate-100 text-slate-400 border border-slate-200 font-bold text-sm rounded-xl flex items-center gap-2 cursor-default">
                      Position Filled
                    </button>
                  ) : job.status !== "active" ? (
                    <button disabled className="px-7 py-2.5 bg-slate-100 text-slate-400 font-bold text-sm rounded-xl cursor-not-allowed border-none">
                      Position Closed
                    </button>
                  ) : currentUser && hasApplied ? (
                    <button disabled className="px-6 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-sm rounded-xl flex items-center gap-2 cursor-default">
                      <CheckCircle2 className="w-4 h-4" /> Applied
                    </button>
                  ) : !currentUser ? (
                    <Link href={`/login?redirect=/jobs/${job.id}`}>
                      <button className="px-7 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl transition cursor-pointer border-none">
                        Sign in to Apply
                      </button>
                    </Link>
                  ) : (
                    <Dialog open={showApplyDialog} onOpenChange={setShowApplyDialog}>
                      <DialogTrigger asChild>
                        <button className="px-7 py-2.5 bg-slate-900 hover:bg-slate-800 active:bg-slate-700 text-white font-bold text-sm rounded-xl transition cursor-pointer border-none">
                          Apply Now
                        </button>
                      </DialogTrigger>
                      <DialogContent className="bg-white border-slate-200 max-w-lg">
                        <DialogHeader>
                          <DialogTitle className="text-slate-900 font-bold">Apply for {job.title}</DialogTitle>
                          <DialogDescription className="text-slate-500 text-sm">
                            Submit your application to {job.company}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-2">
                          {applyResult && !applyResult.success && (
                            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                              <AlertCircle className="w-4 h-4 flex-shrink-0" />{applyResult.message}
                            </div>
                          )}
                          {!hasResume && (
                            <div className="space-y-2">
                              <Label className="text-slate-800 font-semibold text-sm">Upload Resume <span className="text-red-500">*</span></Label>
                              <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-slate-400 transition bg-slate-50">
                                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                <p className="text-xs text-slate-500 mb-2">
                                  {tempResumeData ? `✓ ${tempResumeData.fileName}` : "PDF, DOC, DOCX up to 5MB"}
                                </p>
                                <Input type="file" accept=".txt,.pdf,.doc,.docx" onChange={handleResumeChange} className="text-xs cursor-pointer" />
                              </div>
                              {resumeUploadError && <p className="text-xs text-red-500 font-medium">{resumeUploadError}</p>}
                            </div>
                          )}
                          <div className="space-y-2">
                            <Label className="text-slate-800 font-semibold text-sm">Cover Letter <span className="text-slate-400 font-normal">(Optional)</span></Label>
                            <Textarea
                              placeholder="Tell the hiring team why you're excited about this role and what makes you a great fit..."
                              value={coverLetter}
                              onChange={e => setCoverLetter(e.target.value)}
                              rows={5}
                              className="text-sm resize-none rounded-xl border-slate-200 focus:border-slate-400"
                            />
                          </div>
                          <button
                            onClick={handleApply}
                            disabled={isApplying || (!hasResume && !tempResumeData)}
                            className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition cursor-pointer border-none"
                          >
                            {isApplying ? "Submitting..." : "Submit Application"}
                          </button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}

                  <button
                    onClick={() => setIsSaved(p => !p)}
                    className="px-4 py-2.5 border border-slate-200 text-slate-600 font-semibold text-sm rounded-xl hover:bg-slate-50 transition cursor-pointer bg-white flex items-center gap-1.5"
                  >
                    {isSaved ? <BookmarkCheck className="w-4 h-4 text-slate-900" /> : <Bookmark className="w-4 h-4" />}
                    {isSaved ? "Saved" : "Save Job"}
                  </button>
                  <button onClick={handleShare} className="px-4 py-2.5 border border-slate-200 text-slate-600 font-semibold text-sm rounded-xl hover:bg-slate-50 transition cursor-pointer bg-white flex items-center gap-1.5">
                    <Share2 className="w-4 h-4" />
                    Share
                  </button>
                  <button
                    onClick={() => setShowReportDialog(true)}
                    className="ml-auto px-4 py-2.5 border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-200 font-semibold text-sm rounded-xl hover:bg-red-50 transition cursor-pointer bg-white flex items-center gap-1.5"
                  >
                    <Flag className="w-4 h-4" /> Report
                  </button>
                </div>

                {applyResult?.success && (
                  <div className="mt-4 flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm font-medium">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />{applyResult.message}
                  </div>
                )}
              </div>
            </div>

            {/* ── AI Match Panel ─────────────────────────────────────────── */}
            {currentUser?.role === "applicant" && (
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h2 className="text-[14px] font-bold text-white">AI Match Analysis</h2>
                      <p className="text-[11px] text-slate-400">Based on your profile vs this role</p>
                    </div>
                    <div className="ml-auto text-right">
                      <div className="text-3xl font-black text-white">{matchPct}%</div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Match Score</div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-white/10 rounded-full h-2 mb-5">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all"
                      style={{ width: `${matchPct}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {matched.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider mb-2">✓ Matched Skills</p>
                        <div className="flex flex-wrap gap-1.5">
                          {matched.slice(0, 5).map(s => (
                            <span key={s} className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold rounded-full">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {missing.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-red-400 uppercase tracking-wider mb-2">✗ Missing Skills</p>
                        <div className="flex flex-wrap gap-1.5">
                          {missing.slice(0, 4).map((s: string) => (
                            <span key={s} className="px-2.5 py-1 bg-red-500/20 text-red-300 border border-red-500/30 text-[11px] font-semibold rounded-full">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {(aiReason || missing.length > 0) && (
                    <div className="mt-4 p-3 bg-white/5 border border-white/10 rounded-xl">
                      <p className="text-[11px] text-slate-300">
                        <span className="text-white font-bold">💡 AI Insight: </span>
                        {aiReason ? aiReason : `Add ${missing.slice(0, 2).join(", ")} to your profile skills to boost your match score.`}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Content Sections Card ──────────────────────────────────── */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm px-7">

              {/* Job Description */}
              <Section icon={FileText} title="Job Description">
                <p className="text-[14px] text-slate-600 leading-[1.85] whitespace-pre-wrap">{job.description}</p>
              </Section>

              {/* Key Responsibilities */}
              {job.responsibilities?.length > 0 && (
                <Section icon={ListChecks} title="Key Responsibilities">
                  <ul className="space-y-2.5">
                    {job.responsibilities.map((r: string, i: number) => (
                      <li key={i} className="flex items-start gap-3 text-[14px] text-slate-600 leading-relaxed">
                        <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-black text-slate-500 flex-shrink-0 mt-0.5">{i + 1}</span>
                        {r}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {/* Requirements */}
              {job.requirements?.length > 0 && (
                <Section icon={ClipboardList} title="Requirements">
                  <ul className="space-y-2">
                    {job.requirements.map((r: string, i: number) => (
                      <li key={i} className="flex items-start gap-3 text-[14px] text-slate-600 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {/* Must-have Skills */}
              {mustHave.length > 0 && (
                <Section icon={Zap} title="Required Skills">
                  <div className="flex flex-wrap gap-2">
                    {mustHave.map((s: string) => (
                      <Chip key={s} label={s} matched={userSkills.some(u => u.toLowerCase() === s.toLowerCase()) ? true : false} />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-3 flex items-center gap-1">
                    <Info className="w-3 h-3" /> Green = matched with your profile skills
                  </p>
                </Section>
              )}

              {/* Nice-to-have Skills */}
              {niceToHave.length > 0 && (
                <Section icon={Star} title="Preferred Skills">
                  <div className="flex flex-wrap gap-2">
                    {niceToHave.map((s: string) => <Chip key={s} label={s} />)}
                  </div>
                </Section>
              )}

              {/* Benefits */}
              {job.benefits?.length > 0 && (
                <Section icon={Gift} title="Benefits & Perks">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {job.benefits.map((b: string, i: number) => (
                      <div key={i} className="flex items-center gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                        <span className="text-[13px] text-slate-700 font-medium">{b}</span>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {/* Hiring Process */}
              <Section icon={TrendingUp} title="Hiring Process">
                <div className="flex items-center gap-0">
                  {["Application Review", "Screening Call", "Technical Round", "HR Interview", "Offer"].map((stage, i, arr) => (
                    <div key={i} className="flex items-center flex-1">
                      <div className="flex flex-col items-center text-center flex-1">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border-2 border-slate-200 flex items-center justify-center text-[11px] font-black text-slate-600 mb-1.5">
                          {i + 1}
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 leading-tight max-w-[60px]">{stage}</span>
                      </div>
                      {i < arr.length - 1 && <div className="h-0.5 bg-slate-200 flex-1 -mt-5" />}
                    </div>
                  ))}
                </div>
              </Section>

            </div>
          </div>

          {/* ════════════════════════════════════════════════════════════════
              RIGHT SIDEBAR
          ════════════════════════════════════════════════════════════════ */}
          <div className="space-y-4 lg:sticky lg:top-20 h-fit">

            {/* Quick Overview */}
            <SideCard>
              <SideCardHeader title="Job Overview" />
              <div className="px-5 py-4 space-y-3.5">
                {[
                  { icon: Calendar, label: "Posted", value: fmt(job.postedAt) },
                  { icon: Clock, label: "Deadline", value: job.deadline ? fmt(job.deadline) : "Open" },
                  { icon: Briefcase, label: "Employment Type", value: job.type },
                  { icon: DollarSign, label: "Salary / Stipend", value: job.salary },
                  { icon: MapPin, label: "Location", value: job.location },
                  { icon: Building2, label: "Department", value: job.department },
                  { icon: Users, label: "Applicants", value: `${applicantCount} applied` },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</p>
                      <p className="text-[13px] font-semibold text-slate-800 truncate">{value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Apply CTA repeated */}
              {(!currentUser || currentUser.role === "applicant") && !hasApplied && job.status === "active" && !isDeadlinePassed && !isFull && (
                <div className="px-5 pb-5">
                  <button
                    onClick={() => {
                      if (!currentUser) router.push(`/login?redirect=/jobs/${job.id}`)
                      else setShowApplyDialog(true)
                    }}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl transition cursor-pointer border-none"
                  >
                    {currentUser ? "Apply Now" : "Sign in to Apply"}
                  </button>
                </div>
              )}
              {hasApplied && (
                <div className="px-5 pb-5">
                  <div className="w-full py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-sm rounded-xl text-center flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Application Submitted
                  </div>
                </div>
              )}
            </SideCard>

            {/* About the Company */}
            <SideCard>
              <SideCardHeader title="About the Company" />
              <div className="px-5 py-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {logoUrl
                      ? <img src={logoUrl} alt={job.company} className="w-8 h-8 object-contain" />
                      : <span className="text-base font-black text-slate-700">{job.company.charAt(0)}</span>
                    }
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-bold text-slate-900">{job.company}</p>
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                        <Shield className="w-2 h-2" /> Verified
                      </span>
                    </div>
                    {recruiterProfile?.industry && (
                      <p className="text-[11px] text-slate-500">{recruiterProfile.industry}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 text-[12px] text-slate-600">
                  {recruiterProfile?.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{recruiterProfile.location}</span>
                    </div>
                  )}
                  {recruiterProfile?.companySize && (
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{recruiterProfile.companySize} employees</span>
                    </div>
                  )}
                  {recruiterProfile?.about && (
                    <p className="text-[12px] text-slate-500 leading-relaxed line-clamp-3 pt-1">{recruiterProfile.about}</p>
                  )}
                </div>

                <button
                  onClick={() => router.push(`/company/${encodeURIComponent(job.company.toLowerCase().replace(/ /g, '-'))}`)}
                  className="mt-4 w-full py-2 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer bg-white flex items-center justify-center gap-1.5"
                >
                  View Company Profile <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </SideCard>

            {/* Recruiter Info */}
            {recruiter && (
              <SideCard>
                <SideCardHeader title="Recruiter" />
                <div className="px-5 py-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-black text-white">{recruiter.name.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-slate-900">{recruiter.name}</p>
                      <p className="text-[11px] text-slate-500">{(recruiterProfile as any)?.title || "Hiring Manager"}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-[12px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Response time</span>
                      <span className="font-semibold text-slate-800">Typically within 2 days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Hiring activity</span>
                      <span className="font-semibold text-emerald-600">Active this week</span>
                    </div>
                  </div>
                </div>
              </SideCard>
            )}

            {/* Application Activity */}
            <SideCard>
              <SideCardHeader title="Application Activity" />
              <div className="px-5 py-4 space-y-3">
                {[
                  { icon: Users, label: "Total Applicants", value: applicantCount.toString(), color: "text-slate-900" },
                  { icon: Eye, label: "Recruiter Last Active", value: "2 days ago", color: "text-slate-700" },
                  { icon: BarChart3, label: "Competition Level", value: applicantCount < 20 ? "Low" : applicantCount < 60 ? "Medium" : "High", color: applicantCount < 20 ? "text-emerald-600" : applicantCount < 60 ? "text-amber-600" : "text-red-600" },
                ].map(({ icon: Icon, label, value, color }) => (
                  <div key={label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[12px] text-slate-500">
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </div>
                    <span className={`text-[13px] font-bold ${color}`}>{value}</span>
                  </div>
                ))}
              </div>
            </SideCard>

            {/* Similar Jobs */}
            {similarJobs.length > 0 && (
              <SideCard>
                <SideCardHeader title="Similar Jobs" />
                <div className="divide-y divide-slate-100">
                  {similarJobs.map(sj => {
                    const sjLogo = getCompanyLogo(sj.company)
                    return (
                      <button
                        key={sj.id}
                        onClick={() => router.push(`/jobs/${sj.id}`)}
                        className="w-full px-5 py-4 text-left hover:bg-slate-50 transition group cursor-pointer bg-transparent border-none"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg border border-slate-100 bg-slate-50 flex items-center justify-center flex-shrink-0 overflow-hidden">
                            {sjLogo
                              ? <img src={sjLogo} alt={sj.company} className="w-5 h-5 object-contain" />
                              : <span className="text-xs font-black text-slate-600">{sj.company.charAt(0)}</span>
                            }
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-bold text-slate-900 group-hover:text-slate-700 truncate leading-tight">{sj.title}</p>
                            <p className="text-[11px] text-slate-500 truncate">{sj.company}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                                <MapPin className="w-2.5 h-2.5" />{sj.location}
                              </span>
                              <span className="text-[10px] text-slate-400">• {sj.salary}</span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 flex-shrink-0 mt-1" />
                        </div>
                      </button>
                    )
                  })}
                </div>
                <div className="px-5 pb-4">
                  <Link href="/applicant/jobs">
                    <button className="w-full py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition cursor-pointer bg-white">
                      View All Similar Jobs →
                    </button>
                  </Link>
                </div>
              </SideCard>
            )}

          </div>
        </div>
      </main>

      <ReportModal
        isOpen={showReportDialog}
        onClose={() => setShowReportDialog(false)}
        targetType="job"
        targetId={job.id}
        targetName={job.title}
      />

      {showShareModal && (
        <ShareJobModal
          job={job}
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  )
}
