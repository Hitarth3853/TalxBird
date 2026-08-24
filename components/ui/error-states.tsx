import React from "react"
import { AlertTriangle, WifiOff, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export function PageErrorState({ 
  title = "Something went wrong", 
  description = "We encountered an unexpected error. Please try again.",
  onRetry
}: { 
  title?: string
  description?: string
  onRetry?: () => void 
}) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center space-y-4">
      <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
        <AlertTriangle className="w-8 h-8 text-destructive" />
      </div>
      <div>
        <h2 className="text-xl font-bold text-foreground">{title}</h2>
        <p className="text-muted-foreground mt-1 max-w-md mx-auto">{description}</p>
      </div>
      {onRetry && (
        <Button onClick={onRetry} variant="default" className="mt-4">
          Try Again
        </Button>
      )}
    </div>
  )
}

export function CardErrorState({ 
  title = "Failed to load", 
  description = "Could not load this section.",
  onRetry
}: { 
  title?: string
  description?: string
  onRetry?: () => void 
}) {
  return (
    <Alert variant="destructive" className="bg-destructive/5 border-destructive/20">
      <XCircle className="h-4 w-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="flex items-center justify-between">
        <span>{description}</span>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="h-7 text-xs border-destructive/30 hover:bg-destructive/10">
            Retry
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
