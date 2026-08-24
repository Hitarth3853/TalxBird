import { Sparkles, Shield, TrendingUp, Briefcase } from "lucide-react"
import type { CompanyAIVerdict } from "@/lib/mock/companies"

interface CompanyAIInsightProps {
  verdict: CompanyAIVerdict
}

export function CompanyAIInsight({ verdict }: CompanyAIInsightProps) {
  // Determine color based on recommendation tier
  const isHighlyRecommended = verdict.overallRecommendation === "Highly Recommended"
  const gradientColor = isHighlyRecommended 
    ? "from-[var(--company-primary)]/10 to-blue-500/5" 
    : "from-blue-500/10 to-indigo-500/5"
    
  const borderColor = isHighlyRecommended 
    ? "border-[var(--company-primary)]/20" 
    : "border-blue-500/20"

  const iconColor = isHighlyRecommended ? "text-[var(--company-primary)]" : "text-blue-500"

  return (
    <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-card p-3 space-y-3">
      {/* Header Row: Scores */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
          <Sparkles className="w-4 h-4" />
          <span className="text-sm font-bold">AI Verdict</span>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-1.5 text-slate-600 dark:text-slate-400">
            <span className="text-[11px] font-bold">{verdict.aiScore}</span>
            <span className="text-[10px] font-semibold uppercase">Fit</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-900/20" title="Platform Trust Score">
            <Shield className="w-3 h-3 text-emerald-500" />
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">{verdict.trustScore}</span>
          </div>
        </div>
      </div>

      {/* Main Insight */}
      <p className="text-[13px] text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
        {verdict.whyRecommended}
      </p>

      {/* Highlights Grid */}
      <div className="flex justify-between items-center pt-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
          <span>{verdict.careerGrowthPotential} Growth</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
          <Briefcase className="w-3.5 h-3.5 text-blue-500" />
          <span>{verdict.remoteFriendliness}</span>
        </div>
      </div>
    </div>
  )
}
