"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search, Users, Sparkles, Zap } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface DashboardSearchProps {
  type: "applicant" | "recruiter"
}

const SUGGESTED_KEYWORDS = [
  "React developer", "Python engineer", "Product designer",
  "Data scientist", "Node.js", "Full stack", "DevOps"
]

export function DashboardSearch({ type }: DashboardSearchProps) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [isFocused, setIsFocused] = useState(false)

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return

    if (type === "applicant") {
      router.push(`/companies?search=${encodeURIComponent(trimmed)}`)
    } else {
      // Navigate immediately — results page auto-executes
      router.push(`/recruiter/global-search?q=${encodeURIComponent(trimmed)}`)
    }
  }

  const handleSuggestion = (keyword: string) => {
    setQuery(keyword)
    if (type === "recruiter") {
      router.push(`/recruiter/global-search?q=${encodeURIComponent(keyword)}`)
    }
  }

  return (
    <Card className="bg-card/30 border-border backdrop-blur-md shadow-lg overflow-hidden relative">
      <CardContent className="p-4 md:p-5">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div
              className={`flex-1 relative flex items-center rounded-xl bg-background border shadow-inner transition-all cursor-text py-1 ${
                isFocused
                  ? "border-primary/60 ring-2 ring-primary/10"
                  : "border-border"
              }`}
              onClick={() => document.getElementById("dashboard-search-input")?.focus()}
            >
              {type === "applicant" ? (
                <Search className="absolute left-4 w-5 h-5 text-muted-foreground pointer-events-none" />
              ) : (
                <Users className="absolute left-4 w-5 h-5 text-muted-foreground pointer-events-none" />
              )}
              <input
                id="dashboard-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setTimeout(() => setIsFocused(false), 150)}
                placeholder={
                  type === "applicant"
                    ? "Search companies by name or corporate domain..."
                    : "Search by name, skill, title, company, university..."
                }
                className="w-full pl-12 pr-4 py-3 bg-transparent border-0 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-0 text-sm md:text-base cursor-text caret-primary"
              />
              {type === "recruiter" && (
                <div className="hidden md:flex items-center gap-1.5 mr-3 flex-shrink-0">
                  <span className="text-[10px] font-bold text-muted-foreground/60 bg-secondary px-1.5 py-0.5 rounded border border-border/50">
                    ↵ Enter
                  </span>
                </div>
              )}
            </div>
            <Button
              type="submit"
              className="bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-6 py-6 rounded-xl flex items-center justify-center gap-2"
            >
              <Search className="w-5 h-5" />
              Search
            </Button>
          </div>

          {/* Quick keyword suggestions for recruiters */}
          {type === "recruiter" && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-500" /> Quick:
              </span>
              {SUGGESTED_KEYWORDS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => handleSuggestion(kw)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-secondary/70 text-muted-foreground hover:bg-primary/10 hover:text-primary border border-border/40 font-medium transition-colors"
                >
                  {kw}
                </button>
              ))}
              <span className="ml-auto text-[10px] text-muted-foreground/60 hidden md:flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-500" />
                AI-powered results
              </span>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  )
}
