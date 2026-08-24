"use client"

import { Bot, PauseCircle, PlayCircle, ExternalLink, Zap, EyeOff, Power } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { useAgentState } from "@/lib/agent-state-context"
import Link from "next/link"
import { useState } from "react"

export function AgentStatusWidget() {
  const { lifecycleState, isLoading, isEnabled, isPaused, isUnavailable, toggle, pauseResume } = useAgentState()
  const [isUpdating, setIsUpdating] = useState(false)

  const handleToggle = async (checked: boolean) => {
    if (isUnavailable) return
    setIsUpdating(true)
    await toggle(checked)
    setIsUpdating(false)
  }

  const handlePauseResume = async () => {
    if (isUnavailable) return
    setIsUpdating(true)
    await pauseResume()
    setIsUpdating(false)
  }

  const currentState = lifecycleState?.current_state

  const statusDotColor = () => {
    if (isUnavailable || currentState === 'Disabled') return 'bg-slate-300'
    if (currentState === 'Paused') return 'bg-amber-400'
    if (currentState === 'Sleeping') return 'bg-blue-400 animate-pulse'
    return 'bg-green-500 animate-pulse'
  }

  const statusLabel = () => {
    if (isLoading) return 'Connecting...'
    if (isUnavailable) return 'Not Configured'
    if (currentState === 'Disabled') return 'Disabled'
    if (currentState === 'Paused') return 'Paused'
    if (currentState === 'Sleeping') return 'Monitoring'
    return currentState || 'Active'
  }

  const statusDesc = () => {
    if (isLoading) return 'Connecting to backend...'
    if (isUnavailable) return 'Agent lifecycle not found. Contact support.'
    if (currentState === 'Disabled') return 'Enable your agent to start monitoring opportunities.'
    if (currentState === 'Paused') return 'Agent is paused. Resume to continue executing tasks.'
    if (currentState === 'Sleeping') return 'Actively monitoring market events in the background.'
    return 'Agent is working on a task right now.'
  }

  const cardBg = () => {
    if (isUnavailable || currentState === 'Disabled') return 'bg-card border-border'
    if (currentState === 'Paused') return 'bg-amber-50 border-amber-200'
    return 'bg-indigo-50 border-indigo-200'
  }

  const iconBg = () => {
    if (isUnavailable || currentState === 'Disabled') return 'bg-muted'
    if (currentState === 'Paused') return 'bg-amber-100'
    return 'bg-indigo-100'
  }

  const iconColor = () => {
    if (isUnavailable || currentState === 'Disabled') return 'text-muted-foreground'
    if (currentState === 'Paused') return 'text-amber-600'
    return 'text-indigo-600'
  }

  const labelColor = () => {
    if (isUnavailable || currentState === 'Disabled') return 'text-muted-foreground'
    if (currentState === 'Paused') return 'text-amber-700'
    return 'text-indigo-700'
  }

  return (
    <div className={`rounded-2xl border p-4 transition-all ${cardBg()}`}>
      {/* Top row: icon + status + toggle */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2 rounded-xl shrink-0 ${iconBg()}`}>
            <Bot className={`w-5 h-5 ${iconColor()}`} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-sm text-foreground">Career Agent</span>
              <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${statusDotColor()}`} />
              <span className={`text-xs font-bold ${labelColor()}`}>{statusLabel()}</span>
            </div>
            <p className="text-xs text-muted-foreground font-medium mt-0.5 leading-relaxed">
              {statusDesc()}
            </p>
          </div>
        </div>

        {/* ON/OFF Switch — always visible */}
        <div className="flex flex-col items-center gap-1 shrink-0">
          <Switch
            checked={!isUnavailable && isEnabled}
            onCheckedChange={handleToggle}
            disabled={isUpdating || isLoading || isUnavailable}
            className="data-[state=checked]:bg-indigo-600"
          />
          <span className="text-[10px] font-bold text-muted-foreground">
            {!isUnavailable && isEnabled ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>

      {/* Bottom row: Pause/Resume + Open Workspace */}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-current/10">
        {/* Pause/Resume — always show, disabled if unavailable or disabled */}
        <Button
          onClick={handlePauseResume}
          disabled={isUpdating || isLoading || isUnavailable || !isEnabled}
          size="sm"
          variant="ghost"
          className={`text-xs font-bold h-7 px-3 rounded-lg transition-colors ${
            isPaused
              ? 'text-indigo-700 hover:bg-indigo-100'
              : 'text-amber-700 hover:bg-amber-100'
          } disabled:opacity-40 disabled:cursor-not-allowed`}
        >
          {isPaused
            ? <><PlayCircle className="w-3.5 h-3.5 mr-1.5" />Resume Agent</>
            : <><PauseCircle className="w-3.5 h-3.5 mr-1.5" />Pause Agent</>
          }
        </Button>

        <Button asChild size="sm" variant="ghost" className="text-xs font-bold h-7 px-3 rounded-lg text-slate-500 hover:text-slate-700 ml-auto">
          <Link href="/applicant/ai-agent">
            <ExternalLink className="w-3.5 h-3.5 mr-1.5" />Workspace
          </Link>
        </Button>
      </div>
    </div>
  )
}
