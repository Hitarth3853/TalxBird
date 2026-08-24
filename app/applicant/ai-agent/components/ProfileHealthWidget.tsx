"use client"

import { FileText, ArrowRight, AlertTriangle, CheckCircle2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface ProfileHealthProps {
  health: any
}

export function ProfileHealthWidget({ health }: ProfileHealthProps) {
  if (!health) return null;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="bg-slate-900 p-6 text-white">
        <h3 className="font-bold text-lg flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-400" /> Profile & DNA Health
        </h3>
        <div className="mt-6 flex items-end gap-3">
          <span className="text-5xl font-black">{health.overallScore}</span>
          <span className="text-slate-400 font-medium pb-1">/ 100</span>
        </div>
        <p className="text-slate-300 text-sm mt-2 font-medium">Market Competitiveness: <span className="text-white font-bold">{health.marketCompetitiveness}</span></p>
      </div>
      
      <div className="p-6 space-y-5">
        <div>
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">AI Recommendations</h4>
          <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
            {health.recommendation}
          </p>
        </div>
        
        {health.missingSkills?.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Missing High-Value Skills
            </h4>
            <div className="flex flex-wrap gap-2">
              {health.missingSkills.map((skill: string, i: number) => (
                <span key={i} className="bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold px-2.5 py-1 rounded-md">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}
        
        <Button asChild variant="outline" className="w-full border-slate-200 font-bold text-slate-700 hover:bg-slate-50 mt-2">
          <Link href="/applicant/settings?tab=resume">Improve DNA Profile <ArrowRight className="w-4 h-4 ml-2" /></Link>
        </Button>
      </div>
    </div>
  )
}
