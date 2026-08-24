"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Sparkles, ArrowRight, Zap, AlertTriangle } from "lucide-react"

interface AIInsightsSectionProps {
  stats: {
    applied: number
    shortlisted: number
    interviewed: number
  }
}

export function AIInsightsSection({ stats }: AIInsightsSectionProps) {
  // Generate simulated dynamic insights based on application counts
  let insightType = 'default'
  let title = "Your Job Search is on Track"
  let description = "You have a healthy mix of active applications. Keep applying to highly relevant roles to maintain pipeline momentum."
  let actionText = "Browse New Matches"
  let Icon = Zap
  let colorClass = "from-primary/10 to-primary/5 border-[var(--company-primary)]/20"
  let iconColor = "text-[var(--company-primary)]"

  if (stats.applied > 5 && stats.shortlisted === 0 && stats.interviewed === 0) {
    insightType = 'warning'
    title = "Resume Optimization Recommended"
    description = "You have multiple applications pending review. CareerAgent recommends updating your resume keywords to increase your shortlist rate by up to 40%."
    actionText = "Review AI Suggestions"
    Icon = AlertTriangle
    colorClass = "from-amber-500/10 to-amber-500/5 border-amber-500/20"
    iconColor = "text-amber-500"
  } else if (stats.interviewed > 0) {
    insightType = 'success'
    title = "High Interview Conversion Rate"
    description = "Your profile is performing well! You are currently interviewing. CareerAgent has prepared personalized interview prep materials based on the company profiles."
    actionText = "Access Interview Prep"
    Icon = Sparkles
    colorClass = "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20"
    iconColor = "text-emerald-500"
  } else if (stats.shortlisted > 0) {
    insightType = 'opportunity'
    title = "Pending Shortlist Actions"
    description = "You have been shortlisted! Recruiters often prioritize candidates who respond quickly. Review your pending tasks and prepare for potential screening calls."
    actionText = "View Pending Tasks"
    Icon = Sparkles
    colorClass = "from-primary/10 to-primary/5 border-[var(--company-primary)]/20"
    iconColor = "text-[var(--company-primary)]"
  }

  return (
    <Card className={`mb-10 bg-gradient-to-r ${colorClass} border shadow-sm relative overflow-hidden group`}>
      {/* Decorative gradient orb */}
      <div className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-br ${colorClass.split(' ')[0]} rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/3 transition-transform group-hover:scale-110 duration-700`} />
      
      <CardContent className="p-6 relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className={`p-3 bg-background rounded-xl shadow-sm border border-border shrink-0 mt-1`}>
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-bold text-foreground">{title}</h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-background border border-border text-muted-foreground shadow-sm">
                CareerAgent Insight
              </span>
            </div>
            <p className="text-muted-foreground text-sm max-w-2xl leading-relaxed">
              {description}
            </p>
          </div>
        </div>
        
        <button className={`shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 bg-background hover:bg-muted border border-border text-foreground font-semibold rounded-lg shadow-sm transition-all hover:shadow text-sm group/btn`}>
          {actionText}
          <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
        </button>
      </CardContent>
    </Card>
  )
}
