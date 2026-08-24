"use client"

import { apiClient } from "@/lib/api-client"
import { Bot, Power, Activity, Settings, FileText, CheckCircle2, History, Briefcase, Zap, PauseCircle, PlayCircle, EyeOff } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { useAgentState } from "@/lib/agent-state-context"
import Link from "next/link"
import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"

const AGENT_TYPE = "ApplicantCareerAgent"

export function AgentControlPanel({ agentType = AGENT_TYPE }: { agentType?: string }) {
  const { lifecycleState, isLoading, isEnabled, isPaused, isUnavailable, toggle, pauseResume } = useAgentState()
  const { user } = useUser() as any
  const [history, setHistory] = useState<any[]>([])
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    if (!user?.id) return
    apiClient.get(`/v1/agent-lifecycle/history?agent_type=${AGENT_TYPE}&limit=5`)
      .then(data => setHistory(Array.isArray(data) ? data : []))
      .catch(() => setHistory([]))
  }, [user?.id, lifecycleState])

  const handleToggle = async (checked: boolean) => {
    setIsUpdating(true)
    await toggle(checked)
    setIsUpdating(false)
  }

  const handlePauseResume = async () => {
    setIsUpdating(true)
    await pauseResume()
    setIsUpdating(false)
  }

  const currentState = lifecycleState?.current_state

  const getStatusConfig = () => {
    if (isUnavailable) return { icon: <Power className="w-5 h-5 text-slate-400" />, color: 'bg-slate-50 text-slate-500 border-slate-200', text: 'Agent Not Configured', desc: 'No lifecycle state found in the backend. The agent may need to be initialized by an admin.' }
    if (currentState === 'Disabled') return { icon: <Power className="w-5 h-5 text-slate-500" />, color: 'bg-slate-100 text-slate-600 border-slate-200', text: 'Agent Disabled', desc: 'Your Career Agent is turned off and is not monitoring any events.' }
    if (currentState === 'Paused') return { icon: <PauseCircle className="w-5 h-5 text-amber-600" />, color: 'bg-amber-50 text-amber-700 border-amber-200', text: 'Agent Paused', desc: 'Your Career Agent is paused. It will not execute actions until resumed.' }
    if (currentState === 'Sleeping') return { icon: <EyeOff className="w-5 h-5 text-blue-500" />, color: 'bg-blue-50 text-blue-700 border-blue-200', text: 'Agent Sleeping (Idle)', desc: 'Your Career Agent is active but currently idle, waiting for relevant opportunities.' }
    return { icon: <Zap className="w-5 h-5 text-indigo-600" />, color: 'bg-indigo-50 text-indigo-700 border-indigo-200', text: `Working: ${currentState || 'Active'}`, desc: 'Your Career Agent is actively executing a task in the background.' }
  }

  const statusConfig = getStatusConfig()

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden mb-8">
      {/* Header */}
      <div className="p-6 md:p-8 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <div className={`p-2 rounded-xl ${isEnabled ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-500'}`}>
              <Bot className="w-6 h-6" />
            </div>
            Career Agent Control Panel
          </h2>
          <p className="text-slate-500 font-medium mt-2">Manage your autonomous AI assistant's lifecycle and behavior.</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Pause/Resume — always show, disabled when agent is off or unavailable */}
          <Button
            onClick={handlePauseResume}
            disabled={isUpdating || isUnavailable || !isEnabled}
            size="sm"
            className={`font-bold rounded-xl ${
              isPaused
                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                : 'text-amber-700 bg-amber-100 hover:bg-amber-200 border border-amber-200 shadow-none'
            } disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            {isPaused ? <><PlayCircle className="w-4 h-4 mr-2" />Resume</> : <><PauseCircle className="w-4 h-4 mr-2" />Pause</>}
          </Button>
          {/* Enable/Disable Toggle */}
          <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
            <span className="font-bold text-slate-700 text-sm">{isEnabled ? 'Active' : 'Disabled'}</span>
            <Switch
              checked={!isUnavailable && isEnabled}
              onCheckedChange={handleToggle}
              disabled={isUpdating || isUnavailable}
              className="data-[state=checked]:bg-indigo-600"
            />
          </div>
        </div>
      </div>

      <div className="p-6 md:p-8 flex flex-col lg:flex-row gap-8">
        {/* Status */}
        <div className="flex-1 space-y-6">
          <div className={`p-5 rounded-2xl border flex flex-col gap-3 ${statusConfig.color}`}>
            <div className="flex items-center gap-2 font-bold text-lg">
              {statusConfig.icon}
              {statusConfig.text}
            </div>
            <p className="text-sm font-medium leading-relaxed">{statusConfig.desc}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" /> Monitored Events</h4>
              <p className="text-sm font-bold text-slate-700">{lifecycleState?.config?.monitored_events?.join(', ') || 'Jobs, Recruiter Activity, Companies'}</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5" /> Active Task</h4>
              <p className="text-sm font-bold text-slate-700">{!currentState || currentState === 'Sleeping' || currentState === 'Disabled' ? 'None' : currentState}</p>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="flex-1 lg:max-w-md bg-slate-50 p-6 rounded-3xl border border-slate-200">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <History className="w-5 h-5 text-slate-400" /> Recent Activity
          </h3>
          <div className="space-y-4">
            {history.length === 0 ? (
              <p className="text-sm text-slate-500 font-medium italic">No recent activity in the event log.</p>
            ) : (
              history.map((log: any) => (
                <div key={log.id} className="flex gap-3">
                  <div className="mt-0.5 shrink-0"><CheckCircle2 className="w-4 h-4 text-indigo-500" /></div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      {log.actions_performed?.command ? `Command: ${log.actions_performed.command}` : `Transitioned to ${log.new_state}`}
                    </p>
                    <span className="text-xs text-slate-500 font-medium">
                      {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-6 md:px-8 py-5 border-t border-slate-200 bg-slate-50 flex flex-wrap gap-3">
        <Button asChild variant="outline" className="font-bold rounded-xl border-slate-300 text-slate-700">
          <Link href="/applicant/applications"><FileText className="w-4 h-4 mr-2" /> View Applications</Link>
        </Button>
        <Button asChild variant="outline" className="font-bold rounded-xl border-slate-300 text-slate-700">
          <Link href="/applicant/settings?tab=preferences"><Settings className="w-4 h-4 mr-2" /> Configure Preferences</Link>
        </Button>
      </div>
    </div>
  )
}
