"use client"

import { Clock, Eye, MessageSquare } from "lucide-react"

interface ActivityIndicatorProps {
  status: string
}

export function ActivityIndicator({ status }: ActivityIndicatorProps) {
  // Simulate recruiter activity based on status
  let text = "Application submitted"
  let time = "Just now"
  let icon = <Clock className="w-3.5 h-3.5 text-slate-500" />
  let pulse = false

  if (status === "shortlisted") {
    text = "Profile reviewed 3 times"
    time = "2 hours ago"
    icon = <Eye className="w-3.5 h-3.5 text-amber-500" />
    pulse = true
  } else if (status === "interviewed") {
    text = "Recruiter sent a message"
    time = "1 day ago"
    icon = <MessageSquare className="w-3.5 h-3.5 text-primary" />
    pulse = true
  } else if (status === "selected" || status === "hired") {
    text = "Offer extended"
    time = "Recently"
    icon = <Clock className="w-3.5 h-3.5 text-success" />
  } else if (status === "rejected") {
    text = "Application closed"
    time = ""
    icon = <Clock className="w-3.5 h-3.5 text-muted-foreground" />
  }

  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-2.5 py-1 rounded-md border border-border w-fit">
      {pulse ? (
        <div className="relative flex items-center justify-center">
          <span className="absolute inline-flex w-2.5 h-2.5 rounded-full bg-primary/40 animate-ping" />
          {icon}
        </div>
      ) : (
        icon
      )}
      <span className="font-medium text-foreground/80">{text}</span>
      {time && <span className="opacity-60 hidden sm:inline-block">· {time}</span>}
    </div>
  )
}
