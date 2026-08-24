"use client"

import { ArrowRight } from "lucide-react"
import type { Company } from "@/lib/mock/companies"
import { CompanyCard } from "@/components/company/CompanyCard"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"

interface CompanyCollectionProps {
  title: string
  description?: string
  companies: Company[]
  onViewAll?: () => void
}

export function CompanyCollection({ title, description, companies, onViewAll }: CompanyCollectionProps) {
  if (!companies || companies.length === 0) return null

  return (
    <div className="mb-12">
      <div className="flex items-end justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">{title}</h2>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        {onViewAll && (
          <button 
            onClick={onViewAll}
            className="hidden sm:flex items-center gap-1 text-sm font-bold text-[var(--company-primary)] hover:text-[var(--company-primary)]/80 transition-colors"
          >
            View All <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      <ScrollArea className="w-full whitespace-nowrap pb-6 -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max space-x-4 sm:space-x-6 items-stretch">
          {companies.map((company) => (
            <div key={company.id} className="w-[300px] sm:w-[350px] shrink-0 whitespace-normal">
              <CompanyCard company={company} />
            </div>
          ))}
        </div>
        <ScrollBar orientation="horizontal" className="hidden sm:flex" />
      </ScrollArea>
    </div>
  )
}

interface CompanyCollectionsProps {
  companies: Company[]
  onViewCollection?: (collectionId: string) => void
}

export function CompanyCollections({ companies, onViewCollection }: CompanyCollectionsProps) {
  // Mock collections logic
  const trending = companies.slice(5, 12)
  const aiFirst = companies.filter(c => c.techStack.includes("Python") || c.tagline.includes("AI")).slice(0, 6)
  const unicorns = companies.filter(c => c.fundingStage === "Series C" || c.fundingStage === "Late Stage" || c.type === "Enterprise").slice(0, 6)

  return (
    <div className="space-y-4">
      <CompanyCollection 
        title="Trending This Week" 
        description="Companies with the highest recruiter activity and profile views."
        companies={trending}
        onViewAll={() => onViewCollection?.("trending")}
      />
      <CompanyCollection 
        title="AI-First Pioneers" 
        description="Organizations building the future of artificial intelligence."
        companies={aiFirst}
        onViewAll={() => onViewCollection?.("ai")}
      />
      <CompanyCollection 
        title="Unicorns & Late Stage" 
        description="High-growth companies with proven business models."
        companies={unicorns}
        onViewAll={() => onViewCollection?.("unicorns")}
      />
    </div>
  )
}
