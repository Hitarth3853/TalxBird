"use client"

import { Clock, CheckCircle2, Eye, XCircle } from "lucide-react"

interface ProgressBadgeProps {
  status: string
}

export function ProgressBadge({ status }: ProgressBadgeProps) {
  let icon = <Clock className="w-4 h-4 text-warning" />
  let label = "Applied"
  let classes = "bg-warning/10 text-warning border-warning/20"

  switch (status) {
    case "applied":
      icon = <Clock className="w-4 h-4 text-warning" />
      label = "Applied"
      classes = "bg-warning/10 text-warning border-warning/20"
      break
    case "shortlisted":
      icon = <CheckCircle2 className="w-4 h-4 text-success" />
      label = "Shortlisted"
      classes = "bg-success/10 text-success border-success/20"
      break
    case "interviewed":
      icon = <Eye className="w-4 h-4 text-primary" />
      label = "Interviewing"
      classes = "bg-primary/10 text-primary border-primary/20"
      break
    case "selected":
      icon = <CheckCircle2 className="w-4 h-4 text-sky-600" />
      label = "Selected"
      classes = "bg-sky-600/10 text-sky-600 border-sky-600/20"
      break
    case "hired":
      icon = <CheckCircle2 className="w-4 h-4 text-success" />
      label = "Hired"
      classes = "bg-success/10 text-success border-success/20"
      break
    case "rejected":
      icon = <XCircle className="w-4 h-4 text-destructive" />
      label = "Not Selected"
      classes = "bg-destructive/10 text-destructive border-destructive/20"
      break
  }

  return (
    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border shadow-sm text-sm font-semibold capitalize ${classes}`}>
      {icon}
      {label}
    </div>
  )
}
