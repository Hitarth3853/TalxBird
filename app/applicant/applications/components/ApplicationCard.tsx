"use client"

import { useState } from "react"
import Link from "next/link"
import { Building2, MapPin, Briefcase, Calendar, ChevronDown, Trash2, ArrowRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { ProgressBadge } from "./ProgressBadge"
import { ActivityIndicator } from "./ActivityIndicator"

interface ApplicationCardProps {
  application: any
  job: any
  onRevoke: (id: string) => void
  isRevoking: boolean
}

export function ApplicationCard({ application, job, onRevoke, isRevoking }: ApplicationCardProps) {
  const [expanded, setExpanded] = useState(false)

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    })
  }

  // Generate simulated AI snippet based on status
  let aiSnippet = "Your profile matches 85% of requirements."
  if (application.status === 'shortlisted') aiSnippet = "Strong match! Prepare for behavioral questions."
  if (application.status === 'interviewed') aiSnippet = "Follow up with a thank-you note today."
  if (application.status === 'rejected') aiSnippet = "Missing key required skill: Kubernetes."

  return (
    <Card className={`group bg-card border transition-all duration-300 hover:shadow-md hover:border-primary/30 overflow-hidden ${expanded ? 'shadow-md border-primary/30' : 'border-border'}`}>
      <CardContent className="p-0">
        <div className="p-5 md:p-6 flex flex-col md:flex-row gap-6">
          
          {/* Column 1: Core Job Info */}
          <div className="flex-1 min-w-[280px]">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-primary/5 border border-primary/10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                <Building2 className="w-7 h-7 text-primary" />
              </div>
              <div className="flex-1">
                <Link href={`/jobs/${job.id}`} className="inline-block group/link">
                  <h3 className="text-xl font-bold text-foreground group-hover/link:text-primary transition-colors flex items-center gap-2">
                    {job.title}
                    <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover/link:opacity-100 group-hover/link:translate-x-0 transition-all text-primary" />
                  </h3>
                </Link>
                <Link href={`/company/${job.companyId || 'slug'}`} className="text-muted-foreground hover:text-foreground hover:underline font-medium mt-0.5 inline-block">
                  {job.company}
                </Link>
                
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-sm">
                  <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                    <MapPin className="w-4 h-4" />
                    {job.location}
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                    <Briefcase className="w-4 h-4" />
                    {job.type}
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                    <Calendar className="w-4 h-4" />
                    Applied {formatDate(application.appliedAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Status & Progress */}
          <div className="flex flex-col items-start md:items-end justify-center gap-3 min-w-[200px] border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6">
            <ProgressBadge status={application.status.toLowerCase()} />
            <ActivityIndicator status={application.status.toLowerCase()} />
          </div>

          {/* Column 3: Actions */}
          <div className="flex flex-row md:flex-col items-center justify-end gap-2 border-t md:border-t-0 border-border pt-4 md:pt-0">
            <Button 
              variant="secondary" 
              onClick={() => setExpanded(!expanded)}
              className="w-full md:w-auto font-semibold gap-2 shadow-sm"
            >
              {expanded ? 'Less Details' : 'More Details'}
              <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-slate-400 hover:bg-destructive/10 hover:text-destructive shrink-0" title="Revoke Application">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Revoke Application</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to revoke this application? This action cannot be undone and your application will be completely removed from consideration.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => onRevoke(application.id)}
                    className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                    disabled={isRevoking}
                  >
                    {isRevoking ? "Revoking..." : "Yes, Revoke Application"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
          
        </div>

        {/* Expandable Details Panel */}
        <div className={`grid transition-all duration-300 ease-in-out ${expanded ? 'grid-rows-[1fr] opacity-100 border-t border-border bg-slate-50/50 dark:bg-slate-900/20' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div>
                <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  CareerAgent Insight
                </h4>
                <div className="p-4 bg-background border border-border rounded-xl shadow-sm">
                  <p className="text-sm text-muted-foreground">{aiSnippet}</p>
                </div>
              </div>

              {application.coverLetter && (
                <div>
                  <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-slate-400" />
                    Cover Letter Submitted
                  </h4>
                  <div className="p-4 bg-background border border-border rounded-xl shadow-sm">
                    <p className="text-sm text-muted-foreground line-clamp-3 italic">
                      "{application.coverLetter}"
                    </p>
                  </div>
                </div>
              )}
              
            </div>
          </div>
        </div>

      </CardContent>
    </Card>
  )
}
