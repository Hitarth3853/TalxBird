"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { PageHeader } from "@/components/ui/page-header"
import { PageLoader } from "@/components/ui/loading-states"
import { ActionEmptyState } from "@/components/ui/empty-states"
import { StatusBadge } from "@/components/ui/status-badge"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { 
  Briefcase, 
  MapPin, 
  Clock, 
  Users,
  Plus,
  Trash2,
  Eye,
  Edit,
  Bot,
  BarChart3
} from "lucide-react"

export default function RecruiterJobsPage() {
  const router = useRouter()
  const { currentUser, jobs, applications, deleteJob, isLoaded } = useUser()
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [jobToDelete, setJobToDelete] = useState<string | null>(null)

  useEffect(() => {
    if (isLoaded && (!currentUser || currentUser.role !== "recruiter")) {
      router.push("/login")
    }
  }, [currentUser, isLoaded, router])

  if (!isLoaded || !currentUser || currentUser.role !== "recruiter") {
    return <PageLoader text="Loading job postings..." />
  }

  const myJobs = jobs
    .filter(j => j.recruiterId === currentUser.id)
    .sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime())

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    })
  }

  const getApplicantCount = (jobId: string) => {
    return applications.filter(a => a.jobId === jobId).length
  }

  const handleDeleteJob = (jobId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setJobToDelete(jobId)
    setDeleteConfirmOpen(true)
  }

  const confirmDelete = () => {
    if (jobToDelete) {
      deleteJob(jobToDelete)
      setDeleteConfirmOpen(false)
      setJobToDelete(null)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader type="recruiter" />

      <main className="container mx-auto px-4 py-8">
        <PageHeader 
          title="Job Postings" 
          description="Manage your job listings"
        >
          <Link href="/recruiter/post-job">
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Post New Job
            </Button>
          </Link>
        </PageHeader>

        {myJobs.length === 0 ? (
          <ActionEmptyState
            title="No Job Postings"
            description="You have not posted any jobs yet. Start by posting your first job."
            actionLabel="Post Your First Job"
            onAction={() => router.push("/recruiter/post-job")}
          />
        ) : (
          <div className="space-y-4">
            {myJobs.map((job) => (
              <Card key={job.id} className="bg-card border-border hover:border-primary/30 transition-colors">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <Link href={`/jobs/${job.id}`}>
                            <h3 className="text-lg font-semibold text-foreground hover:text-primary transition-colors">
                              {job.title}
                            </h3>
                          </Link>
                          <p className="text-muted-foreground">{job.company}</p>
                        </div>
                        <StatusBadge status={job.status === "active" ? "success" : "default"}>
                          {job.status}
                        </StatusBadge>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          {job.location}
                        </span>
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Briefcase className="w-4 h-4" />
                          {job.type}
                        </span>
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          Posted: {formatDate(job.postedAt)}
                        </span>
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Users className="w-4 h-4" />
                          {getApplicantCount(job.id)} applicants
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-3">
                        <span className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded">
                          {job.department}
                        </span>
                        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                          {job.salary}
                        </span>
                        {/* Job Engagement Engine Widget */}
                        <div className={`ml-2 text-xs flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                          ['Dormant', 'Closed', 'Expired', 'Hiring Paused', 'Archived', 'Filled'].includes((job as any).engagement_state)
                            ? "bg-muted text-muted-foreground border-border" 
                            : ['Low Activity', 'Review Pending'].includes((job as any).engagement_state)
                              ? "bg-amber-500/10 text-amber-600 border-amber-500/20" 
                              : ['Interviewing', 'Offer Stage'].includes((job as any).engagement_state)
                                ? "bg-indigo-500/10 text-indigo-600 border-indigo-500/20"
                                : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                        }`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${
                            ['Dormant', 'Closed', 'Expired', 'Hiring Paused', 'Archived', 'Filled'].includes((job as any).engagement_state)
                            ? "bg-muted-foreground"
                            : ['Low Activity', 'Review Pending'].includes((job as any).engagement_state)
                              ? "bg-amber-500"
                              : ['Interviewing', 'Offer Stage'].includes((job as any).engagement_state)
                                ? "bg-indigo-500 animate-pulse"
                                : "bg-emerald-500 animate-pulse"
                          }`}></div>
                          <span className="font-semibold">Health: {(job as any).hiring_health_score ?? '--'}/100 • {(job as any).engagement_state || "Actively Hiring"}</span>
                          {/* Optional Last Active Tooltip info or inline text */}
                          {(job as any).last_activity_at && (
                            <span className="hidden sm:inline font-normal opacity-75">
                              (Last Active: {formatDate((job as any).last_activity_at)})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link href={`/jobs/${job.id}`}>
                        <Button variant="outline" size="sm" className="gap-1">
                          <Eye className="w-4 h-4" />
                          View
                        </Button>
                      </Link>
                      <Link href={`/recruiter/jobs/${job.id}/source-analytics`}>
                        <Button variant="outline" size="sm" className="gap-1">
                          <BarChart3 className="w-4 h-4" />
                          Source Analytics
                        </Button>
                      </Link>
                      <Link href={`/recruiter/ai-resume-selector?jobId=${job.id}`}>
                        <Button variant="outline" size="sm" className="gap-1">
                          <Bot className="w-4 h-4" />
                          AI Selector
                        </Button>
                      </Link>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="gap-1 text-destructive hover:text-destructive"
                        onClick={(e) => handleDeleteJob(job.id, e)}
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete Job Posting"
        description="Are you sure you want to delete this job posting? This action cannot be undone."
        confirmText="Delete"
        isDestructive={true}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
