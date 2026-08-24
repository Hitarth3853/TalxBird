"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useUser, ApplicantProfile } from "@/lib/user-context"
import { useSavedJobs } from "@/lib/saved-jobs-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { normalizePipelineStatus } from "@/lib/hiring-pipeline"

// Import modular components
import { ApplicationsHeader } from "./components/ApplicationsHeader"
import { StatsSection } from "./components/StatsSection"

import { FilterBar } from "./components/FilterBar"
import { ApplicationCard } from "./components/ApplicationCard"
import { SavedJobCard } from "./components/SavedJobCard"
import { ApplicationSkeleton } from "./components/ApplicationSkeleton"
import { EmptyState } from "./components/EmptyState"

export default function ApplicationsPage() {
  const router = useRouter()
  const { currentUser, applications, jobs, revokeApplication } = useUser()
  const { savedJobs, loading: savedJobsLoading, toggleWatchJob } = useSavedJobs()
  
  const [activeTab, setActiveTab] = useState<"applications" | "saved">("applications")
  const [searchTerm, setSearchTerm] = useState("")
  const [activeStatuses, setActiveStatuses] = useState<string[]>([])
  const [revokingId, setRevokingId] = useState<string | null>(null)
  
  // Simulate loading state for smoother UI transitions
  const [isInitializing, setIsInitializing] = useState(true)

  useEffect(() => {
    setIsInitializing(false)
  }, [currentUser, router])

  const handleRevoke = async (applicationId: string) => {
    setRevokingId(applicationId)
    const res = await revokeApplication(applicationId)
    if (!res.success) {
      alert(res.message)
    }
    setRevokingId(null)
  }

  // Raw applicant applications
  const applicantApps = useMemo(() => {
    if (!currentUser) return []
    return applications
      .filter(a => a.applicantId === currentUser.id)
      .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
  }, [applications, currentUser])

  // Compute Stats
  const stats = useMemo(() => {
    return {
      total: applicantApps.length,
      applied: applicantApps.filter(a => normalizePipelineStatus(a.status) === "applied").length,
      shortlisted: applicantApps.filter(a => normalizePipelineStatus(a.status) === "shortlisted").length,
      interviewed: applicantApps.filter(a => normalizePipelineStatus(a.status) === "interviewed").length,
      selected: applicantApps.filter(a => normalizePipelineStatus(a.status) === "selected").length,
      hired: applicantApps.filter(a => normalizePipelineStatus(a.status) === "hired").length,
      rejected: applicantApps.filter(a => normalizePipelineStatus(a.status) === "rejected").length,
    }
  }, [applicantApps])

  // Filtered applications
  const filteredApps = useMemo(() => {
    return applicantApps.filter(app => {
      const job = jobs.find(j => j.id === app.jobId)
      const matchesStatus = activeStatuses.length === 0 || activeStatuses.includes(normalizePipelineStatus(app.status))
      
      let matchesSearch = true
      if (searchTerm && job) {
        const term = searchTerm.toLowerCase()
        matchesSearch = 
          job.title.toLowerCase().includes(term) || 
          job.company.toLowerCase().includes(term)
      }
      
      return matchesStatus && matchesSearch
    })
  }, [applicantApps, jobs, activeStatuses, searchTerm])

  // Saved Jobs
  const activeSavedJobs = useMemo(() => {
    return savedJobs.filter(sj => sj.status !== 'Removed by User')
  }, [savedJobs])

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <DashboardHeader type="applicant" />

      <main className="flex-1 container mx-auto px-4 py-8 lg:py-12 max-w-6xl">
        <ApplicationsHeader user={currentUser} />
        
        {/* Navigation Tabs */}
        <div className="mb-8 border-b border-border flex items-center gap-8">
          <button
            onClick={() => setActiveTab("applications")}
            className={`pb-4 text-base font-bold border-b-2 transition-all ${
              activeTab === "applications"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            My Applications
          </button>
          <button
            onClick={() => setActiveTab("saved")}
            className={`pb-4 text-base font-bold border-b-2 transition-all ${
              activeTab === "saved"
                ? "border-primary text-primary flex items-center gap-2"
                : "border-transparent text-muted-foreground hover:text-foreground flex items-center gap-2"
            }`}
          >
            Saved Jobs
            {activeSavedJobs.length > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-xs font-black ${
                activeTab === "saved" ? 'bg-primary/20' : 'bg-secondary'
              }`}>
                {activeSavedJobs.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === "applications" ? (
          <>
            <StatsSection stats={stats} />
            


            <div className="mb-6">
              <FilterBar 
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                activeStatuses={activeStatuses}
                onStatusChange={setActiveStatuses}
                totalCount={filteredApps.length}
              />
            </div>

            <div className="space-y-4">
              {isInitializing ? (
                <>
                  <ApplicationSkeleton />
                  <ApplicationSkeleton />
                  <ApplicationSkeleton />
                </>
              ) : applicantApps.length === 0 ? (
                <EmptyState type="no_applications" />
              ) : filteredApps.length === 0 ? (
                <EmptyState 
                  type="no_results" 
                  onClearFilters={() => {
                    setSearchTerm("")
                    setActiveStatuses([])
                  }} 
                />
              ) : (
                filteredApps.map(app => {
                  const job = jobs.find(j => j.id === app.jobId)
                  if (!job) return null
                  return (
                    <ApplicationCard 
                      key={app.id} 
                      application={app} 
                      job={job} 
                      onRevoke={handleRevoke}
                      isRevoking={revokingId === app.id}
                    />
                  )
                })
              )}
            </div>
          </>
        ) : (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Opportunity Watchlist</h2>
            
            {savedJobsLoading ? (
              <>
                <ApplicationSkeleton />
                <ApplicationSkeleton />
              </>
            ) : activeSavedJobs.length === 0 ? (
              <EmptyState type="no_saved" />
            ) : (
              <div className="space-y-4">
                {activeSavedJobs.map((sj) => (
                  <SavedJobCard 
                    key={sj.id} 
                    savedJob={sj} 
                    onUnsave={() => toggleWatchJob(sj.job_id)} 
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
