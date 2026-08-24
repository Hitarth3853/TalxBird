"use client"

import { useState } from "react"
import { Briefcase, ArrowRight, CheckCircle2, FileText, Calendar, XCircle, Bot, Building2, MapPin, DollarSign, Clock, Sparkles, Eye, Activity, ChevronDown, ChevronUp, X } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { usePanels } from "./panels/PanelProvider"

interface PipelineProps {
  pipeline: any[]
}

const STAGES = ['All', 'Pending Approval', 'Submitted', 'Viewed by Recruiter', 'Interview Scheduled', 'Rejected', 'Offer Received']

export function AIApplicationPipeline({ pipeline }: PipelineProps) {
  const [activeTab, setActiveTab] = useState('All')
  const { openApplicationReview, openInterviewPrep, openOpportunityDetails } = usePanels()
  const [expandedDesc, setExpandedDesc] = useState<Set<string>>(new Set())

  if (!pipeline || pipeline.length === 0) return null;

  const filteredPipeline = activeTab === 'All' ? pipeline : pipeline.filter(p => p.status === activeTab)

  const toggleDesc = (id: string) => {
    const next = new Set(expandedDesc)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpandedDesc(next)
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Pending Approval': return 'bg-amber-50 text-amber-700 border-amber-200'
      case 'Submitted': return 'bg-blue-50 text-blue-700 border-blue-200'
      case 'Viewed by Recruiter': return 'bg-purple-50 text-purple-700 border-purple-200'
      case 'Interview Scheduled': return 'bg-indigo-50 text-indigo-700 border-indigo-200'
      case 'Offer Received': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
      case 'Rejected': return 'bg-rose-50 text-rose-700 border-rose-200'
      default: return 'bg-slate-50 text-slate-700 border-slate-200'
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden" id="application-pipeline">
      <div className="p-8 border-b border-slate-200 bg-slate-50/50">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2 mb-2">
          <Briefcase className="w-6 h-6 text-indigo-600" /> AI Application Pipeline
        </h2>
        <p className="text-slate-500 font-medium">Track and manage all applications prepared or submitted by your CareerAgent.</p>
      </div>

      <div className="px-8 pt-6">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {STAGES.map(stage => {
            const count = stage === 'All' ? pipeline.length : pipeline.filter(p => p.status === stage).length
            return (
              <button
                key={stage}
                onClick={() => setActiveTab(stage)}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-colors ${activeTab === stage ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {stage} <span className={`ml-1.5 px-2 py-0.5 rounded-full text-xs ${activeTab === stage ? 'bg-indigo-500 text-white' : 'bg-white text-slate-500'}`}>{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="p-8 space-y-8">
        {filteredPipeline.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500 font-medium">No applications found in this stage.</p>
          </div>
        ) : (
          filteredPipeline.map(app => {
            const isExpanded = expandedDesc.has(app.id)
            return (
            <div key={app.id} className="flex flex-col gap-6 p-8 rounded-3xl border border-slate-200 hover:border-indigo-200 hover:shadow-md transition-all bg-white group relative">
              
              {/* Header Row */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold text-2xl shrink-0">
                    {app.companyLogo || app.company.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {app.role}
                    </h3>
                    <Link href={`/applicant/companies/${app.companyId}`} className="text-slate-500 font-medium hover:text-indigo-600 hover:underline flex items-center gap-1 mt-0.5">
                      <Building2 className="w-4 h-4" /> {app.company}
                    </Link>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className={`px-4 py-1.5 rounded-full text-sm font-bold border ${getStatusStyle(app.status)}`}>
                    {app.status}
                  </div>
                  <span className="text-sm font-medium text-slate-400 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Applied {app.time}</span>
                </div>
              </div>
              
              {/* Meta Info Row */}
              <div className="flex flex-wrap gap-4 text-sm text-slate-600 font-medium bg-slate-50 p-4 rounded-xl border border-slate-100">
                <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-slate-400" /> {app.location}</span>
                <span className="flex items-center gap-1.5"><DollarSign className="w-4 h-4 text-slate-400" /> {app.salary}</span>
                <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-slate-400" /> {app.experience}</span>
                <span className="flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-slate-400" /> {app.employmentType}</span>
                <span className="flex items-center gap-1.5 text-indigo-700 font-bold ml-auto bg-indigo-100 px-3 py-1 rounded-md"><Sparkles className="w-4 h-4" /> {app.matchScore}% Match</span>
              </div>

              {/* Description & Skills */}
              <div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {app.requiredSkills?.map((skill: string) => (
                    <span key={skill} className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-xs font-bold border border-slate-200">{skill}</span>
                  ))}
                </div>
                
                <div className="relative">
                  <p className={`text-slate-600 leading-relaxed ${!isExpanded ? 'line-clamp-2' : ''}`}>
                    {app.description}
                  </p>
                  <button onClick={() => toggleDesc(app.id)} className="text-indigo-600 hover:text-indigo-800 font-bold text-sm mt-2 flex items-center gap-1">
                    {isExpanded ? <><ChevronUp className="w-4 h-4" /> Show Less</> : <><ChevronDown className="w-4 h-4" /> Read More</>}
                  </button>
                </div>
              </div>

              {/* Activity Blocks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-indigo-50/50 p-5 rounded-2xl border border-indigo-100">
                  <h4 className="font-bold text-indigo-900 flex items-center gap-2 mb-2"><Bot className="w-4 h-4 text-indigo-500"/> AI Agent Actions</h4>
                  <p className="text-sm text-indigo-800 leading-relaxed">{app.aiReasoning}</p>
                </div>
                {app.recruiterActivity ? (
                  <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100">
                    <h4 className="font-bold text-emerald-900 flex items-center gap-2 mb-2"><Activity className="w-4 h-4 text-emerald-500"/> Recruiter Activity</h4>
                    <p className="text-sm text-emerald-800 leading-relaxed">{app.recruiterActivity}</p>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex items-center justify-center text-center">
                    <p className="text-sm text-slate-400 font-medium">Awaiting recruiter action...</p>
                  </div>
                )}
              </div>

              {/* Next Action Recommendation */}
              <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Recommended Next Step</h5>
                  <p className="text-sm font-bold text-slate-800">{app.nextAction}</p>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <Button asChild variant="outline" className="font-bold rounded-xl flex-1 sm:flex-none">
                    <Link href={`/applicant/jobs/${app.jobId}`}>View Job</Link>
                  </Button>
                  {app.status !== 'Rejected' && (
                    <Button variant="ghost" className="text-slate-500 hover:text-rose-600 hover:bg-rose-50 font-bold rounded-xl px-4 flex-1 sm:flex-none">
                      <X className="w-4 h-4 mr-1.5" /> Withdraw
                    </Button>
                  )}
                </div>
                <div className="w-full sm:w-auto shrink-0">
                  <Button 
                    onClick={() => {
                      if (app.actionText.includes('Interview')) openInterviewPrep(app.id);
                      else if (app.actionText.includes('Review') || app.status === 'Submitted') openApplicationReview(app.id);
                      else openOpportunityDetails(app.id);
                    }}
                    className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl px-8"
                  >
                    {app.actionText}
                  </Button>
                </div>
              </div>

            </div>
          )})
        )}
      </div>
    </div>
  )
}

