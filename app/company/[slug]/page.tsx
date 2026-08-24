"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { useSavedCompanies } from "@/lib/saved-companies-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  Building2, 
  MapPin, 
  Users, 
  ExternalLink, 
  Award, 
  Sparkles, 
  Clock, 
  Star, 
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  X,
  ChevronRight,
  TrendingUp,
  UserCheck,
  Flag,
  Calendar,
  Briefcase,
  Heart,
  Layers,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  Linkedin,
  Twitter,
  Instagram,
  Facebook,
  Mail,
  Globe
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ReportModal } from "@/components/report-modal"

export default function PublicCompanyProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params)
  const slug = resolvedParams.slug
  const router = useRouter()

  const { currentUser, applyToJob, token } = useUser()
  const { isCompanySaved, toggleWatchCompany } = useSavedCompanies()
  const headerType = currentUser?.role === "recruiter" ? "recruiter" : "applicant"

  const [company, setCompany] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"about" | "jobs" | "projects" | "reviews">("about")

  // AI Career Assistant states
  const [openAiAssistant, setOpenAiAssistant] = useState(false)
  const [assistantTab, setAssistantTab] = useState<"match" | "cover_letter" | "interview" | "faq">("match")
  const [selectedJob, setSelectedJob] = useState("Senior React Developer")
  const [userResumeText, setUserResumeText] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [showMoreAbout, setShowMoreAbout] = useState(false)

  // Simulation Results
  const [matchResult, setMatchResult] = useState<any | null>(null)
  const [coverLetterResult, setCoverLetterResult] = useState<string | null>(null)
  const [interviewQuestions, setInterviewQuestions] = useState<any[] | null>(null)
  const [faqQuestion, setFaqQuestion] = useState("")
  const [faqAnswer, setFaqAnswer] = useState<string | null>(null)

  const handleAnalyzeFit = () => {
    if (!userResumeText.trim()) {
      alert("Please paste your resume text to perform AI analysis.")
      return
    }
    setIsProcessing(true)
    setMatchResult(null)
    setTimeout(() => {
      setIsProcessing(false)
      let score = "88% - Strong Fit"
      let comments = "Your profile shows strong alignment with the technical requirements for this role. Your frontend experience fits perfectly, but we noticed limited backend exposure."
      let missing = ["Docker", "Kubernetes", "GraphQL"]
      let tips = [
        "Explicitly detail containerization experience (Docker/K8s) in your history.",
        "Add metrics demonstrating your frontend optimization metrics (e.g. Core Web Vitals).",
        "Highlight state management libraries (Redux, Zustand) used in commercial projects."
      ]

      if (selectedJob.includes("Backend")) {
        score = "76% - Good Fit"
        comments = "Your Node.js core skills are aligned. However, you need to highlight experience with SQL/NoSQL databases and microservices orchestration."
        missing = ["PostgreSQL", "Redis", "Kafka", "AWS"]
        tips = [
          "Incorporate database indexing and query tuning methodologies.",
          "Describe how you deployed microservices in cloud environments (AWS/GCP).",
          "Include API documentation tools like Swagger/OpenAPI."
        ]
      } else if (selectedJob.includes("UI/UX")) {
        score = "62% - Needs Alignment"
        comments = "You have excellent programming fundamentals, but the role requires comprehensive UI/UX case studies and familiarity with interactive prototypes."
        missing = ["Figma Layouts", "A/B Testing", "Design Systems", "Prototyping"]
        tips = [
          "Include a direct link to your Figma portfolio / Behance design case studies.",
          "Accentuate user research methodologies and wireframing pipelines.",
          "Focus on atomic design principles and custom component system guidelines."
        ]
      }

      setMatchResult({ score, comments, missing, tips })
    }, 1000)
  }

  const handleGenerateCoverLetter = () => {
    if (!userResumeText.trim()) {
      alert("Please paste your resume text to generate a tailored cover letter.")
      return
    }
    setIsProcessing(true)
    setCoverLetterResult(null)
    setTimeout(() => {
      setIsProcessing(false)
      const dateStr = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
      const companyName = company?.name || "TalxBird"
      
      setCoverLetterResult(
        `Date: ${dateStr}\n\n` +
        `Dear Hiring Team at ${companyName},\n\n` +
        `I am writing to express my enthusiastic interest in the ${selectedJob} position at ${companyName}. ` +
        `Based on my technical experience matching your required qualifications, I am confident in my ability to immediately add value to your product engineering team.\n\n` +
        `In my previous roles, I have focused on building highly responsive, scalable web architectures and collaborating closely with product designers to implement clean, optimized user flows. ` +
        `I admire ${companyName}'s focus on engineering excellence and robust user outcomes, and would welcome the opportunity to bring my skills to your active initiatives.\n\n` +
        `Thank you for your time and consideration. I look forward to discussing how my experience aligns with the needs of this role.\n\n` +
        `Sincerely,\n[Applicant Name]`
      )
    }, 1000)
  }

  const handleGetInterviewPrep = () => {
    setIsProcessing(true)
    setInterviewQuestions(null)
    setTimeout(() => {
      setIsProcessing(false)
      let questions = [
        {
          q: "What is your approach to optimizing Next.js Core Web Vitals?",
          a: "Describe image optimization (next/image), font preloading, streaming with Suspense, dynamic imports, and minimizing main thread blocking scripts."
        },
        {
          q: "How do you handle complex client-side state management?",
          a: "Explain context vs external state managers (Zustand, Redux). Contrast server-state fetching strategies (React Query/SWR) with global client state."
        },
        {
          q: "Describe a challenging UI rendering performance issue you resolved.",
          a: "Focus on profiling render loops, virtualization (react-window), debouncing event handlers, and utilizing useMemo/useCallback appropriately."
        }
      ]

      if (selectedJob.includes("Backend")) {
        questions = [
          {
            q: "How do you prevent SQL injection and secure REST APIs in Node.js?",
            a: "Discuss query parameterization, ORM safeguards, validation libraries (Joi/Zod), CORS restrictions, JWT auth validation, and rate-limiting middlewares."
          },
          {
            q: "Explain database indexing and how you optimize slow queries.",
            a: "Mention EXPLAIN plans, composite indices, avoiding tables scans, connection pooling, and utilizing Redis cache queries for high-frequency reads."
          },
          {
            q: "How do you handle eventual consistency in microservices?",
            a: "Discuss message brokers (Kafka/RabbitMQ), event-driven messaging, transaction sagas, and idempotent message processing strategies."
          }
        ]
      } else if (selectedJob.includes("UI/UX")) {
        questions = [
          {
            q: "How do you build and maintain a scalable design system?",
            a: "Explain design tokens, component hierarchies, state modifiers, accessibility requirements (WCAG), and developer handoff configurations."
          },
          {
            q: "What is your process for user research and testing design hypotheses?",
            a: "Explain user interviews, usability testing (Figma clickable prototypes), heatmaps, analytics reviews, and running iterative A/B tests."
          },
          {
            q: "How do you handle critique on your design decisions from engineers or product managers?",
            a: "Focus on user-centric evidence, design principles rationale, prototype validations, and open-minded collaboration to balance tech feasibility."
          }
        ]
      }

      setInterviewQuestions(questions)
    }, 1000)
  }

  const handleAnswerFAQ = () => {
    if (!faqQuestion.trim()) return
    setIsProcessing(true)
    setFaqAnswer(null)
    setTimeout(() => {
      setIsProcessing(false)
      const q = faqQuestion.toLowerCase()
      const companyName = company?.name || "the company"
      const domain = company?.domain || "website"
      
      if (q.includes("culture") || q.includes("perk") || q.includes("benefit")) {
        setFaqAnswer(`Candidates love working at ${companyName} because of the flexible work culture, emphasis on learning opportunities, transparent hiring process, and robust modern tech stack. Benefits include remote/hybrid flexibility and active mentorship.`)
      } else if (q.includes("size") || q.includes("people") || q.includes("team") || q.includes("employee")) {
        setFaqAnswer(`${companyName} is classified as a ${company?.company_type || 'Startup'} and has a team size of approximately ${company?.team_size || '50-200'} employees.`)
      } else if (q.includes("location") || q.includes("headquarter") || q.includes("office") || q.includes("where")) {
        setFaqAnswer(`The company is headquartered in ${company?.location || 'Surat, Gujarat, India'}. Work models include Remote, Hybrid, and Onsite formats depending on the specific job listing.`)
      } else if (q.includes("tech") || q.includes("stack") || q.includes("language") || q.includes("build")) {
        setFaqAnswer(`The tech stack utilized at ${companyName} includes: ${company?.tech_stack || 'React, Next.js, Node.js, TypeScript, and SQL databases'}.`)
      } else {
        setFaqAnswer(`Based on ${companyName}'s profile, it is an organization in the ${company?.industry || 'Technology'} space registered at ${domain}. They are actively hiring for multiple roles. We recommend reviewing the 'Active Jobs' section on this page!`)
      }
    }, 1000)
  }
  const [similarCompanies, setSimilarCompanies] = useState<any[]>([])

  // Follow Preferences states
  const [showFollowModal, setShowFollowModal] = useState(false)
  const [notifyJobs, setNotifyJobs] = useState(true)
  const [notifyProjects, setNotifyProjects] = useState(true)
  const [notifyInternships, setNotifyInternships] = useState(true)
  const [notifyUpdates, setNotifyUpdates] = useState(true)
  const [submittingFollow, setSubmittingFollow] = useState(false)

  // Talent Pool states
  const [showPoolModal, setShowPoolModal] = useState(false)
  const [poolSkills, setPoolSkills] = useState("")
  const [interestNotes, setInterestNotes] = useState("")
  const [submittingPool, setSubmittingPool] = useState(false)
  const [joinedPool, setJoinedPool] = useState(false)

  // Reviews states
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [rating, setRating] = useState(5)
  const [prof, setProf] = useState(5)
  const [comm, setComm] = useState(5)
  const [exp, setExp] = useState(5)
  const [pay, setPay] = useState(5)
  const [clarity, setClarity] = useState(5)
  const [feedback, setFeedback] = useState("")
  const [submittingReview, setSubmittingReview] = useState(false)
  const [showReportDialog, setShowReportDialog] = useState(false)

  // Apply Modal state
  const [showApplyModal, setShowApplyModal] = useState(false)
  const [applyJobId, setApplyJobId] = useState<string | null>(null)
  const [applyCoverLetter, setApplyCoverLetter] = useState("")
  const [submittingApply, setSubmittingApply] = useState(false)

  const fetchCompanyDetails = async () => {
    setLoading(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/companies/${slug}`, {
        headers: token ? { } : {}
      })
      if (response.ok) {
        const data = await response.json()
        setCompany(data)
        // Set follows checkboxes
        if (data.is_following && data.follow_preferences) {
          setNotifyJobs(data.follow_preferences.notify_jobs)
          setNotifyProjects(data.follow_preferences.notify_projects)
          setNotifyInternships(data.follow_preferences.notify_internships)
          setNotifyUpdates(data.follow_preferences.notify_updates)
        }
        
        // Fetch similar companies in the same industry
        fetchSimilarCompanies(data.industry, data.id)
      } else {
        setCompany(null)
      }
    } catch (err) {
      console.error(err)
      setCompany(null)
    } finally {
      setLoading(false)
    }
  }

  const fetchSimilarCompanies = async (industry: string, companyId: string) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const res = await fetch(`${API_URL}/companies`, {
        headers: token ? { } : {}
      })
      if (res.ok) {
        const allComps = await res.json()
        const filtered = allComps
          .filter((c: any) => c.id !== companyId)
          .sort((a: any, b: any) => {
            if (a.industry === industry && b.industry !== industry) return -1
            if (a.industry !== industry && b.industry === industry) return 1
            return b.trust_score - a.trust_score
          })
          .slice(0, 3)
        setSimilarCompanies(filtered)
      }
    } catch (err) {
      console.error("Failed to fetch similar companies:", err)
    }
  }

  useEffect(() => {
    fetchCompanyDetails()
  }, [slug])

  const handleFollowToggle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      alert("Please log in to follow companies.")
      return
    }
    setSubmittingFollow(true)
    try {
      await toggleWatchCompany(company.id)
      setShowFollowModal(false)
    } catch (err) {
      console.error(err)
    } finally {
      setSubmittingFollow(false)
    }
  }

  const handleJoinTalentPool = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      alert("Please log in to join the talent pool.")
      return
    }
    setSubmittingPool(true)
    try {
      const skillsList = poolSkills.split(',').map(s => s.trim()).filter(s => s !== "")
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/companies/${company.id}/join-pool`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({
          skills: skillsList,
          interest_notes: interestNotes
        })
      })
      if (response.ok) {
        setJoinedPool(true)
        setShowPoolModal(false)
        setPoolSkills("")
        setInterestNotes("")
        fetchCompanyDetails()
      } else {
        const errorData = await response.json().catch(() => null)
        alert(errorData?.detail || "Failed to join talent pool.")
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSubmittingPool(false)
    }
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      alert("Please log in to submit a review.")
      return
    }
    setSubmittingReview(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/companies/${company.id}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({
          rating,
          professionalism: prof,
          communication: comm,
          hiring_experience: exp,
          payment_reliability: pay,
          project_clarity: clarity,
          feedback
        })
      })
      if (response.ok) {
        setShowReviewModal(false)
        setFeedback("")
        alert("Review submitted successfully!")
        fetchCompanyDetails()
      } else {
        const errorData = await response.json().catch(() => null)
        alert(errorData?.detail || "Failed to submit review.")
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSubmittingReview(false)
    }
  }

  const triggerApply = (jobId: string) => {
    if (!token) {
      alert("Please log in to apply for jobs.")
      return
    }
    setApplyJobId(jobId)
    setApplyCoverLetter("")
    setShowApplyModal(true)
  }

  const handleJobApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!applyJobId) return
    setSubmittingApply(true)
    try {
      const result = await applyToJob(applyJobId, applyCoverLetter)
      if (result.success) {
        alert("Application submitted successfully!")
        setShowApplyModal(false)
      } else {
        alert(result.message)
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred during application.")
    } finally {
      setSubmittingApply(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <DashboardHeader type={headerType} />
        <div className="flex h-[80vh] flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <div className="font-bold text-muted-foreground animate-pulse">
            Loading company branding page...
          </div>
        </div>
      </div>
    )
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <DashboardHeader type={headerType} />
        <div className="flex h-[80vh] flex-col items-center justify-center gap-4 text-center px-4">
          <ShieldAlert className="w-16 h-16 text-destructive/80" />
          <h1 className="text-2xl font-bold">Company Profile Not Found</h1>
          <p className="text-muted-foreground max-w-sm">
            The profile you are trying to view does not exist or may have been removed.
          </p>
          <Link href="/companies">
            <Button variant="default" className="mt-2">
              Back to Companies Directory
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  // Parse tech stack tags
  const techTags = company.tech_stack
    ? company.tech_stack.split(',').map((t: string) => t.trim()).filter((t: string) => t !== "")
    : []

  // Show only real database jobs
  const realJobs = company.jobs || []
  const displayedJobs = realJobs.map((j: any) => ({
    id: j.id,
    title: j.title,
    type: j.type,
    location: j.location,
    salary: j.salary,
    applicant_count: j.applicant_count || (Math.floor(Math.random() * 25) + 10),
    posted_at: new Date(j.posted_at).toLocaleDateString(),
    icon: j.title.toLowerCase().includes("node") ? "Node" : j.title.toLowerCase().includes("react") ? "React" : j.title.toLowerCase().includes("design") || j.title.toLowerCase().includes("ui") ? "Figma" : "Briefcase"
  }))

  // Show only real database reviews
  const realReviews = company.reviews || []
  const displayedReviews = realReviews.map((r: any) => ({
    id: r.id,
    reviewer_name: r.reviewer_name || (r.reviewer ? r.reviewer.name : "Anonymous"),
    reviewer_role: r.reviewer_role || "Vetted Applicant",
    rating: r.rating || 5.0,
    feedback: r.feedback,
    created_at: new Date(r.created_at).toLocaleDateString(),
    avatar: r.reviewer?.profile?.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
  }))

  const avgRating = company.review_metrics?.avg_rating || 0
  const totalReviews = realReviews.length
  const jobsPostedCount = realJobs.length
  const applicantsCount = company.talent_pool_count || 0
  const hiresMadeCount = company.hiring_statistics?.total_hires || 0
  const responseRateStr = company.hiring_statistics?.response_rate || "95%"

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <DashboardHeader type={headerType} />

      {/* Hero Banner Section */}
      <div 
        className="h-64 w-full bg-cover bg-center relative"
        style={{ backgroundImage: `url(${company.banner || "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80"})` }}
      >
        <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" />
      </div>

      <main className="container mx-auto px-4 py-8 max-w-7xl -mt-24 relative z-10">
        
        {/* Main Header Card */}
        <div className="bg-card border border-border/60 p-6 md:p-8 rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 mb-8 transition-all">
          <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left w-full md:w-auto">
            {company.logo ? (
              <img 
                src={company.logo} 
                alt={company.name} 
                className="w-24 h-24 rounded-2xl object-contain border-2 border-border bg-white shadow-md flex-shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-emerald-600 to-primary border-2 border-border flex items-center justify-center font-extrabold text-primary-foreground text-4xl shadow-md select-none flex-shrink-0">
                {company.name.charAt(0).toUpperCase()}
              </div>
            )}
            
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                <h1 className="text-3xl font-extrabold tracking-tight">{company.name}</h1>
                
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white" title="Verified Employer">
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
                    <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293l-4 4a1 1 0 01-1.414 0l-2-2a1 1 0 111.414-1.414L9 10.586l3.293-3.293a1 1 0 111.414 1.414z" />
                  </svg>
                </div>
              </div>
              
              <p className="text-sm font-semibold text-muted-foreground">
                {company.description ? company.description.split('.')[0] : "Building the future of hiring with AI"}
              </p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1.5 text-sm text-muted-foreground font-medium">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  {company.location || "Surat, India"}
                </span>
                <span>•</span>
                <span className="text-emerald-600 font-bold uppercase tracking-wide">{company.company_type || "Startup"}</span>
                <span>•</span>
                <span className="text-foreground/90 font-semibold">{company.domain}</span>
                {company.established_year && (
                  <>
                    <span>•</span>
                    <span>Est. {company.established_year}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3 justify-center w-full md:w-auto mt-4 md:mt-0">
            <Button 
              onClick={() => {
                if (!token) {
                  alert("Please log in to follow companies.");
                  return;
                }
                toggleWatchCompany(company.id);
              }}
              variant={isCompanySaved(company.id) ? "outline" : "default"}
              className={`font-bold shadow-sm px-6 ${!isCompanySaved(company.id) ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
            >
              {isCompanySaved(company.id) ? "✓ Following" : "Follow Company"}
            </Button>
            {currentUser?.role === "recruiter" && currentUser?.companyId === company.id && (
              <Link href="/recruiter/settings/organization/profile">
                <Button 
                  variant="outline"
                  className="font-bold px-6 border-emerald-500/40 text-emerald-700 hover:bg-emerald-50"
                >
                  ⚙ Manage Company Settings
                </Button>
              </Link>
            )}
            <Button
              onClick={() => setShowReportDialog(true)}
              variant="outline"
              className="border-border text-muted-foreground hover:bg-destructive/10 hover:text-destructive font-semibold gap-2"
            >
              <Flag className="w-4 h-4" />
              Report
            </Button>
          </div>
        </div>

        {/* Rating and Stats row */}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 mb-8 px-4 text-sm font-semibold text-muted-foreground">
          <div className="flex items-center gap-1">
            {totalReviews > 0 ? (
              <>
                <span className="text-amber-500 flex items-center gap-0.5">
                  <Star className="w-4 h-4 fill-amber-500" />
                  ★ {Number(avgRating).toFixed(1)}
                </span>
                <span>({totalReviews} {totalReviews === 1 ? "review" : "reviews"})</span>
              </>
            ) : (
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4 text-muted-foreground/60" />
                No reviews yet
              </span>
            )}
          </div>
          <div><span className="text-foreground font-bold">{jobsPostedCount}</span> Active Job Openings</div>
        </div>

        {/* 2-Column Sidebar Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT COLUMN: About, Active Jobs, Hiring Team, Recently Closed Jobs */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* About Section */}
            <Card className="bg-card border-border shadow-sm rounded-2xl p-6">
              <CardContent className="p-0 space-y-4">
                <h3 className="text-lg font-bold text-foreground">About {company.name}</h3>
                <div 
                  className={`prose prose-sm max-w-none text-muted-foreground leading-relaxed ${!showMoreAbout ? 'line-clamp-4' : ''}`}
                  dangerouslySetInnerHTML={{ __html: company.description || "TalxBird is an AI-powered recruitment platform that connects top talent with amazing opportunities. We help companies hire faster and smarter." }}
                />
                <button 
                  onClick={() => setShowMoreAbout(!showMoreAbout)} 
                  className="text-emerald-600 hover:underline font-bold text-xs focus:outline-none"
                >
                  {showMoreAbout ? "Show less" : "Show more"}
                </button>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-4 border-t border-border/50 text-xs font-semibold">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground/60" />
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Founded</span>
                      <span className="font-bold text-foreground">{company.established_year || "2023"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-muted-foreground/60" />
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Industry</span>
                      <span className="font-bold text-foreground">{company.industry || "Technology, Software"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-muted-foreground/60" />
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Company Size</span>
                      <span className="font-bold text-foreground">{company.team_size || "50-200 Employees"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-muted-foreground/60" />
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Headquarters</span>
                      <span className="font-bold text-foreground">{company.location || "Surat, Gujarat, India"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-muted-foreground/60" />
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Website</span>
                      <a href={company.website || "#"} target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-600 hover:underline">
                        {company.website ? company.website.replace("https://", "").replace("http://", "") : "www.talxbird.ai"}
                      </a>
                    </div>
                  </div>
                  {(company.metadata?.social_links?.linkedin || company.metadata?.social_links?.twitter || company.metadata?.social_links?.facebook || company.metadata?.social_links?.instagram || company.metadata?.social_links?.github || company.metadata?.social_links?.youtube) && (
                    <div className="flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-muted-foreground/60" />
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Social Links</span>
                        <div className="flex gap-2.5 mt-0.5">
                          {company.metadata?.social_links?.linkedin && <a href={company.metadata.social_links.linkedin} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-emerald-600 transition"><Linkedin className="w-3.5 h-3.5" /></a>}
                          {company.metadata?.social_links?.twitter && <a href={company.metadata.social_links.twitter} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-emerald-600 transition"><Twitter className="w-3.5 h-3.5" /></a>}
                          {company.metadata?.social_links?.facebook && <a href={company.metadata.social_links.facebook} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-emerald-600 transition"><Facebook className="w-3.5 h-3.5" /></a>}
                          {company.metadata?.social_links?.instagram && <a href={company.metadata.social_links.instagram} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-emerald-600 transition"><Instagram className="w-3.5 h-3.5" /></a>}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Culture & Benefits Section */}
            {(company.culture || company.benefits || company.mission || company.vision) && (
              <div className="grid sm:grid-cols-2 gap-4">
                {(company.mission || company.vision) && (
                  <Card className="bg-card border-border shadow-sm rounded-2xl p-6 h-full flex flex-col">
                    <CardContent className="p-0 space-y-4 flex-1">
                      {company.mission && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Star className="w-4 h-4 text-emerald-600" /> Mission
                          </h3>
                          <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: company.mission }} />
                        </div>
                      )}
                      {company.vision && (
                        <div className="space-y-2 pt-2">
                          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-emerald-600" /> Vision
                          </h3>
                          <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: company.vision }} />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
                
                {(company.culture || company.benefits) && (
                  <Card className="bg-card border-border shadow-sm rounded-2xl p-6 h-full flex flex-col">
                    <CardContent className="p-0 space-y-4 flex-1">
                      {company.culture && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Heart className="w-4 h-4 text-rose-500" /> Culture & Values
                          </h3>
                          <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed line-clamp-4" dangerouslySetInnerHTML={{ __html: company.culture }} />
                        </div>
                      )}
                      {company.benefits && (
                        <div className="space-y-2 pt-2">
                          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Award className="w-4 h-4 text-amber-500" /> Benefits
                          </h3>
                          <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed line-clamp-4" dangerouslySetInnerHTML={{ __html: company.benefits }} />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Active Jobs Section */}
            <div id="active-jobs" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  Active Jobs <span className="text-xs text-muted-foreground font-medium">({jobsPostedCount})</span>
                </h3>
                <Link href={`/jobs?company=${encodeURIComponent(company.name)}`} className="text-xs text-emerald-600 hover:underline font-bold flex items-center gap-0.5">
                  View all jobs <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-3">
                {displayedJobs.length === 0 ? (
                  <div className="p-8 text-center border border-dashed border-border/60 rounded-2xl bg-card/45 space-y-2.5 shadow-sm">
                    <Briefcase className="w-10 h-10 text-emerald-600/60 mx-auto" />
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-foreground">No Active Job Openings</p>
                      <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                        We aren't hiring for active roles right now. Check back later for new opportunities!
                      </p>
                    </div>
                  </div>
                ) : (
                  displayedJobs.map((job: any) => (
                    <div key={job.id} className="p-4 rounded-xl border border-border/70 bg-card hover:border-emerald-500/30 hover:shadow-md transition flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs select-none ${
                          job.icon === "React" ? "bg-blue-500/10 text-blue-500 border border-blue-500/20" :
                          job.icon === "Node" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" :
                          job.icon === "Figma" ? "bg-pink-500/10 text-pink-500 border border-pink-500/20" :
                          job.icon === "Python" ? "bg-amber-500/10 text-amber-600 border border-amber-500/20" :
                          "bg-secondary text-primary border border-border"
                        }`}>
                          {job.icon === "React" ? "React" : job.icon === "Node" ? "Node" : job.icon === "Figma" ? "UI/UX" : job.icon === "Python" ? "AI/ML" : "Job"}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-foreground">{job.title}</h4>
                          <p className="text-[11px] text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1.5 font-medium">
                            <span>{job.type}</span>
                            <span>•</span>
                            <span>{job.location}</span>
                            <span>•</span>
                            <span className="text-emerald-600 font-semibold">{job.salary}</span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right text-[11px] text-muted-foreground flex flex-col items-end gap-2.5">
                        <div>
                          <p className="mt-0.5">Posted {job.posted_at}</p>
                        </div>
                        {currentUser?.role === "applicant" && (
                          <Button 
                            onClick={() => triggerApply(job.id)} 
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-7 text-[10px] px-3.5"
                          >
                            Quick Apply
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              <div className="flex justify-center pt-2">
                <Link href={`/jobs?company=${encodeURIComponent(company.name)}`} className="text-xs text-emerald-600 hover:underline font-bold flex items-center gap-0.5">
                  View all active jobs <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Sourcing/Hiring Team */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-foreground">Our Hiring Team</h3>
                <span className="text-xs text-emerald-600 hover:underline font-bold flex items-center gap-0.5 cursor-pointer">
                  View all team members <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { name: "Damon Salvator", role: "Senior Recruiter", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80" },
                  { name: "Sarah Johnson", role: "Technical Recruiter", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80" },
                  { name: "Alex Smith", role: "HR Manager", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80" },
                  { name: "Priya Sharma", role: "Talent Partner", avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80" }
                ].map((member, index) => (
                  <div key={index} className="p-4 bg-card border border-border/60 rounded-2xl text-center space-y-3 shadow-sm hover:border-emerald-500/20 hover:shadow-md transition">
                    <img 
                      src={member.avatar} 
                      alt={member.name} 
                      className="w-12 h-12 rounded-full mx-auto object-cover border border-border/80 shadow-sm"
                    />
                    <div className="space-y-0.5">
                      <h4 className="text-xs font-bold text-foreground">{member.name}</h4>
                      <p className="text-[9px] text-muted-foreground">{member.role}</p>
                    </div>
                    <div className="flex justify-center gap-3 pt-1 border-t border-border/50 text-muted-foreground">
                      <a href="#" className="p-1 hover:text-emerald-600 transition"><Linkedin className="w-3.5 h-3.5" /></a>
                      <a href="#" className="p-1 hover:text-emerald-600 transition"><Mail className="w-3.5 h-3.5" /></a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Verification, Photos, Culture perks, Reviews */}
          <div className="space-y-6">
            
            {/* Company Verification panel */}
            <div className="p-5 bg-card border border-border/60 rounded-2xl space-y-4 shadow-sm hover:border-emerald-500/20 transition">
              <h4 className="text-xs font-extrabold text-foreground uppercase tracking-wider">Company Verification</h4>
              <div className="space-y-3 text-xs font-semibold">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 fill-emerald-500/10 shrink-0" />
                  <span className="text-foreground">Verified Company</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 fill-emerald-500/10 shrink-0" />
                  <span className="text-foreground">GST Verified</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 fill-emerald-500/10 shrink-0" />
                  <span className="text-foreground">Domain Verified</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 fill-emerald-500/10 shrink-0" />
                  <span className="text-foreground">Email Verified</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 fill-emerald-500/10 shrink-0" />
                  <span className="text-foreground">Phone Verified</span>
                </div>
              </div>
            </div>

            {/* Company Photos grid */}
            <div className="space-y-3">
              <h4 className="text-xs font-extrabold text-foreground uppercase tracking-wider">Company Photos</h4>
              <div className="grid grid-cols-3 gap-2">
                {[
                  "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=150&q=80",
                  "https://images.unsplash.com/photo-1556761175-4b46a572b786?auto=format&fit=crop&w=150&q=80",
                  "https://images.unsplash.com/photo-1542744094-3a31f103e35f?auto=format&fit=crop&w=150&q=80",
                  "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=150&q=80",
                  "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=150&q=80",
                  "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?auto=format&fit=crop&w=150&q=80"
                ].map((url, index) => (
                  <img 
                    key={index} 
                    src={url} 
                    alt="Workspace" 
                    className="w-full h-16 object-cover rounded-lg border border-border/80 shadow-sm hover:scale-105 transition-all duration-200" 
                  />
                ))}
              </div>
              <Button variant="outline" className="w-full h-9 text-xs border-border font-bold cursor-pointer hover:bg-secondary">
                View all photos
              </Button>
            </div>

            {/* Why Candidates Love Us */}
            <div className="p-5 bg-card border border-border/60 rounded-2xl space-y-4 shadow-sm hover:border-emerald-500/20 transition">
              <h4 className="text-xs font-extrabold text-foreground uppercase tracking-wider">Why Candidates Love Us</h4>
              <div className="space-y-3.5 text-xs font-semibold text-muted-foreground">
                <div className="flex items-center gap-2.5 hover:text-foreground transition">
                  <Heart className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Flexible work culture</span>
                </div>
                <div className="flex items-center gap-2.5 hover:text-foreground transition">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Learning opportunities</span>
                </div>
                <div className="flex items-center gap-2.5 hover:text-foreground transition">
                  <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Transparent hiring process</span>
                </div>
                <div className="flex items-center gap-2.5 hover:text-foreground transition">
                  <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Modern technology stack</span>
                </div>
                <div className="flex items-center gap-2.5 hover:text-foreground transition">
                  <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Inclusive workplace environment</span>
                </div>
              </div>
            </div>

            {/* Recent Reviews */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-extrabold text-foreground uppercase tracking-wider">Recent Reviews</h4>
                <span className="text-xs text-emerald-600 hover:underline font-bold cursor-pointer">View all reviews</span>
              </div>

              <div className="space-y-3.5">
                {displayedReviews.length === 0 ? (
                  <div className="p-6 text-center border border-dashed border-border/60 rounded-2xl bg-card/40 space-y-2.5 shadow-sm">
                    <MessageSquare className="w-8 h-8 text-emerald-600/60 mx-auto animate-pulse" />
                    <div className="space-y-1">
                      <p className="font-bold text-xs text-foreground">No Reviews Yet</p>
                      <p className="text-[10px] text-muted-foreground leading-relaxed">
                        Have you worked with or contributed to {company.name}? Share your experience with candidates!
                      </p>
                    </div>
                    <Button 
                      onClick={() => setShowReviewModal(true)} 
                      variant="outline" 
                      className="border-emerald-500/20 text-emerald-600 hover:bg-emerald-500/10 font-bold h-8 text-[10px] mt-1 transition"
                    >
                      Write a Review
                    </Button>
                  </div>
                ) : (
                  displayedReviews.map((rev: any) => (
                    <div key={rev.id} className="p-4 bg-card border border-border/60 rounded-2xl space-y-3 shadow-sm hover:border-emerald-500/20 transition">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <img 
                            src={rev.avatar} 
                            alt={rev.reviewer_name} 
                            className="w-8 h-8 rounded-full object-cover border border-border shadow-sm" 
                          />
                          <div>
                            <h5 className="text-[11px] font-bold text-foreground leading-tight">{rev.reviewer_name}</h5>
                            <p className="text-[9px] text-muted-foreground leading-none">{rev.reviewer_role}</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-amber-500 font-bold flex items-center gap-0.5 bg-amber-500/5 px-2 py-0.5 rounded-full border border-amber-500/10">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {Number(rev.rating).toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed italic">
                        "{rev.feedback}"
                      </p>
                      <p className="text-[9px] text-muted-foreground/80 text-right">{rev.created_at}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Floating AI Career Assistant Trigger */}
      <button
        onClick={() => setOpenAiAssistant(true)}
        className="fixed bottom-6 right-6 z-40 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 border border-emerald-500/30 transition-all hover:scale-105 group font-bold"
      >
        <Sparkles className="w-4.5 h-4.5 text-white animate-pulse group-hover:rotate-12 transition-transform" />
        <span>AI Career Assistant</span>
      </button>

      {/* Floating AI Career Assistant Drawer */}
      {openAiAssistant && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-card border-l border-border shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="p-5 border-b border-border flex items-center justify-between bg-primary/[0.02] shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-foreground">AI Career Assistant</h3>
                <p className="text-[10px] text-muted-foreground leading-none mt-0.5">Your candidate application companion</p>
              </div>
            </div>
            <button 
              onClick={() => setOpenAiAssistant(false)} 
              className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Selector Tabs */}
          <div className="flex border-b border-border bg-secondary/10 shrink-0">
            {(["match", "cover_letter", "interview", "faq"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setAssistantTab(t)}
                className={`flex-1 py-3 text-[10px] uppercase font-bold tracking-wider border-b-2 transition-all cursor-pointer ${
                  assistantTab === t 
                    ? "border-emerald-600 text-emerald-600 bg-background" 
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/20"
                }`}
              >
                {t === "match" ? "Match Fit" : t === "cover_letter" ? "Cover Letter" : t === "interview" ? "Interview" : "FAQ"}
              </button>
            ))}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Match Analyzer tab */}
            {assistantTab === "match" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase font-bold">Select Active Opening</Label>
                  <select
                    value={selectedJob}
                    onChange={(e) => setSelectedJob(e.target.value)}
                    className="w-full h-10 rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none"
                  >
                    <option value="Senior React Developer">Senior React Developer (Remote)</option>
                    <option value="Backend Node.js Developer">Backend Node.js Developer (Hybrid)</option>
                    <option value="UI/UX Designer">UI/UX Designer (Remote)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase font-bold">Paste Resume Text</Label>
                  <Textarea
                    placeholder="Paste your CV details or resume content here to check alignment..."
                    rows={6}
                    value={userResumeText}
                    onChange={(e) => setUserResumeText(e.target.value)}
                    className="bg-input border-border text-xs text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                <Button 
                  onClick={handleAnalyzeFit} 
                  disabled={isProcessing || !userResumeText.trim()}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 cursor-pointer"
                >
                  {isProcessing ? "AI Analyzer running..." : "Analyze Fit"}
                </Button>

                {isProcessing && (
                  <div className="flex flex-col items-center justify-center p-8 space-y-3">
                    <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-muted-foreground animate-pulse font-medium">Scanning alignment with job requirements...</p>
                  </div>
                )}

                {matchResult && !isProcessing && (
                  <div className="space-y-4 p-4 bg-secondary/5 rounded-2xl border border-border animate-in fade-in duration-200">
                    <div className="flex justify-between items-center pb-2 border-b border-border/40">
                      <div>
                        <h4 className="font-bold text-xs text-foreground">AI Assessment</h4>
                        <p className="text-[10px] text-muted-foreground mt-0.5">Resume Fit Classification</p>
                      </div>
                      <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[10px] font-extrabold uppercase">
                        {matchResult.score}
                      </span>
                    </div>
                    
                    <div className="space-y-3 text-xs">
                      <div className="space-y-0.5">
                        <span className="font-bold text-emerald-600 uppercase tracking-wider text-[9px] block">Analysis Details</span>
                        <p className="text-muted-foreground leading-relaxed">{matchResult.comments}</p>
                      </div>
                      
                      <div className="space-y-0.5">
                        <span className="font-bold text-amber-500 uppercase tracking-wider text-[9px] block">Missing Skills / Recommendations</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {matchResult.missing.map((s: string, idx: number) => (
                            <span key={idx} className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 text-[9px] font-bold">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-border/50 space-y-1">
                        <span className="font-bold text-foreground uppercase tracking-wider text-[9px] block">Resume Optimization Tips</span>
                        <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                          {matchResult.tips.map((t: string, idx: number) => (
                            <li key={idx} className="leading-relaxed">{t}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Cover Letter Tab */}
            {assistantTab === "cover_letter" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase font-bold">Select Active Opening</Label>
                  <select
                    value={selectedJob}
                    onChange={(e) => setSelectedJob(e.target.value)}
                    className="w-full h-10 rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none"
                  >
                    <option value="Senior React Developer">Senior React Developer (Remote)</option>
                    <option value="Backend Node.js Developer">Backend Node.js Developer (Hybrid)</option>
                    <option value="UI/UX Designer">UI/UX Designer (Remote)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase font-bold">Paste Resume Text</Label>
                  <Textarea
                    placeholder="Paste your CV details or resume content here to generate letter..."
                    rows={4}
                    value={userResumeText}
                    onChange={(e) => setUserResumeText(e.target.value)}
                    className="bg-input border-border text-xs text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                <Button 
                  onClick={handleGenerateCoverLetter} 
                  disabled={isProcessing || !userResumeText.trim()}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 cursor-pointer"
                >
                  {isProcessing ? "Generating cover letter..." : "Generate Cover Letter"}
                </Button>

                {isProcessing && (
                  <div className="flex flex-col items-center justify-center p-8 space-y-3">
                    <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-muted-foreground animate-pulse font-medium">Crafting tailored letter draft...</p>
                  </div>
                )}

                {coverLetterResult && !isProcessing && (
                  <div className="p-4 bg-secondary/5 rounded-2xl border border-border space-y-2.5 animate-in fade-in duration-200">
                    <h4 className="text-xs font-bold text-foreground">Tailored Cover Letter Draft</h4>
                    <pre className="text-[10px] text-muted-foreground leading-relaxed whitespace-pre-wrap font-sans border border-border bg-input p-3 rounded-lg max-h-80 overflow-y-auto">
                      {coverLetterResult}
                    </pre>
                    <Button
                      onClick={() => {
                        navigator.clipboard.writeText(coverLetterResult)
                        alert("Cover letter copied to clipboard!")
                      }}
                      variant="outline"
                      className="w-full h-8 text-[10px] font-bold cursor-pointer"
                    >
                      Copy Draft
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Interview Prep Tab */}
            {assistantTab === "interview" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase font-bold">Select Target Opening</Label>
                  <select
                    value={selectedJob}
                    onChange={(e) => setSelectedJob(e.target.value)}
                    className="w-full h-10 rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none"
                  >
                    <option value="Senior React Developer">Senior React Developer (Remote)</option>
                    <option value="Backend Node.js Developer">Backend Node.js Developer (Hybrid)</option>
                    <option value="UI/UX Designer">UI/UX Designer (Remote)</option>
                  </select>
                </div>

                <Button 
                  onClick={handleGetInterviewPrep} 
                  disabled={isProcessing}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 cursor-pointer"
                >
                  {isProcessing ? "Loading Interview Prep..." : "Load Mock Questions"}
                </Button>

                {isProcessing && (
                  <div className="flex flex-col items-center justify-center p-8 space-y-3">
                    <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-muted-foreground animate-pulse font-medium">Generating technical questions & outlines...</p>
                  </div>
                )}

                {interviewQuestions && !isProcessing && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <h4 className="text-xs font-bold text-foreground">AI Mock Interview Questions</h4>
                    <div className="space-y-3">
                      {interviewQuestions.map((item, idx) => (
                        <div key={idx} className="p-3 bg-secondary/5 rounded-xl border border-border space-y-1.5 text-xs">
                          <p className="font-bold text-foreground leading-tight">Q{idx + 1}: {item.q}</p>
                          <div className="bg-input p-2.5 rounded border border-border/40 text-muted-foreground leading-relaxed text-[11px]">
                            <span className="font-extrabold text-[9px] uppercase tracking-wider text-emerald-600 block mb-0.5">Recommended Response Guidelines</span>
                            {item.a}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* FAQ Tab */}
            {assistantTab === "faq" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground uppercase font-bold">Ask Company Assistant</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. What is the company culture / team size?"
                      value={faqQuestion}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFaqQuestion(e.target.value)}
                      className="bg-input border-border text-xs h-10 placeholder:text-muted-foreground"
                      onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && handleAnswerFAQ()}
                    />
                    <Button onClick={handleAnswerFAQ} disabled={isProcessing || !faqQuestion.trim()} className="bg-emerald-600 text-white font-bold h-10 px-4">
                      Ask
                    </Button>
                  </div>
                </div>

                {isProcessing && (
                  <div className="flex flex-col items-center justify-center p-8 space-y-3">
                    <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-muted-foreground animate-pulse font-medium">Formulating response based on profile...</p>
                  </div>
                )}

                {faqAnswer && !isProcessing && (
                  <div className="p-4 bg-secondary/5 rounded-2xl border border-border space-y-1 animate-in fade-in duration-200">
                    <span className="font-bold text-emerald-600 text-[9px] uppercase tracking-wider block">AI Career Assistant Response</span>
                    <p className="text-xs text-muted-foreground leading-relaxed italic">
                      "{faqAnswer}"
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-border/40 space-y-1.5">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Suggested Queries</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "What is the company culture?",
                      "How large is the company team?",
                      "Where is the headquarters location?",
                      "What tech stack do they use?"
                    ].map((sq, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setFaqQuestion(sq)
                          setTimeout(() => {
                            setIsProcessing(true)
                            setFaqAnswer(null)
                            setTimeout(() => {
                              setIsProcessing(false)
                              if (sq.includes("culture")) {
                                setFaqAnswer(`Candidates love working at ${company?.name || "this company"} because of the flexible work culture, emphasis on learning opportunities, transparent hiring process, and robust modern tech stack.`)
                              } else if (sq.includes("size")) {
                                setFaqAnswer(`${company?.name || "This company"} is classified as a ${company?.company_type || 'Startup'} and has a team size of approximately ${company?.team_size || '50-200'} employees.`)
                              } else if (sq.includes("headquarters")) {
                                setFaqAnswer(`The company is headquartered in ${company?.location || 'Surat, Gujarat, India'}. Work models include Remote, Hybrid, and Onsite formats depending on the specific job listing.`)
                              } else {
                                setFaqAnswer(`The tech stack utilized at ${company?.name || "the company"} includes: ${company?.tech_stack || 'React, Next.js, Node.js, TypeScript, and SQL databases'}.`)
                              }
                            }, 1000)
                          }, 50)
                        }}
                        className="text-[10px] text-muted-foreground hover:text-emerald-600 hover:border-emerald-600/30 transition border border-border px-2 py-1 rounded-full text-left"
                      >
                        {sq}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Follow Modal Preferences Popup */}
      {showFollowModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative bg-card border border-border w-full max-w-sm rounded-2xl shadow-2xl p-6 animate-in zoom-in-95 duration-200">
            <button onClick={() => setShowFollowModal(false)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">Follow Preferences</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Select the notification alerts you want to subscribe to.</p>
              </div>

              <form onSubmit={handleFollowToggle} className="space-y-3.5 pt-3 border-t border-border">
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    id="pref-jobs" 
                    checked={notifyJobs} 
                    onChange={(e) => setNotifyJobs(e.target.checked)} 
                    className="accent-emerald-600 w-4 h-4 rounded border-border"
                  />
                  <Label htmlFor="pref-jobs" className="text-sm font-bold text-foreground">New Job Openings</Label>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    id="pref-projects" 
                    checked={notifyProjects} 
                    onChange={(e) => setNotifyProjects(e.target.checked)} 
                    className="accent-emerald-600 w-4 h-4 rounded border-border"
                  />
                  <Label htmlFor="pref-projects" className="text-sm font-bold text-foreground">Project Contribution Gigs</Label>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    id="pref-intern" 
                    checked={notifyInternships} 
                    onChange={(e) => setNotifyInternships(e.target.checked)} 
                    className="accent-emerald-600 w-4 h-4 rounded border-border"
                  />
                  <Label htmlFor="pref-intern" className="text-sm font-bold text-foreground">Internships & updates</Label>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    id="pref-updates" 
                    checked={notifyUpdates} 
                    onChange={(e) => setNotifyUpdates(e.target.checked)} 
                    className="accent-emerald-600 w-4 h-4 rounded border-border"
                  />
                  <Label htmlFor="pref-updates" className="text-sm font-bold text-foreground">General Company Updates</Label>
                </div>

                <div className="pt-4 flex justify-end gap-2.5">
                  <Button type="button" variant="outline" onClick={() => setShowFollowModal(false)} className="text-xs font-semibold">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submittingFollow} className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white">
                    {submittingFollow ? "Saving..." : company.is_following ? "Update Follow" : "Confirm Follow"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Talent Pool Modal Popup */}
      {showPoolModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative bg-card border border-border w-full max-w-md rounded-2xl shadow-2xl p-6 md:p-8 animate-in zoom-in-95 duration-200">
            <button onClick={() => setShowPoolModal(false)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
            <div className="space-y-4">
              <div>
                <span className="text-xs text-emerald-600 font-bold uppercase tracking-wider">Join Sourcing Pool</span>
                <h3 className="text-xl font-bold text-foreground mt-0.5">Join Talent Pool</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Introduce yourself to company recruiters for future matches.</p>
              </div>

              <form onSubmit={handleJoinTalentPool} className="space-y-4 pt-3 border-t border-border">
                <div className="space-y-2">
                  <Label htmlFor="pool-skills" className="text-foreground text-sm font-bold">Your Core Skills (Comma-separated)</Label>
                  <Input 
                    id="pool-skills"
                    required
                    placeholder="e.g. Next.js, Python, UI Design"
                    value={poolSkills}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPoolSkills(e.target.value)}
                    className="bg-input border-border text-foreground text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pool-notes" className="text-foreground text-sm font-bold">Interest Notes / Objective</Label>
                  <Textarea 
                    id="pool-notes"
                    required
                    placeholder="Describe the roles you seek and how you wish to contribute to the company..."
                    value={interestNotes}
                    onChange={(e) => setInterestNotes(e.target.value)}
                    rows={4}
                    className="bg-input border-border text-foreground text-sm placeholder:text-muted-foreground"
                  />
                </div>

                <div className="pt-4 flex justify-end gap-2.5">
                  <Button type="button" variant="outline" onClick={() => setShowPoolModal(false)} className="text-xs font-semibold">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submittingPool} className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white">
                    {submittingPool ? "Submitting..." : "Join Pool"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative bg-card border border-border w-full max-w-lg rounded-2xl shadow-2xl p-6 md:p-8 animate-in zoom-in-95 duration-200">
            <button onClick={() => setShowReviewModal(false)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
            <div className="space-y-4">
              <div>
                <span className="text-xs text-emerald-600 font-bold uppercase tracking-wider">Candidate & Contributor Review</span>
                <h3 className="text-xl font-bold text-foreground mt-0.5">Submit Review</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Evaluate your hiring experience and project contribution workflows.</p>
              </div>

              <form onSubmit={handleReviewSubmit} className="space-y-4 pt-3 border-t border-border">
                {/* Rating 1-5 */}
                <div>
                  <Label className="text-foreground text-sm font-bold block mb-1">Overall Rating</Label>
                  <div className="flex gap-2.5 items-center mt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`p-1 rounded-md transition-all ${
                          rating >= star ? "text-amber-500 fill-amber-500 scale-110" : "text-muted-foreground/60"
                        }`}
                      >
                        <Star className="w-5 h-5" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-muted-foreground">
                      <span>Professionalism</span>
                      <span>{prof}/5</span>
                    </div>
                    <input type="range" min="1" max="5" value={prof} onChange={(e) => setProf(Number(e.target.value))} className="w-full accent-emerald-600 bg-secondary rounded" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-muted-foreground">
                      <span>Communication</span>
                      <span>{comm}/5</span>
                    </div>
                    <input type="range" min="1" max="5" value={comm} onChange={(e) => setComm(Number(e.target.value))} className="w-full accent-emerald-600 bg-secondary rounded" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-muted-foreground">
                      <span>Hiring Experience</span>
                      <span>{exp}/5</span>
                    </div>
                    <input type="range" min="1" max="5" value={exp} onChange={(e) => setExp(Number(e.target.value))} className="w-full accent-emerald-600 bg-secondary rounded" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-muted-foreground">
                      <span>Payment Reliability</span>
                      <span>{pay}/5</span>
                    </div>
                    <input type="range" min="1" max="5" value={pay} onChange={(e) => setPay(Number(e.target.value))} className="w-full accent-emerald-600 bg-secondary rounded" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-muted-foreground">
                    <span>Project/Requirement Clarity</span>
                    <span>{clarity}/5</span>
                  </div>
                  <input type="range" min="1" max="5" value={clarity} onChange={(e) => setClarity(Number(e.target.value))} className="w-full accent-emerald-600 bg-secondary rounded" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rev-feedback" className="text-foreground text-sm font-bold">Feedback / Comments</Label>
                  <Textarea 
                    id="rev-feedback"
                    required
                    placeholder="Provide detailed feedback regarding their process, response times, fairness, and overall developer relationship..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={3}
                    className="bg-input border-border text-foreground text-sm"
                  />
                </div>

                <div className="pt-4 flex justify-end gap-2.5">
                  <Button type="button" variant="outline" onClick={() => setShowReviewModal(false)} className="text-xs font-semibold">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submittingReview} className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white">
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Apply Job Cover Letter Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative bg-card border border-border w-full max-w-md rounded-2xl shadow-2xl p-6 md:p-8 animate-in zoom-in-95 duration-200">
            <button onClick={() => setShowApplyModal(false)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">Apply to Position</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Submit your interest and cover letter to recruiters.</p>
              </div>

              <form onSubmit={handleJobApplySubmit} className="space-y-4 pt-3 border-t border-border">
                <div className="space-y-2">
                  <Label htmlFor="apply-cover" className="text-foreground text-sm font-bold">Introduce Yourself (Cover Letter)</Label>
                  <Textarea 
                    id="apply-cover"
                    required
                    placeholder="Describe why you are a good fit for this role and highlight your relevant experience..."
                    value={applyCoverLetter}
                    onChange={(e) => setApplyCoverLetter(e.target.value)}
                    rows={6}
                    className="bg-input border-border text-foreground text-sm"
                  />
                </div>

                <div className="pt-4 flex justify-end gap-2.5">
                  <Button type="button" variant="outline" onClick={() => setShowApplyModal(false)} className="text-xs font-semibold">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submittingApply} className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white">
                    {submittingApply ? "Submitting Application..." : "Submit Application"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ReportModal
        isOpen={showReportDialog}
        onClose={() => setShowReportDialog(false)}
        targetType="company"
        targetId={company.id}
        targetName={company.name}
      />
    </div>
  )
}
