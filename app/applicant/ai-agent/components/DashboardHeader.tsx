"use client"

import { Bot, Zap, Clock, ShieldCheck } from "lucide-react"

interface DashboardHeaderProps {
  state: any
}

export function DashboardHeader({ state }: DashboardHeaderProps) {
  if (!state) return null;

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center shrink-0 border border-indigo-100 shadow-sm relative">
              <Bot className="w-7 h-7 text-indigo-600" />
              {state.status === 'Active' && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white animate-pulse" />
              )}
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                AI Career Workspace
              </h1>
              <p className="text-slate-500 mt-1 font-medium flex items-center gap-2">
                <span>{state.status === 'Active' ? 'System Active & Monitoring' : 'System Sleeping'}</span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center"><Clock className="w-3.5 h-3.5 mr-1" /> Last check: {state.lastWakeTime}</span>
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-6 md:border-l md:border-slate-200 md:pl-6 mt-4 md:mt-0">
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1 flex items-center gap-1.5">Applications Prepared</div>
              <div className="text-2xl font-bold text-slate-900">{state.metrics.applicationsPrepared}</div>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1 flex items-center gap-1.5">Submitted</div>
              <div className="text-2xl font-bold text-slate-900">{state.metrics.applicationsSubmitted}</div>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1 flex items-center gap-1.5">Interviews</div>
              <div className="text-2xl font-bold text-indigo-600">{state.metrics.interviewsScheduled}</div>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-500 mb-1 flex items-center gap-1.5">Opps Found</div>
              <div className="text-2xl font-bold text-emerald-600">{state.metrics.opportunitiesFound}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
