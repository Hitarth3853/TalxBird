"use client"

import { useState, useEffect, Suspense } from "react"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { DashboardHeader } from "@/components/dashboard-header"
import { useSavedCompanies } from "@/lib/saved-companies-context"
import { ArrowLeft, SearchX } from "lucide-react"
import { useSearchParams } from "next/navigation"

import { CompanyCard } from "@/components/company/CompanyCard"
import { SearchAndDiscoveryPanel, FilterState, defaultFilterState } from "./components/SearchAndDiscoveryPanel"
import { FeaturedCarousel } from "./components/FeaturedCarousel"
import { CompanyCollections } from "./components/CompanyCollections"
import { MarketAnalytics } from "./components/MarketAnalytics"

function CompaniesPageContent() {
  const { currentUser } = useUser()
  const searchParams = useSearchParams()
  const { savedCompanies } = useSavedCompanies()
  const [companies, setCompanies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCollection, setActiveCollection] = useState<{ id: string, title: string } | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [activeFilters, setActiveFilters] = useState<FilterState>(() => {
    const defaultState = { ...defaultFilterState }
    if (searchParams?.get('filter') === 'Following') {
      defaultState.quick = ['Following']
    }
    return defaultState
  })
  const [total, setTotal] = useState(0)

  const fetchCompanies = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (searchTerm) params.append("search", searchTerm)
      
      let isSavedFilter = false
      
      activeFilters.quick.forEach(filter => {
        if (filter === "Actively Hiring") params.append("hiring_status", "active")
        else if (filter === "Remote First") params.append("remote_policy", "remote")
        else if (filter === "AI Companies") params.append("is_ai_company", "true")
        else if (filter === "Top Rated") params.append("min_trust_score", "90")
        else if (filter === "Recently Added") params.append("founded_after", "2022")
        else if (filter === "Following") isSavedFilter = true
      })

      if (activeFilters.industries.length) params.append("industry", activeFilters.industries.join(','))
      if (activeFilters.companyTypes.length) params.append("company_type", activeFilters.companyTypes.join(','))
      if (activeFilters.remotePolicies.length) params.append("remote_policy", activeFilters.remotePolicies.join(','))
      if (activeFilters.sizes.length) params.append("team_size", activeFilters.sizes.join(','))
      if (activeFilters.fundingStages.length) params.append("funding_stage", activeFilters.fundingStages.join(','))
      if (activeFilters.technologies.length) params.append("technologies", activeFilters.technologies.join(','))
      if (activeFilters.benefits.length) params.append("benefits", activeFilters.benefits.join(','))
      if (activeFilters.verificationStatuses.length) params.append("verification_status", activeFilters.verificationStatuses.join(','))

      const data = await apiClient.get(`/companies/explorer?${params.toString()}`)
      if (data) {
        let results = data.data
        setTotal(data.total)

        const mapped = results.map((c: any) => ({
          id: c.id,
          name: c.name,
          logo: c.logo || "",
          type: c.company_type || "Technology",
          headquarters: c.location || "Global",
          size: c.team_size || "Unknown",
          fundingStage: "Unknown", // Backend doesn't provide
          establishedYear: 2000,
          website: c.website || "#",
          about: c.description || "",
          tagline: c.description ? c.description.substring(0, 50) : "",
          rating: c.rating || 0.0,
          trustScore: c.trust_score || 0,
          verificationStatus: c.verification_status === "VERIFIED" ? "Verified" : "Unverified",
          responseRate: 0,
          openJobsCount: c.jobs_count || 0,
          hiringStatus: c.jobs_count > 0 ? "Actively Hiring" : "Hiring Soon",
          remotePolicy: c.ai_intelligence?.work_model || "Flexible",
          techStack: c.ai_intelligence?.engineering_domains || [],
          aiVerdict: {
            cultureMatch: 0,
            growthTrajectory: "Stable",
            remoteFriendliness: c.ai_intelligence?.work_model?.includes("remote") ? "Remote-First" : "Hybrid",
            redFlags: [],
            greenFlags: c.ai_intelligence?.hiring_focus || []
          }
        }))
        setCompanies(mapped)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!activeCollection) {
      fetchCompanies()
    }
  }, [searchTerm, JSON.stringify(activeFilters), activeCollection?.id])

  const handleSearch = (term: string) => {
    setActiveCollection(null)
    setSearchTerm(term)
  }

  const handleFilterChange = (filters: FilterState) => {
    setActiveCollection(null)
    setActiveFilters(filters)
  }

  const handleClear = () => {
    setActiveCollection(null)
    setSearchTerm("")
    setActiveFilters({ ...defaultFilterState })
  }

  // Unified Filtering Pipeline
  // Replaced by Backend API call in fetchCompanies

  const handleViewCollection = (collectionId: string) => {
    // In a real app, this would also hit the backend with specific collection queries.
    // For now we'll do a local filter on the current page of results.
    let filtered = [...companies]
    let title = ""
    if (collectionId === "trending") {
      filtered = companies.slice(0, 10)
      title = "Trending This Week"
    } else if (collectionId === "ai") {
      filtered = companies.slice(0, 6)
      title = "AI-First Pioneers"
    } else if (collectionId === "unicorns") {
      filtered = companies.slice(0, 6)
      title = "Unicorns & Late Stage"
    }
    
    setActiveCollection({ id: collectionId, title })
    setCompanies(filtered)
    setTotal(filtered.length)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isSavedFilter = activeFilters.quick.includes("Following");
  const savedIds = savedCompanies
    .filter(sc => sc.status !== 'Removed by User')
    .map(sc => sc.company_id);
  const displayedCompanies = isSavedFilter 
    ? companies.filter(c => savedIds.includes(c.id)) 
    : companies;
  const displayedTotal = isSavedFilter ? displayedCompanies.length : total;

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader type={currentUser?.role === "recruiter" ? "recruiter" : "applicant"} />
      
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header Section */}
        <div className="mb-10 text-center sm:text-left">
          <h1 className="text-4xl font-extrabold text-foreground tracking-tight mb-3">Explore Companies</h1>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Discover your next career move. Explore top-rated startups, enterprise leaders, and AI-first organizations hiring right now.
          </p>
        </div>

        {/* Global Search & Filters */}
        {!activeCollection && (
            <SearchAndDiscoveryPanel 
              onSearch={handleSearch} 
              onFilterChange={handleFilterChange} 
              onClear={handleClear} 
              currentSearchTerm={searchTerm}
              currentFilters={activeFilters}
            />
        )}

        <div className="w-full relative">
          
          {/* Main Content Column (Full width) */}
          <div className="w-full space-y-12">
            
            {!activeCollection && (
              <>
                {/* Featured Carousel */}
                {loading ? <div className="animate-pulse bg-slate-100 h-64 w-full rounded-3xl mb-12"></div> : (
                   <FeaturedCarousel companies={displayedCompanies} />
                )}

                {/* Horizontal Collections */}
                {loading ? null : (
                   <CompanyCollections companies={displayedCompanies} onViewCollection={handleViewCollection} />
                )}
              </>
            )}

            {/* All Companies Grid */}
            <div className="mb-12">
              {activeCollection ? (
                <div className="flex flex-col mb-8 bg-card border border-border p-6 rounded-2xl">
                  <button 
                    onClick={handleClear}
                    className="flex items-center text-sm font-bold text-muted-foreground hover:text-foreground transition-colors w-fit mb-4"
                  >
                    <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Explore
                  </button>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-3xl font-extrabold text-foreground">{activeCollection.title}</h2>
                      <p className="text-muted-foreground mt-1 text-sm font-medium">Viewing all companies in this collection</p>
                    </div>
                    <span className="text-sm font-bold text-[var(--company-primary)] bg-[var(--company-primary)]/10 px-4 py-1.5 rounded-full">
                      {displayedTotal} Companies
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-foreground">All Companies</h2>
                  <span className="text-sm font-bold text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                    {displayedTotal} Results
                  </span>
                </div>
              )}
              
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                    <div key={i} className="h-full">
                      <div className="animate-pulse bg-slate-100 h-[300px] w-full rounded-3xl"></div>
                    </div>
                  ))}
                </div>
              ) : displayedCompanies.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {displayedCompanies.map(company => (
                    <div key={company.id} className="h-full">
                      <CompanyCard company={company} />
                    </div>
                  ))}
                </div>
              ) : (
                <NoResultsState onClear={handleClear} />
              )}
            </div>

            {/* Market Analytics Section */}
            {!activeCollection && (
              loading ? <div className="animate-pulse bg-slate-100 h-64 w-full rounded-3xl"></div> : <MarketAnalytics />
            )}

          </div>
        </div>
      </main>
    </div>
  )
}

function NoResultsState({ onClear }: { onClear: () => void }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-12 flex flex-col items-center justify-center text-center">
      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
        <SearchX className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-xl font-bold text-foreground mb-2">No companies found</h3>
      <p className="text-muted-foreground mb-6 max-w-md">
        We couldn't find any companies matching your current filters. Try adjusting your search criteria.
      </p>
      <button 
        onClick={onClear}
        className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 rounded-xl font-bold transition-colors"
      >
        Clear All Filters
      </button>
    </div>
  )
}


export default function CompaniesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><p className="text-slate-500">Loading...</p></div>}>
      <CompaniesPageContent />
    </Suspense>
  )
}
