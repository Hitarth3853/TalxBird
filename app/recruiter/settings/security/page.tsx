"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { authManager } from "@/lib/auth-manager"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Shield, Key, CheckCircle2, AlertTriangle, Monitor, Trash2, LogOut } from "lucide-react"

export default function SecuritySettingsPage() {
  const { currentUser, logout } = useUser()
  const [isSaving, setIsSaving] = useState(false)
  const [securityStatus, setSecurityStatus] = useState<{ success: boolean; message: string } | null>(null)
  
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
  })

  const [sessions, setSessions] = useState<any[]>([])
  const [loadingSessions, setLoadingSessions] = useState(false)

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async () => {
    setLoadingSessions(true)
    try {
      const data = await apiClient.get("/v1/security/sessions")
      if (data) setSessions(data)
    } catch (err) {
      console.error("Failed to fetch sessions", err)
    } finally {
      setLoadingSessions(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passwords.new !== passwords.confirm) {
      setSecurityStatus({ success: false, message: "New passwords do not match" })
      return
    }
    setIsSaving(true)
    setSecurityStatus(null)

    try {
      await apiClient.post("/auth/reset-password", {
        token: authManager.getToken() || "",
        new_password: passwords.new
      })

      setSecurityStatus({ success: true, message: "Password updated successfully!" })
      setPasswords({ current: "", new: "", confirm: "" })
      setTimeout(() => setSecurityStatus(null), 4000)
    } catch (err) {
      setSecurityStatus({ success: false, message: "An error occurred. Please try again." })
    } finally {
      setIsSaving(false)
    }
  }

  const handleRevokeSession = async (id: string) => {
    try {
      await apiClient.post(`/v1/security/sessions/${id}/revoke`)
      fetchSessions()
    } catch (err) {
      console.error("Failed to revoke session", err)
    }
  }

  const handleRevokeAll = async () => {
    try {
      await apiClient.post("/v1/security/sessions/revoke-all")
      logout()
    } catch (err) {
      console.error("Failed to revoke all sessions", err)
    }
  }

  if (!currentUser) return null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Password & Security</h1>
        <p className="text-muted-foreground mt-1">Manage your password and active sessions.</p>
      </div>

      {securityStatus && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 ${
          securityStatus.success 
            ? "border-success/20 bg-success/10 text-success" 
            : "border-destructive/20 bg-destructive/10 text-destructive"
        }`}>
          {securityStatus.success ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
          <p className="text-sm font-medium">{securityStatus.message}</p>
        </div>
      )}

      {/* Password Change Card */}
      <form onSubmit={handlePasswordChange}>
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Key className="w-5 h-5 text-primary" />
              Change Password
            </CardTitle>
            <CardDescription>
              Ensure your account is using a long, random password to stay secure.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="current">Current Password</Label>
              <Input 
                id="current" 
                type="password"
                required
                value={passwords.current} 
                onChange={(e) => setPasswords({...passwords, current: e.target.value})} 
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new">New Password</Label>
                <Input 
                  id="new" 
                  type="password"
                  required
                  value={passwords.new} 
                  onChange={(e) => setPasswords({...passwords, new: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirm New Password</Label>
                <Input 
                  id="confirm" 
                  type="password"
                  required
                  value={passwords.confirm} 
                  onChange={(e) => setPasswords({...passwords, confirm: e.target.value})} 
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="bg-secondary/20 border-t border-border/40 py-4">
            <Button type="submit" disabled={isSaving} className="w-full sm:w-auto ml-auto">
              {isSaving ? "Updating..." : "Update Password"}
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* Active Sessions Card */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Active Sessions
          </CardTitle>
          <CardDescription>
            These devices currently have active login sessions to your account. Revoke any you do not recognize.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingSessions ? (
            <p className="text-sm text-muted-foreground">Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active sessions found (mock data might be missing, or you are using a token without a session record).</p>
          ) : (
            sessions.map((s, idx) => (
              <div key={s.id} className="flex items-center justify-between p-4 rounded-lg border border-border/60 bg-secondary/30">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Monitor className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-sm flex items-center gap-2">
                      {s.device_info?.os || "Windows"} • {s.device_info?.browser || "Chrome"}
                      {idx === 0 && <span className="text-[10px] uppercase font-bold tracking-wider bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full">Current</span>}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {s.ip_address || "127.0.0.1"} • Last active: {new Date(s.last_active).toLocaleString()}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleRevokeSession(s.id)}>
                  Revoke
                </Button>
              </div>
            ))
          )}
        </CardContent>
        <CardFooter className="bg-secondary/20 border-t border-border/40 py-4 justify-between items-center">
          <p className="text-xs text-muted-foreground max-w-sm">
            If you notice suspicious activity, log out of all other devices and change your password immediately.
          </p>
          <Button variant="destructive" onClick={handleRevokeAll}>
            <LogOut className="w-4 h-4 mr-2" />
            Log out everywhere
          </Button>
        </CardFooter>
      </Card>

    </div>
  )
}
