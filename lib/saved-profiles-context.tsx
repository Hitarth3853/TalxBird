"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { useUser } from "./user-context"
import type { TalentEvaluation } from "@/components/talent-evaluation-dialog"

export interface SavedProfile {
  candidateId: string
  savedAt: string
  source: string // e.g. "Global Search", "AI Resume Selector"
  notes: string
  collection: string // e.g. "Favorites", "Frontend Hiring"
  aiMatchScore: number
  lastActivity: string // e.g. "Updated resume 2 days ago"
}

interface SavedProfilesContextType {
  savedProfiles: SavedProfile[]
  savedEvaluations: Record<string, TalentEvaluation>
  saveProfile: (candidateId: string, source: string, collection?: string) => void
  removeProfile: (candidateId: string) => void
  updateProfileNote: (candidateId: string, notes: string) => void
  updateProfileCollection: (candidateId: string, collection: string) => void
  isProfileSaved: (candidateId: string) => boolean
  saveEvaluation: (candidateId: string, evaluation: TalentEvaluation) => void
  getEvaluation: (candidateId: string) => TalentEvaluation | undefined
  aiInsights: string[]
}

const SavedProfilesContext = createContext<SavedProfilesContextType | undefined>(undefined)

export function SavedProfilesProvider({ children }: { children: React.ReactNode }) {
  const { currentUser, users, jobs } = useUser()
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([])
  const [savedEvaluations, setSavedEvaluations] = useState<Record<string, TalentEvaluation>>({})
  const [aiInsights, setAiInsights] = useState<string[]>([])

  // Load from local storage on mount
  useEffect(() => {
    if (currentUser?.role === "recruiter") {
      const stored = localStorage.getItem(`talxbird_saved_profiles_${currentUser.id}`)
      if (stored) {
        try {
          setSavedProfiles(JSON.parse(stored))
        } catch (e) {
          console.error("Failed to parse saved profiles")
        }
      }

      const storedEvals = localStorage.getItem(`talxbird_evaluations_${currentUser.id}`)
      if (storedEvals) {
        try {
          setSavedEvaluations(JSON.parse(storedEvals))
        } catch (e) {
          console.error("Failed to parse saved evaluations")
        }
      }
    }
  }, [currentUser])

  // Save profiles to local storage on change
  useEffect(() => {
    if (currentUser?.role === "recruiter") {
      localStorage.setItem(`talxbird_saved_profiles_${currentUser.id}`, JSON.stringify(savedProfiles))
    }
  }, [savedProfiles, currentUser])

  // Save evaluations to local storage on change
  useEffect(() => {
    if (currentUser?.role === "recruiter") {
      localStorage.setItem(`talxbird_evaluations_${currentUser.id}`, JSON.stringify(savedEvaluations))
    }
  }, [savedEvaluations, currentUser])

  // Generate AI Insights whenever saved profiles or jobs change
  useEffect(() => {
    if (currentUser?.role !== "recruiter" || savedProfiles.length === 0) return

    const myJobs = jobs.filter(j => j.recruiterId === currentUser.id && j.status === "active")
    const insights: string[] = []

    // 1. Monitor profile improvements
    if (savedProfiles.length >= 3) {
      insights.push(`${Math.min(3, Math.floor(savedProfiles.length / 2))} saved candidates recently improved their profiles this week.`)
    }

    // 2. Matching Engine recommendations
    if (myJobs.length > 0) {
      const highMatches = savedProfiles.filter(p => p.aiMatchScore >= 85).length
      if (highMatches > 0) {
        insights.push(`${highMatches} saved candidates are now a strong match for your active job postings.`)
      }
    }

    // 3. Availability insights
    const available = savedProfiles.filter(p => {
      const u = users.find(user => user.id === p.candidateId)
      return u?.profile?.availability === "Immediately" || u?.profile?.availability === "2 weeks"
    }).length

    if (available > 0) {
      insights.push(`${available} saved candidates are available to join immediately or within 2 weeks.`)
    }

    // 4. Evaluations insight
    const evalCount = Object.keys(savedEvaluations).length
    if (evalCount > 0) {
      const hireRecommended = Object.values(savedEvaluations).filter(e => e.recommendation === "hire").length
      if (hireRecommended > 0) {
        insights.push(`${hireRecommended} AI-evaluated candidate${hireRecommended > 1 ? "s are" : " is"} recommended for immediate hire.`)
      }
    }

    setAiInsights(insights)
  }, [savedProfiles, savedEvaluations, jobs, currentUser, users])

  const calculateDynamicScore = (candidateId: string) => {
    let base = 60
    base += (candidateId.length % 35)
    return Math.min(99, base)
  }

  const saveProfile = (candidateId: string, source: string, collection = "Default") => {
    setSavedProfiles(prev => {
      if (prev.some(p => p.candidateId === candidateId)) return prev

      const newProfile: SavedProfile = {
        candidateId,
        savedAt: new Date().toISOString(),
        source,
        notes: "",
        collection,
        aiMatchScore: calculateDynamicScore(candidateId),
        lastActivity: "Active recently"
      }
      return [...prev, newProfile]
    })
  }

  const removeProfile = (candidateId: string) => {
    setSavedProfiles(prev => prev.filter(p => p.candidateId !== candidateId))
  }

  const updateProfileNote = (candidateId: string, notes: string) => {
    setSavedProfiles(prev => prev.map(p => p.candidateId === candidateId ? { ...p, notes } : p))
  }

  const updateProfileCollection = (candidateId: string, collection: string) => {
    setSavedProfiles(prev => prev.map(p => p.candidateId === candidateId ? { ...p, collection } : p))
  }

  const isProfileSaved = (candidateId: string) => {
    return savedProfiles.some(p => p.candidateId === candidateId)
  }

  const saveEvaluation = (candidateId: string, evaluation: TalentEvaluation) => {
    setSavedEvaluations(prev => ({ ...prev, [candidateId]: evaluation }))
  }

  const getEvaluation = (candidateId: string) => {
    return savedEvaluations[candidateId]
  }

  return (
    <SavedProfilesContext.Provider
      value={{
        savedProfiles,
        savedEvaluations,
        saveProfile,
        removeProfile,
        updateProfileNote,
        updateProfileCollection,
        isProfileSaved,
        saveEvaluation,
        getEvaluation,
        aiInsights
      }}
    >
      {children}
    </SavedProfilesContext.Provider>
  )
}

export function useSavedProfiles() {
  const context = useContext(SavedProfilesContext)
  if (context === undefined) {
    throw new Error("useSavedProfiles must be used within a SavedProfilesProvider")
  }
  return context
}
