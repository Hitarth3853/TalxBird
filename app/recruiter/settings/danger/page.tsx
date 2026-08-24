"use client"

import { useState } from "react"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  AlertTriangle,
  LogOut,
  Trash2
} from "lucide-react"

export default function DangerZonePage() {
  const { currentUser, logout } = useUser()
  const router = useRouter()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const handleDeleteAccount = async () => {
    try {
      await apiClient.delete("/auth/profile")
    } catch (err) {
      console.error("Failed to delete account", err)
    }
    logout("/")
  }

  if (!currentUser) return null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-destructive">Danger Zone</h1>
        <p className="text-muted-foreground mt-1">Destructive actions for your account and organization.</p>
      </div>

      <div className="space-y-4">
        
        {/* Leave Organization */}
        <Card className="border-destructive/30 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <LogOut className="w-5 h-5 text-destructive" />
              Leave Organization
            </CardTitle>
            <CardDescription>
              Revoke your own access to this organization. You will immediately lose access to all candidate data, job postings, and AI wallets associated with this company.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="text-destructive border-destructive/50 hover:bg-destructive/10">
              Leave Organization
            </Button>
          </CardContent>
        </Card>

        {/* Delete Account */}
        <Card className="border-destructive/60 bg-destructive/[0.02] shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              Delete Recruiter Account
            </CardTitle>
            <CardDescription>
              Permanently delete your personal recruiter account and all associated profile data. This action cannot be undone. If you are an Organization Owner, you must transfer ownership first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!showDeleteConfirm ? (
              <Button 
                variant="destructive" 
                onClick={() => setShowDeleteConfirm(true)}
              >
                Delete Account
              </Button>
            ) : (
              <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl space-y-4">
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
          </CardContent>
        </Card>

      </div>
    </div>
  )
}
