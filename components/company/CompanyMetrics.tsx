import { Star, MessageSquareReply, MapPin, Users } from "lucide-react"

interface CompanyMetricsProps {
  rating: number
  responseRate: number
  openJobsCount: number
}

export function CompanyMetrics({ rating, responseRate, openJobsCount }: CompanyMetricsProps) {
  return (
    <div className="flex items-center gap-4 text-[11px] font-extrabold mt-2 mb-3">
      <div className="flex items-center gap-1.5 text-orange-500">
        <Star className="w-3.5 h-3.5 fill-orange-500" />
        <span>{rating.toFixed(1)}</span>
      </div>
      <div className="flex items-center gap-1.5 text-blue-500" title="Recruiter Response Rate">
        <MessageSquareReply className="w-3.5 h-3.5" />
        <span>{responseRate}% reply</span>
      </div>
      {openJobsCount > 0 && (
        <div className="flex items-center gap-1.5 text-emerald-500">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>{openJobsCount} jobs</span>
        </div>
      )}
    </div>
  )
}

interface CompanyLocationProps {
  location: string
  size: string
}

export function CompanyLocation({ location, size }: CompanyLocationProps) {
  return (
    <div className="flex items-center justify-between text-xs text-muted-foreground font-medium pt-3 mt-3">
      <span className="flex items-center gap-1.5 truncate pr-2">
        <MapPin className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{location}</span>
      </span>
      <span className="flex items-center gap-1.5 shrink-0">
        <Users className="w-3.5 h-3.5" />
        {size}
      </span>
    </div>
  )
}
