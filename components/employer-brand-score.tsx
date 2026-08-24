"use client"

import React from "react"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent } from "@/components/ui/card"
import { CheckCircle2, Circle, AlertCircle, Sparkles } from "lucide-react"

interface EmployerBrandScoreProps {
  company: any
}

export function EmployerBrandScore({ company }: EmployerBrandScoreProps) {
  if (!company) return null

  const checks = [
    { label: "Company Logo", complete: !!company.logo },
    { label: "Banner Image", complete: !!company.banner },
    { label: "Company Description", complete: !!company.description && company.description.length > 50 },
    { label: "Culture & Values", complete: !!company.culture },
    { label: "Benefits & Perks", complete: !!company.benefits },
    { label: "Tech Stack", complete: !!company.tech_stack && company.tech_stack.length > 0 },
    { label: "Website", complete: !!company.website },
    { label: "Social Links", complete: !!company.metadata?.social_links || (!!company.linkedin || !!company.twitter) },
  ]

  const completedChecks = checks.filter(c => c.complete).length
  const score = Math.round((completedChecks / checks.length) * 100)

  let message = "Complete your profile to attract top talent."
  let messageColor = "text-muted-foreground"
  
  if (score === 100) {
    message = "Outstanding! Your employer brand is highly optimized."
    messageColor = "text-emerald-600"
  } else if (score >= 70) {
    message = "Looking good! Add a few more details to stand out."
    messageColor = "text-amber-600"
  }

  return (
    <Card className="border-border/60 bg-gradient-to-br from-secondary/40 to-background overflow-hidden relative shadow-sm">
      <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
        <Sparkles className="w-32 h-32" />
      </div>
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
          
          <div className="flex flex-col items-center justify-center space-y-2 flex-shrink-0">
            <div className="relative flex items-center justify-center">
              <svg className="w-32 h-32 transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="58"
                  className="stroke-muted/20"
                  strokeWidth="12"
                  fill="transparent"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="58"
                  className={`${score >= 80 ? 'stroke-emerald-500' : score >= 50 ? 'stroke-amber-500' : 'stroke-destructive'}`}
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={364.4}
                  strokeDashoffset={364.4 - (364.4 * score) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-3xl font-black">{score}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Score</span>
              </div>
            </div>
          </div>

          <div className="flex-1 w-full space-y-4 pt-2">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                Employer Brand Health
              </h3>
              <p className={`text-sm font-medium ${messageColor}`}>{message}</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4">
              {checks.map((check, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  {check.complete ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-muted-foreground/40 flex-shrink-0" />
                  )}
                  <span className={check.complete ? "text-foreground font-medium" : "text-muted-foreground"}>
                    {check.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </CardContent>
    </Card>
  )
}
