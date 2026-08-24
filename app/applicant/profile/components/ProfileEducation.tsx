"use client"

import React, { useRef, useState } from "react"
import { useProfileEditor } from "./profile-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { BookOpen, Award, Plus, Trash2, Upload, FileCheck } from "lucide-react"

export function ProfileEducation() {
  const { isEditing, profile, draftProfile, updateDraft } = useProfileEditor()
  const data = isEditing ? draftProfile : profile

  const addEducation = () => {
    updateDraft({
      education: [
        ...draftProfile.education, 
        { id: Math.random().toString(), degree: "", institution: "", year: "" }
      ]
    })
  }

  const updateEducation = (id: string, field: string, value: string) => {
    updateDraft({
      education: draftProfile.education.map(edu => 
        edu.id === id ? { ...edu, [field]: value } : edu
      )
    })
  }

  const removeEducation = (id: string) => {
    updateDraft({
      education: draftProfile.education.filter(edu => edu.id !== id)
    })
  }

  return (
    <Card className="border-border shadow-sm h-full">
      <CardHeader className="pb-4 flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-slate-400" /> Education
        </CardTitle>
        {isEditing && (
          <Button size="sm" variant="outline" onClick={addEducation} className="h-8 font-bold text-emerald-700 border-emerald-200 hover:bg-emerald-50">
            <Plus className="w-3.5 h-3.5 mr-1" /> Add
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {data.education.length === 0 && (
          <p className="text-sm text-slate-500 italic">No education added yet.</p>
        )}
        {data.education.map((edu, idx) => (
          <div key={edu.id || idx}>
            {isEditing ? (
              <div className="flex items-start gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="flex-1 space-y-2">
                  <Input value={edu.degree} onChange={e => updateEducation(edu.id, 'degree', e.target.value)} placeholder="Degree" className="h-8 text-sm font-bold bg-white" />
                  <div className="flex gap-2">
                    <Input value={edu.institution} onChange={e => updateEducation(edu.id, 'institution', e.target.value)} placeholder="Institution" className="h-8 text-xs bg-white" />
                    <Input value={edu.year} onChange={e => updateEducation(edu.id, 'year', e.target.value)} placeholder="Year" className="h-8 w-20 text-xs bg-white" />
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => removeEducation(edu.id)} className="text-red-400 hover:text-red-600">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <>
                <h4 className="text-sm font-bold text-slate-900">{edu.degree}</h4>
                <p className="text-xs text-slate-500 font-medium mt-0.5">{edu.institution}, {edu.year}</p>
              </>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export function ProfileCertifications() {
  const { isEditing, profile, draftProfile, updateDraft } = useProfileEditor()
  const data = isEditing ? draftProfile : profile
  
  // Local state to mock file uploads for certifications
  const [uploadedFiles, setUploadedFiles] = useState<{ [key: number]: boolean }>({})
  const fileInputRefs = useRef<{ [key: number]: HTMLInputElement | null }>({})

  const addCert = () => {
    updateDraft({ certifications: [...draftProfile.certifications, ""] })
  }

  const updateCert = (idx: number, value: string) => {
    const newCerts = [...draftProfile.certifications]
    newCerts[idx] = value
    updateDraft({ certifications: newCerts })
  }

  const removeCert = (idx: number) => {
    updateDraft({ certifications: draftProfile.certifications.filter((_, i) => i !== idx) })
    setUploadedFiles(prev => {
      const newState = { ...prev }
      delete newState[idx]
      return newState
    })
  }

  const handleFileUpload = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadedFiles(prev => ({ ...prev, [idx]: true }))
    }
  }

  return (
    <Card className="border-border shadow-sm h-full">
      <CardHeader className="pb-4 flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <Award className="w-5 h-5 text-slate-400" /> Certifications
        </CardTitle>
        {isEditing && (
          <Button size="sm" variant="outline" onClick={addCert} className="h-8 font-bold text-emerald-700 border-emerald-200 hover:bg-emerald-50">
            <Plus className="w-3.5 h-3.5 mr-1" /> Add
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {data.certifications.length === 0 && (
          <p className="text-sm text-slate-500 italic">No certifications added yet.</p>
        )}
        {data.certifications.map((cert, idx) => (
          <div key={idx} className="flex flex-col gap-2">
            {isEditing ? (
              <div className="flex-1 flex gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                <Input value={cert} onChange={e => updateCert(idx, e.target.value)} placeholder="Certification Name" className="h-8 text-xs bg-white flex-1" />
                
                <input 
                  type="file" 
                  className="hidden" 
                  ref={el => { fileInputRefs.current[idx] = el }}
                  onChange={(e) => handleFileUpload(idx, e)}
                  accept=".pdf,.jpg,.png"
                />
                
                {uploadedFiles[idx] ? (
                  <Badge variant="secondary" className="h-8 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 cursor-pointer" onClick={() => fileInputRefs.current[idx]?.click()}>
                    <FileCheck className="w-3 h-3 mr-1" /> Attached
                  </Badge>
                ) : (
                  <Button variant="secondary" size="icon" className="h-8 w-8 shrink-0 text-slate-500 hover:text-slate-700" title="Upload Certificate" onClick={() => fileInputRefs.current[idx]?.click()}>
                    <Upload className="w-3 h-3" />
                  </Button>
                )}
                
                <Button variant="ghost" size="icon" onClick={() => removeCert(idx)} className="h-8 w-8 text-red-400 hover:text-red-600 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span className="text-sm text-slate-700 font-medium flex-1">{cert}</span>
                {/* Visual mock of a certificate being attached for viewers */}
                {uploadedFiles[idx] && (
                  <Badge variant="outline" className="text-[10px] text-slate-500 bg-slate-50 border-slate-200 flex items-center gap-1 cursor-pointer hover:bg-slate-100">
                    <FileCheck className="w-3 h-3 text-emerald-500" /> View
                  </Badge>
                )}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
