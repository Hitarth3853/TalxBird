"use client"

import { useEffect, useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { CareerAgentService } from "../../services"
import { Bot, MapPin, DollarSign, Clock, Building2, CheckCircle2, AlertCircle } from "lucide-react"

interface OpportunityDetailsPanelProps {
  isOpen: boolean
  onClose: () => void
  id: string | null
}

export function OpportunityDetailsPanel({ isOpen, onClose, id }: OpportunityDetailsPanelProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && id) {
      setLoading(true)
      CareerAgentService.getOpportunityDetails(id).then((res) => {
        setData(res)
        setLoading(false)
      })
    }
  }, [isOpen, id])

  return (
    <Sheet open={isOpen} onOpenChange={(open: boolean) => !open && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto bg-slate-50 p-0 border-l border-slate-200">
        {loading || !data ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full" />
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="p-6 bg-white border-b border-slate-200 sticky top-0 z-10">
              <SheetHeader>
                <div className="flex items-center justify-between">
                  <span className="bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold px-2 py-1 rounded-full">{data.status}</span>
                  <span className="text-indigo-600 font-bold bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">{data.matchScore}% Match</span>
                </div>
                <SheetTitle className="text-2xl mt-4">{data.role}</SheetTitle>
                <SheetDescription className="text-base font-medium text-slate-600">{data.company}</SheetDescription>
              </SheetHeader>
              
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-sm text-slate-700 font-medium bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <MapPin className="w-4 h-4 text-slate-400" /> {data.location}
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-700 font-medium bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <DollarSign className="w-4 h-4 text-emerald-500" /> {data.salary}
                </div>
              </div>
            </div>

            <div className="p-6 space-y-8 flex-1">
              <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
                  <Bot className="w-5 h-5 text-indigo-500" /> AI Analysis
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">{data.aiReasoning}</p>
              </section>

              <section>
                <h3 className="font-bold text-slate-900 mb-3">Required Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {data.requiredSkills.map((skill: string) => {
                    const isMissing = data.missingSkills.includes(skill)
                    return (
                      <span key={skill} className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${isMissing ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                        {isMissing ? <AlertCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        {skill}
                      </span>
                    )
                  })}
                </div>
              </section>

              <section>
                <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-slate-400" /> About {data.company}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">{data.companySummary}</p>
              </section>

              <section>
                <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-slate-400" /> Hiring Timeline
                </h3>
                <div className="bg-white p-4 rounded-xl border border-slate-200 text-sm text-slate-600 font-medium">
                  {data.timeline}
                </div>
              </section>
            </div>

            <div className="p-6 bg-white border-t border-slate-200 sticky bottom-0 z-10 flex gap-3">
              <Button onClick={onClose} variant="outline" className="flex-1 font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50">Not Interested</Button>
              <Button onClick={onClose} className="flex-1 font-bold bg-indigo-600 hover:bg-indigo-700 text-white">Prepare Application</Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
