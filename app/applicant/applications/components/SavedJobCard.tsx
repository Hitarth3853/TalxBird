"use client"

import Link from "next/link"
import { Building2, MapPin, Briefcase, Calendar, XCircle, Heart, ArrowRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useSavedJobs, SavedJobEvent } from "@/lib/saved-jobs-context"
import { useEffect, useState } from "react"

interface SavedJobCardProps {
  savedJob: any
  onUnsave: (id: string) => void
}

export function SavedJobCard({ savedJob, onUnsave }: SavedJobCardProps) {
  const { getEvents } = useSavedJobs()
  const [events, setEvents] = useState<SavedJobEvent[]>([])
  
  const job = savedJob.current_job || savedJob.baseline_snapshot
  const isExpired = job.deadline ? new Date(job.deadline) < new Date() : false
  
  useEffect(() => {
    let mounted = true
    getEvents(savedJob.id).then(data => {
      if (mounted) setEvents(data.slice(0, 3)) // Show top 3 recent events
    })
    return () => { mounted = false }
  }, [savedJob.id])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    })
  }

  return (
    <Card className={`group bg-card border-border hover:border-primary/30 transition-all duration-300 hover:shadow-md ${isExpired ? 'opacity-75 grayscale-[0.2]' : ''}`}>
      <CardContent className="p-0">
        <div className="p-5 md:p-6 flex flex-col md:flex-row gap-6">
          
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
                  
                  {isExpired ? (
                    <span className="flex items-center gap-1.5 text-destructive font-bold bg-destructive/10 px-2 py-0.5 rounded">
                      <XCircle className="w-4 h-4" />
                      Expired
                    </span>
                  ) : job.deadline ? (
                    <span className="flex items-center gap-1.5 text-slate-500 font-medium bg-secondary px-2 py-0.5 rounded">
                      <Calendar className="w-4 h-4" />
                      Deadline: {formatDate(job.deadline)}
                    </span>
                  ) : null}
                  <span className="flex items-center gap-1.5 text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                    Status: {savedJob.status}
                  </span>
                </div>
                
                {events.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-border/50">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Recent Changes</p>
                    <ul className="space-y-1.5">
                      {events.map(ev => (
                        <li key={ev.id} className="text-sm text-slate-600 flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                          <span>{ev.ai_explanation || ev.event_type}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center justify-end gap-3 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6 min-w-[200px]">
            {!isExpired && (
              <Link href={`/jobs/${job.id}`} className="w-full">
                <Button className="w-full font-bold shadow-sm">
                  Apply Now
                </Button>
              </Link>
            )}
            <Button 
              variant="outline" 
              onClick={() => onUnsave(job.id)} 
              className="w-full font-semibold gap-2 text-slate-500 hover:text-destructive hover:border-destructive hover:bg-destructive/10 transition-colors"
            >
              <Heart className="w-4 h-4 fill-current" />
              Unsave Job
            </Button>
          </div>
          
        </div>
      </CardContent>
    </Card>
  )
}
