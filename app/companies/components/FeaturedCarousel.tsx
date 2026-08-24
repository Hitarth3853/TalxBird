"use client"

import { useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, Award } from "lucide-react"
import type { Company } from "@/lib/mock/companies"
import { CompanyCard } from "@/components/company/CompanyCard"

interface FeaturedCarouselProps {
  companies: Company[]
}

export function FeaturedCarousel({ companies }: FeaturedCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isHovered, setIsHovered] = useState(false)

  // Use only Enterprise/Highly recommended companies for featured
  const featuredCompanies = companies.filter(c => c.verificationStatus === "ENTERPRISE" || c.aiVerdict.overallRecommendation === "Highly Recommended").slice(0, 5)

  useEffect(() => {
    if (featuredCompanies.length <= 1 || isHovered) return

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featuredCompanies.length)
    }, 5000)

    return () => clearInterval(interval)
  }, [featuredCompanies.length, isHovered])

  const handleNext = () => setCurrentIndex((prev) => (prev + 1) % featuredCompanies.length)
  const handlePrev = () => setCurrentIndex((prev) => (prev - 1 + featuredCompanies.length) % featuredCompanies.length)

  if (featuredCompanies.length === 0) return null

  const currentCompany = featuredCompanies[currentIndex]

  return (
    <div className="mb-12">
      <div className="flex items-center gap-2 mb-4">
        <Award className="w-5 h-5 text-[var(--company-primary)]" />
        <h2 className="text-xl font-bold text-foreground">Editor's Choice</h2>
      </div>

      <div 
        className="relative group w-full"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="overflow-hidden rounded-2xl relative bg-card border border-border shadow-md">
          {/* Background blurred logo effect */}
          <div 
            className="absolute inset-0 opacity-[0.03] dark:opacity-10 pointer-events-none bg-center bg-cover bg-no-repeat transition-all duration-1000 scale-110"
            style={{ backgroundImage: `url(${currentCompany.logo})`, filter: 'blur(40px)' }}
          />

          <div className="relative flex transition-opacity duration-500 w-full h-full">
            {/* Split layout: 1/3 text info, 2/3 the actual card preview */}
            <div className="w-full md:w-1/3 p-8 flex flex-col justify-center z-10 bg-gradient-to-r from-background to-background/80">
              <span className="inline-block px-3 py-1 bg-[var(--company-primary)] text-white text-[10px] font-bold rounded-full w-fit mb-4">
                FEATURED
              </span>
              <h3 className="text-3xl font-extrabold text-foreground mb-2 leading-tight">
                {currentCompany.name}
              </h3>
              <p className="text-sm text-muted-foreground mb-6 line-clamp-3">
                {currentCompany.tagline}
              </p>
              
              <div className="flex flex-wrap gap-2 mb-8">
                <span className="text-xs font-bold bg-secondary px-2 py-1 rounded text-secondary-foreground">{currentCompany.type}</span>
                <span className="text-xs font-bold bg-emerald-500/10 text-emerald-600 px-2 py-1 rounded flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {currentCompany.hiringStatus}
                </span>
              </div>
              
              <div className="flex items-center gap-2 mt-auto">
                {featuredCompanies.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-1.5 rounded-full transition-all ${idx === currentIndex ? 'w-6 bg-[var(--company-primary)]' : 'w-1.5 bg-border hover:bg-muted-foreground'}`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            <div className="hidden md:flex w-2/3 items-center justify-center p-8 z-10">
               <div className="w-full max-w-md transform transition-all duration-500 hover:scale-105">
                 <CompanyCard company={currentCompany} />
               </div>
            </div>
          </div>
        </div>

        <button 
          onClick={handlePrev}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 backdrop-blur border border-border flex items-center justify-center text-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:bg-secondary z-20 shadow-md"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button 
          onClick={handleNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/80 backdrop-blur border border-border flex items-center justify-center text-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:bg-secondary z-20 shadow-md"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
