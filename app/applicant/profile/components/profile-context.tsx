"use client"

import React, { createContext, useContext, useState, ReactNode } from "react"

export type ProfileData = {
  name: string
  headline: string
  organization: string
  location: string
  yearsExperience: string
  status: string
  availability: string
  avatar: string
  isVerified: boolean
  summary: string
  aiSummary: string
  analytics: {
    profileViews: number
    searchAppearances: number
    matchScore: number
    interviewRequests: number
    applications: number
    completion: number
  }
  experience: Array<{
    id: string
    role: string
    company: string
    duration: string
    description: string
  }>
  education: Array<{
    id: string
    degree: string
    institution: string
    year: string
  }>
  skills: string[]
  featuredWork: Array<{
    id: string
    title: string
    type: string
    link: string
  }>
  certifications: string[]
}

const DEFAULT_MOCK_PROFILE: ProfileData = {
  name: "Alex Sterling",
  headline: "Senior Product Strategist & Innovation Lead",
  organization: "Global Tech Solutions",
  location: "San Francisco, CA (Open to Remote)",
  yearsExperience: "8+ Years",
  status: "Open to Work",
  availability: "Available in 2 Weeks",
  avatar: "https://i.pravatar.cc/150?u=a042581f4e29026024d",
  isVerified: true,
  summary: "Results-driven strategist with over 8 years of experience leading cross-functional teams to deliver scalable product innovations. Proven track record of improving operational efficiency by 40% and launching market-leading solutions across multiple domains. Passionate about bridging the gap between business objectives and user-centric design.",
  aiSummary: "Alex is a highly versatile professional demonstrating strong leadership in strategic planning and cross-functional execution. Key strengths include rapid problem-solving, stakeholder management, and scalable system design. Career trajectory suggests high potential for Director-level roles in product or operations.",
  analytics: { profileViews: 142, searchAppearances: 350, matchScore: 92, interviewRequests: 3, applications: 12, completion: 95 },
  experience: [
    { id: "1", role: "Senior Product Strategist", company: "Global Tech Solutions", duration: "Jan 2021 - Present", description: "Led the redesign of the core enterprise platform, resulting in a 40% increase in user retention. Mentored a team of 5 associate strategists." },
    { id: "2", role: "Operations Manager", company: "Innovate Inc.", duration: "Mar 2017 - Dec 2020", description: "Streamlined supply chain logistics and reduced quarterly overhead by 15% through data-driven workflow optimizations." }
  ],
  education: [
    { id: "1", degree: "Master of Business Administration (MBA)", institution: "Stanford University", year: "2016" },
    { id: "2", degree: "B.S. in Information Systems", institution: "University of Washington", year: "2014" }
  ],
  skills: ["Strategic Planning", "Cross-Functional Leadership", "Data Analysis", "Agile Methodologies", "Stakeholder Management", "UX/UI Principles", "Market Research", "Risk Management"],
  featuredWork: [
    { id: "1", title: "Enterprise Redesign Project", type: "Case Study", link: "#" },
    { id: "2", title: "Q3 Market Analysis Report", type: "Publication", link: "#" }
  ],
  certifications: [
    "Certified Scrum Professional (CSP)",
    "Google Data Analytics Professional Certificate"
  ]
}

interface ProfileContextType {
  isEditing: boolean
  isOwner: boolean
  profile: ProfileData
  draftProfile: ProfileData
  setIsEditing: (val: boolean) => void
  updateDraft: (updates: Partial<ProfileData>) => void
  saveChanges: () => void
  cancelChanges: () => void
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined)

export function ProfileProvider({ children, isOwner = true }: { children: ReactNode, isOwner?: boolean }) {
  const [isEditing, setIsEditing] = useState(false)
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_MOCK_PROFILE)
  const [draftProfile, setDraftProfile] = useState<ProfileData>(DEFAULT_MOCK_PROFILE)

  const handleEditToggle = (val: boolean) => {
    if (val) {
      setDraftProfile(JSON.parse(JSON.stringify(profile))) // Deep clone for editing
    }
    setIsEditing(val)
  }

  const updateDraft = (updates: Partial<ProfileData>) => {
    setDraftProfile(prev => ({ ...prev, ...updates }))
  }

  const saveChanges = () => {
    setProfile(draftProfile)
    setIsEditing(false)
  }

  const cancelChanges = () => {
    setDraftProfile(profile)
    setIsEditing(false)
  }

  return (
    <ProfileContext.Provider 
      value={{ 
        isEditing, 
        isOwner, 
        profile, 
        draftProfile, 
        setIsEditing: handleEditToggle, 
        updateDraft, 
        saveChanges, 
        cancelChanges 
      }}
    >
      {children}
    </ProfileContext.Provider>
  )
}

export function useProfileEditor() {
  const context = useContext(ProfileContext)
  if (!context) throw new Error("useProfileEditor must be used within ProfileProvider")
  return context
}
