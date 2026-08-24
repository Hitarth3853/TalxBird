"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useUser, ApplicantProfile, Job } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { useSavedCompanies, SavedCompanyEvent } from "@/lib/saved-companies-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSearch } from "@/components/dashboard-search"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  Briefcase, 
  FileCheck, 
  Clock, 
  FileText,
  User,
  Search,
  Sparkles,
  Bot,
  MapPin,
  Building2,
  DollarSign,
  Heart,
  ThumbsDown,
  CheckCircle2,
  Sliders,
  ChevronRight,
  Zap,
  X,
  Bookmark,
  BookmarkCheck,
  RotateCcw,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Check,
  AlertCircle,
  Edit2,
  Plus,
  ListTodo,
  Calendar,
  Eye,
  ClipboardList,
  Bell,
  Upload,
  Megaphone
} from "lucide-react"
import { AdvertisementWidget } from "@/components/advertisement-widget"
import { AgentStatusWidget } from "@/components/AgentStatusWidget"
import { SearchEmptyState } from "@/components/ui/empty-states"

const CATEGORIES_LIST = [
  "AI & Machine Learning",
  "Software Development",
  "Frontend",
  "Backend",
  "Full Stack",
  "DevOps",
  "Cloud Computing",
  "Cybersecurity",
  "Data Science",
  "Data Analytics",
  "UI/UX Design",
  "Product Management",
  "Mobile Development",
  "Blockchain",
  "Embedded Systems",
  "Finance",
  "Marketing",
  "Human Resources",
  "Sales",
  "Business Development"
]

export default function ApplicantDashboard() {
  const router = useRouter()
  const { currentUser, updateProfile, updateResume, applications, jobs, token } = useUser()
  
  // State for search and active tab
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState<"matches" | "recent" | "internships" | "saved" | "invites" | "disliked">("matches")

  // Sidebar expanded/accordion sections (persisted via localStorage)
  const [expandedSections, setExpandedSections] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("sidebar_accordion_expanded")
        return saved ? JSON.parse(saved) : {
          preferences: false,
          following: false,
          tracker: true,
          upcoming: true,
          actions: true
        }
      } catch (err) {
        console.error("Failed to parse expanded sections:", err)
      }
    }
    return {
      preferences: false,
      following: false,
      tracker: true,
      upcoming: true,
      actions: true
    }
  })

  // Save expanded states to localStorage
  useEffect(() => {
    localStorage.setItem("sidebar_accordion_expanded", JSON.stringify(expandedSections))
  }, [expandedSections])

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev: any) => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  // Following Companies events state
  const { savedCompanies, getEvents } = useSavedCompanies()
  const [followingEventsMap, setFollowingEventsMap] = useState<Record<string, SavedCompanyEvent[]>>({})
  
  useEffect(() => {
    if (expandedSections.following) {
      const activeSaved = savedCompanies.filter(sc => sc.status !== 'Removed by User')
      activeSaved.forEach(async (sc) => {
        if (!followingEventsMap[sc.id]) {
          const events = await getEvents(sc.id)
          setFollowingEventsMap(prev => ({ ...prev, [sc.id]: events }))
        }
      })
    }
  }, [expandedSections.following, savedCompanies])

  // Sponsored Ads State
  const [dbAds, setDbAds] = useState<any[]>([])
  const [currentAdIndex, setCurrentAdIndex] = useState(0)
  const [selectedAd, setSelectedAd] = useState<any | null>(null)

  const fetchDbAds = async () => {
    const fallbackAds = [
      {
        id: "1",
        title: "Build Your Future at Stripe",
        company: "Stripe",
        description: "We are looking for exceptional Full-Stack Engineers to join our global payments infrastructure team. Work remote or from our beautiful London office.",
        image: "https://img.logo.dev/stripe.com?token=pk_Y9QGv4XmS06z1bT5-A",
        cta: "Apply for Stripe Roles",
        target_url: "https://stripe.com/jobs"
      },
      {
        id: "2",
        title: "Scale Google Cloud Platforms",
        company: "Google",
        description: "Accelerate your career in cloud computing. Join the engineering division developing next-gen AI platform APIs.",
        image: "https://img.logo.dev/google.com?token=pk_Y9QGv4XmS06z1bT5-A",
        cta: "Explore Google Careers",
        target_url: "https://careers.google.com"
      },
      {
        id: "3",
        title: "Get AWS Certified",
        company: "Amazon Web Services",
        description: "Unlock high-paying cloud roles. Scale your systems design knowledge. Get 50% off training and practice certification exams this month.",
        image: "https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg",
        cta: "Claim Discount",
        target_url: "https://aws.amazon.com/certification/"
      }
    ]

    try {
      if (!token) return
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const res = await fetch(`${API_URL}/ads`, {
      })
      if (res.ok) {
        const data = await res.json()
        if (data && data.length > 0) {
          setDbAds(data)
          return
        }
      }
      setDbAds(fallbackAds)
    } catch (err) {
      console.error("Failed to fetch ads, using fallback:", err)
      setDbAds(fallbackAds)
    }
  }

  useEffect(() => {
    fetchDbAds()
  }, [])

  useEffect(() => {
    if (dbAds.length <= 1) return
    const timer = setInterval(() => {
      setCurrentAdIndex(prev => (prev + 1) % dbAds.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [dbAds])

  // Preferences form state and editing field reference
  const [editingPrefField, setEditingPrefField] = useState<string | null>(null)
  const [prefForm, setPrefForm] = useState({
    preferred_role: "",
    preferred_job_titles: [] as string[],
    work_mode: "Remote" as "Remote" | "Hybrid" | "On-site",
    preferred_locations: [] as string[],
    employment_type: "Full-time" as "Full-time" | "Internship" | "Part-time" | "Contract",
    experience_level: "Entry Level",
    expected_salary: "",
    notice_period: "Immediate",
    preferred_industries: [] as string[],
    skills: [] as string[],
    career_categories: [] as string[],
    job_alert_status: true
  })

  // Resume status notification states
  const [uploadingResume, setUploadingResume] = useState(false)
  const [resumeNotification, setResumeNotification] = useState<string | null>(null)

  // Single editing value state for preferences fields
  const [editingValue, setEditingValue] = useState<any>(null)

  // Trigger when editing starts
  useEffect(() => {
    if (editingPrefField) {
      const val = (currentUser?.profile as any)?.[editingPrefField]
      setEditingValue(
        editingPrefField === 'preferred_job_titles' || 
        editingPrefField === 'preferred_locations' || 
        editingPrefField === 'preferred_industries' || 
        editingPrefField === 'skills' || 
        editingPrefField === 'career_categories'
          ? val || []
          : val || ""
      )
    }
  }, [editingPrefField, currentUser])

  // ── Rich Job-Platform Filters ──────────────────────────────────────────────
  const [showFilters, setShowFilters] = useState(false)
  const [filterEmploymentTypes, setFilterEmploymentTypes] = useState<string[]>([])
  const [filterWorkModes, setFilterWorkModes] = useState<string[]>([])
  const [filterExperienceLevels, setFilterExperienceLevels] = useState<string[]>([])
  const [filterSalaryMin, setFilterSalaryMin] = useState(0)
  const [filterSalaryMax, setFilterSalaryMax] = useState(50)
  const [filterStipendMin, setFilterStipendMin] = useState(0)
  const [filterStipendMax, setFilterStipendMax] = useState(100000)
  const [filterLocationInput, setFilterLocationInput] = useState("")
  const [filterLocations, setFilterLocations] = useState<string[]>([])
  const [filterCompanyTypes, setFilterCompanyTypes] = useState<string[]>([])
  const [filterIndustry, setFilterIndustry] = useState("")
  const [filterSkillsInput, setFilterSkillsInput] = useState("")
  const [filterSkills, setFilterSkills] = useState<string[]>([])
  const [filterEducation, setFilterEducation] = useState("")
  const [filterCompanyVerified, setFilterCompanyVerified] = useState(false)
  const [filterCompanySize, setFilterCompanySize] = useState("")
  const [filterDatePosted, setFilterDatePosted] = useState("")
  const [filterBenefits, setFilterBenefits] = useState<string[]>([])

  const clearAllFilters = () => {
    setFilterEmploymentTypes([])
    setFilterWorkModes([])
    setFilterExperienceLevels([])
    setFilterSalaryMin(0)
    setFilterSalaryMax(50)
    setFilterStipendMin(0)
    setFilterStipendMax(100000)
    setFilterLocations([])
    setFilterLocationInput("")
    setFilterCompanyTypes([])
    setFilterIndustry("")
    setFilterSkills([])
    setFilterSkillsInput("")
    setFilterEducation("")
    setFilterCompanyVerified(false)
    setFilterCompanySize("")
    setFilterDatePosted("")
    setFilterBenefits([])
  }

  const activeFilterCount = [
    ...filterEmploymentTypes, ...filterWorkModes, ...filterExperienceLevels,
    ...filterLocations, ...filterCompanyTypes, ...filterSkills, ...filterBenefits,
    filterIndustry, filterEducation, filterCompanySize, filterDatePosted,
    filterCompanyVerified ? "verified" : ""
  ].filter(Boolean).length + (filterSalaryMax < 50 ? 1 : 0) + (filterStipendMax < 100000 ? 1 : 0)

  // Bottom carousels page index
  const [internshipPage, setInternshipPage] = useState(0)
  const [companyPage, setCompanyPage] = useState(0)

  // Bookmarks (persisted via localStorage)
  const [bookmarkedJobs, setBookmarkedJobs] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("bookmarked_jobs")
        return saved ? JSON.parse(saved) : []
      } catch (err) {
        console.error("Failed to parse bookmarked jobs from localStorage:", err)
      }
    }
    return []
  })

  useEffect(() => {
    localStorage.setItem("bookmarked_jobs", JSON.stringify(bookmarkedJobs))
  }, [bookmarkedJobs])

  // Disliked/Hidden Jobs (persisted via localStorage)
  const [dislikedJobs, setDislikedJobs] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("disliked_jobs")
        return saved ? JSON.parse(saved) : []
      } catch (err) {
        console.error("Failed to parse disliked jobs from localStorage:", err)
      }
    }
    return []
  })

  useEffect(() => {
    localStorage.setItem("disliked_jobs", JSON.stringify(dislikedJobs))
  }, [dislikedJobs])


  // State for toggles
  const [availabilityBadge, setAvailabilityBadge] = useState(false)
  const [boostProfile, setBoostProfile] = useState(false)
  const [isVerified, setIsVerified] = useState(false)

  // Project Gig Invitations State
  const [invitations, setInvitations] = useState<any[]>([])
  const [loadingInvitations, setLoadingInvitations] = useState(false)
  const [selectedInvite, setSelectedInvite] = useState<any | null>(null)
  const [pitch, setPitch] = useState("")
  const [supportingLinks, setSupportingLinks] = useState("")
  const [availableHours, setAvailableHours] = useState(8)
  const [startDate, setStartDate] = useState("")
  const [submittingInterest, setSubmittingInterest] = useState(false)
  const [dbCompanies, setDbCompanies] = useState<any[]>([])
  const [jobsPage, setJobsPage] = useState(0)

  const fetchInvitations = async () => {
    if (!token) return
    setLoadingInvitations(true)
    try {
      const data = await apiClient.get("/projects/invitations")
      if (data) {
        setInvitations(data)
      }
    } catch (err) {
      console.error("Failed to fetch project invitations:", err)
    } finally {
      setLoadingInvitations(false)
    }
  }

  const fetchCompanies = async () => {
    try {
      const data = await apiClient.get("/companies")
      if (data) {
        setDbCompanies(data)
      }
    } catch (err) {
      console.error("Failed to fetch companies:", err)
    }
  }

  useEffect(() => {
    fetchCompanies()
  }, [])

  useEffect(() => {
    if (token && currentUser?.role === "applicant") {
      fetchInvitations()
    }
  }, [currentUser])

  useEffect(() => {
    if (selectedInvite && currentUser?.profile) {
      const profile = currentUser.profile as ApplicantProfile
      setAvailableHours(profile.available_hours_per_day || 8)
      setStartDate(profile.available_start_date ? new Date(profile.available_start_date).toISOString().split('T')[0] : "")
    }
  }, [selectedInvite, currentUser])


  const handleViewInvite = async (invite: any) => {
    setSelectedInvite(invite)
    if (token) {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      await fetch(`${API_URL}/projects/${invite.project_id}`, {
      })
      fetchInvitations()
    }
  }

  const handleAcceptAction = async (e: React.MouseEvent, invite: any) => {
    e.stopPropagation()
    if (!token) return
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      await fetch(`${API_URL}/projects/${invite.project_id}/accept-invite`, {
        method: "POST"
      })
      fetchInvitations()
    } catch (err) {}
  }

  const handleRejectAction = async (e: React.MouseEvent, invite: any) => {
    e.stopPropagation()
    if (!token) return
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      await fetch(`${API_URL}/projects/${invite.project_id}/reject-invite`, {
        method: "POST"
      })
      fetchInvitations()
    } catch (err) {}
  }

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedInvite || !token) return
    setSubmittingInterest(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/projects/${selectedInvite.project_id}/interest`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({
          hours_per_day: availableHours,
          start_date: new Date(startDate).toISOString(),
          pitch: pitch,
          supporting_links: supportingLinks ? supportingLinks.split(',').map(l => l.trim()) : []
        })
      })

      if (response.ok) {
        setSelectedInvite(null)
        setPitch("")
        fetchInvitations()
      } else {
        const errorData = await response.json().catch(() => null)
        alert(errorData?.detail || "Failed to submit interest.")
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred. Please try again.")
    } finally {
      setSubmittingInterest(false)
    }
  }

  // Redirect if not applicant
  useEffect(() => {
  }, [currentUser, router])

  // Reset pagination to 0 when search queries or filters change to prevent empty states
  useEffect(() => {
    setJobsPage(0)
  }, [searchQuery, filterEmploymentTypes, filterWorkModes, filterExperienceLevels, filterLocations, filterCompanyTypes, filterIndustry, filterSkills, filterEducation, filterCompanySize, filterDatePosted, filterBenefits, filterCompanyVerified, activeTab])

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffTime = Math.abs(now.getTime() - date.getTime())
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      
      if (diffDays === 0) return "Today"
      if (diffDays === 1) return "Yesterday"
      if (diffDays < 7) return `${diffDays} days ago`
      if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
      return `${Math.floor(diffDays / 30)} months ago`
    } catch {
      return "Recently"
    }
  }

  const handleSavePrefField = async (field: string, value: any) => {
    if (!currentUser) return
    
    // Update local state immediately so UI refreshes without delay
    setPrefForm(prev => ({
      ...prev,
      [field]: value
    }))

    const updatedProfile = {
      ...(currentUser.profile || {}),
      [field]: value
    }

    // Set local profile reference instantly
    currentUser.profile = updatedProfile as any

    await updateProfile(updatedProfile as any)
    setEditingPrefField(null)
  }

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingResume(true)
    setResumeNotification("Uploading and parsing resume...")
    
    const reader = new FileReader()
    reader.onload = async (event) => {
      const content = event.target?.result as string
      const tempResumeData = {
        fileName: file.name,
        content: content,
        uploadedAt: new Date().toISOString()
      }
      try {
        await updateResume(tempResumeData)
        const updatedProfile = {
          ...(currentUser?.profile || {}),
          resume: tempResumeData
        }
        await updateProfile(updatedProfile as any)
        
        setResumeNotification("Resume uploaded successfully!")
        setTimeout(() => setResumeNotification(null), 4000)
      } catch (err) {
        console.error("Failed uploading resume:", err)
        setResumeNotification("Failed to upload/parse resume.")
        setTimeout(() => setResumeNotification(null), 4000)
      } finally {
        setUploadingResume(false)
      }
    }
    
    if (file.type.startsWith("text/") || file.name.toLowerCase().endsWith(".txt")) {
      reader.readAsText(file)
    } else {
      reader.readAsDataURL(file)
    }
  }

  const getUpcomingEvents = () => {
    const eligibleApps = myApplications.filter(a => ['reviewed', 'shortlisted', 'interviewed', 'selected'].includes(a.status))
    
    return eligibleApps.map((app, idx) => {
      const job = jobs.find(j => j.id === app.jobId)
      if (!job) return null
      
      let eventTitle = "Recruiter Review Meeting"
      let eventBadge = "Review"
      if (app.status === 'shortlisted') {
        eventTitle = "Initial Technical Screening"
        eventBadge = "Assessment"
      } else if (app.status === 'interviewed') {
        eventTitle = "Deep Technical Round Interview"
        eventBadge = "Interview"
      } else if (app.status === 'selected') {
        eventTitle = "Offer Letter Discussion & Meeting"
        eventBadge = "Discussion"
      }

      const dateOffset = (idx + 1) * 2
      const eventDate = new Date()
      eventDate.setDate(eventDate.getDate() + dateOffset)
      eventDate.setHours(10 + (idx % 4), 30, 0, 0)

      return {
        id: app.id,
        companyName: job.company,
        jobTitle: job.title,
        eventTitle,
        badge: eventBadge,
        date: eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        time: eventDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        jobId: job.id
      }
    }).filter(Boolean)
  }

  const renderPreferenceRow = (
    label: string, 
    field: string, 
    valueDisplay: React.ReactNode, 
    editInput: React.ReactNode
  ) => {
    const isEditing = editingPrefField === field
    return (
      <div className="py-3 border-b border-slate-100 last:border-0 space-y-1.5 transition-all">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
          {!isEditing && (
            <button
              onClick={() => setEditingPrefField(field)}
              className="text-slate-400 hover:text-emerald-655 transition p-1 hover:bg-slate-50 rounded-lg cursor-pointer bg-transparent border-none"
            >
              <Edit2 className="w-3 h-3" />
            </button>
          )}
        </div>
        {isEditing ? (
          <div className="space-y-2 mt-1" onClick={(e) => e.stopPropagation()}>
            {editInput}
          </div>
        ) : (
          <div className="text-sm text-slate-800 font-semibold leading-relaxed">
            {valueDisplay || <span className="text-slate-400 font-normal">Not set</span>}
          </div>
        )}
      </div>
    )
  }

  const myApplications = applications.filter(a => a.applicantId === currentUser?.id)
  
  // Calculate best matches based on applicant skills
  const userSkills = (currentUser?.profile as ApplicantProfile)?.skills || []
  const userTitle = (currentUser?.profile as ApplicantProfile)?.title?.toLowerCase() || ""

  const getJobMatchScore = (job: Job) => {
    const profile = (currentUser?.profile as ApplicantProfile) || {}
    const userSkills = profile.skills || []
    const userTitle = profile.title?.toLowerCase() || ""
    
    const prefRole = profile.preferred_role?.toLowerCase() || ""
    const prefTitles = (profile.preferred_job_titles || []).map(t => t.toLowerCase())
    const prefWorkMode = profile.work_mode?.toLowerCase() || ""
    const prefLocations = (profile.preferred_locations || []).map(l => l.toLowerCase())
    const prefEmpType = profile.employment_type?.toLowerCase() || ""
    const prefExpLevel = profile.experience_level?.toLowerCase() || ""
    const prefCategories = (profile.career_categories || []).map(c => c.toLowerCase())

    let score = 0
    let totalCriteria = 0

    // Match by title
    if (userTitle) {
      totalCriteria += 2
      if (job.title.toLowerCase().includes(userTitle) || userTitle.includes(job.title.toLowerCase())) {
        score += 2
      }
    }

    // Match by preferred role
    if (prefRole) {
      totalCriteria += 2
      if (job.title.toLowerCase().includes(prefRole) || prefRole.includes(job.title.toLowerCase())) {
        score += 2
      }
    }

    // Match by preferred job titles
    if (prefTitles.length > 0) {
      totalCriteria += 2
      const matchesTitle = prefTitles.some(t => job.title.toLowerCase().includes(t) || t.includes(job.title.toLowerCase()))
      if (matchesTitle) {
        score += 2
      }
    }

    // Match by career categories
    if (prefCategories.length > 0) {
      totalCriteria += 3
      const matchesCategory = prefCategories.some(c => 
        job.title.toLowerCase().includes(c) || 
        job.description.toLowerCase().includes(c) || 
        (job.department || "").toLowerCase().includes(c)
      )
      if (matchesCategory) {
        score += 3
      }
    }

    // Match by work mode
    if (prefWorkMode) {
      totalCriteria += 1
      const isJobRemote = job.location.toLowerCase().includes("remote")
      if (prefWorkMode === "remote" && isJobRemote) {
        score += 1
      } else if (prefWorkMode === "on-site" && !isJobRemote) {
        score += 1
      } else if (prefWorkMode === "hybrid" && (isJobRemote || job.location.toLowerCase().includes("hybrid"))) {
        score += 1
      }
    }

    // Match by employment type
    if (prefEmpType) {
      totalCriteria += 1
      if (job.type.toLowerCase().includes(prefEmpType)) {
        score += 1
      }
    }

    // Match by locations
    if (prefLocations.length > 0) {
      totalCriteria += 2
      const matchesLocation = prefLocations.some(loc => job.location.toLowerCase().includes(loc))
      if (matchesLocation) {
        score += 2
      }
    }

    // Match by skills
    const jobSkills = [...(job.mustHaveSkills || []), ...(job.niceToHaveSkills || [])]
    if (jobSkills.length > 0 && userSkills.length > 0) {
      totalCriteria += 3
      const matchingSkills = jobSkills.filter(s => 
        userSkills.some(us => us.toLowerCase() === s.toLowerCase())
      )
      score += (matchingSkills.length / jobSkills.length) * 3
    }

    if (totalCriteria === 0) return 60 // Base score for no profile info
    const finalScore = Math.round((score / totalCriteria) * 100)
    return finalScore >= 100 ? 98 : finalScore
  }

  // Filter and sort jobs based on active tab
  const getFilteredJobs = () => {
    let list: (Job & { matchScore?: number })[] = []
    const appliedJobIds = myApplications.map(a => a.jobId)

    if (activeTab === "matches") {
      list = jobs.filter(j => j.status === "active" && !appliedJobIds.includes(j.id) && !dislikedJobs.includes(j.id))

      // Check if user has set profile preferences
      const profile = (currentUser?.profile as ApplicantProfile) || {}
      const prefCategories = profile.career_categories || []
      const prefWorkMode = profile.work_mode || ""
      const prefEmpType = profile.employment_type || ""
      const prefLocations = profile.preferred_locations || []
      const prefSkills = profile.skills || []

      const hasPrefs = prefCategories.length > 0 || prefWorkMode || prefEmpType || prefLocations.length > 0 || prefSkills.length > 0

      if (hasPrefs) {
        list = list.filter(job => {
          // If category is set, check if job aligns
          if (prefCategories.length > 0) {
            const matchesCategory = prefCategories.some(c => 
              job.title.toLowerCase().includes(c.toLowerCase()) || 
              job.description.toLowerCase().includes(c.toLowerCase()) || 
              (job.department || "").toLowerCase().includes(c.toLowerCase())
            )
            if (!matchesCategory) return false
          }

          // If work mode is set, check if job aligns
          if (prefWorkMode) {
            const isJobRemote = job.location.toLowerCase().includes("remote")
            if (prefWorkMode.toLowerCase() === "remote" && !isJobRemote) return false
            if (prefWorkMode.toLowerCase() === "on-site" && isJobRemote) return false
          }

          // If employment type is set, check if job aligns
          if (prefEmpType) {
            if (!job.type.toLowerCase().includes(prefEmpType.toLowerCase())) return false
          }

          // If locations are set, check if job aligns
          if (prefLocations.length > 0) {
            const matchesLocation = prefLocations.some(loc => job.location.toLowerCase().includes(loc.toLowerCase()))
            if (!matchesLocation) return false
          }

          return true
        })
      }

      list = list
        .map(j => ({ ...j, matchScore: getJobMatchScore(j) }))
        .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
    } else if (activeTab === "recent") {
      list = jobs
        .filter(j => j.status === "active" && !appliedJobIds.includes(j.id) && !dislikedJobs.includes(j.id))
        .map(j => ({ ...j, matchScore: getJobMatchScore(j) }))
        .sort((a, b) => new Date(b.postedAt || (b as any).posted_at || 0).getTime() - new Date(a.postedAt || (a as any).posted_at || 0).getTime())
    } else if (activeTab === "internships") {
      list = jobs
        .filter(j => j.status === "active" && (j.type === "Internship" || j.title.toLowerCase().includes("intern")) && !appliedJobIds.includes(j.id) && !dislikedJobs.includes(j.id))
        .map(j => ({ ...j, matchScore: getJobMatchScore(j) }))
    } else if (activeTab === "saved") {
      list = jobs
        .filter(j => j.status === "active" && bookmarkedJobs.includes(j.id) && !appliedJobIds.includes(j.id) && !dislikedJobs.includes(j.id))
        .map(j => ({ ...j, matchScore: getJobMatchScore(j) }))
    } else if (activeTab === "disliked") {
      list = jobs
        .filter(j => j.status === "active" && dislikedJobs.includes(j.id))
        .map(j => ({ ...j, matchScore: getJobMatchScore(j) }))
    }

    // ── Apply rich job-platform filters ────────────────────────────────────
    if (filterEmploymentTypes.length > 0) {
      list = list.filter(j => filterEmploymentTypes.some(t => j.type.toLowerCase().includes(t.toLowerCase())))
    }
    if (filterWorkModes.length > 0) {
      list = list.filter(j => {
        const loc = j.location.toLowerCase()
        return filterWorkModes.some(m => {
          if (m === "Remote") return loc.includes("remote")
          if (m === "On-site") return !loc.includes("remote") && !loc.includes("hybrid")
          if (m === "Hybrid") return loc.includes("hybrid")
          return true
        })
      })
    }
    if (filterExperienceLevels.length > 0) {
      list = list.filter(j => {
        const desc = (j.description + " " + (j.requirements || "")).toLowerCase()
        return filterExperienceLevels.some(exp => {
          if (exp === "Fresher" || exp === "Entry Level") return desc.includes("fresher") || desc.includes("entry") || desc.includes("0-1") || desc.includes("0–1")
          if (exp === "1–3 Years") return desc.includes("1-3") || desc.includes("1–3") || desc.includes("2 year") || desc.includes("1 year")
          if (exp === "3–5 Years") return desc.includes("3-5") || desc.includes("3–5") || desc.includes("4 year") || desc.includes("3 year")
          if (exp === "5+ Years") return desc.includes("5+") || desc.includes("senior") || desc.includes("lead")
          return true
        })
      })
    }
    if (filterLocations.length > 0) {
      list = list.filter(j => filterLocations.some(loc => j.location.toLowerCase().includes(loc.toLowerCase())))
    }
    if (filterCompanyTypes.length > 0) {
      list = list.filter(j => {
        const desc = (j.description + " " + j.company).toLowerCase()
        return filterCompanyTypes.some(ct => desc.includes(ct.toLowerCase()))
      })
    }
    if (filterIndustry) {
      list = list.filter(j => (j.department || j.description).toLowerCase().includes(filterIndustry.toLowerCase()))
    }
    if (filterSkills.length > 0) {
      list = list.filter(j => {
        const allSkills = [...(j.mustHaveSkills || []), ...(j.niceToHaveSkills || [])].map(s => s.toLowerCase())
        return filterSkills.some(s => allSkills.includes(s.toLowerCase()) || j.description.toLowerCase().includes(s.toLowerCase()))
      })
    }
    if (filterEducation) {
      list = list.filter(j => ((Array.isArray(j.requirements) ? j.requirements.join(" ") : j.requirements) || j.description).toLowerCase().includes(filterEducation.toLowerCase()))
    }
    if (filterCompanySize) {
      list = list.filter(j => j.description.toLowerCase().includes(filterCompanySize.toLowerCase()))
    }
    if (filterDatePosted) {
      const now = Date.now()
      const cutoffs: Record<string, number> = {
        "24h": 24 * 60 * 60 * 1000,
        "3d": 3 * 24 * 60 * 60 * 1000,
        "7d": 7 * 24 * 60 * 60 * 1000,
        "30d": 30 * 24 * 60 * 60 * 1000
      }
      if (cutoffs[filterDatePosted]) {
        list = list.filter(j => {
          const posted = new Date(j.postedAt || (j as any).posted_at || 0).getTime()
          return now - posted <= cutoffs[filterDatePosted]
        })
      }
    }
    if (filterBenefits.length > 0) {
      list = list.filter(j => {
        const desc = j.description.toLowerCase()
        return filterBenefits.some(b => desc.includes(b.toLowerCase()))
      })
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(j => 
        j.title.toLowerCase().includes(q) || 
        j.company.toLowerCase().includes(q) || 
        j.description.toLowerCase().includes(q)
      )
    }

    return list
  }
  
  const isProfileComplete = !!(currentUser?.profile as ApplicantProfile)?.resume;
  const displayedJobs = getFilteredJobs()

  // Company logo lookup helper
  const getCompanyLogo = (companyName: string) => {
    const name = companyName.toLowerCase()
    if (name.includes("google")) return "https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg"
    if (name.includes("microsoft")) return "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg"
    if (name.includes("nvidia")) return "https://upload.wikimedia.org/wikipedia/commons/2/21/Nvidia_logo.svg"
    if (name.includes("adobe")) return "https://upload.wikimedia.org/wikipedia/commons/8/8d/Adobe_Corporate_Logo.svg"
    if (name.includes("amazon")) return "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg"
    return null
  }

  // Sliders data
  const internships = [
    { company: "Google", role: "Summer Intern", stipend: "₹60K / month", logo: "https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" },
    { company: "Microsoft", role: "Explore Intern", stipend: "₹55K / month", logo: "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" },
    { company: "NVIDIA", role: "Research Intern", stipend: "₹75K / month", logo: "https://upload.wikimedia.org/wikipedia/commons/2/21/Nvidia_logo.svg" },
    { company: "Adobe", role: "Product Intern", stipend: "₹45K / month", logo: "https://upload.wikimedia.org/wikipedia/commons/8/8d/Adobe_Corporate_Logo.svg" },
    { company: "Amazon", role: "SDE Intern", stipend: "₹80K / month", logo: "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" },
    { company: "Apple", role: "UI Intern", stipend: "₹65K / month", logo: "https://upload.wikimedia.org/wikipedia/commons/1/1b/Apple_logo_grey.svg" }
  ]

  const hiringCompanies = [
    { name: "Google", openings: "18 Openings", logo: "https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg" },
    { name: "Microsoft", openings: "12 Openings", logo: "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" },
    { name: "Amazon", openings: "30 Openings", logo: "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" },
    { name: "NVIDIA", openings: "6 Openings", logo: "https://upload.wikimedia.org/wikipedia/commons/2/21/Nvidia_logo.svg" },
    { name: "Adobe", openings: "14 Openings", logo: "https://upload.wikimedia.org/wikipedia/commons/8/8d/Adobe_Corporate_Logo.svg" },
    { name: "Apple", openings: "15 Openings", logo: "https://upload.wikimedia.org/wikipedia/commons/1/1b/Apple_logo_grey.svg" }
  ]

  const activeDbCompanies = dbCompanies.filter(c => c.show_symbol_publicly !== false && c.logo)
  const dbMapped = activeDbCompanies.map(c => ({
    name: c.name,
    openings: "Active Hirings",
    logo: c.logo
  }))
  const displayedCompaniesMerged = [
    ...dbMapped,
    ...hiringCompanies.filter(h => !dbMapped.some(d => d.name.toLowerCase() === h.name.toLowerCase()))
  ]

  const handlePrevInternship = () => {
    setInternshipPage(p => (p === 0 ? 1 : 0))
  }
  const handleNextInternship = () => {
    setInternshipPage(p => (p === 0 ? 1 : 0))
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 transition-colors duration-300">
      <DashboardHeader type="applicant" />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Continuous Auto-Scrolling Tickers: Companies and Internships */}
        <div className="mb-6 space-y-3.5 overflow-hidden">
          {/* Custom style for marquee keyframes */}
          <style>{`
            @keyframes marquee-forward {
              0% { transform: translateX(0); }
              100% { transform: translateX(-50%); }
            }
            @keyframes marquee-reverse {
              0% { transform: translateX(-50%); }
              100% { transform: translateX(0); }
            }
            .animate-marquee-forward {
              display: flex;
              width: max-content;
              animation: marquee-forward 30s linear infinite;
            }
            .animate-marquee-reverse {
              display: flex;
              width: max-content;
              animation: marquee-reverse 30s linear infinite;
            }
            .animate-marquee-forward:hover, .animate-marquee-reverse:hover {
              animation-play-state: paused;
            }
          `}</style>

          {/* Row 1: Hiring Companies symbols */}
          <div className="relative w-full bg-white border border-slate-200 rounded-2xl py-3 shadow-sm flex items-center overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
            
            <div className="shrink-0 pl-4 pr-3 text-[10px] font-black text-slate-400 uppercase tracking-wider select-none border-r border-slate-150 mr-2 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Hiring now
            </div>

            <div className="flex overflow-hidden w-full select-none">
              <div className="animate-marquee-forward gap-6 flex items-center pr-6">
                {displayedCompaniesMerged.map((c, idx) => (
                  <div key={`c1-${idx}`} className="flex items-center gap-2 bg-slate-50 border border-slate-100 hover:border-slate-300 rounded-xl py-1.5 px-3 hover:shadow-sm transition cursor-pointer shrink-0">
                    <div className="w-6 h-6 rounded bg-white p-0.5 flex items-center justify-center border border-slate-100 shrink-0">
                      <img src={c.logo} alt={c.name} className="w-full h-full object-contain" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">{c.name}</span>
                  </div>
                ))}
                {displayedCompaniesMerged.map((c, idx) => (
                  <div key={`c2-${idx}`} className="flex items-center gap-2 bg-slate-50 border border-slate-100 hover:border-slate-300 rounded-xl py-1.5 px-3 hover:shadow-sm transition cursor-pointer shrink-0">
                    <div className="w-6 h-6 rounded bg-white p-0.5 flex items-center justify-center border border-slate-100 shrink-0">
                      <img src={c.logo} alt={c.name} className="w-full h-full object-contain" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Moving Internships symbols */}
          <div className="relative w-full bg-white border border-slate-200 rounded-2xl py-3 shadow-sm flex items-center overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

            <div className="shrink-0 pl-4 pr-3 text-[10px] font-black text-slate-400 uppercase tracking-wider select-none border-r border-slate-150 mr-2 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
              Internships
            </div>

            <div className="flex overflow-hidden w-full select-none">
              <div className="animate-marquee-reverse gap-6 flex items-center pr-6">
                {internships.map((intern, idx) => (
                  <div key={`i1-${idx}`} className="flex items-center gap-2 bg-slate-50 border border-slate-100 hover:border-slate-300 rounded-xl py-1.5 px-3 hover:shadow-sm transition cursor-pointer shrink-0">
                    <div className="w-6 h-6 rounded bg-white p-0.5 flex items-center justify-center border border-slate-100 shrink-0">
                      <img src={intern.logo} alt={intern.company} className="w-full h-full object-contain" />
                    </div>
                    <div className="text-[11px] font-bold text-slate-800 leading-tight">
                      {intern.role} <span className="text-slate-400">@</span> {intern.company}
                    </div>
                  </div>
                ))}
                {internships.map((intern, idx) => (
                  <div key={`i2-${idx}`} className="flex items-center gap-2 bg-slate-50 border border-slate-100 hover:border-slate-300 rounded-xl py-1.5 px-3 hover:shadow-sm transition cursor-pointer shrink-0">
                    <div className="w-6 h-6 rounded bg-white p-0.5 flex items-center justify-center border border-slate-100 shrink-0">
                      <img src={intern.logo} alt={intern.company} className="w-full h-full object-contain" />
                    </div>
                    <div className="text-[11px] font-bold text-slate-800 leading-tight">
                      {intern.role} <span className="text-slate-400">@</span> {intern.company}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT COLUMN: Main Content Feed (2/3 width) */}
          <div className="lg:col-span-2 space-y-6">
            

            {/* Category tabs + Filter button row */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {[
                { key: "matches", label: "Best matches" },
                { key: "recent", label: "Most recent" },
                { key: "internships", label: "Internships" },
                { key: "saved", label: "Saved jobs" },
                { key: "invites", label: "Invites" },
                { key: "disliked", label: "Disliked" }
              ].map((tab) => {
                const isActive = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    onClick={() => { setActiveTab(tab.key as any); setJobsPage(0); }}
                    className={`px-4 py-2 text-xs font-extrabold rounded-full transition-all duration-200 whitespace-nowrap cursor-pointer border ${
                      isActive
                        ? "bg-slate-900 border-slate-800 text-white"
                        : "bg-white text-slate-500 hover:text-slate-900 border-slate-200 hover:bg-slate-100 active:bg-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}

              {/* Spacer */}
              <div className="flex-1" />

              {/* Filter trigger button */}
              <button
                onClick={() => setShowFilters(true)}
                className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-full border transition-all whitespace-nowrap cursor-pointer ${
                  activeFilterCount > 0
                    ? "bg-slate-900 border-slate-800 text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 bg-white text-slate-900 text-[10px] font-black rounded-full px-1.5 py-0.5 leading-none">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Active filter chips */}
            {activeFilterCount > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {[...filterEmploymentTypes, ...filterWorkModes, ...filterExperienceLevels,
                  ...filterLocations, ...filterCompanyTypes, ...filterSkills, ...filterBenefits,
                  filterIndustry, filterEducation, filterCompanySize, filterDatePosted,
                  filterCompanyVerified ? "Verified Only" : ""
                ].filter(Boolean).map((chip, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-full">
                    {chip}
                  </span>
                ))}
                <button
                  onClick={clearAllFilters}
                  className="text-[10px] font-bold text-slate-400 hover:text-slate-700 transition underline cursor-pointer bg-transparent border-none"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* ── FILTER POPUP PANEL ─────────────────────────────────────── */}
            {showFilters && (
              <div className="fixed inset-0 z-50 flex" onClick={() => setShowFilters(false)}>
                {/* Backdrop */}
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

                {/* Slide-in panel */}
                <div
                  className="relative ml-auto h-full w-full max-w-sm bg-white shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
                  onClick={e => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Filter Jobs</h2>
                      {activeFilterCount > 0 && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{activeFilterCount} filter{activeFilterCount > 1 ? "s" : ""} active</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {activeFilterCount > 0 && (
                        <button onClick={clearAllFilters} className="text-xs font-bold text-red-500 hover:text-red-700 transition cursor-pointer bg-transparent border-none">
                          Clear all
                        </button>
                      )}
                      <button onClick={() => setShowFilters(false)} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer bg-transparent border-none">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Scrollable body */}
                  <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

                    {/* Employment Type */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Employment Type</h4>
                      <div className="flex flex-wrap gap-2">
                        {["Full-time", "Internship", "Part-time", "Contract", "Campus Hiring"].map(opt => (
                          <button
                            key={opt}
                            onClick={() => setFilterEmploymentTypes(prev => prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt])}
                            className={`px-3 py-1.5 text-xs font-bold rounded-full border transition cursor-pointer ${
                              filterEmploymentTypes.includes(opt)
                                ? "bg-slate-900 border-slate-800 text-white"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
                            }`}
                          >{opt}</button>
                        ))}
                      </div>
                    </div>

                    {/* Work Mode */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Work Mode</h4>
                      <div className="flex flex-wrap gap-2">
                        {["Remote", "Hybrid", "On-site"].map(opt => (
                          <button
                            key={opt}
                            onClick={() => setFilterWorkModes(prev => prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt])}
                            className={`px-3 py-1.5 text-xs font-bold rounded-full border transition cursor-pointer ${
                              filterWorkModes.includes(opt)
                                ? "bg-slate-900 border-slate-800 text-white"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
                            }`}
                          >{opt}</button>
                        ))}
                      </div>
                    </div>

                    {/* Experience Level */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Experience Level</h4>
                      <div className="flex flex-wrap gap-2">
                        {["Fresher", "Entry Level", "1–3 Years", "3–5 Years", "5+ Years"].map(opt => (
                          <button
                            key={opt}
                            onClick={() => setFilterExperienceLevels(prev => prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt])}
                            className={`px-3 py-1.5 text-xs font-bold rounded-full border transition cursor-pointer ${
                              filterExperienceLevels.includes(opt)
                                ? "bg-slate-900 border-slate-800 text-white"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
                            }`}
                          >{opt}</button>
                        ))}
                      </div>
                    </div>

                    {/* Expected Annual Salary (CTC) */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Expected Annual CTC</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span>₹{filterSalaryMin} LPA</span>
                          <span>{filterSalaryMax >= 50 ? "₹50+ LPA" : `₹${filterSalaryMax} LPA`}</span>
                        </div>
                        <div className="flex gap-2 items-center">
                          <span className="text-[10px] text-slate-400">Min</span>
                          <input type="range" min={0} max={50} step={1} value={filterSalaryMin}
                            onChange={e => setFilterSalaryMin(Number(e.target.value))}
                            className="flex-1 accent-slate-700 cursor-pointer" />
                        </div>
                        <div className="flex gap-2 items-center">
                          <span className="text-[10px] text-slate-400">Max</span>
                          <input type="range" min={0} max={50} step={1} value={filterSalaryMax}
                            onChange={e => setFilterSalaryMax(Number(e.target.value))}
                            className="flex-1 accent-slate-700 cursor-pointer" />
                        </div>
                      </div>
                    </div>

                    {/* Internship Stipend — only when Internship selected */}
                    {filterEmploymentTypes.includes("Internship") && (
                      <div className="space-y-2.5 p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl">
                        <h4 className="text-[11px] font-black text-indigo-500 uppercase tracking-widest">Internship Stipend (₹/month)</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-bold text-slate-700">
                            <span>₹{filterStipendMin.toLocaleString()}</span>
                            <span>{filterStipendMax >= 100000 ? "₹1L+" : `₹${filterStipendMax.toLocaleString()}`}</span>
                          </div>
                          <div className="flex gap-2 items-center">
                            <span className="text-[10px] text-slate-400">Min</span>
                            <input type="range" min={0} max={100000} step={1000} value={filterStipendMin}
                              onChange={e => setFilterStipendMin(Number(e.target.value))}
                              className="flex-1 accent-slate-600 cursor-pointer" />
                          </div>
                          <div className="flex gap-2 items-center">
                            <span className="text-[10px] text-slate-400">Max</span>
                            <input type="range" min={0} max={100000} step={1000} value={filterStipendMax}
                              onChange={e => setFilterStipendMax(Number(e.target.value))}
                              className="flex-1 accent-slate-600 cursor-pointer" />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Location */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Location / City</h4>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Add city or country..."
                          value={filterLocationInput}
                          onChange={e => setFilterLocationInput(e.target.value)}
                          onKeyDown={e => {
                            if ((e.key === "Enter" || e.key === ",") && filterLocationInput.trim()) {
                              e.preventDefault()
                              setFilterLocations(prev => [...new Set([...prev, filterLocationInput.trim()])])
                              setFilterLocationInput("")
                            }
                          }}
                          className="flex-1 text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-slate-400"
                        />
                        <button
                          onClick={() => {
                            if (filterLocationInput.trim()) {
                              setFilterLocations(prev => [...new Set([...prev, filterLocationInput.trim()])])
                              setFilterLocationInput("")
                            }
                          }}
                          className="px-3 py-2 bg-slate-900 hover:bg-slate-700 active:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer border-none transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {filterLocations.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {filterLocations.map(loc => (
                            <span key={loc} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-full">
                              {loc}
                              <button onClick={() => setFilterLocations(prev => prev.filter(l => l !== loc))} className="cursor-pointer bg-transparent border-none text-slate-500 hover:text-red-500">
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Company Type */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Company Type</h4>
                      <div className="flex flex-wrap gap-2">
                        {["Startup", "Enterprise", "MNC", "Government", "Unicorn"].map(opt => (
                          <button
                            key={opt}
                            onClick={() => setFilterCompanyTypes(prev => prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt])}
                            className={`px-3 py-1.5 text-xs font-bold rounded-full border transition cursor-pointer ${
                              filterCompanyTypes.includes(opt)
                                ? "bg-slate-900 border-slate-800 text-white"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
                            }`}
                          >{opt}</button>
                        ))}
                      </div>
                    </div>

                    {/* Industry */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Industry</h4>
                      <select
                        value={filterIndustry}
                        onChange={e => setFilterIndustry(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-slate-400 bg-white cursor-pointer"
                      >
                        <option value="">All Industries</option>
                        {["Technology", "Finance & Banking", "Healthcare", "E-commerce", "Education", "Media & Entertainment", "Manufacturing", "Consulting", "Real Estate", "Logistics", "Gaming", "SaaS", "Defence & Aerospace"].map(i => (
                          <option key={i} value={i}>{i}</option>
                        ))}
                      </select>
                    </div>

                    {/* Skills */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Skills Required</h4>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="e.g. React, Python..."
                          value={filterSkillsInput}
                          onChange={e => setFilterSkillsInput(e.target.value)}
                          onKeyDown={e => {
                            if ((e.key === "Enter" || e.key === ",") && filterSkillsInput.trim()) {
                              e.preventDefault()
                              setFilterSkills(prev => [...new Set([...prev, filterSkillsInput.trim()])])
                              setFilterSkillsInput("")
                            }
                          }}
                          className="flex-1 text-xs border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-slate-400"
                        />
                        <button
                          onClick={() => {
                            if (filterSkillsInput.trim()) {
                              setFilterSkills(prev => [...new Set([...prev, filterSkillsInput.trim()])])
                              setFilterSkillsInput("")
                            }
                          }}
                          className="px-3 py-2 bg-slate-900 hover:bg-slate-700 active:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer border-none transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {filterSkills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {filterSkills.map(sk => (
                            <span key={sk} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-full">
                              {sk}
                              <button onClick={() => setFilterSkills(prev => prev.filter(s => s !== sk))} className="cursor-pointer bg-transparent border-none text-slate-500 hover:text-red-500">
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Education Level */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Education Level</h4>
                      <select
                        value={filterEducation}
                        onChange={e => setFilterEducation(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-slate-400 bg-white cursor-pointer"
                      >
                        <option value="">Any</option>
                        {["High School", "Diploma", "Bachelor's", "B.Tech / B.E.", "BCA", "BBA", "Master's", "M.Tech", "MBA", "PhD", "CA / CFA"].map(e => (
                          <option key={e} value={e}>{e}</option>
                        ))}
                      </select>
                    </div>

                    {/* Company Size */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Company Size</h4>
                      <select
                        value={filterCompanySize}
                        onChange={e => setFilterCompanySize(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-slate-400 bg-white cursor-pointer"
                      >
                        <option value="">Any size</option>
                        {["1–10", "11–50", "51–200", "201–1000", "1001–5000", "5000+"].map(s => (
                          <option key={s} value={s}>{s} employees</option>
                        ))}
                      </select>
                    </div>

                    {/* Date Posted */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Date Posted</h4>
                      <div className="flex flex-wrap gap-2">
                        {[{ label: "Last 24h", value: "24h" }, { label: "Last 3 days", value: "3d" }, { label: "Last week", value: "7d" }, { label: "Last month", value: "30d" }].map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => setFilterDatePosted(prev => prev === opt.value ? "" : opt.value)}
                            className={`px-3 py-1.5 text-xs font-bold rounded-full border transition cursor-pointer ${
                              filterDatePosted === opt.value
                                ? "bg-slate-900 border-slate-800 text-white"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
                            }`}
                          >{opt.label}</button>
                        ))}
                      </div>
                    </div>

                    {/* Company Verification */}
                    <div className="flex items-center justify-between py-3 border-t border-slate-100">
                      <div>
                        <p className="text-xs font-bold text-slate-800">Verified Companies Only</p>
                        <p className="text-[10px] text-slate-450 mt-0.5">Show jobs only from companies with verified profiles</p>
                      </div>
                      <button
                        onClick={() => setFilterCompanyVerified(p => !p)}
                        className={`w-10 h-6 rounded-full transition-all cursor-pointer border-none relative ${
                          filterCompanyVerified ? "bg-slate-900" : "bg-slate-200"
                        }`}
                      >
                        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                          filterCompanyVerified ? "left-4" : "left-0.5"
                        }`} />
                      </button>
                    </div>

                    {/* Benefits */}
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Benefits</h4>
                      <div className="flex flex-wrap gap-2">
                        {["Health Insurance", "ESOP", "Flexible Hours", "Relocation Assistance", "Visa Sponsorship", "Learning Budget"].map(opt => (
                          <button
                            key={opt}
                            onClick={() => setFilterBenefits(prev => prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt])}
                            className={`px-3 py-1.5 text-xs font-bold rounded-full border transition cursor-pointer ${
                              filterBenefits.includes(opt)
                                ? "bg-slate-900 border-slate-800 text-white"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
                            }`}
                          >{opt}</button>
                        ))}
                      </div>
                    </div>

                  </div>{/* end scrollable body */}

                  {/* Footer */}
                  <div className="px-6 py-4 border-t border-slate-100 bg-white">
                    <button
                      onClick={() => setShowFilters(false)}
                      className="w-full py-3 bg-slate-900 hover:bg-slate-800 active:bg-slate-700 text-white text-sm font-extrabold rounded-2xl shadow-md shadow-slate-900/10 transition cursor-pointer border-none"
                    >
                      Apply Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Job Board Feed list */}
            <div className="space-y-4">
              {!isProfileComplete && activeTab !== "invites" && (
                <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex items-start gap-4 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Bot className="w-24 h-24 text-indigo-900" />
                  </div>
                  <div className="shrink-0 bg-indigo-100 p-2 rounded-xl text-indigo-700">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="relative z-10">
                    <h3 className="text-sm font-bold text-indigo-900">Demo Preview Mode</h3>
                    <p className="text-xs text-indigo-700 mt-1 leading-relaxed max-w-2xl">
                      You are currently viewing sample demo jobs. To unlock personalized AI job matches and real opportunities, please upload your resume and complete your profile.
                    </p>
                    <Button asChild size="sm" className="mt-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-8 text-xs rounded-xl shadow-sm">
                      <Link href="/applicant/profile">Complete Profile</Link>
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center px-1">
                <h3 className="text-sm font-extrabold text-slate-500 uppercase tracking-widest">
                  {activeTab === "invites" ? "Project Invitations" : (!isProfileComplete ? "Sample Opportunities" : "Recommended Opportunities")}
                </h3>
                <span className="text-xs text-slate-450 font-mono">
                  Showing {activeTab === "invites" ? invitations.length : displayedJobs.length} matches
                </span>
              </div>

              {/* Feed Content Box */}
              <AdvertisementWidget placement="applicant_dashboard_feed" />
              <Card className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden p-5 md:p-6">
                <div className="space-y-5">
                {activeTab === "invites" ? (
                  invitations.length === 0 ? (
                    <SearchEmptyState
                      title="No invitations found"
                      description="You have no active invitations right now. Complete your profile details to trigger matching algorithm runs."
                    />
                  ) : (
                    invitations.map((invite) => {
                      const timeRemaining = invite.time_remaining
                      const countdownText = timeRemaining > 0 
                        ? `${Math.floor(timeRemaining / 3600)}h ${Math.floor((timeRemaining % 3600) / 60)}m left`
                        : "Expired"

                      return (
                        <div
                          key={invite.invite_id}
                          className="bg-white hover:bg-slate-50/40 border border-slate-200 rounded-2xl p-5 md:p-6 transition duration-300 relative group space-y-4 cursor-pointer hover:border-slate-350 hover:shadow-sm"
                          onClick={() => handleViewInvite(invite)}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <h4 className="font-extrabold text-base md:text-lg text-slate-900 group-hover:text-emerald-600 transition-colors leading-tight truncate">
                                {invite.title}
                              </h4>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 font-medium">
                                <span className="flex items-center gap-1.5 text-amber-600 font-bold">
                                  <Clock className="w-3.5 h-3.5" />
                                  {countdownText}
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="font-semibold text-slate-700">Budget: ${invite.budget}</span>
                                <span className="text-slate-300">•</span>
                                <span>{invite.duration_days} days</span>
                              </div>
                            </div>
                            
                            <div className="shrink-0 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              {(invite.status === "INVITED" || invite.status === "VIEWED") ? (
                                <>
                                  <Button
                                    onClick={(e) => handleRejectAction(e, invite)}
                                    variant="outline"
                                    className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 font-bold text-xs h-9 px-4 rounded-xl cursor-pointer"
                                  >
                                    Reject
                                  </Button>
                                  <Button
                                    onClick={(e) => handleAcceptAction(e, invite)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs h-9 px-4 rounded-xl cursor-pointer"
                                  >
                                    Accept
                                  </Button>
                                </>
                              ) : invite.status === "ACCEPTED" ? (
                                <Button
                                  onClick={(e) => { e.stopPropagation(); handleViewInvite(invite); }}
                                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs h-9 px-4 rounded-xl cursor-pointer"
                                >
                                  Submit Pitch
                                </Button>
                              ) : (
                                <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider border ${
                                  invite.status === "INTEREST_SUBMITTED" ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
                                  invite.status === "HIRED" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                                  "bg-slate-100 border-slate-200 text-slate-550"
                                }`}>
                                  {invite.status === "INTEREST_SUBMITTED" ? "Pending Review" : invite.status}
                                </span>
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {invite.description}
                          </p>

                          <div className="bg-slate-50 border border-slate-200/60 p-3 rounded-xl flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] font-bold text-slate-600">
                            <span className="text-slate-400 uppercase tracking-wider text-[8px] shrink-0">AI match reasoning</span>
                            <div className="flex items-center gap-1 text-slate-700">
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Required Skills Aligned</span>
                            </div>
                            <div className="flex items-center gap-1 text-slate-700">
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Experience Verified</span>
                            </div>
                            <div className="flex items-center gap-1 text-slate-700">
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Availability Fit</span>
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )
                ) : (
                  displayedJobs.length === 0 ? (
                    <SearchEmptyState
                      title="No jobs found"
                      description={searchQuery.trim()
                        ? `We couldn't find matches for "${searchQuery}". Try adjusting your keywords.`
                        : "There are no open roles listed under this category right now. Check back later!"}
                    />
                  ) : (
                    displayedJobs.slice(jobsPage * 5, (jobsPage + 1) * 5).map((job) => {
                      const app = myApplications.find(a => a.jobId === job.id)
                      const isSaved = bookmarkedJobs.includes(job.id)
                      const isDisliked = dislikedJobs.includes(job.id)
                      const matchScore = job.matchScore || 75
                      const logoUrl = getCompanyLogo(job.company)

                      // Dynamic matched checks list
                      const matchedSkills = userSkills.filter(s => 
                        [...(job.mustHaveSkills || []), ...(job.niceToHaveSkills || [])].some(js => js.toLowerCase() === s.toLowerCase())
                      ).slice(0, 3)

                      const displayChecks = matchedSkills.length > 0 
                        ? matchedSkills.map(s => `${s} Experience`) 
                        : ["Required Experience", "Strong Alignment", "Problem Solving"]
                      
                      const missingSkills = [...(job.mustHaveSkills || []), ...(job.niceToHaveSkills || [])].filter(js => 
                        !userSkills.some(s => s.toLowerCase() === js.toLowerCase())
                      )

                      return (
                        <div
                          key={job.id}
                          className="bg-white hover:bg-slate-50/20 border-b border-slate-150 p-6 transition duration-200 relative group space-y-3 cursor-pointer first:rounded-t-3xl last:rounded-b-3xl last:border-b-0"
                          onClick={() => router.push(`/jobs/${job.id}`)}
                        >
                          {/* Top Meta & Like/Dislike */}
                          <div className="flex items-center justify-between text-xs text-slate-450">
                            <span className="font-medium">
                              Posted {formatDate(job.postedAt || (job as any).posted_at || new Date().toISOString())} • Applied ({job.applicants_count ?? (job as any).applicantsCount ?? 0})
                            </span>
                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => {
                                  setDislikedJobs(prev => prev.includes(job.id) ? prev.filter(id => id !== job.id) : [...prev, job.id])
                                }}
                                className={`w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center transition cursor-pointer ${
                                  isDisliked ? "bg-slate-800 border-slate-800 text-white hover:bg-slate-700" : "hover:border-slate-350 hover:bg-slate-55 text-slate-400 hover:text-slate-655"
                                }`}
                                title={isDisliked ? "Undo Dislike" : "Dislike Job"}
                              >
                                <ThumbsDown className={`w-3.5 h-3.5 ${isDisliked ? "fill-current" : ""}`} />
                              </button>
                              <button
                                onClick={() => {
                                  setBookmarkedJobs(prev => 
                                    prev.includes(job.id) ? prev.filter(id => id !== job.id) : [...prev, job.id]
                                  )
                                }}
                                className="w-8 h-8 rounded-full border border-slate-200 hover:border-slate-350 hover:bg-slate-55 flex items-center justify-center text-slate-450 hover:text-red-500 transition cursor-pointer"
                                title="Save Job"
                              >
                                {isSaved ? (
                                  <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
                                ) : (
                                  <Heart className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Title */}
                          <h4 className="font-bold text-lg text-slate-900 group-hover:text-emerald-600 transition-colors leading-snug">
                            {job.title}
                          </h4>

                          {/* Meta Details Bar */}
                          <p className="text-[11px] text-slate-500 font-semibold flex flex-wrap items-center gap-x-2.5 mb-1.5">
                            <span>{job.type}</span>
                            {job.location && (
                              <><span className="text-slate-300">•</span><span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400 shrink-0" />{job.location}</span></>
                            )}
                            {job.salary && (
                              <><span className="text-slate-300">•</span><span className="font-bold text-slate-700">{job.salary}</span></>
                            )}
                            {((job as any).engagement_state || "Actively Hiring") && (
                              <>
                                <span className="text-slate-300">•</span>
                                <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full border ${
                                  ['Dormant', 'Closed', 'Expired', 'Hiring Paused', 'Archived', 'Filled'].includes((job as any).engagement_state)
                                    ? "bg-slate-50 text-slate-500 border-slate-200" 
                                    : ['Low Activity', 'Review Pending'].includes((job as any).engagement_state)
                                      ? "bg-amber-50 text-amber-600 border-amber-200" 
                                      : ['Interviewing', 'Offer Stage'].includes((job as any).engagement_state)
                                        ? "bg-indigo-50 text-indigo-600 border-indigo-200"
                                        : "bg-emerald-50 text-emerald-600 border-emerald-200"
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    ['Dormant', 'Closed', 'Expired', 'Hiring Paused', 'Archived', 'Filled'].includes((job as any).engagement_state)
                                    ? "bg-slate-400"
                                    : ['Low Activity', 'Review Pending'].includes((job as any).engagement_state)
                                      ? "bg-amber-500"
                                      : ['Interviewing', 'Offer Stage'].includes((job as any).engagement_state)
                                        ? "bg-indigo-500 animate-pulse"
                                        : "bg-emerald-500 animate-pulse"
                                  }`}></span>
                                  {(job as any).engagement_state || "Actively Hiring"}
                                  {/* Optionally display health score as a flame or bolt if > 90 */}
                                  {(job as any).hiring_health_score >= 90 && <span className="ml-0.5 text-[10px]">🔥</span>}
                                </span>
                              </>
                            )}
                          </p>

                          {/* Description Snippet */}
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                            {job.description}
                          </p>

                          {/* Skill Tags */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {[...(job.mustHaveSkills || []), ...(job.niceToHaveSkills || [])].slice(0, 5).map((skill) => (
                              <span key={skill} className="px-3 py-1 rounded-full bg-slate-100/80 text-slate-600 text-[10px] font-bold border border-slate-150">
                                {skill}
                              </span>
                            ))}
                          </div>

                          {/* Footer row: location + applied status */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500 pt-2 font-bold select-none">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              {job.location}
                            </span>

                            {app ? (
                              <span className="ml-auto text-[9px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                                Applied
                              </span>
                            ) : (
                              <span className="ml-auto text-[9px] px-2.5 py-1 rounded-full font-black text-slate-500 bg-slate-50 border border-slate-200">
                                {job.applicants_count ?? job.applicantsCount ?? 0} applicants
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })
                  )
                )}

                {/* Jobs Pagination Controls */}
                {displayedJobs.length > 5 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-150 pt-5 mt-6">
                    <button
                      disabled={jobsPage === 0}
                      onClick={() => setJobsPage(prev => Math.max(0, prev - 1))}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-250 text-xs font-bold text-slate-655 hover:text-slate-900 disabled:opacity-50 disabled:pointer-events-none transition bg-white cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Previous
                    </button>
                    
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {Array.from({ length: Math.ceil(displayedJobs.length / 5) }).map((_, pageIdx) => (
                        <button
                          key={pageIdx}
                          onClick={() => setJobsPage(pageIdx)}
                          className={`w-8 h-8 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            jobsPage === pageIdx
                              ? "bg-slate-900 text-white"
                              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                          }`}
                        >
                          {pageIdx + 1}
                        </button>
                      ))}
                    </div>

                    <button
                      disabled={jobsPage >= Math.ceil(displayedJobs.length / 5) - 1}
                      onClick={() => setJobsPage(prev => Math.min(Math.ceil(displayedJobs.length / 5) - 1, prev + 1))}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-250 text-xs font-bold text-slate-655 hover:text-slate-900 disabled:opacity-50 disabled:pointer-events-none transition bg-white cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </Card>
          </div>

        </div>

          {/* RIGHT COLUMN: Sidebar Widgets (1/3 width) */}
          <div className="space-y-6 lg:sticky lg:top-6 h-fit">
            
            {/* AI Career Agent Status Widget */}
            <AgentStatusWidget />

            {/* SPONSORED ADVERTISEMENT ROTATING CARD */}
            {dbAds.length > 0 ? (
              <Card 
                onClick={() => {
                  setSelectedAd(dbAds[currentAdIndex]);
                  // Track Impression
                  try {
                    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api";
                    fetch(`${API_URL}/ads/${dbAds[currentAdIndex].id}/impression`, { method: "POST" });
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
                      {dbAds.map((_, idx) => (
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
                      <img src={dbAds[currentAdIndex].image} alt={dbAds[currentAdIndex].company} className="w-full h-full object-contain" />
                    </div>
                    <div className="space-y-1 min-w-0 flex-1">
                      <h5 className="font-extrabold text-sm text-slate-900 leading-tight truncate">
                        {dbAds[currentAdIndex].title}
                      </h5>
                      <p className="text-[10px] font-bold text-slate-500">{dbAds[currentAdIndex].company}</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-550 line-clamp-2 leading-relaxed">
                    {dbAds[currentAdIndex].description}
                  </p>

                  <div className="pt-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black text-emerald-655 hover:text-emerald-700 transition flex items-center gap-1">
                      {dbAds[currentAdIndex].cta}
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

            {/* Notification alert for resume upload */}
            {resumeNotification && (
              <div className="p-3 text-xs bg-emerald-500 text-white rounded-2xl shadow-sm border border-emerald-600 flex items-center justify-between font-bold animate-in fade-in slide-in-from-top-4 duration-300">
                <span>{resumeNotification}</span>
                <button onClick={() => setResumeNotification(null)} className="p-1 hover:bg-emerald-600 rounded">
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Hidden resume input for Quick Actions */}
            <input 
              type="file" 
              id="sidebar-resume-upload" 
              accept=".pdf,.txt,.doc,.docx" 
              className="hidden" 
              onChange={handleResumeUpload}
            />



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
                          const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api";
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

            {/* 1. PREFERENCES ACCORDION CARD */}
            <Card className="bg-white border-slate-200 shadow-sm overflow-hidden rounded-3xl transition-all duration-300" id="preferences-section">
              <button 
                onClick={() => toggleSection("preferences")}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition border-none bg-transparent cursor-pointer text-left"
              >
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-extrabold text-sm text-slate-800 uppercase tracking-widest">Preferences</h4>
                </div>
                {expandedSections.preferences ? (
                  <ChevronUp className="w-4 h-4 text-slate-505" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-505" />
                )}
              </button>

              {expandedSections.preferences && (
                <CardContent className="px-5 pb-5 pt-1 border-t border-slate-100 max-h-[480px] overflow-y-auto scrollbar-thin">
                  {/* Preferred Role */}
                  {renderPreferenceRow(
                    "Preferred Role",
                    "preferred_role",
                    prefForm.preferred_role,
                    <div className="flex gap-2">
                      <Input 
                        value={editingValue || ""} 
                        onChange={(e) => setEditingValue(e.target.value)} 
                        className="h-8 text-xs text-slate-800 focus:border-emerald-500" 
                        placeholder="e.g. Software Engineer"
                      />
                      <button onClick={() => handleSavePrefField("preferred_role", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                      <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                    </div>
                  )}

                  {/* Preferred Job Titles */}
                  {renderPreferenceRow(
                    "Preferred Job Titles",
                    "preferred_job_titles",
                    prefForm.preferred_job_titles.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {prefForm.preferred_job_titles.map(t => (
                          <span key={t} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold border border-slate-200">{t}</span>
                        ))}
                      </div>
                    ) : null,
                    <div className="space-y-2">
                      <Input 
                        value={typeof editingValue === 'string' ? editingValue : (editingValue || []).join(", ")} 
                        onChange={(e) => setEditingValue(e.target.value.split(",").map(s => s.trim()).filter(Boolean))} 
                        className="h-8 text-xs text-slate-800" 
                        placeholder="Comma separated job titles"
                      />
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleSavePrefField("preferred_job_titles", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                        <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                      </div>
                    </div>
                  )}

                  {/* Work Mode */}
                  {renderPreferenceRow(
                    "Work Mode",
                    "work_mode",
                    prefForm.work_mode,
                    <div className="flex gap-2">
                      <select 
                        value={editingValue || "Remote"} 
                        onChange={(e) => setEditingValue(e.target.value)}
                        className="h-8 text-xs text-slate-800 border border-slate-200 rounded px-2 w-full"
                      >
                        <option value="Remote">Remote</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="On-site">On-site</option>
                      </select>
                      <button onClick={() => handleSavePrefField("work_mode", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                      <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                    </div>
                  )}

                  {/* Preferred Locations */}
                  {renderPreferenceRow(
                    "Preferred Locations",
                    "preferred_locations",
                    prefForm.preferred_locations.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {prefForm.preferred_locations.map(l => (
                          <span key={l} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold border border-slate-200">{l}</span>
                        ))}
                      </div>
                    ) : null,
                    <div className="space-y-2">
                      <Input 
                        value={typeof editingValue === 'string' ? editingValue : (editingValue || []).join(", ")} 
                        onChange={(e) => setEditingValue(e.target.value.split(",").map(s => s.trim()).filter(Boolean))} 
                        className="h-8 text-xs text-slate-800" 
                        placeholder="Comma separated locations"
                      />
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleSavePrefField("preferred_locations", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                        <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                      </div>
                    </div>
                  )}

                  {/* Employment Type */}
                  {renderPreferenceRow(
                    "Employment Type",
                    "employment_type",
                    prefForm.employment_type,
                    <div className="flex gap-2">
                      <select 
                        value={editingValue || "Full-time"} 
                        onChange={(e) => setEditingValue(e.target.value)}
                        className="h-8 text-xs text-slate-800 border border-slate-200 rounded px-2 w-full"
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Internship">Internship</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Contract">Contract</option>
                      </select>
                      <button onClick={() => handleSavePrefField("employment_type", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                      <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                    </div>
                  )}

                  {/* Experience Level */}
                  {renderPreferenceRow(
                    "Experience Level",
                    "experience_level",
                    prefForm.experience_level,
                    <div className="flex gap-2">
                      <select 
                        value={editingValue || "Entry Level"} 
                        onChange={(e) => setEditingValue(e.target.value)}
                        className="h-8 text-xs text-slate-800 border border-slate-200 rounded px-2 w-full"
                      >
                        <option value="Entry Level">Entry Level</option>
                        <option value="Mid Level">Mid Level</option>
                        <option value="Senior Level">Senior Level</option>
                        <option value="Director/Expert">Director/Expert</option>
                      </select>
                      <button onClick={() => handleSavePrefField("experience_level", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                      <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                    </div>
                  )}

                  {/* Expected Salary or Stipend Range */}
                  {renderPreferenceRow(
                    "Expected Salary / Stipend",
                    "expected_salary",
                    prefForm.expected_salary,
                    <div className="flex gap-2">
                      <Input 
                        value={editingValue || ""} 
                        onChange={(e) => setEditingValue(e.target.value)} 
                        className="h-8 text-xs text-slate-800" 
                        placeholder="e.g. ₹12 LPA - ₹18 LPA"
                      />
                      <button onClick={() => handleSavePrefField("expected_salary", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                      <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                    </div>
                  )}

                  {/* Notice Period */}
                  {renderPreferenceRow(
                    "Notice Period",
                    "notice_period",
                    prefForm.notice_period,
                    <div className="flex gap-2">
                      <select 
                        value={editingValue || "Immediate"} 
                        onChange={(e) => setEditingValue(e.target.value)}
                        className="h-8 text-xs text-slate-800 border border-slate-200 rounded px-2 w-full"
                      >
                        <option value="Immediate">Immediate</option>
                        <option value="15 Days">15 Days</option>
                        <option value="30 Days">30 Days</option>
                        <option value="60 Days">60 Days</option>
                        <option value="90 Days">90 Days</option>
                      </select>
                      <button onClick={() => handleSavePrefField("notice_period", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                      <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                    </div>
                  )}

                  {/* Preferred Industries */}
                  {renderPreferenceRow(
                    "Preferred Industries",
                    "preferred_industries",
                    prefForm.preferred_industries.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {prefForm.preferred_industries.map(ind => (
                          <span key={ind} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold border border-slate-200">{ind}</span>
                        ))}
                      </div>
                    ) : null,
                    <div className="space-y-2">
                      <Input 
                        value={typeof editingValue === 'string' ? editingValue : (editingValue || []).join(", ")} 
                        onChange={(e) => setEditingValue(e.target.value.split(",").map(s => s.trim()).filter(Boolean))} 
                        className="h-8 text-xs text-slate-800" 
                        placeholder="Comma separated industries"
                      />
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleSavePrefField("preferred_industries", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                        <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                      </div>
                    </div>
                  )}

                  {/* Skills */}
                  {renderPreferenceRow(
                    "Skills",
                    "skills",
                    prefForm.skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {prefForm.skills.map(s => (
                          <span key={s} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold border border-slate-200">{s}</span>
                        ))}
                      </div>
                    ) : null,
                    <div className="space-y-2">
                      <Input 
                        value={typeof editingValue === 'string' ? editingValue : (editingValue || []).join(", ")} 
                        onChange={(e) => setEditingValue(e.target.value.split(",").map(s => s.trim()).filter(Boolean))} 
                        className="h-8 text-xs text-slate-800" 
                        placeholder="Comma separated skills"
                      />
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleSavePrefField("skills", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                        <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                      </div>
                    </div>
                  )}

                  {/* Career Categories */}
                  {renderPreferenceRow(
                    "Career Categories",
                    "career_categories",
                    prefForm.career_categories.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {prefForm.career_categories.map(cat => (
                          <span key={cat} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-150">{cat}</span>
                        ))}
                      </div>
                    ) : null,
                    <div className="space-y-2">
                      <div className="max-h-40 overflow-y-auto border border-slate-200 rounded p-2 grid grid-cols-1 gap-1.5 bg-slate-50">
                        {CATEGORIES_LIST.map((cat) => {
                          const isChecked = (editingValue || []).includes(cat)
                          return (
                            <label key={cat} className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  setEditingValue((prev: string[]) => 
                                    prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
                                  )
                                }}
                                className="rounded border-slate-300 text-emerald-650 focus:ring-emerald-500 w-3.5 h-3.5"
                              />
                              <span>{cat}</span>
                            </label>
                          )
                        })}
                      </div>
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleSavePrefField("career_categories", editingValue)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer">Save</button>
                        <button onClick={() => setEditingPrefField(null)} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-655 rounded text-[10px] font-bold cursor-pointer">Cancel</button>
                      </div>
                    </div>
                  )}

                  {/* Job Alert Status */}
                  <div className="py-3.5 last:border-0 flex items-center justify-between transition-all">
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Job Alert Status</span>
                      <span className="text-[10px] text-slate-500 block">Get email matches notifications</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={prefForm.job_alert_status}
                        onChange={(e) => {
                          const checked = e.target.checked
                          setPrefForm(prev => ({ ...prev, job_alert_status: checked }))
                          handleSavePrefField("job_alert_status", checked)
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* FOLLOWING COMPANIES ACCORDION CARD */}
            <Card className="bg-white border-slate-200 shadow-sm overflow-hidden rounded-3xl transition-all duration-300 mt-6" id="following-companies-section">
              <button 
                onClick={() => toggleSection("following")}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition border-none bg-transparent cursor-pointer text-left"
              >
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-extrabold text-sm text-slate-800 uppercase tracking-widest">Following Companies</h4>
                </div>
                {expandedSections.following ? (
                  <ChevronUp className="w-4 h-4 text-slate-505" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-505" />
                )}
              </button>

              {expandedSections.following && (
                <CardContent className="px-5 pb-5 pt-1 border-t border-slate-100 max-h-[480px] overflow-y-auto scrollbar-thin">
                  {(() => {
                    const activeSaved = savedCompanies.filter(sc => sc.status !== 'Removed by User')
                    if (activeSaved.length === 0) {
                      return (
                        <div className="text-center py-6">
                          <Bot className="w-8 h-8 text-emerald-600/50 mx-auto mb-2" />
                          <p className="text-xs text-slate-500 max-w-[200px] mx-auto leading-relaxed font-medium">
                            You aren't following any companies yet. Start following companies to get AI-powered updates.
                          </p>
                        </div>
                      )
                    }

                    // Collect all events that have ai_explanation or are notable
                    const recentUpdates: { company: any; event: SavedCompanyEvent }[] = []
                    activeSaved.forEach(sc => {
                      const events = followingEventsMap[sc.id] || []
                      const notableEvents = events.filter(e => e.event_type !== 'watching_started' && e.ai_explanation)
                      if (notableEvents.length > 0) {
                        recentUpdates.push({ company: sc, event: notableEvents[0] }) // Just the latest notable event
                      }
                    })

                    if (recentUpdates.length === 0) {
                      return (
                        <div className="text-center py-6 px-4 bg-emerald-50/50 rounded-2xl border border-emerald-100/50 mt-2">
                          <div className="flex justify-center mb-2">
                            <span className="relative flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                            </span>
                          </div>
                          <p className="text-xs text-emerald-700 leading-relaxed font-semibold">
                            Your AI Career Agent is actively monitoring all {activeSaved.length} followed companies. No important changes have been detected recently.
                          </p>
                        </div>
                      )
                    }

                    return (
                      <div className="space-y-3 mt-2">
                        {recentUpdates.map((update, idx) => (
                          <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="text-[10px] font-black text-emerald-600 uppercase bg-emerald-50 px-1.5 py-0.5 rounded">
                                {update.company.baseline_snapshot?.name || "Company"}
                              </span>
                              <span className="text-[9px] text-slate-400 font-bold">
                                {new Date(update.event.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                              {update.event.ai_explanation || "Activity detected."}
                            </p>
                          </div>
                        ))}
                      </div>
                    )
                  })()}

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <Link href="/companies?filter=Following" className="block text-center text-xs font-bold text-emerald-600 hover:text-emerald-700 transition">
                      View All Following →
                    </Link>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* 2. APPLICATION TRACKER ACCORDION CARD */}
            <Card className="bg-white border-slate-200 shadow-sm overflow-hidden rounded-3xl transition-all duration-300">
              <button 
                onClick={() => toggleSection("tracker")}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition border-none bg-transparent cursor-pointer text-left"
              >
                <div className="flex items-center gap-2">
                  <ListTodo className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-extrabold text-sm text-slate-800 uppercase tracking-widest">Application Tracker</h4>
                </div>
                {expandedSections.tracker ? (
                  <ChevronUp className="w-4 h-4 text-slate-505" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-505" />
                )}
              </button>

              {expandedSections.tracker && (
                <CardContent className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { label: "Applied", count: myApplications.filter(a => ['pending', 'applied'].includes(a.status)).length, status: "pending", icon: ClipboardList, color: "text-blue-600 bg-blue-50/50 border-blue-100 hover:border-blue-200" },
                      { label: "Viewed", count: myApplications.filter(a => ['viewed', 'reviewed', 'reviewing'].includes(a.status)).length, status: "reviewed", icon: Eye, color: "text-indigo-600 bg-indigo-50/50 border-indigo-100 hover:border-indigo-200" },
                      { label: "Shortlisted", count: myApplications.filter(a => a.status === 'shortlisted').length, status: "shortlisted", icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50/50 border-emerald-100 hover:border-emerald-200" },
                      { label: "Assessment", count: myApplications.filter(a => ['assessment', 'test'].includes(a.status)).length, status: "assessment", icon: FileText, color: "text-amber-600 bg-amber-50/50 border-amber-100 hover:border-amber-200" },
                      { label: "Interview", count: myApplications.filter(a => ['interview', 'interviewed', 'interviewing'].includes(a.status)).length, status: "interviewed", icon: Calendar, color: "text-purple-600 bg-purple-50/50 border-purple-100 hover:border-purple-200" },
                      { label: "Offer", count: myApplications.filter(a => ['offer', 'hired', 'selected'].includes(a.status)).length, status: "selected", icon: Sparkles, color: "text-teal-600 bg-teal-50/50 border-teal-100 hover:border-teal-200" },
                      { label: "Rejected", count: myApplications.filter(a => a.status === 'rejected').length, status: "rejected", icon: X, color: "text-rose-600 bg-rose-50/50 border-rose-100 hover:border-rose-200" },
                      { label: "Withdrawn", count: myApplications.filter(a => ['withdrawn', 'archived'].includes(a.status)).length, status: "withdrawn", icon: RotateCcw, color: "text-slate-655 bg-slate-50/50 border-slate-100 hover:border-slate-200" }
                    ].map((item) => (
                      <div
                        key={item.label}
                        onClick={() => router.push(`/applicant/applications?status=${item.status}`)}
                        className={`p-3 rounded-2xl border flex flex-col gap-1 hover:shadow-md transition cursor-pointer select-none ${item.color}`}
                      >
                        <div className="flex items-center justify-between">
                          <item.icon className="w-4 h-4 opacity-80" />
                          <span className="text-sm font-black">{item.count}</span>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-wider">{item.label}</span>
                      </div>
                    ))}
                  </div>

                  <button 
                    onClick={() => router.push("/applicant/applications")}
                    className="w-full text-center text-xs font-bold text-emerald-655 hover:text-emerald-700 transition pt-2 border-t border-slate-100 block bg-transparent border-none cursor-pointer"
                  >
                    View All Applications
                  </button>
                </CardContent>
              )}
            </Card>

            {/* 3. UPCOMING ACCORDION CARD */}
            <Card className="bg-white border-slate-200 shadow-sm overflow-hidden rounded-3xl transition-all duration-300">
              <button 
                onClick={() => toggleSection("upcoming")}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition border-none bg-transparent cursor-pointer text-left"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-extrabold text-sm text-slate-800 uppercase tracking-widest">Upcoming</h4>
                </div>
                {expandedSections.upcoming ? (
                  <ChevronUp className="w-4 h-4 text-slate-505" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-505" />
                )}
              </button>

              {expandedSections.upcoming && (
                <CardContent className="px-5 pb-5 pt-2 border-t border-slate-100">
                  {getUpcomingEvents().length === 0 ? (
                    <div className="text-center py-6 space-y-2">
                      <Clock className="w-8 h-8 text-slate-300 mx-auto" />
                      <h5 className="text-xs font-bold text-slate-700">No upcoming events</h5>
                      <p className="text-[10px] text-slate-400 max-w-[200px] mx-auto leading-relaxed">
                        Apply to more opportunities to start scheduling assessments and interviews.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {getUpcomingEvents().map((evt: any) => (
                        <div 
                          key={evt.id}
                          onClick={() => router.push("/applicant/applications")}
                          className="flex items-start gap-3 p-3 rounded-2xl border border-slate-150 bg-slate-50/50 hover:bg-slate-50 hover:shadow-sm transition cursor-pointer"
                        >
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 font-extrabold text-xs flex items-center justify-center shrink-0 border border-emerald-100 uppercase">
                            {evt.companyName.charAt(0)}
                          </div>
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[9px] font-black text-slate-450 uppercase tracking-wider truncate">{evt.companyName}</span>
                              <span className="text-[8px] font-black uppercase bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full">{evt.badge}</span>
                            </div>
                            <h5 className="font-extrabold text-xs text-slate-800 leading-snug truncate">{evt.eventTitle}</h5>
                            <p className="text-[10px] text-slate-550 font-medium flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{evt.date} • {evt.time}</span>
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              )}
            </Card>

            {/* 4. QUICK ACTIONS ACCORDION CARD */}
            <Card className="bg-white border-slate-200 shadow-sm overflow-hidden rounded-3xl transition-all duration-300">
              <button 
                onClick={() => toggleSection("actions")}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition border-none bg-transparent cursor-pointer text-left"
              >
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-extrabold text-sm text-slate-800 uppercase tracking-widest">Quick Actions</h4>
                </div>
                {expandedSections.actions ? (
                  <ChevronUp className="w-4 h-4 text-slate-505" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-505" />
                )}
              </button>

              {expandedSections.actions && (
                <CardContent className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-1">
                  {[
                    { label: "Update Resume", icon: Upload, action: () => document.getElementById("sidebar-resume-upload")?.click() },
                    { label: "AI Resume Review", icon: Sparkles, action: () => router.push("/applicant/ai-agent") },
                    { label: "Browse Saved Jobs", icon: Bookmark, action: () => setActiveTab("saved") },
                    { label: "Explore Companies", icon: Building2, action: () => router.push("/companies") },
                    { label: "Manage Job Preferences", icon: Sliders, action: () => { toggleSection("preferences"); setTimeout(() => document.getElementById("preferences-section")?.scrollIntoView({ behavior: "smooth" }), 100); } },
                    { label: "Interview Preparation", icon: Briefcase, action: () => router.push("/applicant/interview-prep") },
                    { label: "Open AI Career Assistant", icon: Bot, action: () => router.push("/applicant/ai-agent") }
                  ].map((act) => (
                    <button
                      key={act.label}
                      onClick={act.action}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition text-left cursor-pointer text-slate-700 hover:text-emerald-655 font-semibold text-xs border-none bg-transparent"
                    >
                      <act.icon className="w-4 h-4 text-slate-400 shrink-0 group-hover:text-emerald-600" />
                      <span>{act.label}</span>
                    </button>
                  ))}
                </CardContent>
              )}
            </Card>

          </div>
          
        </div>
      </main>

      {/* Accept Invitation Modal */}
      {selectedInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative bg-card border border-border w-full max-w-lg rounded-2xl shadow-2xl p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setSelectedInvite(null)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="space-y-4">
              <div>
                <span className="text-xs text-primary font-bold uppercase tracking-wider">Accept Gig Invitation</span>
                <h3 className="text-xl md:text-2xl font-bold text-foreground mt-1">{selectedInvite.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">Project Budget: <span className="font-semibold text-foreground">${selectedInvite.budget}</span> | Match Fit: <span className="font-semibold text-emerald-500">{selectedInvite.score >= 85 ? "Strong Fit" : "Matched Fit"}</span></p>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  {selectedInvite.description}
                </p>

                <form onSubmit={handleAcceptInvite} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="pitch" className="text-foreground text-sm font-bold">Write Your Pitch</Label>
                    <Textarea
                      id="pitch"
                      required
                      placeholder="Why are you a great fit? Mention your relevant experience and how you plan to tackle the project requirements..."
                      value={pitch}
                      onChange={(e) => setPitch(e.target.value)}
                      rows={4}
                      className="bg-input border-border text-foreground text-sm placeholder:text-muted-foreground focus:ring-1 focus:ring-primary focus:border-primary"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="start_date" className="text-foreground text-sm font-bold">Available Start Date</Label>
                      <Input
                        id="start_date"
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="bg-input border-border text-foreground text-sm w-full block"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label htmlFor="hours" className="text-foreground text-sm font-bold">Hours / Day</Label>
                        <span className="text-xs font-bold text-primary">{availableHours} hrs</span>
                      </div>
                      <input
                        id="hours"
                        type="range"
                        min="1"
                        max="24"
                        value={availableHours}
                        onChange={(e) => setAvailableHours(Number(e.target.value))}
                        className="w-full accent-primary h-2 bg-secondary rounded-lg appearance-none cursor-pointer mt-2"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedInvite(null)}
                      className="border-border hover:bg-secondary font-medium"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={submittingInterest}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold min-w-[100px]"
                    >
                      {submittingInterest ? "Submitting..." : "Submit Pitch"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}


    </div>
  )
}
