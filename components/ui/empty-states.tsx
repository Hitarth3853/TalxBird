import React from "react"
import { Building2, SearchX, Inbox, AlertTriangle, FileText, PlusCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
}

export function EmptyState({ icon = <Inbox className="w-8 h-8" />, title, description, action }: EmptyStateProps) {
  return (
    <div className="w-full text-center py-16 px-6 border border-dashed border-border rounded-2xl bg-card/40 flex flex-col items-center justify-center">
      <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-muted-foreground mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-6">
        {description}
      </p>
      {action}
    </div>
  )
}

export function SearchEmptyState({ 
  title = "No results found", 
  description = "We couldn't find anything matching your search. Try adjusting your filters.",
  onClear 
}: { 
  title?: string
  description?: string
  onClear?: () => void 
}) {
  return (
    <EmptyState
      icon={<SearchX className="w-8 h-8" />}
      title={title}
      description={description}
      action={
        onClear ? (
          <Button onClick={onClear} variant="default">
            Clear Filters
          </Button>
        ) : undefined
      }
    />
  )
}

export function DataEmptyState({ 
  title = "No data available", 
  description = "There is currently no data to display here." 
}: { 
  title?: string
  description?: string 
}) {
  return (
    <EmptyState
      icon={<FileText className="w-8 h-8" />}
      title={title}
      description={description}
    />
  )
}

export function ActionEmptyState({ 
  title, 
  description, 
  actionLabel, 
  onAction 
}: { 
  title: string
  description: string
  actionLabel: string
  onAction: () => void 
}) {
  return (
    <EmptyState
      icon={<PlusCircle className="w-8 h-8" />}
      title={title}
      description={description}
      action={
        <Button onClick={onAction}>
          {actionLabel}
        </Button>
      }
    />
  )
}
