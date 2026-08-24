"use client"

import React from "react"
import { useProfileEditor } from "./profile-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Briefcase, Plus, Trash2 } from "lucide-react"

export function ProfileExperience() {
  const { isEditing, profile, draftProfile, updateDraft } = useProfileEditor()
  const data = isEditing ? draftProfile : profile

  const addExperience = () => {
    updateDraft({
      experience: [
        ...draftProfile.experience, 
        { id: Math.random().toString(), role: "", company: "", duration: "", description: "" }
      ]
    })
  }

  const updateExperience = (id: string, field: string, value: string) => {
    updateDraft({
      experience: draftProfile.experience.map(exp => 
        exp.id === id ? { ...exp, [field]: value } : exp
      )
    })
  }

  const removeExperience = (id: string) => {
    updateDraft({
      experience: draftProfile.experience.filter(exp => exp.id !== id)
    })
  }

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-4 flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-slate-400" /> Experience
        </CardTitle>
        {isEditing && (
          <Button size="sm" variant="outline" onClick={addExperience} className="h-8 font-bold text-emerald-700 border-emerald-200 hover:bg-emerald-50">
            <Plus className="w-3.5 h-3.5 mr-1" /> Add
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {data.experience.length === 0 && (
            <p className="text-sm text-slate-500 italic">No experience added yet.</p>
          )}
          {data.experience.map((exp, idx) => (
            <div key={exp.id || idx} className="relative pl-6 border-l-2 border-slate-100 last:border-transparent pb-2 group">
              <div className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-white" />
              
              {isEditing ? (
                <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <Input value={exp.role} onChange={e => updateExperience(exp.id, 'role', e.target.value)} placeholder="Job Title" className="font-bold bg-white" />
                      <div className="flex gap-2">
                        <Input value={exp.company} onChange={e => updateExperience(exp.id, 'company', e.target.value)} placeholder="Company Name" className="text-sm bg-white" />
                        <Input value={exp.duration} onChange={e => updateExperience(exp.id, 'duration', e.target.value)} placeholder="Duration (e.g. Jan 2021 - Present)" className="text-sm bg-white" />
                      </div>
                      <Textarea value={exp.description} onChange={e => updateExperience(exp.id, 'description', e.target.value)} placeholder="Describe your responsibilities and achievements..." className="text-sm min-h-[80px] bg-white" />
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => removeExperience(exp.id)} className="text-red-400 hover:text-red-600 hover:bg-red-50">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <h4 className="text-sm font-bold text-slate-900">{exp.role}</h4>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-2 mt-0.5">
                    <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">{exp.company}</span>
                    <span>•</span>
                    <span>{exp.duration}</span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {exp.description}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
