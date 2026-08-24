"use client"

import { useState } from "react"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  AlertTriangle,
  ShieldAlert
} from "lucide-react"

export default function PrivacyControlsPage() {
  const { currentUser, logout } = useUser()
  const router = useRouter()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showPauseConfirm, setShowPauseConfirm] = useState(false)

  const handleDeleteAccount = async () => {
    try {
      await apiClient.delete("/auth/profile")
    } catch (err) {
      console.error("Failed to delete account", err)
    }
    logout("/")
  }

  const handlePauseAccount = async () => {
    // Implement pause account logic here
    console.log("Account paused")
    setShowPauseConfirm(false)
  }

  if (!currentUser) return null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Privacy Controls</h1>
        <p className="text-muted-foreground mt-1">Manage the visibility and status of your account.</p>
      </div>

      <Card className="border-red-200/60 shadow-sm bg-red-50/10 dark:bg-red-950/10">
        <CardHeader className="pb-3 border-b border-red-100 dark:border-red-900/30">
          <CardTitle className="text-lg flex items-center gap-2 text-red-600 dark:text-red-400">
            <ShieldAlert className="w-5 h-5 text-red-600" />
            Account Management
          </CardTitle>
          <CardDescription>
            Pause or permanently delete your recruiter account.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            <div>
              <h4 className="font-semibold text-sm">Pause Account</h4>
              <p className="text-xs text-muted-foreground mt-1 max-w-lg">
                Temporarily hide your job postings and recruiter profile. You can reactivate your account at any time without losing data.
              </p>
            </div>
            {!showPauseConfirm ? (
              <Button 
                variant="outline" 
                className="w-full sm:w-auto shrink-0 border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-900 dark:text-amber-400 dark:hover:bg-amber-950"
                onClick={() => setShowPauseConfirm(true)}
              >
                Pause Account
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={handlePauseAccount} className="border-amber-200 text-amber-700">
                  Confirm Pause
                </Button>
                <Button variant="ghost" onClick={() => setShowPauseConfirm(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center pt-6 border-t border-red-100 dark:border-red-900/30">
            <div>
              <h4 className="font-semibold text-sm text-red-600 dark:text-red-400">Delete Account</h4>
              <p className="text-xs text-muted-foreground mt-1 max-w-lg">
                Permanently delete your account, organization data, and all associated job postings. This action cannot be undone.
              </p>
            </div>
            
            {!showDeleteConfirm ? (
              <Button 
                variant="destructive" 
                className="w-full sm:w-auto shrink-0"
                onClick={() => setShowDeleteConfirm(true)}
              >
                Delete Account
              </Button>
            ) : (
              <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl space-y-4 max-w-sm">
                <div className="flex gap-3 text-destructive">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm">Are you absolutely sure?</h4>
                    <p className="text-sm mt-1">This action cannot be undone. This will permanently delete your account, remove your data from our servers, and cancel any active subscriptions.</p>
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button variant="destructive" onClick={handleDeleteAccount}>
                    Yes, delete my account
                  </Button>
                  <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
