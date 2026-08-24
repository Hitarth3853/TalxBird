import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Company } from "@/lib/mock/companies"
import { Sparkles, Target, Bookmark, Eye } from "lucide-react"

interface RecommendationSidebarProps {
  companies: Company[]
}

export function RecommendationSidebar({ companies }: RecommendationSidebarProps) {
  // Use a subset for recommendations
  const bestMatch = companies[0]
  const recommended = companies.slice(1, 4)
  const dreamCompanies = companies.slice(4, 7)

  if (!bestMatch) return null

  return (
    <div className="space-y-6 sticky top-24">
      <div className="bg-gradient-to-r from-[var(--company-primary)]/10 to-transparent p-4 rounded-xl border border-[var(--company-primary)]/20 mb-4">
        <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--company-primary)]" />
          AI Recommendations
        </h3>
        <p className="text-xs text-muted-foreground mt-1">Based on your Career DNA and profile metadata.</p>
      </div>

      {/* Best Match */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5" /> Best Match
        </h4>
        <Card className="bg-card border-[var(--company-primary)]/30 shadow-md hover:border-[var(--company-primary)] transition-colors cursor-pointer group">
          <CardContent className="p-4 flex gap-3">
            <img src={bestMatch.logo} alt={bestMatch.name} className="w-10 h-10 rounded-lg border border-border object-cover" />
            <div className="flex-1 min-w-0">
              <h5 className="text-sm font-bold text-foreground truncate group-hover:text-[var(--company-primary)] transition-colors">{bestMatch.name}</h5>
              <p className="text-[10px] font-semibold text-[var(--company-primary)] bg-[var(--company-primary)]/10 inline-block px-1.5 py-0.5 rounded mt-0.5">98% Match</p>
              <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{bestMatch.aiVerdict.whyRecommended}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recommended for You */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Recommended
        </h4>
        <div className="space-y-2">
          {recommended.map(company => (
            <Card key={company.id} className="bg-card border-border hover:border-foreground/20 transition-colors cursor-pointer group shadow-sm">
              <CardContent className="p-3 flex items-center gap-3">
                <img src={company.logo} alt={company.name} className="w-8 h-8 rounded-md border border-border object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <h5 className="text-xs font-bold text-foreground truncate">{company.name}</h5>
                  <p className="text-[10px] text-muted-foreground truncate">{company.type}</p>
                </div>
                <div className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                  {company.aiVerdict.aiScore}%
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Dream Companies */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Bookmark className="w-3.5 h-3.5" /> Dream Companies
        </h4>
        <div className="space-y-2">
          {dreamCompanies.map(company => (
            <Card key={company.id} className="bg-card border-border hover:border-foreground/20 transition-colors cursor-pointer group shadow-sm">
              <CardContent className="p-3 flex items-center gap-3">
                <img src={company.logo} alt={company.name} className="w-8 h-8 rounded-md border border-border object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <h5 className="text-xs font-bold text-foreground truncate">{company.name}</h5>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      
      {/* Social Proof */}
      <div className="p-4 rounded-xl border border-border bg-secondary/50 flex items-start gap-3">
        <Eye className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
        <p className="text-xs font-medium text-muted-foreground leading-relaxed">
          <strong className="text-foreground">22 recruiters</strong> from these companies have viewed profiles with similar tech stacks to yours this week.
        </p>
      </div>

    </div>
  )
}
