"use client"

import Link from "next/link"
import { FileCheck, SearchX, HeartCrack } from "lucide-react"
import { Button } from "@/components/ui/button"

interface EmptyStateProps {
  type: "no_applications" | "no_results" | "no_saved"
  onClearFilters?: () => void
}

export function EmptyState({ type, onClearFilters }: EmptyStateProps) {
  
  if (type === "no_results") {
    return (
      <div className="text-center py-24 bg-card border border-border rounded-2xl shadow-sm">
        <SearchX className="w-16 h-16 text-muted-foreground mx-auto mb-5 opacity-50" />
        <h3 className="text-2xl font-bold text-foreground mb-2">No Matches Found</h3>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">
          We couldn't find any applications matching your current search or status filters.
        </p>
        <Button onClick={onClearFilters} variant="secondary" className="font-semibold px-6">
          Clear All Filters
        </Button>
      </div>
    )
  }

  if (type === "no_saved") {
    return (
      <div className="text-center py-24 bg-card border border-border rounded-2xl shadow-sm">
        <HeartCrack className="w-16 h-16 text-muted-foreground mx-auto mb-5 opacity-50" />
        <h3 className="text-2xl font-bold text-foreground mb-2">No Saved Jobs</h3>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">
          You haven't saved any jobs yet. Keep track of opportunities you're interested in by saving them while browsing.
        </p>
        <Link href="/applicant/jobs">
          <Button className="font-semibold px-6">Browse Jobs</Button>
        </Link>
      </div>
    )
  }

  // Default: no_applications
  return (
    <div className="text-center py-24 bg-card border border-border rounded-2xl shadow-sm">
      <FileCheck className="w-16 h-16 text-primary mx-auto mb-5 opacity-80" />
      <h3 className="text-2xl font-bold text-foreground mb-2">Start Your Journey</h3>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto leading-relaxed">
        You haven't applied to any jobs yet. Browse thousands of open roles and let CareerAgent help you land your dream job.
      </p>
      <Link href="/applicant/jobs">
        <Button className="font-semibold px-6 shadow-sm">Explore Opportunities</Button>
      </Link>
    </div>
  )
}
