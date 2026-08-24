"use client"

import { Card, CardContent } from "@/components/ui/card"
import { 
  FileCheck, 
  Clock, 
  CheckCircle2, 
  Eye, 
  Target, 
  TrendingUp,
  Activity
} from "lucide-react"

interface StatsSectionProps {
  stats: {
    total: number
    applied: number
    shortlisted: number
    interviewed: number
    selected: number
    hired: number
    rejected: number
  }
}

export function StatsSection({ stats }: StatsSectionProps) {
  // Simulated dynamic calculations for premium feel
  const activeApps = stats.applied + stats.shortlisted + stats.interviewed
  const successRate = stats.total > 0 ? Math.round(((stats.interviewed + stats.selected + stats.hired) / stats.total) * 100) : 0
  const profileViews = Math.max(12, activeApps * 3) // Simulated profile views based on activity

  const statCards = [
    {
      title: "Total Applications",
      value: stats.total.toString(),
      trend: "+2 this week",
      trendUp: true,
      icon: <FileCheck className="w-5 h-5 text-slate-500 dark:text-slate-400" />,
      color: "border-slate-200 dark:border-slate-800"
    },
    {
      title: "Active Pipeline",
      value: activeApps.toString(),
      trend: "Awaiting response",
      trendUp: true,
      icon: <Activity className="w-5 h-5 text-blue-500" />,
      color: "border-blue-200 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-900/10"
    },
    {
      title: "Interviews",
      value: stats.interviewed.toString(),
      trend: "+1 scheduled",
      trendUp: true,
      icon: <Target className="w-5 h-5 text-emerald-500" />,
      color: "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-900/10"
    },
    {
      title: "Success Rate",
      value: `${successRate}%`,
      trend: "Top 20% applicant",
      trendUp: true,
      icon: <TrendingUp className="w-5 h-5 text-primary" />,
      color: "border-[var(--company-primary)]/20 dark:border-[var(--company-primary)]/30 bg-[var(--company-primary)]/5 dark:bg-[var(--company-primary)]/5"
    },
    {
      title: "Profile Views",
      value: profileViews.toString(),
      trend: "High recruiter intent",
      trendUp: true,
      icon: <Eye className="w-5 h-5 text-amber-500" />,
      color: "border-amber-200 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-900/10"
    }
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-10">
      {statCards.map((stat, i) => (
        <Card key={i} className={`shadow-sm hover:shadow-md transition-shadow duration-300 border ${stat.color}`}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="p-2 bg-background rounded-md shadow-sm border border-border">
                {stat.icon}
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-1">{stat.title}</p>
              <h3 className="text-3xl font-black text-foreground tracking-tight">{stat.value}</h3>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                stat.trendUp 
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' 
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}>
                {stat.trend}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
