"use client"

import { ExternalLink, ChevronRight, Bookmark, BookmarkCheck, LayoutDashboard, Eye, Briefcase, UserPlus } from "lucide-react"
import Link from "next/link"
import { useSavedCompanies } from "@/lib/saved-companies-context"

interface CompanyActionsProps {
  id: string
  name: string
  website?: string
}

export function CompanyActions({ id, name, website }: CompanyActionsProps) {
  const profileUrl = `/company/${id}`
  const { isCompanySaved, toggleWatchCompany } = useSavedCompanies()
  
  const saved = isCompanySaved(id)

  return (
    <div 
      className="pt-4 mt-auto flex items-center justify-between gap-1 w-full border-t border-slate-100 dark:border-slate-800/60"
      onClick={(e) => e.stopPropagation()}
    >
      <Link href={profileUrl} className="flex-[1.2]">
        <button className="w-full px-1 py-2 bg-white dark:bg-card text-slate-700 dark:text-slate-300 text-[11px] font-bold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-1 shadow-sm whitespace-nowrap">
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Profile</span>
        </button>
      </Link>
      
      <Link href={`${profileUrl}?tab=jobs`} className="flex-1">
        <button className="w-full px-1 py-2 bg-white dark:bg-card text-slate-700 dark:text-slate-300 text-[11px] font-bold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-1 shadow-sm whitespace-nowrap">
          <Briefcase className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Jobs</span>
        </button>
      </Link>
      
      <button 
        onClick={(e) => {
          e.preventDefault();
          toggleWatchCompany(id);
        }}
        className={`flex-1 px-1 py-2 text-[11px] font-bold rounded-lg transition-colors border flex items-center justify-center gap-1 shadow-sm whitespace-nowrap ${
          saved 
            ? "bg-slate-100 dark:bg-slate-800 text-[var(--company-primary)] border-[var(--company-primary)]/30 hover:bg-slate-200 dark:hover:bg-slate-700" 
            : "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"
        }`} 
        title={saved ? "Unfollow Company" : "Follow Company"}
      >
        {saved ? <BookmarkCheck className="w-3.5 h-3.5 shrink-0" /> : <UserPlus className="w-3.5 h-3.5 shrink-0" />}
        <span className="truncate">{saved ? "Following" : "Follow"}</span>
      </button>
    </div>
  )
}
