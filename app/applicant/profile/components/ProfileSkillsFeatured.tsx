"use client"

import React, { useState, useRef, useEffect } from "react"
import { useProfileEditor } from "./profile-context"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Star, FileText, ExternalLink, Plus, Trash2, X, Check } from "lucide-react"
import { cn } from "@/lib/utils"

const MOCK_SKILL_SUGGESTIONS = [
  "React", "TypeScript", "Node.js", "Python", "Project Management", 
  "Data Analysis", "Machine Learning", "Public Speaking", "UI/UX Design", 
  "Figma", "Marketing", "Financial Modeling", "AutoCAD", "Healthcare Admin"
]

export function ProfileSkills() {
  const { isEditing, profile, draftProfile, updateDraft } = useProfileEditor()
  const data = isEditing ? draftProfile : profile
  
  const [open, setOpen] = useState(false)
  const [inputValue, setInputValue] = useState("")

  const handleAddSkill = (skillName: string) => {
    const trimmed = skillName.trim()
    if (!trimmed) return

    // Case insensitive duplicate check
    const isDuplicate = draftProfile.skills.some(
      s => s.toLowerCase() === trimmed.toLowerCase()
    )

    if (!isDuplicate) {
      updateDraft({ skills: [...draftProfile.skills, trimmed] })
    }
    
    setInputValue("")
    setOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue) {
      e.preventDefault()
      handleAddSkill(inputValue)
    }
  }

  const removeSkill = (e: React.MouseEvent, skillToRemove: string) => {
    e.stopPropagation() // Prevent badge click bubbling
    updateDraft({ skills: draftProfile.skills.filter(s => s !== skillToRemove) })
  }

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-bold">Skills & Expertise</CardTitle>
      </CardHeader>
      <CardContent>
        {isEditing && (
          <div className="mb-4">
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <div className="flex gap-2">
                  <Input 
                    value={inputValue} 
                    onChange={e => setInputValue(e.target.value)} 
                    onKeyDown={handleKeyDown}
                    placeholder="Add a skill (press Enter)"
                    className="h-8 text-xs"
                    onClick={() => setOpen(true)}
                  />
                  <Button 
                    size="sm" 
                    onClick={() => handleAddSkill(inputValue)} 
                    className="h-8 shrink-0 bg-slate-900 text-white"
                  >
                    Add
                  </Button>
                </div>
              </PopoverTrigger>
              <PopoverContent className="w-[300px] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search skills..." />
                  <CommandList>
                    <CommandEmpty>No predefined skills found. Press Enter to add custom skill.</CommandEmpty>
                    <CommandGroup heading="Suggestions">
                      {MOCK_SKILL_SUGGESTIONS.filter(
                        s => !draftProfile.skills.some(ds => ds.toLowerCase() === s.toLowerCase())
                      ).map((suggestion) => (
                        <CommandItem
                          key={suggestion}
                          value={suggestion}
                          onSelect={(currentValue) => handleAddSkill(currentValue)}
                        >
                          {suggestion}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {data.skills.map((skill, idx) => (
            <Badge key={idx} variant="secondary" className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-1 flex items-center gap-1 group">
              {skill}
              {isEditing && (
                <div 
                  className="ml-1 rounded-full p-0.5 hover:bg-red-100 hover:text-red-600 transition-colors cursor-pointer"
                  onClick={(e) => removeSkill(e, skill)}
                >
                  <X className="w-3 h-3" />
                </div>
              )}
            </Badge>
          ))}
          {data.skills.length === 0 && <p className="text-xs text-slate-400">No skills added.</p>}
        </div>
      </CardContent>
    </Card>
  )
}

export function ProfileFeaturedWork() {
  const { isEditing, profile, draftProfile, updateDraft } = useProfileEditor()
  const data = isEditing ? draftProfile : profile

  const addWork = () => {
    updateDraft({
      featuredWork: [
        ...draftProfile.featuredWork, 
        { id: Math.random().toString(), title: "", type: "", link: "" }
      ]
    })
  }

  const updateWork = (id: string, field: string, value: string) => {
    updateDraft({
      featuredWork: draftProfile.featuredWork.map(w => 
        w.id === id ? { ...w, [field]: value } : w
      )
    })
  }

  const removeWork = (id: string) => {
    updateDraft({ featuredWork: draftProfile.featuredWork.filter(w => w.id !== id) })
  }

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-4 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <Star className="w-5 h-5 text-slate-400" /> Featured Work
          </CardTitle>
          <CardDescription>Selected projects, publications, or portfolio highlights</CardDescription>
        </div>
        {isEditing && (
          <Button size="sm" variant="outline" onClick={addWork} className="h-8 font-bold text-emerald-700 border-emerald-200 hover:bg-emerald-50">
            <Plus className="w-3.5 h-3.5 mr-1" /> Add
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {data.featuredWork.length === 0 && (
          <p className="text-sm text-slate-500 italic mb-4">No featured work added yet.</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {data.featuredWork.map((work, idx) => (
            <div key={work.id || idx}>
              {isEditing ? (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2 relative">
                  <Button variant="ghost" size="icon" onClick={() => removeWork(work.id)} className="absolute top-1 right-1 h-6 w-6 text-red-400 hover:text-red-600">
                    <Trash2 className="w-3 h-3" />
                  </Button>
                  <Input value={work.title} onChange={e => updateWork(work.id, 'title', e.target.value)} placeholder="Project Title" className="h-8 text-xs font-bold pr-8 bg-white" />
                  <div className="flex gap-2">
                    <Input value={work.type} onChange={e => updateWork(work.id, 'type', e.target.value)} placeholder="Type (e.g. Case Study)" className="h-8 text-xs flex-1 bg-white" />
                    <Input value={work.link} onChange={e => updateWork(work.id, 'link', e.target.value)} placeholder="URL Link" className="h-8 text-xs flex-1 bg-white" />
                  </div>
                </div>
              ) : (
                <a href={work.link} className="block p-4 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md transition-all group h-full">
                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center mb-3">
                      <FileText className="w-5 h-5 text-emerald-600" />
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-300 group-hover:text-emerald-500 transition-colors" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{work.title}</h4>
                  <p className="text-xs text-slate-500 font-medium mt-1">{work.type}</p>
                </a>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
