"use client"

import { useState } from "react"
import { AlertCircle, Calendar, FileText, ArrowRight, ShieldCheck, X } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { CareerAgentService } from "../services"
import { usePanels } from "./panels/PanelProvider"

interface ActionCenterProps {
  actions: any[]
}

export function ActionCenter({ actions: initialActions }: ActionCenterProps) {
  const [actions, setActions] = useState(initialActions)
  const [isProcessing, setIsProcessing] = useState<string | null>(null)
  const { openApplicationReview, openInterviewPrep } = usePanels()

  if (!actions || actions.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
        <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="w-6 h-6 text-emerald-500" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">All Caught Up</h3>
        <p className="text-slate-500 text-sm mt-1">There are no pending actions requiring your attention right now.</p>
      </div>
    )
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'APPROVAL': return <FileText className="w-5 h-5 text-amber-600" />
      case 'INTERVIEW': return <Calendar className="w-5 h-5 text-indigo-600" />
      case 'PROFILE_ALERT': return <AlertCircle className="w-5 h-5 text-rose-600" />
      default: return <AlertCircle className="w-5 h-5 text-slate-600" />
    }
  }

  const getBg = (type: string) => {
    switch (type) {
      case 'APPROVAL': return 'bg-amber-50 border-amber-100'
      case 'INTERVIEW': return 'bg-indigo-50 border-indigo-100'
      case 'PROFILE_ALERT': return 'bg-rose-50 border-rose-100'
      default: return 'bg-slate-50 border-slate-100'
    }
  }

  const handleSecondaryAction = async (id: string, actionType: string) => {
    setIsProcessing(id)
    await CareerAgentService.handleAction(id, actionType)
    setActions(actions.filter(a => a.id !== id))
    setIsProcessing(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
          Action Center
        </h2>
        <span className="bg-slate-100 text-slate-600 text-xs font-bold px-2 py-1 rounded-full">{actions.length} Pending</span>
      </div>
      
      <div className="space-y-3">
        {actions.map((action) => (
          <div key={action.id} className={`flex items-start gap-4 p-5 rounded-2xl border transition-all hover:shadow-md relative ${getBg(action.type)} ${isProcessing === action.id ? 'opacity-50 pointer-events-none' : ''}`}>
            
            {action.secondaryAction && (
              <button 
                onClick={() => handleSecondaryAction(action.id, action.secondaryAction.type)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
                title={action.secondaryAction.text}
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <div className="shrink-0 mt-0.5">
              {getIcon(action.type)}
            </div>
            <div className="flex-1 pr-6">
              <h4 className="font-bold text-slate-900">{action.title}</h4>
              <p className="text-slate-600 text-sm mt-1 leading-relaxed">{action.description}</p>
              
              <div className="flex flex-wrap gap-3 mt-4">
                {action.primaryAction && (
                  <Button
                    onClick={(e) => {
                      e.preventDefault();
                      if (action.type === 'APPROVAL') openApplicationReview(action.id);
                      else if (action.type === 'INTERVIEW') openInterviewPrep(action.id);
                      else if (action.primaryAction.link) window.location.href = action.primaryAction.link;
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5"
                    disabled={isProcessing === action.id}
                  >
                    {isProcessing === action.id ? 'Processing...' : action.primaryAction.text || action.primaryAction}
                  </Button>
                )}
                
                {action.secondaryAction && !action.secondaryAction.type && (
                  <Button asChild variant="link" className="px-0 h-auto text-slate-500 font-semibold hover:text-slate-700">
                    <Link href={action.secondaryAction.link}>
                      {action.secondaryAction.text}
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
