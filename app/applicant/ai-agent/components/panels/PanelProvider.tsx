"use client"

import React, { createContext, useContext, useState, ReactNode } from "react"
import { ApplicationReviewPanel } from "./ApplicationReviewPanel"
import { InterviewPrepPanel } from "./InterviewPrepPanel"
import { OpportunityDetailsPanel } from "./OpportunityDetailsPanel"

type PanelType = 'APPLICATION_REVIEW' | 'INTERVIEW_PREP' | 'OPPORTUNITY_DETAILS' | null

interface PanelContextType {
  openApplicationReview: (id: string) => void
  openInterviewPrep: (id: string) => void
  openOpportunityDetails: (id: string) => void
  closePanel: () => void
}

const PanelContext = createContext<PanelContextType | undefined>(undefined)

export function PanelProvider({ children }: { children: ReactNode }) {
  const [activePanel, setActivePanel] = useState<PanelType>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  const openApplicationReview = (id: string) => {
    setActiveId(id)
    setActivePanel('APPLICATION_REVIEW')
  }

  const openInterviewPrep = (id: string) => {
    setActiveId(id)
    setActivePanel('INTERVIEW_PREP')
  }

  const openOpportunityDetails = (id: string) => {
    setActiveId(id)
    setActivePanel('OPPORTUNITY_DETAILS')
  }

  const closePanel = () => {
    setActivePanel(null)
    // Delay clearing the ID so exit animations have data
    setTimeout(() => setActiveId(null), 300)
  }

  return (
    <PanelContext.Provider value={{ openApplicationReview, openInterviewPrep, openOpportunityDetails, closePanel }}>
      {children}

      <ApplicationReviewPanel 
        isOpen={activePanel === 'APPLICATION_REVIEW'} 
        onClose={closePanel} 
        id={activePanel === 'APPLICATION_REVIEW' ? activeId : null} 
      />
      <InterviewPrepPanel 
        isOpen={activePanel === 'INTERVIEW_PREP'} 
        onClose={closePanel} 
        id={activePanel === 'INTERVIEW_PREP' ? activeId : null} 
      />
      <OpportunityDetailsPanel 
        isOpen={activePanel === 'OPPORTUNITY_DETAILS'} 
        onClose={closePanel} 
        id={activePanel === 'OPPORTUNITY_DETAILS' ? activeId : null} 
      />
    </PanelContext.Provider>
  )
}

export function usePanels() {
  const context = useContext(PanelContext)
  if (context === undefined) {
    throw new Error("usePanels must be used within a PanelProvider")
  }
  return context
}
