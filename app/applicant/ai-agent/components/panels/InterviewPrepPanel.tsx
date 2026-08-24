"use client"

import { useEffect, useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { CareerAgentService } from "../../services"
import { CheckCircle2, MessageSquare, Building2, Calendar, User } from "lucide-react"

interface InterviewPrepPanelProps {
  isOpen: boolean
  onClose: () => void
  id: string | null
}

export function InterviewPrepPanel({ isOpen, onClose, id }: InterviewPrepPanelProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && id) {
      setLoading(true)
      CareerAgentService.getInterviewDetails(id).then((res) => {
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
                  <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold px-2 py-1 rounded-full">Interview Scheduled</span>
                </div>
                <SheetTitle className="text-2xl mt-4">{data.role}</SheetTitle>
                <SheetDescription className="text-base font-medium text-slate-600">{data.company}</SheetDescription>
              </SheetHeader>
              
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-sm text-slate-700 font-medium bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <Calendar className="w-4 h-4 text-indigo-500" /> {data.schedule}
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-700 font-medium bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <User className="w-4 h-4 text-indigo-500" /> {data.recruiter}
                </div>
              </div>
            </div>

            <div className="p-6 space-y-8 flex-1">
              <section>
                <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-indigo-500" /> AI Generated Questions
                </h3>
                <div className="space-y-3">
                  {data.aiQuestions.map((q: string, i: number) => (
                    <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-sm font-medium text-slate-700">
                      {q}
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Preparation Checklist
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

              <section className="bg-indigo-50 p-5 rounded-2xl border border-indigo-100">
                <h3 className="font-bold text-indigo-900 flex items-center gap-2 mb-2">
                  <Building2 className="w-5 h-5 text-indigo-500" /> Company Research
                </h3>
                <p className="text-indigo-800 text-sm leading-relaxed">{data.research}</p>
              </section>
            </div>

            <div className="p-6 bg-white border-t border-slate-200 sticky bottom-0 z-10 flex gap-3">
              <Button onClick={onClose} variant="outline" className="flex-1 font-bold">Reschedule</Button>
              <Button onClick={onClose} className="flex-1 font-bold bg-indigo-600 hover:bg-indigo-700 text-white">Start Practice Session</Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
