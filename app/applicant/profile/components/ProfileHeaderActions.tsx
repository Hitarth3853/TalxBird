"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Edit, Save, X } from "lucide-react"
import { useProfileEditor } from "./profile-context"

export function ProfileHeaderActions() {
  const { isEditing, isOwner, setIsEditing, saveChanges, cancelChanges } = useProfileEditor()
  const [showWarning, setShowWarning] = useState(false)

  const handleCancelClick = () => {
    // In a real app we might check if draft == profile to avoid unnecessary warnings, 
    // but for this UX we just show it.
    setShowWarning(true)
  }

  const confirmCancel = () => {
    cancelChanges()
    setShowWarning(false)
  }

  return (
    <>
      <div className="flex items-center justify-between w-full p-4 absolute top-0 left-0 z-50 pointer-events-none">
        <div className="pointer-events-auto">
          <Button asChild variant="ghost" className="text-white hover:bg-white/20 hover:text-white font-semibold">
            <Link href="/applicant">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
        </div>

        {isOwner && (
          <div className="pointer-events-auto flex gap-2">
            {!isEditing ? (
              <Button onClick={() => setIsEditing(true)} className="bg-white text-emerald-800 hover:bg-slate-100 shadow-sm font-bold">
                <Edit className="w-4 h-4 mr-2" /> Edit Profile
              </Button>
            ) : (
              <>
                <Button onClick={handleCancelClick} variant="outline" className="bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white font-bold">
                  <X className="w-4 h-4 mr-2" /> Cancel
                </Button>
                <Button onClick={saveChanges} className="bg-emerald-500 hover:bg-emerald-400 text-white shadow-sm font-bold">
                  <Save className="w-4 h-4 mr-2" /> Save Changes
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {showWarning && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Discard changes?</h3>
            <p className="text-sm text-slate-600 mb-6">You have unsaved changes. Are you sure you want to discard them?</p>
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setShowWarning(false)}>Go Back</Button>
              <Button variant="destructive" onClick={confirmCancel}>Discard</Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
