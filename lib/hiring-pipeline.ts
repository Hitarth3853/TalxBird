import type { ApplicantProfile, Application, Job, ResumeData, User } from "@/lib/user-context"

export const PIPELINE_STAGES = ["all", "applied", "shortlisted", "interviewed", "selected", "hired"] as const
export type PipelineStage = (typeof PIPELINE_STAGES)[number]

export const APPLICATION_STATUSES = ["applied", "shortlisted", "interviewed", "selected", "rejected", "hired"] as const
export type PipelineStatus = (typeof APPLICATION_STATUSES)[number]

const LEGACY_STATUS_MAP: Record<string, PipelineStatus> = {
  pending: "applied",
  reviewed: "interviewed",
}

export const normalizePipelineStatus = (status: string | null | undefined): PipelineStatus => {
  if (!status) return "applied"
  const normalized = status.toLowerCase()
  if (APPLICATION_STATUSES.includes(normalized as PipelineStatus)) {
    return normalized as PipelineStatus
  }
  return LEGACY_STATUS_MAP[normalized] || "applied"
}

export const statusToStage = (status: string | null | undefined): PipelineStage => {
  const normalized = normalizePipelineStatus(status)
  return normalized === "rejected" ? "all" : normalized
}

export const statusLabel = (status: string | null | undefined) => {
  const normalized = normalizePipelineStatus(status)
  switch (normalized) {
    case "applied":
      return "Applied"
    case "shortlisted":
      return "Shortlisted"
    case "interviewed":
      return "Interviewed"
    case "selected":
      return "Selected"
    case "rejected":
      return "Rejected"
    case "hired":
      return "Hired"
    default:
      return "Applied"
  }
}

export const statusBadgeClass = (status: string | null | undefined) => {
  const normalized = normalizePipelineStatus(status)
  switch (normalized) {
    case "applied":
      return "bg-amber-50 text-amber-700 border-amber-200"
    case "shortlisted":
      return "bg-emerald-50 text-emerald-700 border-emerald-200"
    case "interviewed":
      return "bg-teal-50 text-teal-700 border-teal-200"
    case "selected":
      return "bg-sky-50 text-sky-700 border-sky-200"
    case "rejected":
      return "bg-rose-50 text-rose-700 border-rose-200"
    case "hired":
      return "bg-emerald-100 text-emerald-800 border-emerald-300"
    default:
      return "bg-gray-100 text-gray-700 border-gray-200"
  }
}

export const stageLabel = (stage: PipelineStage) => {
  switch (stage) {
    case "all":
      return "All Applicants"
    case "applied":
      return "Applied"
    case "shortlisted":
      return "Shortlisted"
    case "interviewed":
      return "Interviewed"
    case "selected":
      return "Selected"
    case "hired":
      return "Hired Candidates"
    default:
      return "All Applicants"
  }
}

type NonRejectedStatus = Exclude<PipelineStatus, "rejected">

export const stageOrder: NonRejectedStatus[] = ["applied", "shortlisted", "interviewed", "selected", "hired"]

export const getAvatarUrl = (name: string) =>
  `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(name || "candidate")}`

export const getSkillsSummary = (profile?: ApplicantProfile | null, max = 4) => {
  const skills = profile?.skills || []
  if (!skills.length) return "No skills listed"
  return skills.slice(0, max).join(", ")
}

export const getResumeScore = (application: Application, profile?: ApplicantProfile | null) => {
  const resume = application.resume || profile?.resume
  const skills = profile?.skills?.length || 0
  const aboutScore = profile?.about ? 6 : 0
  const experienceScore = profile?.experience ? 8 : 0
  const educationScore = profile?.education ? 6 : 0
  const resumeTextScore = resume?.content ? Math.min(16, Math.floor(resume.content.length / 250)) : 0

  return Math.min(100, 52 + skills * 4 + aboutScore + experienceScore + educationScore + resumeTextScore)
}

export const getHiringDate = (application: Pick<Application, "appliedAt"> & { hiredAt?: string | null }) => {
  return application.hiredAt || application.appliedAt
}

export const getEmploymentStatus = (hiredAt?: string | null) => {
  if (!hiredAt) return "Onboarding"
  const daysSinceHire = Math.floor((Date.now() - new Date(hiredAt).getTime()) / (1000 * 60 * 60 * 24))
  if (daysSinceHire <= 14) return "Onboarding"
  if (daysSinceHire <= 90) return "Active"
  return "Established"
}

export const buildPipelineCounts = (applications: Application[]) => {
  const counts = stageOrder.reduce<Record<NonRejectedStatus, number>>(
    (acc, status) => {
      acc[status] = applications.filter((application) => normalizePipelineStatus(application.status) === status).length
      return acc
    },
    { applied: 0, shortlisted: 0, interviewed: 0, selected: 0, hired: 0 }
  )

  const applied = applications.filter((application) => normalizePipelineStatus(application.status) === "applied").length
  const shortlisted = counts.shortlisted
  const interviewed = counts.interviewed
  const selected = counts.selected
  const hired = counts.hired

  const conversion = {
    appliedToShortlisted: applied ? Math.round((shortlisted / applied) * 100) : 0,
    shortlistedToInterviewed: shortlisted ? Math.round((interviewed / shortlisted) * 100) : 0,
    interviewedToSelected: interviewed ? Math.round((selected / interviewed) * 100) : 0,
    selectedToHired: selected ? Math.round((hired / selected) * 100) : 0,
  }

  return { counts, conversion }
}

export const getCandidateContactLink = (candidate: User | undefined, jobTitle: string) => {
  if (!candidate) return "#"
  return `mailto:${candidate.email}?subject=${encodeURIComponent(`TalxBird interview for ${jobTitle}`)}`
}

export const getSummaryCountLabel = (count: number, unit = "candidate") =>
  `${count} ${unit}${count === 1 ? "" : "s"}`
