"use client"

import { useEffect, useState } from "react"
import { Sparkles, Calendar as CalendarIcon } from "lucide-react"
import type { User } from "@/lib/user-context"

interface ApplicationsHeaderProps {
  user: User | null
}

export function ApplicationsHeader({ user }: ApplicationsHeaderProps) {
  const [currentDate, setCurrentDate] = useState("")

  useEffect(() => {
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }
    setCurrentDate(new Date().toLocaleDateString('en-US', options))
  }, [])

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
      <div>
        <div className="flex items-center gap-2 text-primary mb-2">
          <Sparkles className="w-4 h-4" />
          <span className="text-sm font-semibold tracking-wider uppercase">CareerAgent Workspace</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight mb-2">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name.split(' ')[0] || 'Applicant'}
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Track your applications, monitor profile views, and receive AI-driven recommendations to accelerate your job search.
        </p>
      </div>
      
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500 bg-secondary/50 px-4 py-2 rounded-full border border-border">
        <CalendarIcon className="w-4 h-4" />
        {currentDate}
      </div>
    </div>
  )
}
