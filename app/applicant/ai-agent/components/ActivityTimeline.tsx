"use client"

import { Clock, Activity, Briefcase, Zap, AlertCircle } from "lucide-react"
import Link from "next/link"

interface ActivityTimelineProps {
  timeline: any[]
}

export function ActivityTimeline({ timeline }: ActivityTimelineProps) {
  if (!timeline || timeline.length === 0) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'MATCH': return <Briefcase className="w-5 h-5" />
      case 'SYNC': return <Zap className="w-5 h-5" />
      case 'APPLY': return <Activity className="w-5 h-5" />
      case 'SKIP': return <AlertCircle className="w-5 h-5" />
      default: return <Clock className="w-5 h-5" />
    }
  }

  const getColor = (status: string) => {
    switch (status) {
      case 'success': return 'bg-emerald-100 text-emerald-600 border-emerald-200'
      case 'info': return 'bg-indigo-100 text-indigo-600 border-indigo-200'
      case 'warning': return 'bg-amber-100 text-amber-600 border-amber-200'
      default: return 'bg-slate-100 text-slate-600 border-slate-200'
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
      <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-8">
        <Activity className="w-5 h-5 text-indigo-500" /> Agent Activity Timeline
      </h3>
      
      <div className="relative border-l-2 border-slate-200 ml-4 space-y-8 pb-4">
        {timeline.map((event, i) => (
          <div key={event.id} className="relative pl-8">
            {/* Timeline Dot */}
            <div className={`absolute -left-[21px] top-1 w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm ${getColor(event.status)}`}>
              {getIcon(event.type)}
            </div>
            
            {/* Content Card */}
            {event.link ? (
              <Link href={event.link} className="block bg-slate-50 border border-slate-100 rounded-2xl p-5 hover:border-indigo-200 hover:bg-white hover:shadow-md transition-all group">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{event.title}</h4>
                  <span className="text-xs font-bold text-slate-500 bg-white px-2 py-1 rounded-md border border-slate-200">{event.time}</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{event.details}</p>
              </Link>
            ) : (
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <h4 className="font-bold text-slate-900">{event.title}</h4>
                  <span className="text-xs font-bold text-slate-500 bg-white px-2 py-1 rounded-md border border-slate-200">{event.time}</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{event.details}</p>
              </div>
            )}
          </div>
        ))}
        {/* End marker */}
        <div className="absolute -left-[9px] -bottom-2 w-4 h-4 rounded-full bg-slate-200 border-4 border-white"></div>
      </div>
    </div>
  )
}
