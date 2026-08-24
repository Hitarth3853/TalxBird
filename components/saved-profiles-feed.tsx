"use client"

import { useState } from "react"
import Link from "next/link"
import { useSavedProfiles } from "@/lib/saved-profiles-context"
import { useUser, ApplicantProfile } from "@/lib/user-context"
import { TalentEvaluationDialog } from "@/components/talent-evaluation-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Sparkles,
  MapPin,
  Briefcase,
  Star,
  BookmarkMinus,
  Mail,
  Search,
  FolderOpen,
  Brain,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  TrendingUp,
} from "lucide-react"

function fallbackAvatar(name: string, avatarUrl?: string) {
  if (avatarUrl && avatarUrl.startsWith("http")) return avatarUrl
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=10b981&color=fff`
}

export function SavedProfilesFeed() {
  const { savedProfiles, aiInsights, removeProfile, updateProfileNote, isProfileSaved, getEvaluation } = useSavedProfiles()
  const { users, jobs, currentUser } = useUser()
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCollection, setActiveCollection] = useState("All")
  const [evaluationCandidate, setEvaluationCandidate] = useState<any | null>(null)

  const collections = ["All", ...Array.from(new Set(savedProfiles.map(p => p.collection)))]

  // LOCAL-ONLY filter — never redirects, never performs global search
  const filteredProfiles = savedProfiles.filter(p => {
    const candidate = users.find(u => u.id === p.candidateId)
    if (!candidate) return false

    if (activeCollection !== "All" && p.collection !== activeCollection) return false

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const profile = candidate.profile as any
      return (
        candidate.name.toLowerCase().includes(q) ||
        (profile?.title || "").toLowerCase().includes(q) ||
        (profile?.location || "").toLowerCase().includes(q) ||
        (p.notes || "").toLowerCase().includes(q) ||
        (profile?.skills || []).some((s: string) => s.toLowerCase().includes(q))
      )
    }

    return true
  })

  const recommendationIcon = (rec: string) => {
    if (rec === "hire") return <CheckCircle2 className="w-3 h-3 text-emerald-600" />
    if (rec === "consider") return <AlertTriangle className="w-3 h-3 text-amber-500" />
    return <XCircle className="w-3 h-3 text-rose-500" />
  }

  return (
    <div className="space-y-5">
      {/* AI Insights Panel */}
      {aiInsights.length > 0 && (
        <Card className="bg-emerald-50/50 border-emerald-200 shadow-sm dark:bg-emerald-900/10 dark:border-emerald-800">
          <CardContent className="p-4">
            <h4 className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2 mb-3 text-sm">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Hiring Intelligence Engine
            </h4>
            <ul className="space-y-2">
              {aiInsights.map((insight, idx) => (
                <li key={idx} className="text-sm text-emerald-700/90 dark:text-emerald-400 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  {insight}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* CRM Header & Controls */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
        <div className="flex gap-2 overflow-x-auto pb-1 max-w-full hide-scrollbar">
          {collections.map(col => (
            <button
              key={col}
              onClick={() => setActiveCollection(col)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors flex-shrink-0 ${
                activeCollection === col
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {col === "Default" ? "Uncategorized" : col}
              <span className="ml-1.5 opacity-60 text-xs">
                {col === "All"
                  ? savedProfiles.length
                  : savedProfiles.filter(p => p.collection === col).length}
              </span>
            </button>
          ))}
        </div>

        {/* LOCAL-ONLY search — no routing, no redirects */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter saved profiles..."
            className="pl-9 h-9 bg-background text-sm"
          />
        </div>
      </div>

      {/* Search result info */}
      {searchQuery && (
        <p className="text-xs text-muted-foreground">
          Showing <strong>{filteredProfiles.length}</strong> of {savedProfiles.length} saved profiles matching "{searchQuery}"
        </p>
      )}

      {/* Candidate Grid */}
      {filteredProfiles.length === 0 ? (
        <div className="text-center py-16 px-4 border border-dashed rounded-xl bg-card">
          <FolderOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-foreground">
            {searchQuery ? "No matching saved profiles" : "No saved profiles yet"}
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            {searchQuery
              ? `No saved profiles match "${searchQuery}". Try a different search term.`
              : "Save candidates from the Global Talent Search to build your Talent CRM."}
          </p>
          {!searchQuery && (
            <Link href="/recruiter/global-search">
              <Button className="mt-4 bg-primary text-primary-foreground gap-2">
                <Search className="w-4 h-4" />
                Discover Candidates
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProfiles.map(saved => {
            const candidate = users.find(u => u.id === saved.candidateId)
            if (!candidate) return null
            const profile = candidate.profile as any
            const evaluation = getEvaluation(candidate.id)

            return (
              <Card
                key={saved.candidateId}
                className="bg-card border-border hover:border-primary/20 transition-colors shadow-sm"
              >
                <CardContent className="p-5 flex flex-col h-full">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-3 gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={fallbackAvatar(candidate.name, profile?.avatar)}
                        alt={candidate.name}
                        className="w-11 h-11 rounded-full border border-border object-cover"
                      />
                      <div>
                        <h4 className="font-bold text-foreground text-sm leading-tight">{candidate.name}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">{profile?.title || "Professional"}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded border border-emerald-100">
                        <Sparkles className="w-3 h-3" />
                        {saved.aiMatchScore}% Match
                      </span>
                      {evaluation && (
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                          evaluation.recommendation === "hire" ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : evaluation.recommendation === "consider" ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}>
                          {recommendationIcon(evaluation.recommendation)}
                          {evaluation.recommendation === "hire" ? "Hire" : evaluation.recommendation === "consider" ? "Consider" : "Pass"}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">
                        Saved {new Date(saved.savedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Meta */}
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-3">
                    {profile?.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {profile.location}
                      </span>
                    )}
                    {profile?.experience_level && (
                      <span className="flex items-center gap-1">
                        <Briefcase className="w-3 h-3" /> {profile.experience_level}
                      </span>
                    )}
                    {profile?.availability && (
                      <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded font-semibold ${
                        profile.availability === "Immediately"
                          ? "text-emerald-700 bg-emerald-50"
                          : "text-muted-foreground bg-secondary/50"
                      }`}>
                        <Star className="w-3 h-3" /> {profile.availability}
                      </span>
                    )}
                  </div>

                  {/* Skills */}
                  {profile?.skills && profile.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {profile.skills.slice(0, 4).map((skill: string) => (
                        <Badge key={skill} variant="secondary" className="bg-secondary/50 font-normal text-xs">
                          {skill}
                        </Badge>
                      ))}
                      {profile.skills.length > 4 && (
                        <Badge variant="secondary" className="bg-secondary/30 font-normal text-xs text-muted-foreground">
                          +{profile.skills.length - 4}
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Evaluation summary */}
                  {evaluation && (
                    <div className="mb-3 p-2.5 rounded-lg bg-primary/5 border border-primary/15 text-xs">
                      <span className="font-bold text-primary">AI Eval ({evaluation.overallScore}/100):</span>{" "}
                      <span className="text-muted-foreground">{evaluation.targetRole} · {evaluation.seniority}</span>
                      <p className="text-muted-foreground mt-0.5 line-clamp-1">{evaluation.reasoning.slice(0, 80)}...</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-auto pt-3 border-t border-border flex flex-wrap gap-2">
                    <Link href={`/recruiter/candidates/${candidate.id}`} className="flex-1">
                      <Button variant="secondary" size="sm" className="w-full h-8 text-xs font-semibold gap-1.5">
                        <Eye className="w-3.5 h-3.5" />
                        View Profile
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-3 text-xs font-semibold border-border hover:border-primary/40 hover:text-primary gap-1.5"
                      onClick={() => setEvaluationCandidate(candidate)}
                    >
                      <Brain className="w-3.5 h-3.5" />
                      {evaluation ? "Re-evaluate" : "AI Analyze"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2 border-border text-xs gap-1 text-rose-500 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                      onClick={() => removeProfile(candidate.id)}
                      title="Remove from saved"
                    >
                      <BookmarkMinus className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Discover more CTA */}
      {savedProfiles.length > 0 && (
        <div className="flex items-center justify-center pt-2">
          <Link href="/recruiter/global-search">
            <Button variant="outline" size="sm" className="gap-2 text-xs border-border">
              <Search className="w-3.5 h-3.5" />
              Discover more candidates in Global Search
            </Button>
          </Link>
        </div>
      )}

      {/* Talent Evaluation Dialog */}
      {evaluationCandidate && (
        <TalentEvaluationDialog
          candidate={evaluationCandidate}
          onClose={() => setEvaluationCandidate(null)}
        />
      )}
    </div>
  )
}
