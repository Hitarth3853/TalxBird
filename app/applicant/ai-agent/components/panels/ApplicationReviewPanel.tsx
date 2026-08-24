"use client"

import { useEffect, useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { CareerAgentService } from "../../services"
import { CheckCircle2, FileText, AlertCircle, Bot, XCircle } from "lucide-react"

interface ApplicationReviewPanelProps {
  isOpen: boolean
  onClose: () => void
  id: string | null
}

export function ApplicationReviewPanel({ isOpen, onClose, id }: ApplicationReviewPanelProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && id) {
      setLoading(true)
      CareerAgentService.getApplicationDetails(id).then((res) => {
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
                  <span className="bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold px-2 py-1 rounded-full">Pending Approval</span>
                  <span className="text-indigo-600 font-bold bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">{data.matchScore}% Match</span>
                </div>
                <SheetTitle className="text-2xl mt-4">{data.role}</SheetTitle>
                <SheetDescription className="text-base font-medium text-slate-600">{data.company}</SheetDescription>
              </SheetHeader>
            </div>

            <div className="p-6 space-y-8 flex-1">
              <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
                  <Bot className="w-5 h-5 text-indigo-500" /> AI Application Strategy
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">{data.aiReasoning}</p>
              </section>

              <section>
                <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Readiness Checklist
                </h3>
                <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  {data.checklist.map((item: any, i: number) => (
                    <div key={i} className="flex items-center gap-3">
                      {item.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-slate-300 shrink-0" />
                      )}
                      <span className={`text-sm font-medium ${item.completed ? 'text-slate-700' : 'text-slate-500'}`}>{item.text}</span>
                    </div>
                  ))}
                </div>
              </section>

              {data.missingSkills && data.missingSkills.length > 0 && (
                <section className="bg-rose-50 p-5 rounded-2xl border border-rose-100">
                  <h3 className="font-bold text-rose-900 flex items-center gap-2 mb-2">
                    <AlertCircle className="w-5 h-5 text-rose-500" /> Missing Requirements
                  </h3>
                  <p className="text-rose-700 text-sm mb-3">You are missing skills strongly preferred by the recruiter.</p>
                  <div className="flex gap-2">
                    {data.missingSkills.map((skill: string) => (
                      <span key={skill} className="bg-white text-rose-700 border border-rose-200 text-xs font-bold px-2 py-1 rounded-md">{skill}</span>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-500" /> Generated Cover Letter
                </h3>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">{data.coverLetter}</p>
                </div>
              </section>
            </div>

            <div className="p-6 bg-white border-t border-slate-200 sticky bottom-0 z-10 flex gap-3">
              <Button onClick={onClose} variant="outline" className="flex-1 font-bold">Save Draft</Button>
              <Button onClick={onClose} className="flex-1 font-bold bg-indigo-600 hover:bg-indigo-700 text-white">Approve & Submit</Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
