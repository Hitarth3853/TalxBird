"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import type { Company } from "@/lib/mock/companies"
import { CompanyHeader, CompanyTitle } from "./CompanyHeader"
import { CompanyMetrics, CompanyLocation } from "./CompanyMetrics"
import { CompanyTechStack } from "./CompanyTechStack"
import { CompanyAIInsight } from "./CompanyAIInsight"
import { CompanyActions } from "./CompanyActions"
import { Maximize2 } from "lucide-react"

interface CompanyCardProps {
  company: Company
}

export function CompanyCard({ company }: CompanyCardProps) {
  const [isHidden, setIsHidden] = useState(false)
  const router = useRouter()

  if (isHidden) {
    return (
      <Card className="bg-card border-border shadow-sm flex items-center justify-between p-4 h-full rounded-2xl min-h-[100px]">
        <div className="flex items-center gap-3">
          {company.logo ? (
            <img src={company.logo} alt={company.name} className="w-10 h-10 rounded-lg object-cover shadow-sm" />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center font-bold text-primary select-none">
              {company.name.charAt(0).toUpperCase()}
            </div>
          )}
          <h3 className="font-serif font-black text-lg text-foreground line-clamp-1">{company.name}</h3>
        </div>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setIsHidden(false);
          }}
          className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Expand
        </button>
      </Card>
    )
  }

  const profileUrl = `/company/${company.id}`

  return (
    <Card 
      onClick={() => router.push(profileUrl)}
      className="group relative bg-card border-border hover:border-[var(--company-primary)]/40 hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full rounded-2xl hover:scale-[1.02] cursor-pointer"
    >
      <CardContent className="p-6 flex flex-col flex-1 h-full z-10 bg-card">
        
        <CompanyHeader 
          logo={company.logo} 
          name={company.name} 
          verificationStatus={company.verificationStatus} 
          onHide={() => setIsHidden(true)}
        />
        
        <CompanyTitle name={company.name} type={company.type} />
        
        <CompanyMetrics 
          rating={company.rating} 
          responseRate={company.responseRate} 
          openJobsCount={company.openJobsCount} 
        />
        
        {/* Bio description */}
        <p className="text-[13px] text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed mt-1">
          {company.about}
        </p>

        <CompanyTechStack technologies={company.techStack} />

        <div className="mt-auto">
          <CompanyAIInsight verdict={company.aiVerdict} />
          
          <CompanyLocation 
            location={company.headquarters} 
            size={company.size} 
          />
        </div>

        <CompanyActions id={company.id} name={company.name} />
      </CardContent>
    </Card>
  )
}
