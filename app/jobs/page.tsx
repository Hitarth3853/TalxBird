"use client"

import { useState, useMemo, useEffect, Suspense } from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { ApplicantProfile, useUser } from "@/lib/user-context"
import { formatRelativeTime } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { 
  Search, 
  MapPin, 
  Building2, 
  Clock, 
  Briefcase,
  Filter,
  ChevronDown,
  X,
  FileText,
  CheckCircle,
  Heart,
  ThumbsDown,
  ShieldCheck,
  Star,
  Users,
  Activity,
  MessageSquare
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu"
import { AdvertisementWidget } from "@/components/advertisement-widget"

const JOB_TYPES = ["All Types", "Full-time", "Part-time", "Contract", "Internship", "Remote"]

const DEPARTMENTS = [
  "All Departments",
  "Engineering",
  "Design",
  "Marketing",
  "Sales",
  "Finance",
  "Human Resources",
  "Operations",
  "Customer Service",
  "Legal",
  "Healthcare",
  "Education",
  "Construction",
  "Manufacturing",
  "Retail",
  "Hospitality",
  "Transportation",
  "Real Estate",
  "Agriculture",
  "Arts & Entertainment",
  "Science & Research",
  "IT & Technology",
  "Skilled Trades",
  "Other"
]

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
]

function JobsPageContent() {
  const router = useRouter()
  const { jobs, applications, currentUser, toggleSavedJob } = useUser()
  
  const searchParams = useSearchParams()
  const companyParam = searchParams.get("company") || searchParams.get("search") || ""
  
  const [searchQuery, setSearchQuery] = useState(companyParam)
  const [locationFilter, setLocationFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("All Types")
  const [departmentFilter, setDepartmentFilter] = useState("All Departments")
  const [sortBy, setSortBy] = useState("newest")
  const [hiddenJobs, setHiddenJobs] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (companyParam) {
      setSearchQuery(companyParam)
    }
  }, [companyParam])

  const filteredJobs = useMemo(() => {
    let filtered = jobs.filter(job => job.status === "active")

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(job => 
        job.title.toLowerCase().includes(query) ||
        job.company.toLowerCase().includes(query) ||
        job.description.toLowerCase().includes(query) ||
        job.department.toLowerCase().includes(query)
      )
    }

    if (locationFilter) {
      const location = locationFilter.toLowerCase()
      filtered = filtered.filter(job => 
        job.location.toLowerCase().includes(location)
      )
    }

    if (typeFilter !== "All Types") {
      filtered = filtered.filter(job => job.type === typeFilter)
    }

    if (departmentFilter !== "All Departments") {
      filtered = filtered.filter(job => job.department === departmentFilter)
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
        case "oldest":
          return new Date(a.postedAt).getTime() - new Date(b.postedAt).getTime()
        default:
          return 0
      }
    })

    return filtered
  }, [jobs, searchQuery, locationFilter, typeFilter, departmentFilter, sortBy])

  const hasApplied = (jobId: string) => {
    return currentUser ? applications.some(a => a.jobId === jobId && a.applicantId === currentUser.id) : false
  }



  const clearFilters = () => {
    setSearchQuery("")
    setLocationFilter("")
    setTypeFilter("All Types")
    setDepartmentFilter("All Departments")
    setSortBy("newest")
  }

  const hasActiveFilters = searchQuery || locationFilter || typeFilter !== "All Types" || departmentFilter !== "All Departments"

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans selection:bg-emerald-500/30">
      {/* Minimal Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
             <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
               <FileText className="w-5 h-5 text-white" />
             </div>
             <span className="text-xl font-bold text-slate-900 tracking-tight">TalxBird</span>
          </Link>
          <div className="flex items-center gap-4">
             {currentUser ? (
              <Link href={currentUser.role === "applicant" ? "/applicant" : "/recruiter"}>
                <Button variant="ghost" className="font-semibold text-slate-600 hover:text-slate-900">Dashboard</Button>
              </Link>
             ) : (
                <>
                  <Link href="/login"><Button variant="ghost" className="font-semibold text-slate-600 hover:text-slate-900">Log In</Button></Link>
                  <Link href="/register"><Button className="font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6">Sign Up</Button></Link>
                </>
             )}
          </div>
        </div>
      </header>

      {/* Main Search and Feed Layout */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row gap-10 items-start">
          
          {/* LEFT: Search & Filters (Upwork Style Sidebar) */}
          <aside className="w-full lg:w-1/4 space-y-6">
            <h1 className="text-2xl font-bold text-slate-900 mb-6 tracking-tight">Find Work</h1>
            
            <div className="space-y-6">
               <div>
                 <label className="text-sm font-bold text-slate-900 mb-2 block">Search</label>
                 <div className="relative">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                   <Input 
                     placeholder="Search for jobs..." 
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     className="pl-9 h-10 border-slate-300 rounded-lg focus-visible:ring-emerald-500 bg-white"
                   />
                 </div>
               </div>

               <div>
                 <label className="text-sm font-bold text-slate-900 mb-2 block">Location</label>
                 <div className="relative">
                   <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                   <Input 
                     placeholder="Location" 
                     value={locationFilter}
                     onChange={(e) => setLocationFilter(e.target.value)}
                     className="pl-9 h-10 border-slate-300 rounded-lg focus-visible:ring-emerald-500 bg-white"
                   />
                 </div>
               </div>
               
               <div>
                 <label className="text-sm font-bold text-slate-900 mb-3 block">Job Type</label>
                 <div className="space-y-3">
                   {JOB_TYPES.map(type => (
                     <label key={type} className="flex items-center gap-3 cursor-pointer group">
                       <input 
                         type="radio" 
                         name="job_type" 
                         checked={typeFilter === type}
                         onChange={() => setTypeFilter(type)}
                         className="w-4 h-4 text-emerald-600 border-slate-300 focus:ring-emerald-500 cursor-pointer"
                       />
                       <span className="text-sm text-slate-700 group-hover:text-emerald-700 transition-colors font-medium">{type === "All Types" ? "Any Job Type" : type}</span>
                     </label>
                   ))}
                 </div>
               </div>

               <div>
                 <label className="text-sm font-bold text-slate-900 mb-3 block">Department</label>
                 <select 
                   value={departmentFilter}
                   onChange={(e) => setDepartmentFilter(e.target.value)}
                   className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 bg-white cursor-pointer"
                 >
                   {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                 </select>
               </div>
               
               {hasActiveFilters && (
                 <button onClick={clearFilters} className="text-emerald-700 hover:text-emerald-800 font-semibold text-sm">
                   Clear filters
                 </button>
               )}
            </div>
          </aside>

          {/* RIGHT: Feed */}
          <div className="w-full lg:w-3/4">
             <div className="flex items-center justify-between mb-4">
                <span className="text-xl font-bold text-slate-900">
                  {filteredJobs.length} Jobs found
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-600">Sort:</span>
                  <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="text-sm font-semibold border-none bg-transparent focus:ring-0 cursor-pointer text-emerald-700 hover:text-emerald-800 p-0"
                  >
                    {SORT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
             </div>

             <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
               {/* Advertisement Placement */}
               <div className="p-4 border-b border-slate-200">
                 <AdvertisementWidget placement="job_feed" />
               </div>
               
               {filteredJobs.length === 0 ? (
                 <div className="p-16 text-center text-slate-500 font-medium">No jobs found matching your criteria.</div>
               ) : (
                 filteredJobs.map((job, index) => {
                   const isLast = index === filteredJobs.length - 1;
                   const skills = [...(job.mustHaveSkills || []), ...(job.niceToHaveSkills || [])];
                   const isHidden = hiddenJobs.has(job.id);
                   const isSaved = ((currentUser?.profile as ApplicantProfile)?.savedJobs || []).includes(job.id);
                   
                   if (isHidden) {
                     return (
                       <div key={job.id} className={`p-4 bg-slate-50/50 border-l-4 border-l-slate-300 transition-all duration-300 ${!isLast ? 'border-b border-slate-200' : ''}`}>
                         <div className="flex justify-between items-center text-sm">
                           <div className="flex items-center gap-2">
                             <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">Hidden</span>
                             <span className="font-semibold text-slate-700">{job.title}</span>
                             <span className="text-slate-400">•</span>
                             <span className="text-slate-500">{job.company}</span>
                           </div>
                           <button 
                             onClick={(e) => { 
                               e.stopPropagation(); 
                               setHiddenJobs(prev => { 
                                 const next = new Set(prev); 
                                 next.delete(job.id); 
                                 return next; 
                               }); 
                             }}
                             className="text-emerald-600 hover:text-emerald-700 font-medium px-3 py-1 rounded-md hover:bg-emerald-50 transition-colors"
                           >
                             Undo
                           </button>
                         </div>
                       </div>
                     )
                   }

                   return (
                     <div key={job.id} onClick={() => router.push(`/jobs/${job.id}`)} className={`group relative p-6 bg-white hover:bg-slate-50 hover:border-l-4 hover:border-l-emerald-500 hover:shadow-[0_4px_20px_-4px_rgba(16,185,129,0.1)] transition-all duration-300 cursor-pointer border-l-4 border-l-transparent ${!isLast ? 'border-b border-slate-200' : ''}`}>
                       
                       {/* Top Badges */}
                       <div className="flex items-center gap-2 mb-2">
                         <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-200 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border-none">Featured</Badge>
                         {formatRelativeTime(job.postedAt) === "Today" && (
                           <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border-none">Posted Today</Badge>
                         )}
                       </div>

                       <div className="flex justify-between items-start">
                         <div className="pr-12 w-full">
                           {/* Title */}
                           <div className="block">
                             <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-700 group-hover:underline transition-colors leading-tight mb-2">
                               {job.title}
                             </h3>
                           </div>
                           
                           {/* Core Metadata */}
                           <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-4 font-medium">
                             <Link href={`/company/${encodeURIComponent(job.company.toLowerCase().replace(/ /g, '-'))}`} onClick={(e) => e.stopPropagation()} className="text-slate-800 hover:text-emerald-700 hover:underline font-bold transition-colors">
                               {job.company}
                             </Link>
                             <span className="text-slate-300">•</span>
                             <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {job.location}</span>
                             <span className="text-slate-300">•</span>
                             <span>{job.type}</span>
                             <span className="text-slate-300">•</span>
                             <span>{job.department}</span>
                             <span className="text-slate-300">•</span>
                             <span className="font-semibold text-slate-900">{job.salary}</span>
                             <span className="text-slate-300">•</span>
                             <span>Posted {formatRelativeTime(job.postedAt)}</span>
                           </div>

                           {/* Description Preview */}
                           <p className="text-sm text-slate-600 leading-relaxed mb-4 line-clamp-2 pr-8">
                             {job.description || "We are looking for a talented professional to join our fast-growing team. In this role, you will be responsible for building high-quality, scalable solutions and collaborating with cross-functional teams to drive innovation and success across our entire product suite. This is a unique opportunity."}
                             <span className="text-emerald-700 font-semibold hover:underline ml-1 cursor-pointer">more</span>
                           </p>

                           {/* Skills Chips */}
                           {skills.length > 0 && (
                             <div className="flex flex-wrap gap-2 mb-5">
                               {skills.map(skill => (
                                 <span key={skill} className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full hover:bg-slate-200 transition-colors cursor-default">
                                   {skill}
                                 </span>
                               ))}
                             </div>
                           )}
                           
                           {/* Employer Metadata Footer */}
                           <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 pt-4 border-t border-slate-100">
                             <span className="flex items-center gap-1.5 text-slate-700 font-semibold">
                               <ShieldCheck className="w-4 h-4 text-blue-600" />
                               Verified Employer
                             </span>
                             <span className="flex items-center gap-1">
                               <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                               <span className="font-bold text-slate-700">4.8</span>
                             </span>
                             <span className="flex items-center gap-1">
                               <Briefcase className="w-3.5 h-3.5" />
                               <span className="font-semibold text-slate-700">3</span> Open Positions
                             </span>
                             <span className="flex items-center gap-1">
                               <Users className="w-3.5 h-3.5" />
                               <span className="font-semibold text-slate-700">{job.applicantsCount || job.applicants_count || Math.floor(Math.random() * 50) + 5}</span> Applicants
                             </span>
                             <span className="flex items-center gap-1">
                               <Activity className="w-3.5 h-3.5 text-emerald-600" />
                               Actively Hiring
                             </span>
                           </div>
                         </div>

                         {/* Actions */}
                         <div className="absolute right-6 top-6 flex flex-col items-center gap-3">
                            <button onClick={(e) => { 
                              e.stopPropagation(); 
                              if (!currentUser) {
                                router.push('/login?redirect=/jobs');
                                return;
                              }
                              toggleSavedJob(job.id); 
                            }} className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors shadow-sm ${isSaved ? 'text-emerald-600 border-emerald-600 bg-emerald-50' : 'border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-600 hover:bg-emerald-50'}`} title={isSaved ? "Unsave Job" : "Save Job"}>
                              <Heart className={`w-5 h-5 ${isSaved ? 'fill-emerald-600' : ''}`} />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); setHiddenJobs(prev => new Set(prev).add(job.id)); }} className="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:border-slate-900 hover:bg-slate-50 transition-colors shadow-sm group-hover:opacity-100 md:opacity-0 opacity-100" title="Not Interested">
                              <ThumbsDown className="w-5 h-5" />
                            </button>
                         </div>
                       </div>
                     </div>
                   )
                 })
               )}
             </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function PublicJobsPageContent() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground font-semibold animate-pulse">Loading jobs search...</div>}>
      <JobsPageContent />
    </Suspense>
  )
}


export default function PublicJobsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><p className="text-slate-500">Loading...</p></div>}>
      <PublicJobsPageContent />
    </Suspense>
  )
}
