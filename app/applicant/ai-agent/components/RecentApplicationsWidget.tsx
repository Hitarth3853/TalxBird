"use client"

import { Briefcase, ArrowRight, CheckCircle2, FileText, Calendar, XCircle } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface RecentApplicationsProps {
  applications: any[]
}

export function RecentApplicationsWidget({ applications }: RecentApplicationsProps) {
  if (!applications || applications.length === 0) return null;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Submitted': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />
      case 'Pending Approval': return <FileText className="w-4 h-4 text-amber-500" />
      case 'Interview Scheduled': return <Calendar className="w-4 h-4 text-indigo-500" />
      case 'Rejected': return <XCircle className="w-4 h-4 text-rose-500" />
      default: return <Briefcase className="w-4 h-4 text-slate-400" />
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-indigo-500" /> Recent Application Activity
        </h3>
      </div>
      
      <div className="p-2 space-y-1">
        {applications.map((app) => (
          <div key={app.id} className="p-3 rounded-xl hover:bg-slate-50 transition-colors group">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-sm">
                  <Link href={app.link}>{app.role}</Link>
                </h4>
                <Link href={app.companyLink} className="text-xs font-medium text-slate-500 hover:text-indigo-600 hover:underline">{app.company}</Link>
              </div>
              <span className="text-indigo-600 font-bold text-xs bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">{app.matchScore}%</span>
            </div>
            
            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                {getStatusIcon(app.status)} {app.status}
              </div>
              <span className="text-[10px] text-slate-400 font-medium">{app.time}</span>
            </div>
          </div>
        ))}
      </div>
      
      <div className="p-4 pt-2 border-t border-slate-100">
        <Button asChild variant="ghost" className="w-full font-bold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50">
          <a href="#application-pipeline">View Full Pipeline <ArrowRight className="w-4 h-4 ml-2" /></a>
        </Button>
      </div>
    </div>
  )
}
