import React from "react"
import { AIHiringSheet as AIHiringSheetType } from "./resume-selection-agent"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  MessageSquare,
  TrendingUp,
  AlertCircle,
  Award,
  BookOpen,
  Briefcase
} from "lucide-react"

interface AIHiringSheetProps {
  sheet: AIHiringSheetType
  isOutdated?: boolean
  onRegenerate?: () => void
}

export function AIHiringSheetView({ sheet, isOutdated, onRegenerate }: AIHiringSheetProps) {
  const getRecommendationColor = (rec: string) => {
    switch (rec) {
      case "strong_yes": return "bg-emerald-100 text-emerald-800 border-emerald-200"
      case "yes": return "bg-green-100 text-green-800 border-green-200"
      case "maybe": return "bg-amber-100 text-amber-800 border-amber-200"
      case "no": return "bg-red-100 text-red-800 border-red-200"
      default: return "bg-slate-100 text-slate-800 border-slate-200"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-purple-100 text-purple-800 border-purple-200"
      case "medium": return "bg-blue-100 text-blue-800 border-blue-200"
      case "low": return "bg-slate-100 text-slate-800 border-slate-200"
      default: return "bg-slate-100 text-slate-800 border-slate-200"
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {isOutdated && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex gap-3 items-start">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-amber-900">Analysis Outdated</h4>
              <p className="text-sm text-amber-700 mt-1">
                The applicant has updated their profile or resume since this sheet was generated.
              </p>
            </div>
          </div>
          <button
            onClick={onRegenerate}
            className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            Regenerate AI Analysis
          </button>
        </div>
      )}

      {/* Top Level Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-white border-slate-200 shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center">
            <p className="text-sm font-medium text-slate-500 mb-1">Overall Match</p>
            <p className="text-3xl font-bold text-emerald-600">{sheet.overall_match_percentage}%</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center">
            <p className="text-sm font-medium text-slate-500 mb-1">Confidence</p>
            <p className="text-3xl font-bold text-blue-600">{Math.round(sheet.confidence_score * 100)}%</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center">
            <p className="text-sm font-medium text-slate-500 mb-2">Recommendation</p>
            <Badge variant="outline" className={`text-sm capitalize px-3 py-1 ${getRecommendationColor(sheet.final_hiring_recommendation)}`}>
              {sheet.final_hiring_recommendation.replace("_", " ")}
            </Badge>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center justify-center">
            <p className="text-sm font-medium text-slate-500 mb-2">Priority</p>
            <Badge variant="outline" className={`text-sm capitalize px-3 py-1 ${getPriorityColor(sheet.recommended_hiring_priority)}`}>
              {sheet.recommended_hiring_priority}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Technical & Experience Assessment */}
      <Card className="border-indigo-200/60 shadow-sm bg-gradient-to-br from-indigo-50/30 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2 text-indigo-900">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            Core Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-slate-500" />
              Experience & Projects
            </h4>
            <p className="text-sm text-slate-700 leading-relaxed mb-3">{sheet.experience_assessment}</p>
            <p className="text-sm text-slate-700 leading-relaxed">{sheet.project_relevance}</p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <Award className="w-4 h-4 text-slate-500" />
              Technical Alignment
            </h4>
            <p className="text-sm text-slate-700 leading-relaxed">{sheet.technical_skill_alignment}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-slate-500" />
                Education
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed">{sheet.education_relevance}</p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
                <Award className="w-4 h-4 text-slate-500" />
                Certifications
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed">{sheet.certification_analysis}</p>
            </div>
          </div>
          
          <div className="p-3 bg-white/60 rounded-lg border border-indigo-100 text-sm text-slate-700">
            <span className="font-semibold text-indigo-900">Resume Quality:</span> {sheet.resume_quality}
          </div>
        </CardContent>
      </Card>

      {/* Strengths & Risks */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-emerald-200 shadow-sm">
          <CardHeader className="pb-3 border-b border-emerald-100 bg-emerald-50/50">
            <CardTitle className="text-lg flex items-center gap-2 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Key Strengths
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="space-y-3">
              {sheet.strengths.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-rose-200 shadow-sm">
          <CardHeader className="pb-3 border-b border-rose-100 bg-rose-50/50">
            <CardTitle className="text-lg flex items-center gap-2 text-rose-900">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              Potential Risks
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="space-y-3">
              {sheet.risks.length > 0 ? sheet.risks.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              )) : (
                <li className="text-sm text-slate-500 italic">No significant risks identified.</li>
              )}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Missing Competencies & Interview Focus */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-amber-200 shadow-sm">
          <CardHeader className="pb-3 border-b border-amber-100 bg-amber-50/50">
            <CardTitle className="text-lg flex items-center gap-2 text-amber-900">
              <TrendingUp className="w-5 h-5 text-amber-600" />
              Missing Competencies
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="space-y-3">
              {sheet.missing_competencies.length > 0 ? sheet.missing_competencies.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              )) : (
                <li className="text-sm text-slate-500 italic">Candidate meets all required competencies.</li>
              )}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-blue-200 shadow-sm">
          <CardHeader className="pb-3 border-b border-blue-100 bg-blue-50/50">
            <CardTitle className="text-lg flex items-center gap-2 text-blue-900">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              Interview Focus Areas
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="space-y-3">
              {sheet.interview_focus_areas.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700">
                  <Lightbulb className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
