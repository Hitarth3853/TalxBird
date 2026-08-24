"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  Briefcase, 
  Users, 
  Clock, 
  Sparkles, 
  Bot, 
  DollarSign, 
  Plus, 
  CheckCircle2, 
  X, 
  Star, 
  MessageSquare,
  User,
  ShieldCheck,
  Zap,
  Award,
  AlertCircle,
  Download,
  ChevronDown,
  ExternalLink
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export default function RecruiterProjectsDashboard() {
  const router = useRouter()
  const { currentUser } = useUser()

  // Sourcing list & loading states
  const [projects, setProjects] = useState<any[]>([])
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [selectedProject, setSelectedProject] = useState<any | null>(null)
  
  // Selected project detail candidate states
  const [interestedCandidates, setInterestedCandidates] = useState<any[]>([])
  const [loadingCandidates, setLoadingCandidates] = useState(false)
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([])
  const [isExporting, setIsExporting] = useState(false)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"

  // Reset selections when project changes
  useEffect(() => {
    setSelectedCandidateIds([])
  }, [selectedProject])

  const handleExport = async (type: "resumes" | "data", exportType: "all" | "shortlisted" | "selected") => {
    if (!selectedProject) return
    
    setIsExporting(true)
    try {
      const payload = {
        project_id: selectedProject.id,
        export_type: exportType,
        selected_applicant_ids: exportType === "selected" ? selectedCandidateIds : []
      }
      
      const endpoint = type === "resumes" ? "resumes" : "data"
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      }

      const response = await fetch(`${API_URL}/applications/export/${endpoint}`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        alert(`Export failed: ${errorText || response.statusText}`)
        return
      }
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      
      const disposition = response.headers.get("Content-Disposition")
      let filename = `export_${selectedProject.id}.${type === "resumes" ? "zip" : "csv"}`
      if (disposition && disposition.includes("filename=")) {
        filename = disposition.split("filename=")[1].replace(/"/g, "")
      }
      
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Export error:", error)
      alert("An error occurred while exporting.")
    } finally {
      setIsExporting(false)
    }
  }

  const allCandidateIds = interestedCandidates.map(c => c.candidate_id)
  const isAllSelected = allCandidateIds.length > 0 && allCandidateIds.every(id => selectedCandidateIds.includes(id))

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedCandidateIds(prev => prev.filter(id => !allCandidateIds.includes(id)))
    } else {
      setSelectedCandidateIds(prev => {
        const newSelections = [...prev]
        allCandidateIds.forEach(id => {
          if (!newSelections.includes(id)) {
            newSelections.push(id)
          }
        })
        return newSelections
      })
    }
  }

  const handleSelectCandidate = (candidateId: string) => {
    setSelectedCandidateIds(prev => 
      prev.includes(candidateId)
        ? prev.filter(id => id !== candidateId)
        : [...prev, candidateId]
    )
  }

  // Create Project Form States
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [budget, setBudget] = useState(100)
  const [durationDays, setDurationDays] = useState(5)
  const [visibilityMode, setVisibilityMode] = useState("invite_only")
  const [matchLimit, setMatchLimit] = useState(10)
  const [windowDurationHours, setWindowDurationHours] = useState(24)
  const [submittingProject, setSubmittingProject] = useState(false)

  // Target Talent States
  const [createStep, setCreateStep] = useState<1 | 2>(1)
  const [estimatedCandidates, setEstimatedCandidates] = useState<number | null>(null)
  const [industry, setIndustry] = useState("")
  const [specialization, setSpecialization] = useState("")
  const [experienceLevel, setExperienceLevel] = useState("")
  const [workPreference, setWorkPreference] = useState("")
  const [workMode, setWorkMode] = useState("")
  const [availability, setAvailability] = useState("")
  
  const [skillsInput, setSkillsInput] = useState("")
  const [requiredSkills, setRequiredSkills] = useState<string[]>([])
  
  const addSkill = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && skillsInput.trim()) {
      e.preventDefault()
      if (!requiredSkills.includes(skillsInput.trim())) {
        setRequiredSkills([...requiredSkills, skillsInput.trim()])
      }
      setSkillsInput("")
    }
  }
  const removeSkill = (skill: string) => {
    setRequiredSkills(requiredSkills.filter(s => s !== skill))
  }


  // Edit Project Form States
  const [showEditModal, setShowEditModal] = useState(false)
  const [editTitle, setEditTitle] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const [editBudget, setEditBudget] = useState(100)
  const [editDurationDays, setEditDurationDays] = useState(5)
  const [editVisibilityMode, setEditVisibilityMode] = useState("invite_only")
  const [updatingProject, setUpdatingProject] = useState(false)

  // Submit Review Form States
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [revieweeId, setRevieweeId] = useState("")
  const [revieweeName, setRevieweeName] = useState("")
  const [rating, setRating] = useState(5)
  const [feedback, setFeedback] = useState("")
  const [submittingReview, setSubmittingReview] = useState(false)

  // Redirect if not recruiter
  useEffect(() => {
  }, [currentUser, router])

  const fetchProjects = async () => {
    setLoadingProjects(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/projects/recruiter`, {
      })
      if (response.ok) {
        const data = await response.json()
        setProjects(data)
        
        // Auto select first project if nothing selected, or sync currently selected one
        if (data.length > 0) {
          if (!selectedProject) {
            setSelectedProject(data[0])
            fetchCandidates(data[0].id)
          } else {
            const updated = data.find((p: any) => p.id === selectedProject.id)
            if (updated) setSelectedProject(updated)
          }
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setProjects(prev => prev) // preserve state
      setLoadingProjects(false)
    }
  }

  const fetchCandidates = async (projectId: string) => {
    setLoadingCandidates(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/projects/${projectId}/interested`, {
      })
      if (response.ok) {
        const data = await response.json()
        setInterestedCandidates(data)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingCandidates(false)
    }
  }

  useEffect(() => {
    if (currentUser?.role === "recruiter") {
      fetchProjects()
    }
  }, [currentUser])

  const handleSelectProject = (project: any) => {
    setSelectedProject(project)
    fetchCandidates(project.id)
  }

  const handleAnalyzeCandidates = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittingProject(true)
    try {
      const target_requirements = {
        industry: industry || undefined,
        specialization: specialization || undefined,
        experience_level: experienceLevel || undefined,
        work_preference: workPreference || undefined,
        work_mode: workMode || undefined,
        availability: availability || undefined,
        required_skills: requiredSkills
      }
      
      const response = await fetch(`${API_URL}/projects/estimate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({ target_requirements })
      })
      
      if (response.ok) {
        const data = await response.json()
        setEstimatedCandidates(data.eligible_count)
        setCreateStep(2)
      } else {
        let errorMessage = "Estimation failed."
        try {
          const errorData = await response.json()
          errorMessage = errorData.detail || errorMessage
        } catch(e) {}
        alert(errorMessage)
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred during candidate estimation.")
    } finally {
      setSubmittingProject(false)
    }
  }

  const handleDispatchProject = async () => {
    setSubmittingProject(true)
    try {
      const response = await fetch(`${API_URL}/projects/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({
          title,
          description,
          budget: Number(budget),
          duration_days: Number(durationDays),
          visibility_mode: visibilityMode,
          match_limit: Number(matchLimit),
          window_duration_hours: Number(windowDurationHours),
          target_requirements: {
            industry: industry || undefined,
            specialization: specialization || undefined,
            experience_level: experienceLevel || undefined,
            work_preference: workPreference || undefined,
            work_mode: workMode || undefined,
            availability: availability || undefined,
            required_skills: requiredSkills
          }
        })
      })
      if (response.ok) {
        const created = await response.json()
        setShowCreateModal(false)
        setCreateStep(1)
        setEstimatedCandidates(null)
        setTitle("")
        setDescription("")
        setIndustry("")
        setSpecialization("")
        setExperienceLevel("")
        setWorkPreference("")
        setWorkMode("")
        setAvailability("")
        setRequiredSkills([])
        setBudget(100)
        setDurationDays(5)
        
        await fetchProjects()
        if (created && created.id) {
          setSelectedProject(created)
          fetchCandidates(created.id)
        }
      } else {
        let errorMessage = "Failed to create gig."
        try {
          const errorData = await response.json()
          errorMessage = errorData.detail || errorMessage
        } catch(e) {}
        alert(errorMessage)
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred while creating the gig.")
    } finally {
      setSubmittingProject(false)
    }
  }

  const handleOpenEditModal = () => {
    if (!selectedProject) return
    setEditTitle(selectedProject.title)
    setEditDescription(selectedProject.description)
    setEditBudget(selectedProject.budget)
    setEditDurationDays(selectedProject.duration_days)
    setEditVisibilityMode(selectedProject.visibility_mode || "invite_only")
    setShowEditModal(true)
  }

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProject) return
    if (editBudget < 50) {
      alert("Budget must be at least $50.00")
      return
    }
    setUpdatingProject(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/projects/${selectedProject.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          budget: Number(editBudget),
          duration_days: Number(editDurationDays),
          visibility_mode: editVisibilityMode
        })
      })

      if (response.ok) {
        const updated = await response.json()
        setShowEditModal(false)
        
        // Refresh lists
        await fetchProjects()
        // Sync selected project
        setSelectedProject(updated)
      } else {
        const errorData = await response.json().catch(() => null)
        alert(errorData?.detail || "Failed to update project contribution gig.")
      }
    } catch (err) {
      console.error(err)
      alert("An error occurred. Please try again.")
    } finally {
      setUpdatingProject(false)
    }
  }

  const handleDecision = async (inviteId: string, decision: "HIRED" | "REJECTED") => {
    if (!selectedProject || !inviteId) {
      alert("Invalid invitation action")
      return
    }
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/projects/invites/${inviteId}/decision?status=${decision}`, {
        method: "PATCH"
      })
      if (response.ok) {
        alert(decision === "HIRED" ? "Candidate hired successfully! The project status is now set to Completed." : "Candidate application declined.")
        fetchProjects()
        fetchCandidates(selectedProject.id)
      } else {
        const errorData = await response.json().catch(() => null)
        alert(errorData?.detail || "Failed to submit decision.")
      }
    } catch (err) {
      console.error(err)
    }
  }

  const openReviewModal = (candId: string, candName: string) => {
    setRevieweeId(candId)
    setRevieweeName(candName)
    setRating(5)
    setFeedback("")
    setShowReviewModal(true)
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProject) return
    setSubmittingReview(true)
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/projects/${selectedProject.id}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          },
        body: JSON.stringify({
          reviewee_id: revieweeId,
          rating: rating,
          feedback: feedback
        })
      })
      if (response.ok) {
        setShowReviewModal(false)
        setFeedback("")
        setRating(5)
        alert("Review submitted successfully!")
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

  // Calculated Stats
  const activeProjectsCount = projects.filter(p => p.status === "ACTIVE").length
  const completedProjectsCount = projects.filter(p => p.status === "COMPLETED").length
  const totalInterestedCount = projects.reduce((acc, p) => acc + (p.interested_count || 0), 0)

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <DashboardHeader type="recruiter" />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Project Contributions Workspace</h1>
            <p className="text-muted-foreground mt-1">
              Create invite-only short gigs and source qualified part-time candidates instantly using AI waves.
            </p>
          </div>
          <Button 
            onClick={() => setShowCreateModal(true)}
            className="bg-primary hover:bg-primary/90 text-white font-bold shadow-md flex items-center gap-2 self-start"
          >
            <Plus className="w-5 h-5" />
            Create Gig Campaign
          </Button>
        </div>

        {/* Workspace Quick Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-card border-border shadow-sm">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Total Campaigns</p>
                <p className="text-2xl font-bold">{projects.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border shadow-sm">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Active Campaigns</p>
                <p className="text-2xl font-bold text-emerald-500">{activeProjectsCount}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border shadow-sm">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Pitches Received</p>
                <p className="text-2xl font-bold text-blue-500">{totalInterestedCount}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border shadow-sm">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Completed Gigs</p>
                <p className="text-2xl font-bold text-amber-500">{completedProjectsCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Split Pane Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT COLUMN: Project Campaigns List */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              <span>Your Sourcing Campaigns</span>
              <span className="text-xs font-medium text-muted-foreground">({projects.length})</span>
            </h3>

            {loadingProjects && projects.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">Loading campaigns...</div>
            ) : projects.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border rounded-xl bg-card/50">
                <Briefcase className="w-10 h-10 text-muted-foreground/60 mx-auto mb-2" />
                <p className="text-sm font-semibold text-foreground">No gig campaigns found</p>
                <p className="text-xs text-muted-foreground max-w-[200px] mx-auto mt-1">
                  Start matching candidates by posting a 5-day project gig campaign.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {projects.map((proj) => {
                  const isSelected = selectedProject?.id === proj.id
                  return (
                    <div
                      key={proj.id}
                      onClick={() => handleSelectProject(proj)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${
                        isSelected 
                          ? "bg-primary/5 border-primary shadow-sm ring-1 ring-primary/20" 
                          : "bg-card border-border hover:bg-secondary/40"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="font-bold text-sm text-foreground line-clamp-1 group-hover:text-primary">
                          {proj.title}
                        </h4>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          proj.status === "ACTIVE" 
                            ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" 
                            : "bg-secondary text-muted-foreground border border-border"
                        }`}>
                          {proj.status}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-0.5">
                          <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
                          {proj.budget}
                        </span>
                        <span>•</span>
                        <span>{proj.duration_days} days</span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 mt-3 border-t border-border/60 pt-2.5 text-center">
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase">Pending</p>
                          <p className="text-sm font-bold text-foreground">{proj.analytics?.pending_response || 0}</p>
                        </div>
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase">Pitches</p>
                          <p className="text-sm font-bold text-blue-500">{proj.analytics?.pitch_submitted || 0}</p>
                        </div>
                        <div className="bg-secondary/35 rounded py-1 px-1">
                          <p className="text-[10px] text-muted-foreground font-semibold uppercase font-bold">Fit</p>
                          <p className="text-sm font-bold text-emerald-600">AI Active</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Sourcing Detail Panel / Pitches & Matching */}
          <div className="lg:col-span-2 space-y-6">
            {!selectedProject ? (
              <div className="h-full min-h-[400px] border border-dashed border-border rounded-2xl flex flex-col items-center justify-center p-8 text-center bg-card/20">
                <Bot className="w-14 h-14 text-muted-foreground/40 mb-3 animate-pulse" />
                <h3 className="text-lg font-bold text-foreground">Awaiting Project Selection</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-1">
                  Select a sourcing campaign from the left workspace list to inspect invited AI candidates, match details, and submitted interest pitches.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Active Campaign Detail Summary Header */}
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="p-6">
                    {(() => {
                      const isEditable = selectedProject && selectedProject.created_at && (() => {
                        const createdAtTime = new Date(selectedProject.created_at).getTime()
                        const nowTime = new Date().getTime()
                        const diffHours = (nowTime - createdAtTime) / (1000 * 60 * 60)
                        return diffHours <= 1.0
                      })()

                      return (
                        <div className="flex justify-between items-start gap-4 flex-wrap">
                          <div className="space-y-1 flex-1 min-w-[250px]">
                            <span className="text-[10px] uppercase tracking-wider font-extrabold text-primary flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              Wave Sourcing Active
                            </span>
                            <h2 className="text-2xl font-bold text-foreground">{selectedProject.title}</h2>
                            <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                              {selectedProject.description}
                            </p>
                          </div>
                          {isEditable && (
                            <Button
                              onClick={handleOpenEditModal}
                              variant="outline"
                              className="border-primary text-primary hover:bg-primary hover:text-white font-semibold flex items-center gap-1.5 shrink-0"
                            >
                              Edit Campaign
                            </Button>
                          )}
                        </div>
                      )
                    })()}

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-6 border-t border-border pt-4">
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Invited</p>
                        <p className="text-2xl font-black text-foreground mt-1">{selectedProject.analytics?.total_invited || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Pending</p>
                        <p className="text-2xl font-black text-foreground mt-1">{selectedProject.analytics?.pending_response || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Accepted</p>
                        <p className="text-2xl font-black text-emerald-600 mt-1">{selectedProject.analytics?.accepted || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Rejected</p>
                        <p className="text-2xl font-black text-red-500 mt-1">{selectedProject.analytics?.rejected || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Pitches</p>
                        <p className="text-2xl font-black text-blue-500 mt-1">{selectedProject.analytics?.pitch_submitted || 0}</p>
                      </div>
                    </div>
                </CardContent>
                </Card>

                  {/* Candidate Matching Pitches Section */}
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border p-4 rounded-xl">
                      <div className="flex items-center gap-3">
                        <Users className="w-5 h-5 text-primary" />
                        <span className="font-bold text-foreground">Candidate Pitches</span>
                        <span className="text-xs font-semibold text-muted-foreground">({interestedCandidates.length})</span>
                        
                        {interestedCandidates.length > 0 && (
                          <div className="flex items-center gap-2 pl-3 border-l border-border">
                            <input
                              type="checkbox"
                              checked={isAllSelected}
                              onChange={handleSelectAll}
                              className="w-4 h-4 rounded border-border text-primary focus:ring-primary cursor-pointer bg-input"
                              id="select-all-candidates"
                            />
                            <label htmlFor="select-all-candidates" className="text-xs text-muted-foreground font-medium cursor-pointer select-none">
                              Select All
                            </label>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        {selectedCandidateIds.length > 0 && (
                          <span className="text-xs font-bold text-primary">
                            {selectedCandidateIds.length} Selected
                          </span>
                        )}
                        
                        {interestedCandidates.length > 0 && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                disabled={isExporting}
                                className="h-9 text-xs font-semibold border-border hover:bg-secondary flex items-center gap-1.5"
                              >
                                {isExporting ? (
                                  <span className="animate-spin mr-1">⌛</span>
                                ) : (
                                  <Download className="w-4 h-4" />
                                )}
                                <span>Bulk Export</span>
                                <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="bg-popover border border-border w-56">
                              <div className="px-2 py-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                Export Resumes (ZIP)
                              </div>
                              <DropdownMenuItem onClick={() => handleExport("resumes", "all")} className="text-xs text-foreground hover:bg-secondary cursor-pointer">
                                All Resumes ({interestedCandidates.length})
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleExport("resumes", "shortlisted")} className="text-xs text-foreground hover:bg-secondary cursor-pointer">
                                Hired Candidate Resume ({interestedCandidates.filter(c => c.status === "HIRED").length})
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleExport("resumes", "selected")} 
                                disabled={selectedCandidateIds.length === 0}
                                className="text-xs text-foreground hover:bg-secondary cursor-pointer"
                              >
                                Selected Resumes ({selectedCandidateIds.length})
                              </DropdownMenuItem>
                              
                              <div className="h-px bg-border my-1"></div>
                              
                              <div className="px-2 py-1.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                Export Pitch Data (CSV)
                              </div>
                              <DropdownMenuItem onClick={() => handleExport("data", "all")} className="text-xs text-foreground hover:bg-secondary cursor-pointer">
                                All Candidates ({interestedCandidates.length})
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleExport("data", "shortlisted")} className="text-xs text-foreground hover:bg-secondary cursor-pointer">
                                Hired Candidates ({interestedCandidates.filter(c => c.status === "HIRED").length})
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleExport("data", "selected")} 
                                disabled={selectedCandidateIds.length === 0}
                                className="text-xs text-foreground hover:bg-secondary cursor-pointer"
                              >
                                Selected Candidates ({selectedCandidateIds.length})
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </div>

                  {loadingCandidates ? (
                    <div className="text-center py-12 text-muted-foreground">Loading matching candidates...</div>
                  ) : interestedCandidates.length === 0 ? (
                    <div className="text-center py-16 border border-dashed border-border rounded-xl bg-card/40">
                      <Bot className="w-12 h-12 text-muted-foreground/50 mx-auto mb-2 animate-bounce" />
                      <p className="text-sm font-bold text-foreground">Waiting for interest pitches</p>
                      <p className="text-xs text-muted-foreground max-w-xs mx-auto mt-1">
                        Invited matching candidates are currently reviewing your project details. Once they accept the invite and submit their pitch, they will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {interestedCandidates.map((cand) => {
                        const isSelected = selectedCandidateIds.includes(cand.candidate_id)
                        return (
                          <Card key={cand.interest_id} className="bg-card border-border shadow-sm overflow-hidden hover:shadow-md transition-all">
                            <CardContent className="p-6 space-y-4">
                              {/* Candidate Info Header */}
                              <div className="flex justify-between items-start gap-4 flex-wrap pb-3 border-b border-border/60">
                                <div className="flex items-start md:items-center gap-3">
                                  <div className="flex items-center justify-center h-11 flex-shrink-0 pr-1">
                                    <input 
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => handleSelectCandidate(cand.candidate_id)}
                                      className="w-4 h-4 rounded border-border text-primary focus:ring-primary cursor-pointer bg-input"
                                    />
                                  </div>
                                  <div className="w-11 h-11 bg-primary/10 rounded-full flex items-center justify-center font-bold text-primary select-none">
                                    {cand.name.charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-base text-foreground flex items-center gap-1.5">
                                      {cand.name}
                                      {cand.overall_match_score >= 80 && (
                                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[10px] font-semibold">
                                          <Sparkles className="w-2.5 h-2.5" />
                                          Top Match Fit
                                        </span>
                                      )}
                                    </h4>
                                    <p className="text-xs text-muted-foreground">{cand.email} | {cand.phone || "No Phone"}</p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-sm font-bold border border-emerald-500/20">
                                    <Award className="w-4 h-4" />
                                    {cand.overall_match_score}% Match
                                  </div>
                                </div>
                              </div>

                              {/* Availability preferences & compensation */}
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-1 bg-secondary/20 rounded-xl p-3 text-xs">
                                <div>
                                  <span className="text-muted-foreground block">Timezone</span>
                                  <span className="font-bold text-foreground">{cand.timezone}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground block">Gig Hours</span>
                                  <span className="font-bold text-foreground">{cand.hours_per_day} hrs/day</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground block">Available Start</span>
                                  <span className="font-bold text-foreground">{new Date(cand.start_date).toLocaleDateString()}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground block">Profile Skills</span>
                                  <span className="font-bold text-foreground line-clamp-1">{cand.skills?.join(', ') || "None"}</span>
                                </div>
                              </div>

                              {/* Match fit analysis breakdown */}
                              <div className="space-y-2">
                                <span className="text-xs font-bold text-foreground uppercase tracking-wider block">AI Sourcing Breakdown</span>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                  <div className="border border-border/80 rounded-lg p-2 text-center">
                                    <p className="text-[10px] text-muted-foreground font-semibold">Skills Score</p>
                                    <p className="text-sm font-bold text-foreground">{cand.skills_score}%</p>
                                  </div>
                                  <div className="border border-border/80 rounded-lg p-2 text-center">
                                    <p className="text-[10px] text-muted-foreground font-semibold">Experience Fit</p>
                                    <p className="text-sm font-bold text-foreground">{cand.experience_score}%</p>
                                  </div>
                                  <div className="border border-border/80 rounded-lg p-2 text-center">
                                    <p className="text-[10px] text-muted-foreground font-semibold">Availability Fit</p>
                                    <p className="text-sm font-bold text-foreground">{cand.availability_score}%</p>
                                  </div>
                                  <div className="border border-border/80 rounded-lg p-2 text-center">
                                    <p className="text-[10px] text-muted-foreground font-semibold">Semantic Overlap</p>
                                    <p className="text-sm font-bold text-foreground">{cand.semantic_score}%</p>
                                  </div>
                                </div>
                              </div>

                              {/* Candidate Pitch */}
                              <div className="bg-secondary/45 border border-border/80 p-4 rounded-xl space-y-1.5">
                                <span className="text-xs text-primary font-bold uppercase tracking-wider flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  Candidate Pitch
                                </span>
                                <p className="text-sm text-foreground leading-relaxed italic">
                                  "{cand.pitch}"
                                </p>
                                {cand.supporting_links && cand.supporting_links.length > 0 && (
                                  <div className="mt-3 pt-3 border-t border-border/50">
                                    <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-1.5 block">Supporting Links</span>
                                    <div className="flex flex-col gap-1">
                                      {cand.supporting_links.map((link: string, idx: number) => (
                                        <a key={idx} href={link.startsWith('http') ? link : `https://${link}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline flex items-center gap-1">
                                          <ExternalLink className="w-3 h-3" />
                                          {link}
                                        </a>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Actions Bar */}
                              <div className="flex items-center justify-between gap-4 pt-2 flex-wrap">
                                <div className="flex gap-2">
                                  {cand.status === "PENDING" && (
                                    <>
                                      <Button
                                        onClick={() => handleDecision(cand.invite_id, "HIRED")}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-4 shadow-sm"
                                      >
                                        Hire Contributor
                                      </Button>
                                      <Button
                                        onClick={() => handleDecision(cand.invite_id, "REJECTED")}
                                        variant="outline"
                                        className="border-rose-500/25 hover:bg-rose-500/10 text-rose-600 hover:text-rose-700 font-bold text-xs py-2 px-4"
                                      >
                                        Decline
                                      </Button>
                                    </>
                                  )}

                                  {cand.status === "HIRED" && (
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs bg-emerald-500/10 text-emerald-600 font-bold px-3 py-1.5 rounded-full border border-emerald-500/20">
                                        Hired & Project Complete
                                      </span>
                                      {selectedProject.status === "COMPLETED" && (
                                        <Button
                                          onClick={() => openReviewModal(cand.candidate_id, cand.name)}
                                          className="bg-primary hover:bg-primary/95 text-white font-bold text-xs py-2 px-4 shadow-sm"
                                        >
                                          Submit Review
                                        </Button>
                                      )}
                                    </div>
                                  )}

                                  {cand.status === "REJECTED" && (
                                    <span className="text-xs bg-rose-500/10 text-rose-600 font-bold px-3 py-1.5 rounded-full border border-rose-500/20">
                                      Declined
                                    </span>
                                  )}
                                </div>

                                <Link href="/messages">
                                  <Button variant="ghost" className="text-xs font-semibold hover:bg-secondary flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
                                    <MessageSquare className="w-4 h-4" />
                                    Chat
                                  </Button>
                                </Link>
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto pt-24 pb-12">
          <div className="relative bg-card border border-border w-full max-w-2xl rounded-2xl shadow-2xl p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => {
                setShowCreateModal(false)
                setCreateStep(1)
              }}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            
            {createStep === 1 ? (
              <div className="space-y-4">
                <div>
                  <span className="text-xs text-primary font-bold uppercase tracking-wider">Gig Sourcing Campaign</span>
                  <h3 className="text-xl md:text-2xl font-bold text-foreground mt-1">Post a Project Gig</h3>
                  <p className="text-xs text-muted-foreground mt-1">Set candidate criteria and trigger the first AI wave immediately.</p>
                </div>

                <form onSubmit={handleAnalyzeCandidates} className="space-y-6 pt-3 border-t border-border">
                  
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2"><Briefcase className="w-4 h-4 text-primary" /> Basic Information</h4>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-muted-foreground uppercase">Project Title</Label>
                      <Input required placeholder="e.g. Design Landing Page Mockups" value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-muted-foreground uppercase">Project Description</Label>
                      <Textarea required placeholder="Describe the problem to solve..." value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Project Budget ($)</Label>
                        <Input type="number" required min="50" step="5" value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Duration (Days)</Label>
                        <Input type="number" required min="1" max="90" value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value))} />
                      </div>
                    </div>
                  </div>

                  {/* Target Talent */}
                  <div className="space-y-4 pt-4 border-t border-border">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2"><Users className="w-4 h-4 text-primary" /> Target Talent</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Industry (Optional)</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={industry} onChange={(e) => setIndustry(e.target.value)}>
                          <option value="">Any Industry</option>
                          <option value="Engineering">Engineering</option>
                          <option value="Healthcare">Healthcare</option>
                          <option value="Finance">Finance</option>
                          <option value="Marketing">Marketing</option>
                          <option value="Education">Education</option>
                          <option value="Legal">Legal</option>
                          <option value="Manufacturing">Manufacturing</option>
                          <option value="IT">IT / Technology</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Specialization</Label>
                        <Input placeholder="e.g. Mechanical Engineering" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
                      </div>
                    </div>
                  </div>

                  {/* Candidate Requirements */}
                  <div className="space-y-4 pt-4 border-t border-border">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2"><Award className="w-4 h-4 text-primary" /> Candidate Requirements</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Experience Level</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
                          <option value="">Any Experience</option>
                          <option value="Student">Student</option>
                          <option value="Entry Level">Fresher / Entry Level</option>
                          <option value="Junior">Junior</option>
                          <option value="Mid-Level">Mid-Level</option>
                          <option value="Senior">Senior</option>
                          <option value="Expert">Expert</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Work Preference</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={workPreference} onChange={(e) => setWorkPreference(e.target.value)}>
                          <option value="">Any Preference</option>
                          <option value="Freelance">Freelance</option>
                          <option value="Internship">Internship</option>
                          <option value="Part-time">Part-time</option>
                          <option value="Contract">Contract</option>
                          <option value="Full-time">Full-time</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Work Mode</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                          <option value="">Any Mode</option>
                          <option value="Remote">Remote</option>
                          <option value="Hybrid">Hybrid</option>
                          <option value="On-site">On-site</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Availability</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={availability} onChange={(e) => setAvailability(e.target.value)}>
                          <option value="">Any</option>
                          <option value="Immediate">Immediate</option>
                          <option value="1 Week">1 Week</option>
                          <option value="2 Weeks">2 Weeks</option>
                          <option value="1 Month">1 Month</option>
                        </select>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-muted-foreground uppercase">Required Skills (Press Enter to add)</Label>
                      <Input placeholder="e.g. React, Python" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} onKeyDown={addSkill} />
                      {requiredSkills.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {requiredSkills.map(skill => (
                            <span key={skill} className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium">
                              {skill}
                              <button type="button" onClick={() => removeSkill(skill)} className="hover:text-red-500"><X className="w-3 h-3" /></button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AI & Dispatch Config */}
                  <div className="space-y-4 pt-4 border-t border-border">
                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2"><Bot className="w-4 h-4 text-primary" /> AI Sourcing Configuration</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">Wave Window (Hrs)</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={windowDurationHours} onChange={(e) => setWindowDurationHours(Number(e.target.value))}>
                          <option value="12">12 Hours</option>
                          <option value="24">24 Hours</option>
                          <option value="48">48 Hours</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground uppercase">AI Match Limit per Wave</Label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background" value={matchLimit} onChange={(e) => setMatchLimit(Number(e.target.value))}>
                          <option value="5">5 Invites</option>
                          <option value="10">10 Invites</option>
                          <option value="25">25 Invites (Pro)</option>
                          <option value="50">50 Invites (Premium)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-6 border-t border-border">
                    <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                    <Button type="submit" disabled={submittingProject} className="bg-primary hover:bg-primary/95 text-white font-semibold">
                      {submittingProject ? "Analyzing..." : "Analyze Candidates"}
                    </Button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="space-y-6 text-center py-6">
                <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                  <Bot className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-2xl font-bold text-foreground">AI Estimation Complete</h3>
                
                <div className="bg-secondary/50 rounded-xl p-6 border border-border inline-block min-w-[280px]">
                  <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider mb-2">Eligible Candidate Pool</p>
                  <p className="text-5xl font-black text-primary">{estimatedCandidates}</p>
                  <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                    Professionals match your deterministic filters.<br/>
                    The AI Matching Engine will now evaluate these {estimatedCandidates} candidates<br/>
                    and dispatch invitations to the top {matchLimit}.
                  </p>
                </div>

                <div className="flex justify-center gap-3 pt-6">
                  <Button type="button" variant="outline" onClick={() => setCreateStep(1)}>Go Back</Button>
                  <Button type="button" onClick={handleDispatchProject} disabled={submittingProject} className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold">
                    {submittingProject ? "Dispatching..." : "Dispatch Campaign"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

{/* Edit Project Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative bg-card border border-border w-full max-w-lg rounded-2xl shadow-2xl p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowEditModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="space-y-4">
              <div>
                <span className="text-xs text-primary font-bold uppercase tracking-wider">Gig Sourcing Campaign</span>
                <h3 className="text-xl md:text-2xl font-bold text-foreground mt-1">Edit Project Gig</h3>
                <p className="text-xs text-muted-foreground mt-1">Gigs can be edited up to 1 hour after posting.</p>
              </div>

              <form onSubmit={handleUpdateProject} className="space-y-4 pt-3 border-t border-border">
                <div className="space-y-2">
                  <Label htmlFor="edit_campaign_title" className="text-foreground text-sm font-bold">Project Title</Label>
                  <Input
                    id="edit_campaign_title"
                    required
                    placeholder="e.g. Design Landing Page Mockups"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="bg-input border-border text-foreground text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_campaign_desc" className="text-foreground text-sm font-bold">Project Description</Label>
                  <Textarea
                    id="edit_campaign_desc"
                    required
                    placeholder="Describe the tasks, expected deliverables, required skills, and hours required..."
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    rows={4}
                    className="bg-input border-border text-foreground text-sm placeholder:text-muted-foreground focus:ring-1 focus:ring-primary focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_campaign_budget" className="text-foreground text-sm font-bold">Project Budget ($)</Label>
                    <Input
                      id="edit_campaign_budget"
                      type="number"
                      required
                      min="50"
                      value={editBudget}
                      onChange={(e) => setEditBudget(Number(e.target.value))}
                      className="bg-input border-border text-foreground text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit_campaign_days" className="text-foreground text-sm font-bold">Duration (Days)</Label>
                    <Input
                      id="edit_campaign_days"
                      type="number"
                      required
                      min="1"
                      value={editDurationDays}
                      onChange={(e) => setEditDurationDays(Number(e.target.value))}
                      className="bg-input border-border text-foreground text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_campaign_mode" className="text-foreground text-sm font-bold">Visibility Mode</Label>
                  <select
                    id="edit_campaign_mode"
                    value={editVisibilityMode}
                    onChange={(e) => setEditVisibilityMode(e.target.value)}
                    className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="invite_only">Invite Only (Pre-screened)</option>
                    <option value="public_hybrid">Public Hybrid (Open Sourcing)</option>
                  </select>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowEditModal(false)}
                    className="border-border hover:bg-secondary font-medium"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={updatingProject}
                    className="bg-primary hover:bg-primary/95 text-white font-semibold min-w-[100px]"
                  >
                    {updatingProject ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Submit Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative bg-card border border-border w-full max-w-md rounded-2xl shadow-2xl p-6 md:p-8 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowReviewModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="space-y-4">
              <div>
                <span className="text-xs text-primary font-bold uppercase tracking-wider">Submit Review & Rating</span>
                <h3 className="text-xl font-bold text-foreground mt-1">Review {revieweeName}</h3>
                <p className="text-xs text-muted-foreground mt-1">Reviewing completed project contribution gig.</p>
              </div>

              <form onSubmit={handleReviewSubmit} className="space-y-4 pt-3 border-t border-border">
                <div className="space-y-2">
                  <Label htmlFor="review_rating" className="text-foreground text-sm font-bold block">Rating (1-5 Stars)</Label>
                  <div className="flex gap-2.5 items-center mt-1">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const isActive = rating >= star
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className={`p-1 rounded-md transition-all ${
                            isActive ? "text-amber-500 fill-amber-500 scale-110" : "text-muted-foreground/60"
                          }`}
                        >
                          <Star className="w-6 h-6" />
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="review_feedback" className="text-foreground text-sm font-bold">Feedback / Comments</Label>
                  <Textarea
                    id="review_feedback"
                    required
                    placeholder="Provide constructive feedback regarding the deliverables, code quality, communication, and overall contribution..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={4}
                    className="bg-input border-border text-foreground text-sm placeholder:text-muted-foreground focus:ring-1 focus:ring-primary focus:border-primary"
                  />
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowReviewModal(false)}
                    className="border-border hover:bg-secondary font-medium"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={submittingReview}
                    className="bg-primary hover:bg-primary/95 text-white font-semibold min-w-[100px]"
                  >
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
