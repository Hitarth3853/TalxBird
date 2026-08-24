import React from "react"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function Spinner({ className, size = "default" }: { className?: string, size?: "sm" | "default" | "lg" | "xl" }) {
  const sizeClasses = {
    sm: "w-4 h-4",
    default: "w-6 h-6",
    lg: "w-8 h-8",
    xl: "w-12 h-12"
  }
  return <Loader2 className={cn("animate-spin text-primary", sizeClasses[size], className)} />
}

export function PageLoader({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
      <Spinner size="xl" />
      {text && <p className="text-muted-foreground text-sm font-medium">{text}</p>}
    </div>
  )
}

export function SectionLoader({ text, className }: { text?: string, className?: string }) {
  return (
    <div className={cn("w-full py-12 flex flex-col items-center justify-center gap-3", className)}>
      <Spinner size="lg" />
      {text && <p className="text-muted-foreground text-sm">{text}</p>}
    </div>
  )
}
