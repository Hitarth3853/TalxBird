"use client"

import React from "react"
import { useProfileEditor } from "./profile-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { User, Sparkles } from "lucide-react"

export function ProfileAbout() {
  const { isEditing, profile, draftProfile, updateDraft } = useProfileEditor()
  const data = isEditing ? draftProfile : profile

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <User className="w-5 h-5 text-slate-400" /> About
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {isEditing ? (
          <Textarea 
            value={data.summary}
            onChange={e => updateDraft({ summary: e.target.value })}
            className="min-h-[120px] text-sm text-slate-600 leading-relaxed"
            placeholder="Write a brief professional summary..."
          />
        ) : (
          <div className="text-sm text-slate-600 leading-relaxed">
            {data.summary}
          </div>
        )}
        
        {/* AI Summary Callout */}
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-5 border border-indigo-100/50 relative overflow-hidden">
          <Sparkles className="w-24 h-24 text-indigo-500/5 absolute -top-4 -right-4" />
          <div className="flex gap-3 relative z-10">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-indigo-900 mb-1">AI Career Insights</h4>
              <p className="text-xs text-indigo-800/80 leading-relaxed">
                {data.aiSummary}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
