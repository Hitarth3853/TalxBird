'use client'

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useUser } from './user-context'
import { apiClient } from './api-client'

const AGENT_TYPE = 'ApplicantCareerAgent'

interface AgentStateContextType {
  lifecycleState: any | null
  isLoading: boolean
  isEnabled: boolean
  isPaused: boolean
  isUnavailable: boolean
  toggle: (enabled: boolean) => Promise<void>
  pauseResume: () => Promise<void>
  refresh: () => Promise<void>
}

const AgentStateContext = createContext<AgentStateContextType | undefined>(undefined)

export function AgentStateProvider({ children }: { children: React.ReactNode }) {
  const { currentUser: user } = useUser() as any
  const [lifecycleState, setLifecycleState] = useState<any | null>(null)
  const [isLoading, setIsLoading] = useState(false) // Start false — only true during fetch
  const [isUpdating, setIsUpdating] = useState(false)

  const refresh = useCallback(async () => {
    if (!user?.id) {
      // No user yet — don't show loading, just stay in "unavailable" state
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    try {
      const data = await apiClient.get(`/v1/agent-lifecycle/state?agent_type=${AGENT_TYPE}`)
      if (data) {
        setLifecycleState(data)
      } else {
        setLifecycleState(null)
      }
    } catch {
      setLifecycleState(null)
    } finally {
      setIsLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    refresh()
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') refresh()
    }, 8000)
    return () => clearInterval(interval)
  }, [refresh])

  const sendCommand = async (command: string) => {
    if (!user?.id) return
    try {
      await apiClient.post('/v1/agent-lifecycle/control', {
        agent_type: AGENT_TYPE,
        command
      })
    } catch (e) {
      console.error('Agent command failed:', e)
    }
    await refresh()
  }

  const toggle = async (enabled: boolean) => {
    setIsUpdating(true)
    await sendCommand(enabled ? 'enable' : 'disable')
    setIsUpdating(false)
  }

  const pauseResume = async () => {
    if (!lifecycleState) return
    setIsUpdating(true)
    const command = lifecycleState.current_state === 'Paused' ? 'resume' : 'pause'
    await sendCommand(command)
    setIsUpdating(false)
  }

  const currentState = lifecycleState?.current_state
  const isEnabled = !!lifecycleState && currentState !== 'Disabled'
  const isPaused = currentState === 'Paused'
  const isUnavailable = !lifecycleState

  return (
    <AgentStateContext.Provider value={{
      lifecycleState,
      isLoading,
      isEnabled,
      isPaused,
      isUnavailable,
      toggle,
      pauseResume,
      refresh
    }}>
      {children}
    </AgentStateContext.Provider>
  )
}

export function useAgentState() {
  const ctx = useContext(AgentStateContext)
  if (!ctx) throw new Error('useAgentState must be used within AgentStateProvider')
  return ctx
}
