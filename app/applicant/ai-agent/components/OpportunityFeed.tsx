"use client"

import { useState } from "react"
import { Sparkles, ArrowRight, Eye, CheckCircle2, Bookmark, X, MapPin, DollarSign, Bot, Briefcase, BookmarkCheck } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { CareerAgentService } from "../services"
import { usePanels } from "./panels/PanelProvider"
import { useUser } from "@/lib/user-context"
import { useSavedJobs } from "@/lib/saved-jobs-context"

interface OpportunityFeedProps {
  opportunities: any[]
}

export function OpportunityFeed({ opportunities: initialOpps }: OpportunityFeedProps) {
  const [opportunities, setOpportunities] = useState(initialOpps)
  const [processing, setProcessing] = useState<string | null>(null)
  const { openOpportunityDetails, openApplicationReview } = usePanels()
  const { isJobSaved, toggleWatchJob } = useSavedJobs()
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set())
  const [preparedIds, setPreparedIds] = useState<Set<string>>(new Set())

  if (!opportunities || opportunities.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
        <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500 font-medium">No new opportunities detected.</p>
      </div>
    )
  }

  const handleDismiss = async (id: string) => {
    setProcessing(id)
    await CareerAgentService.dismissOpportunity(id)
    setOpportunities(opportunities.filter(o => o.id !== id))
    setProcessing(null)
  }

  const handleSave = async (id: string) => {
    setProcessing(id)
    await toggleWatchJob(id)
    setProcessing(null)
  }

  const handleApply = async (id: string) => {
    setProcessing(id)
    await CareerAgentService.applyToOpportunity(id)
    setAppliedIds(new Set([...appliedIds, id]))
    setProcessing(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Live Opportunity Feed</h2>
        <Button asChild variant="link" className="text-indigo-600 font-semibold px-0">
          <Link href="/applicant/jobs">View All Jobs <ArrowRight className="w-4 h-4 ml-1" /></Link>
        </Button>
      </div>
      
      <div className="space-y-4">
        {opportunities.map((job) => (
          <div key={job.id} className={`bg-white p-6 rounded-3xl border border-slate-200 transition-all relative group ${processing === job.id ? 'opacity-50 pointer-events-none' : 'hover:border-indigo-200 hover:shadow-md'}`}>
            
            <button 
              onClick={() => handleDismiss(job.id)}
              className="absolute top-4 right-4 text-slate-300 hover:text-slate-500 transition-colors"
              title="Dismiss Recommendation"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex justify-between items-start mb-4 pr-8">
              <div>
                <h3 className="font-bold text-lg text-slate-900 group-hover:text-indigo-700 transition-colors">
                  <Link href={`/applicant/jobs/${job.id}`}>{job.title}</Link>
                </h3>
                <Link href={`/applicant/companies/${job.companyId}`} className="text-slate-600 font-medium hover:text-indigo-600 hover:underline">
                  {job.company}
                </Link>
              </div>
              <div className="bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-full flex items-center gap-1.5 shrink-0">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span className="text-indigo-700 font-bold text-sm">{job.matchScore}% Fit</span>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-4 text-sm text-slate-500 font-medium mb-4">
              <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {job.location}</span>
              <span className="flex items-center gap-1.5"><DollarSign className="w-4 h-4" /> {job.salary}</span>
            </div>
            
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-5">
              <p className="text-sm text-slate-700 leading-relaxed"><strong className="text-slate-900 flex items-center gap-1.5 mb-1"><Bot className="w-4 h-4 text-indigo-500"/> AI Reasoning</strong> {job.explanation}</p>
            </div>
            
            <div className="flex flex-wrap gap-3">
              {appliedIds.has(job.id) ? (
                <Button disabled className="bg-emerald-50 text-emerald-700 border-emerald-200 opacity-100 font-bold rounded-xl flex-1 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Applied
                </Button>
              ) : (
                <>
                  <Button 
                    onClick={() => openOpportunityDetails(job.id)}
                    variant="outline" 
                    className="font-bold flex-1 rounded-xl"
                  >
                    <Eye className="w-4 h-4 mr-2"/> View Details
                  </Button>
                  <Button 
                    onClick={() => openApplicationReview(job.id)}
                    className="font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex-1 rounded-xl"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2"/> Prepare Application
                  </Button>
                </>
              )}

              <Button 
                onClick={() => handleSave(job.id)} 
                variant="outline" 
                className={`border-slate-200 font-bold rounded-xl px-4 ${isJobSaved(job.id) ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {isJobSaved(job.id) ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
