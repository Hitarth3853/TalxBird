"use client"

import { useEffect, useState, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { DashboardHeader } from "@/components/dashboard-header"

import {
  Bell, Shield, CreditCard, CheckCircle2, AlertTriangle,
  FileText, Globe, Key, Upload, Eye, EyeOff, ChevronDown,
  ChevronRight, ExternalLink, LogOut, Smartphone, Clock,
  DollarSign, BarChart3, RefreshCw, Trash2, HelpCircle,
  MessageSquare, Bug, Lightbulb, Mail, Phone, Lock,
  CheckCheck, X, AlertCircle, Loader2, Star, ArrowRight,
  ShieldCheck, Download, Plus, Settings2, Monitor, Zap, Search, Link,
  ShieldAlert, Pause
} from "lucide-react"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

// ─── Toast Component ────────────────────────────────────────────────────────

function Toast({ message, type, onClose }: { message: string; type: "success" | "error" | "info"; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [onClose])

  const colors = {
    success: "bg-emerald-50 border-emerald-200 text-emerald-800",
    error: "bg-red-50 border-red-200 text-red-800",
    info: "bg-blue-50 border-blue-200 text-blue-800"
  }
  const Icon = type === "success" ? CheckCircle2 : type === "error" ? AlertCircle : Bell

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-lg border shadow-lg animate-in slide-in-from-bottom-4 ${colors[type]}`}>
      <Icon className="w-4 h-4 flex-shrink-0" />
      <p className="text-sm font-medium">{message}</p>
      <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100"><X className="w-4 h-4" /></button>
    </div>
  )
}

// ─── Free-form Add Integration Modal ──────────────────────────────────────────

function AddIntegrationModal({
  open, onClose, onAdd
}: {
  open: boolean
  onClose: () => void
  onAdd: (platform: { label: string, color: string }, url: string) => void
}) {
  const [label, setLabel] = useState("")
  const [url, setUrl] = useState("")
  const [saving, setSaving] = useState(false)

  const handleAdd = async () => {
    if (!label.trim() || !url.trim()) return
    setSaving(true)
    await new Promise(r => setTimeout(r, 300)) // micro delay for UX
    
    // Assign a deterministic pastel color based on the label length to keep UI vibrant
    const colors = [
      "bg-blue-50 text-blue-700", "bg-emerald-50 text-emerald-700", "bg-purple-50 text-purple-700", 
      "bg-amber-50 text-amber-700", "bg-pink-50 text-pink-700", "bg-indigo-50 text-indigo-700",
      "bg-teal-50 text-teal-700", "bg-orange-50 text-orange-700"
    ]
    const color = colors[label.length % colors.length]

    onAdd({ label: label.trim(), color }, url.trim())
    setLabel("")
    setUrl("")
    setSaving(false)
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden border border-slate-200">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Add Custom Integration</h3>
            <p className="text-slate-500 text-sm mt-0.5">Link a custom profile, portfolio, or forum.</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-900">Platform Name</label>
            <input
              autoFocus
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="e.g. AutoCAD Forums, ArtStation, PubMed"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-900">Your Profile URL</label>
            <div className="relative">
              <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>
          </div>

          <button
            onClick={handleAdd}
            disabled={!label.trim() || !url.trim() || saving}
            className="w-full flex items-center justify-center gap-2 py-2.5 mt-2 rounded-lg bg-slate-900 hover:bg-slate-700 text-white font-semibold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : <><Plus className="w-4 h-4" />Add Integration</>}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Status Badge ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status?: string }) {
  const configs: Record<string, { label: string; cls: string }> = {
    VERIFIED: { label: "Verified", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    PENDING_REVIEW: { label: "Under Review", cls: "bg-amber-100 text-amber-800 border-amber-200" },
    REJECTED: { label: "Rejected", cls: "bg-red-100 text-red-800 border-red-200" },
    UNVERIFIED: { label: "Not Verified", cls: "bg-slate-100 text-slate-600 border-slate-200" },
  }
  const cfg = configs[status || "UNVERIFIED"] || configs.UNVERIFIED
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${cfg.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {cfg.label}
    </span>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────

function SettingsPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { currentUser, logout, getToken } = useUser()

  const [activeTab, setActiveTab] = useState("verification")
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null)

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type })
  }

  // ── Verification State ────────────────────────────────────────────────────
  const [verificationStatus, setVerificationStatus] = useState<string>("UNVERIFIED")
  const [resumeUploading, setResumeUploading] = useState(false)
  const [resumeFileName, setResumeFileName] = useState<string | null>(null)
  const [verificationSubmitting, setVerificationSubmitting] = useState(false)
  const [idDocName, setIdDocName] = useState<string | null>(null)
  const [idDocUploading, setIdDocUploading] = useState(false)

  // ── Security & Sessions State ─────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [loggingOutAll, setLoggingOutAll] = useState(false)
  const [sessions, setSessions] = useState<any[]>([])
  const [loadingSessions, setLoadingSessions] = useState(false)
  const [revokingSession, setRevokingSession] = useState<string | null>(null)

  // ── Billing State ─────────────────────────────────────────────────────────
  const [wallet, setWallet] = useState<any>(null)
  const [invoices, setInvoices] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const [billingLoading, setBillingLoading] = useState(true)

  // ── Notifications State ───────────────────────────────────────────────────
  const [notifPrefs, setNotifPrefs] = useState({
    email_notifications: true,
    push_notifications: true,
    job_matches: true,
    application_decisions: true,
    interview_reminders: true,
    weekly_digest: false,
    marketing_emails: false,
    product_updates: true,
  })
  const [savingNotifs, setSavingNotifs] = useState(false)

  // ── Connected Integrations State ──────────────────────────────────────────
  const [services, setServices] = useState({
    linkedin: { connected: false, connectedAt: null as string | null, permissions: ["Profile", "Connections"], category: "Career Profile" },
    github: { connected: false, connectedAt: null as string | null, permissions: ["Public repos", "Profile"], category: "Career Profile" },
    portfolio: { connected: false, connectedAt: null as string | null, permissions: ["Read-only"], category: "Career Profile" },
    google_calendar: { connected: false, connectedAt: null as string | null, permissions: ["Calendar", "Meet"], category: "Productivity" },
    outlook_calendar: { connected: false, connectedAt: null as string | null, permissions: ["Calendar"], category: "Productivity" },
    slack: { connected: false, connectedAt: null as string | null, permissions: ["Send messages"], category: "Communication" },
  })
  const [connectingService, setConnectingService] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [customIntegrations, setCustomIntegrations] = useState<{ id: string; label: string; url: string; color: string; addedAt: string }[]>([])

  // ── Legal State ───────────────────────────────────────────────────────────
  const [legalDates, setLegalDates] = useState<Record<string, string>>({})

  // ── Privacy Control State ────────────────────────────────────────────────
  const [deleteStep, setDeleteStep] = useState<number>(0)
  const [deleteConfirmText, setDeleteConfirmText] = useState("")
  const [deletePassword, setDeletePassword] = useState("")
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [pausingAccount, setPausingAccount] = useState(false)
  const [showPauseConfirm, setShowPauseConfirm] = useState(false)

  // ── Help Center State ─────────────────────────────────────────────────────
  const [supportSubject, setSupportSubject] = useState("")
  const [supportMessage, setSupportMessage] = useState("")
  const [sendingSupport, setSendingSupport] = useState(false)

  // ─────────────────────────────────────────────────────────────────────────
  // Navigation
  // ─────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    const tab = searchParams.get("tab")
    const valid = ["verification", "billing", "security", "notifications", "integrations", "legal", "help", "privacy"]
    if (tab && valid.includes(tab)) setActiveTab(tab)
  }, [searchParams])

  // ─────────────────────────────────────────────────────────────────────────
  // Initial Data Load
  // ─────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!currentUser) return
    const profile = (currentUser.profile as any) || {}

    // Verification
    setVerificationStatus(profile.verification_status || "UNVERIFIED")
    if (profile.resume?.fileName) setResumeFileName(profile.resume.fileName)
    if (profile.id_document_name) setIdDocName(profile.id_document_name)

    // Notifications
    if (profile.notification_prefs) {
      setNotifPrefs(prev => ({ ...prev, ...profile.notification_prefs }))
    }

    // Connected services from profile
    if (profile.connected_services) {
      setServices(prev => {
        const updated = { ...prev }
        for (const key of Object.keys(profile.connected_services)) {
          if (key in updated) {
            updated[key as keyof typeof updated] = {
              ...updated[key as keyof typeof updated],
              ...profile.connected_services[key]
            }
          }
        }
        return updated
      })
    }
    // Load custom integrations from profile
    if (profile.custom_integrations && Array.isArray(profile.custom_integrations)) {
      setCustomIntegrations(profile.custom_integrations)
    }

    // Legal acceptance dates
    if (profile.legal_accepted_at) {
      setLegalDates(profile.legal_accepted_at)
    } else if (currentUser.createdAt) {
      const acceptedDate = new Date(currentUser.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
      setLegalDates({ terms: acceptedDate, privacy: acceptedDate, cookies: acceptedDate })
    }
  }, [currentUser])

  useEffect(() => {
    if (activeTab === "billing") loadBillingData()
    if (activeTab === "security") loadSessions()
  }, [activeTab])

  const loadBillingData = async () => {
    setBillingLoading(true)
    try {
      const [walletData, invoiceData, txData] = await Promise.allSettled([
        apiClient.get("/payments/wallet"),
        apiClient.get("/payments/invoices"),
        apiClient.get("/payments/transactions"),
      ])
      if (walletData.status === "fulfilled") setWallet(walletData.value)
      if (invoiceData.status === "fulfilled") setInvoices(Array.isArray(invoiceData.value) ? invoiceData.value : [])
      if (txData.status === "fulfilled") setTransactions(Array.isArray(txData.value) ? txData.value : [])
    } catch {
      // billing failed
    } finally {
      setBillingLoading(false)
    }
  }

  const loadSessions = async () => {
    setLoadingSessions(true)
    try {
      const data = await apiClient.get("/v1/security/sessions")
      if (data && Array.isArray(data)) {
        setSessions(data)
      } else {
        setSessions([])
      }
    } catch {
      setSessions([])
    } finally {
      setLoadingSessions(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Handlers
  // ─────────────────────────────────────────────────────────────────────────

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { showToast("Resume must be under 5MB", "error"); return }

    setResumeUploading(true)
    try {
      const reader = new FileReader()
      reader.onload = async () => {
        const content = reader.result as string
        const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
        const token = getToken()
        const parseRes = await fetch(`${API_URL}/ai/parse-profile`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ file_name: file.name, content })
        })
        if (!parseRes.ok) throw new Error("Failed to parse resume")
        const parsed = await parseRes.json()

        await apiClient.patch("/auth/profile", {
          profile: {
            resume: { fileName: file.name, uploadedAt: new Date().toISOString() },
            ...Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== null && v !== undefined && v !== "")),
          }
        })
        setResumeFileName(file.name)
        showToast("Resume uploaded and profile updated successfully!", "success")
      }
      if (file.type.startsWith("text/") || file.name.endsWith(".txt")) reader.readAsText(file)
      else reader.readAsDataURL(file)
    } catch (err: any) {
      showToast(err.message || "Resume upload failed", "error")
    } finally {
      setResumeUploading(false)
      e.target.value = ""
    }
  }

  const handleIdDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIdDocUploading(true)
    try {
      await apiClient.patch("/auth/profile", { profile: { id_document_name: file.name } })
      setIdDocName(file.name)
      showToast("ID document uploaded. Verification review initiated.", "success")
    } catch {
      showToast("Failed to upload ID document", "error")
    } finally {
      setIdDocUploading(false)
      e.target.value = ""
    }
  }

  const handleSubmitVerification = async () => {
    if (!resumeFileName || !idDocName) {
      showToast("Please upload both your resume and a government ID before submitting.", "error")
      return
    }
    setVerificationSubmitting(true)
    try {
      await apiClient.patch("/auth/profile", { profile: { verification_status: "PENDING_REVIEW" } })
      setVerificationStatus("PENDING_REVIEW")
      showToast("Verification submitted! We'll review within 1–2 business days.", "success")
    } catch {
      showToast("Failed to submit verification", "error")
    } finally {
      setVerificationSubmitting(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) { showToast("New passwords do not match", "error"); return }
    if (newPassword.length < 8) { showToast("Password must be at least 8 characters", "error"); return }
    setSavingPassword(true)
    try {
      const token = getToken()
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ token: token || "", new_password: newPassword, current_password: currentPassword })
      })
      if (res.ok) {
        showToast("Password changed successfully!", "success")
        setCurrentPassword(""); setNewPassword(""); setConfirmPassword("")
      } else {
        const err = await res.json().catch(() => null)
        showToast(err?.detail || "Failed to change password", "error")
      }
    } catch {
      showToast("Network error. Please try again.", "error")
    } finally {
      setSavingPassword(false)
    }
  }

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingSession(sessionId)
    try {
      await apiClient.post(`/v1/security/sessions/${sessionId}/revoke`)
      showToast("Session revoked successfully.", "success")
      setSessions(prev => prev.filter(s => s.id !== sessionId))
    } catch {
      showToast("Failed to revoke session.", "error")
    } finally {
      setRevokingSession(null)
    }
  }

  const handleLogoutAll = async () => {
    setLoggingOutAll(true)
    try {
      await apiClient.post("/v1/security/sessions/revoke-all")
      showToast("Signed out from all other devices", "success")
      loadSessions()
    } catch {
      showToast("Failed to sign out all devices", "error")
    } finally {
      setLoggingOutAll(false)
    }
  }

  const handleSaveNotifications = async () => {
    setSavingNotifs(true)
    try {
      await apiClient.patch("/auth/profile", { profile: { notification_prefs: notifPrefs } })
      showToast("Notification preferences saved!", "success")
    } catch {
      showToast("Failed to save preferences", "error")
    } finally {
      setSavingNotifs(false)
    }
  }

  const handleConnectService = async (serviceId: string) => {
    setConnectingService(serviceId)
    try {
      const isConnected = services[serviceId as keyof typeof services].connected
      const connectedAt = isConnected ? null : new Date().toISOString()
      const updated = {
        ...services,
        [serviceId]: { ...services[serviceId as keyof typeof services], connected: !isConnected, connectedAt }
      }
      await apiClient.patch("/auth/profile", {
        profile: { connected_services: { ...((currentUser?.profile as any)?.connected_services || {}), [serviceId]: { connected: !isConnected, connectedAt } } }
      })
      setServices(updated)
      showToast(isConnected ? `${serviceId} disconnected` : `${serviceId} connected successfully!`, "success")
    } catch {
      showToast("Failed to update service connection", "error")
    } finally {
      setConnectingService(null)
    }
  }

  const handleSendSupport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supportSubject || !supportMessage) { showToast("Please fill in all fields", "error"); return }
    setSendingSupport(true)
    // Simulate support ticket creation
    await new Promise(r => setTimeout(r, 1200))
    showToast("Support ticket submitted! We'll respond within 24 hours.", "success")
    setSupportSubject(""); setSupportMessage("")
    setSendingSupport(false)
  }

  const handleDeleteAccount = async () => {
    if (!deletePassword) { showToast("Please enter your password to confirm", "error"); return }
    setDeletingAccount(true)
    try {
      await apiClient.delete("/auth/profile")
      showToast("Account deletion initiated. 30-day recovery period has started.", "info")
      setTimeout(() => { logout("/") }, 2500)
    } catch (err: any) {
      showToast(err.message || "Failed to delete account", "error")
    } finally {
      setDeletingAccount(false)
    }
  }

  const handlePauseAccount = async () => {
    setPausingAccount(true)
    try {
      const isPaused = (currentUser?.profile as any)?.paused || false
      const updatedProfile = {
        ...(currentUser?.profile || {}),
        paused: !isPaused
      }
      await apiClient.patch("/auth/profile", {
        profile: updatedProfile
      })
      if (currentUser) {
        currentUser.profile = updatedProfile as any
      }
      showToast(!isPaused ? "Account paused successfully. Your profile is now hidden." : "Welcome back! Account reactivated successfully.", "success")
      setShowPauseConfirm(false)
      setDeleteStep(0)
    } catch {
      showToast("Failed to update account pause state", "error")
    } finally {
      setPausingAccount(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Navigation Tabs
  // ─────────────────────────────────────────────────────────────────────────

  const tabs = [
    { id: "verification", label: "Get Verified", icon: ShieldCheck },
    { id: "integrations", label: "Integrations", icon: Settings2 },
    { id: "billing", label: "Billing & Payments", icon: CreditCard },
    { id: "security", label: "Security & Sessions", icon: Shield },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "legal", label: "Legal & Policies", icon: FileText },
    { id: "help", label: "Help Center", icon: HelpCircle },
    { id: "privacy", label: "Privacy Controls", icon: ShieldAlert },
  ]

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader type="applicant" />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Account Settings
          </h1>
          <p className="text-slate-500 mt-2 text-sm">Manage your security, integrations, and preferences.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

          {/* ── Sidebar Nav ── */}
          <div className="lg:col-span-1">
            <nav className="flex flex-col space-y-1 sticky top-24">
              {tabs.map(tab => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all duration-200 text-left ${
                      isActive
                        ? "bg-slate-100 text-slate-900 font-semibold"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* ── Content ── */}
          <div className="lg:col-span-3 space-y-8">

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                1. VERIFICATION
            ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {activeTab === "verification" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Identity Verification</h2>
                  <p className="text-sm text-slate-500 mt-1">Complete verification to unlock the verified badge and priority recruiter visibility.</p>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">Current Status</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between">
                    <div>
                      <StatusBadge status={verificationStatus} />
                      {verificationStatus === "PENDING_REVIEW" && (
                        <p className="text-slate-500 text-sm mt-2">Your documents are being reviewed. Expected: 1–2 business days.</p>
                      )}
                      {verificationStatus === "VERIFIED" && (
                        <p className="text-emerald-600 text-sm mt-2">Your profile has been verified. You now appear in priority match results.</p>
                      )}
                    </div>
                    {verificationStatus === "VERIFIED" && (
                      <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                        <CheckCheck className="w-6 h-6 text-emerald-600" />
                      </div>
                    )}
                  </CardContent>
                </Card>

                {verificationStatus !== "VERIFIED" && (
                  <div className="space-y-4">
                    {/* Step 1: Resume */}
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-900 font-bold text-sm flex-shrink-0">1</div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-slate-900 text-sm">Upload Resume</h4>
                            <p className="text-slate-500 text-sm mt-1">Upload your resume to be parsed by our AI. Supported: PDF, DOCX, TXT. Max 5MB.</p>
                            <div className="mt-4 flex items-center gap-3 flex-wrap">
                              {resumeFileName ? (
                                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-md">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  <span className="text-emerald-700 text-sm font-medium truncate max-w-[200px]">{resumeFileName}</span>
                                </div>
                              ) : (
                                <span className="text-sm font-medium bg-amber-50 text-amber-700 border border-amber-100 px-3 py-1 rounded-md">Not uploaded</span>
                              )}
                              <label className="cursor-pointer">
                                <Button variant="outline" size="sm" asChild disabled={resumeUploading}>
                                  <span>
                                    {resumeUploading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Parsing...</> : <><Upload className="w-4 h-4 mr-2" />{resumeFileName ? "Update Resume" : "Upload Resume"}</>}
                                  </span>
                                </Button>
                                <input type="file" className="hidden" accept=".pdf,.docx,.doc,.txt" onChange={handleResumeUpload} disabled={resumeUploading} />
                              </label>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Step 2: Government ID */}
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-900 font-bold text-sm flex-shrink-0">2</div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-slate-900 text-sm">Government-Issued Photo ID</h4>
                            <p className="text-slate-500 text-sm mt-1">Provide a Driver's License, National ID Card, or Passport (image or PDF).</p>
                            <div className="mt-4 flex items-center gap-3 flex-wrap">
                              {idDocName ? (
                                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-md">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  <span className="text-emerald-700 text-sm font-medium truncate max-w-[200px]">{idDocName}</span>
                                </div>
                              ) : (
                                <span className="text-sm font-medium bg-amber-50 text-amber-700 border border-amber-100 px-3 py-1 rounded-md">Not uploaded</span>
                              )}
                              <label className="cursor-pointer">
                                <Button variant="outline" size="sm" asChild disabled={idDocUploading}>
                                  <span>
                                    {idDocUploading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Uploading...</> : <><Upload className="w-4 h-4 mr-2" />{idDocName ? "Replace ID" : "Upload ID"}</>}
                                  </span>
                                </Button>
                                <input type="file" className="hidden" accept="image/*,application/pdf" onChange={handleIdDocUpload} disabled={idDocUploading} />
                              </label>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Submit */}
                    <Card className="bg-slate-50 border-slate-200">
                      <CardContent className="pt-6 flex items-center justify-between">
                        <div>
                          <p className="text-slate-900 text-sm font-semibold">Ready to submit?</p>
                          <p className="text-slate-500 text-sm mt-1">Both resume and ID are required. Review takes 1–2 business days.</p>
                        </div>
                        <Button
                          onClick={handleSubmitVerification}
                          disabled={!resumeFileName || !idDocName || verificationSubmitting || verificationStatus === "PENDING_REVIEW"}
                        >
                          {verificationSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</> : <>Submit for Verification <ArrowRight className="w-4 h-4 ml-2" /></>}
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                2. INTEGRATIONS (Connected Accounts)
            ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {activeTab === "integrations" && (
              <div className="space-y-6">
                {/* Header with Add button */}
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Connected Accounts & Integrations</h2>
                    <p className="text-sm text-slate-500 mt-1">Link third-party tools to automate scheduling, profile syncing, and notifications.</p>
                  </div>
                  <Button onClick={() => setShowAddModal(true)} size="sm">
                    <Plus className="w-4 h-4 mr-2" />Add Integration
                  </Button>
                </div>

                {/* Built-in Services */}
                {["Career Profile", "Productivity", "Communication"].map(category => (
                  <div key={category} className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900 border-b pb-2">{category}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {Object.entries(services).filter(([_, svc]) => svc.category === category).map(([id, conn]) => {
                        const config: Record<string, { label: string, desc: string, iconColor: string }> = {
                          linkedin: { label: "LinkedIn", desc: "Sync work experience and education.", iconColor: "text-blue-600 bg-blue-50" },
                          github: { label: "GitHub", desc: "Import public repositories to profile.", iconColor: "text-slate-900 bg-slate-100" },
                          portfolio: { label: "Portfolio Website", desc: "Showcase personal projects.", iconColor: "text-teal-600 bg-teal-50" },
                          google_calendar: { label: "Google Calendar", desc: "Sync events and Meet links.", iconColor: "text-red-600 bg-red-50" },
                          outlook_calendar: { label: "Outlook Calendar", desc: "Sync schedule availability.", iconColor: "text-blue-500 bg-blue-50" },
                          slack: { label: "Slack", desc: "Get notifications delivered to Slack.", iconColor: "text-purple-600 bg-purple-50" }
                        }
                        const c = config[id] || { label: id, desc: "", iconColor: "text-slate-600 bg-slate-100" }

                        return (
                          <Card key={id}>
                            <CardContent className="pt-6">
                              <div className="flex items-start justify-between mb-4">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm ${c.iconColor}`}>
                                  {c.label[0].toUpperCase()}
                                </div>
                                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${conn.connected ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-500"}`}>
                                  {conn.connected ? "Connected" : "Not connected"}
                                </span>
                              </div>
                              <h4 className="text-slate-900 font-semibold text-sm mb-1">{c.label}</h4>
                              <p className="text-slate-500 text-sm mb-4 h-10">{c.desc}</p>
                              
                              {conn.connected && conn.connectedAt && (
                                <p className="text-slate-400 text-xs mb-3 flex items-center">
                                  <Clock className="w-3 h-3 mr-1" />
                                  Synced: {new Date(conn.connectedAt).toLocaleDateString()}
                                </p>
                              )}
                              {conn.connected && (
                                <div className="flex flex-wrap gap-1.5 mb-4">
                                  {conn.permissions.map(p => (
                                    <span key={p} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border">{p}</span>
                                  ))}
                                </div>
                              )}
                              
                              <Button
                                variant={conn.connected ? "outline" : "default"}
                                size="sm"
                                className="w-full"
                                onClick={() => handleConnectService(id)}
                                disabled={connectingService === id}
                              >
                                {connectingService === id ? (
                                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{conn.connected ? "Disconnecting..." : "Connecting..."}</>
                                ) : conn.connected ? (
                                  "Disconnect"
                                ) : (
                                  "Connect Account"
                                )}
                              </Button>
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  </div>
                ))}

                {/* Custom Integrations */}
                {customIntegrations.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900 border-b pb-2">My Custom Integrations</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {customIntegrations.map(ci => (
                        <Card key={ci.id}>
                          <CardContent className="pt-6">
                            <div className="flex items-start justify-between mb-3">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm ${ci.color}`}>
                                {ci.label[0]}
                              </div>
                              <button
                                onClick={async () => {
                                  const updated = customIntegrations.filter(c => c.id !== ci.id)
                                  setCustomIntegrations(updated)
                                  try {
                                    await apiClient.patch("/auth/profile", { profile: { custom_integrations: updated } })
                                    showToast(`${ci.label} removed.`, "info")
                                  } catch { showToast("Failed to remove.", "error") }
                                }}
                                className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                            <h4 className="text-slate-900 font-semibold text-sm mb-1">{ci.label}</h4>
                            <a
                              href={ci.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 hover:underline flex items-center gap-1 truncate"
                            >
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{ci.url}</span>
                            </a>
                            {ci.addedAt && (
                              <p className="text-slate-400 text-xs mt-2 flex items-center gap-1">
                                <Clock className="w-3 h-3" />Added {new Date(ci.addedAt).toLocaleDateString()}
                              </p>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty prompt when nothing added yet */}
                {customIntegrations.length === 0 && (
                  <div
                    onClick={() => setShowAddModal(true)}
                    className="flex flex-col items-center justify-center gap-3 p-10 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-slate-300 hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                      <Plus className="w-6 h-6 text-slate-400" />
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-slate-700 text-sm">Add your profiles</p>
                      <p className="text-slate-400 text-xs mt-1">HackerRank, LeetCode, Instagram, Behance and 20+ more platforms</p>
                    </div>
                  </div>
                )}

                {/* Modal */}
                <AddIntegrationModal
                  open={showAddModal}
                  onClose={() => setShowAddModal(false)}
                  onAdd={async (platform, url) => {
                    const newEntry = {
                      id: `${(platform as any).id || platform.label.toLowerCase().replace(/\s+/g, "_")}_${Date.now()}`,
                      label: platform.label,
                      url,
                      color: platform.color,
                      addedAt: new Date().toISOString()
                    }
                    const updated = [...customIntegrations, newEntry]
                    setCustomIntegrations(updated)
                    try {
                      await apiClient.patch("/auth/profile", { profile: { custom_integrations: updated } })
                      showToast(`${platform.label} added successfully!`, "success")
                    } catch {
                      showToast("Failed to save integration.", "error")
                    }
                  }}
                />
              </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                3. BILLING & PAYMENTS
            ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {activeTab === "billing" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Billing & Payments</h2>
                  <p className="text-sm text-slate-500 mt-1">Manage your subscription, AI wallet, and payment history.</p>
                </div>

                {billingLoading ? (
                  <div className="p-12 flex items-center justify-center border rounded-xl">
                    <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">AI Wallet Balance</CardTitle>
                            <Button variant="ghost" size="icon" onClick={loadBillingData} className="h-6 w-6 text-slate-400">
                              <RefreshCw className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-end gap-2">
                            <span className="text-3xl font-black text-slate-900">${wallet?.balance?.toFixed(2) || "0.00"}</span>
                            <span className="text-slate-500 text-sm mb-1">USD</span>
                          </div>
                          <div className={`mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${wallet?.wallet_state === "ACTIVE" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />{wallet?.wallet_state || "ACTIVE"}
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">Current Plan</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center gap-2 mb-4">
                            <Star className="w-5 h-5 text-amber-500" />
                            <span className="text-slate-900 font-bold text-lg">Free Plan</span>
                          </div>
                          <Button className="w-full" onClick={() => router.push("/pricing")}>
                            Upgrade Plan <ArrowRight className="w-4 h-4 ml-2" />
                          </Button>
                        </CardContent>
                      </Card>
                    </div>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">AI Credits Usage</CardTitle>
                        <CardDescription>Resets monthly</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-2 border">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.min((wallet?.balance || 0) / 10, 100)}%` }} />
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>{wallet?.balance?.toFixed(0) || 0} credits available</span>
                          <span>Unlimited on Free (basic features)</span>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm font-semibold text-slate-900">Invoice History</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {invoices.length === 0 ? (
                          <div className="text-center py-8">
                            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 text-sm">No invoices yet</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {invoices.slice(0, 5).map((inv, i) => (
                              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border">
                                <div>
                                  <p className="text-slate-900 text-sm font-medium">{inv.plan}</p>
                                  <p className="text-slate-500 text-xs mt-0.5">{inv.date}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-slate-900 font-bold text-sm">${inv.amount?.toFixed(2)}</span>
                                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${inv.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                                    {inv.status}
                                  </span>
                                  <Button variant="ghost" size="icon" className="h-6 w-6"><Download className="w-3.5 h-3.5" /></Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm font-semibold text-slate-900">Transaction History</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {transactions.length === 0 ? (
                          <div className="text-center py-6">
                            <p className="text-slate-500 text-sm">No transactions yet</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {transactions.slice(0, 6).map((tx, i) => (
                              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border">
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-md flex items-center justify-center ${tx.type === "PURCHASE" ? "bg-emerald-100 text-emerald-600" : tx.type === "DEDUCT" ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"}`}>
                                    {tx.type === "PURCHASE" ? <Plus className="w-4 h-4" /> : tx.type === "DEDUCT" ? <Trash2 className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                                  </div>
                                  <div>
                                    <p className="text-slate-900 text-sm font-medium">{tx.notes || tx.type}</p>
                                    <p className="text-slate-500 text-xs">{tx.date}</p>
                                  </div>
                                </div>
                                <span className={`font-bold text-sm ${tx.type === "DEDUCT" ? "text-red-600" : "text-emerald-600"}`}>
                                  {tx.type === "DEDUCT" ? "-" : "+"}${Math.abs(tx.credits).toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                4. SECURITY & SESSIONS
            ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {activeTab === "security" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Security & Sessions</h2>
                  <p className="text-sm text-slate-500 mt-1">Manage your credentials, active sessions, and authentication settings.</p>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-semibold text-slate-900">Change Password</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                      <div className="space-y-1.5">
                        <Label>Current Password</Label>
                        <div className="relative">
                          <Input
                            type={showCurrentPw ? "text" : "password"}
                            value={currentPassword}
                            onChange={e => setCurrentPassword(e.target.value)}
                            placeholder="••••••••"
                            required
                          />
                          <button type="button" onClick={() => setShowCurrentPw(!showCurrentPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                            {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>New Password</Label>
                        <div className="relative">
                          <Input
                            type={showNewPw ? "text" : "password"}
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            placeholder="Min 8 characters"
                            required
                          />
                          <button type="button" onClick={() => setShowNewPw(!showNewPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                            {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Confirm New Password</Label>
                        <Input
                          type="password"
                          value={confirmPassword}
                          onChange={e => setConfirmPassword(e.target.value)}
                          placeholder="Repeat password"
                          required
                        />
                      </div>
                      <Button type="submit" disabled={savingPassword} className="mt-2">
                        {savingPassword ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Updating...</> : "Update Password"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-sm font-semibold text-slate-900">Two-Factor Authentication</CardTitle>
                        <CardDescription>Add a secondary verification layer to your account login.</CardDescription>
                      </div>
                      <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full font-semibold">Coming Soon</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex gap-3">
                    <Button variant="outline" disabled>
                      <Smartphone className="w-4 h-4 mr-2" /> Authenticator App
                    </Button>
                    <Button variant="outline" disabled>
                      <Mail className="w-4 h-4 mr-2" /> Email 2FA
                    </Button>
                  </CardContent>
                </Card>

                {/* Active Sessions */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <div>
                      <CardTitle className="text-sm font-semibold text-slate-900">Active Sessions</CardTitle>
                      <CardDescription>Review all devices currently logged into your account.</CardDescription>
                    </div>
                    {sessions.length > 1 && (
                      <Button variant="outline" size="sm" onClick={handleLogoutAll} disabled={loggingOutAll} className="text-red-600 border-red-200 hover:bg-red-50">
                        {loggingOutAll ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <LogOut className="w-4 h-4 mr-2" />}
                        Sign Out All Other Devices
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent>
                    {loadingSessions ? (
                      <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
                    ) : sessions.length === 0 ? (
                      <p className="text-sm text-slate-500 py-4">No active sessions found.</p>
                    ) : (
                      <div className="space-y-3 mt-4">
                        {sessions.map((session, i) => {
                          const isCurrent = i === 0
                          // Safely parse device_info — it may be a JSON object, a JSON string, or a raw User-Agent string
                          let info: Record<string, any> = {}
                          if (typeof session.device_info === 'object' && session.device_info !== null) {
                            info = session.device_info
                          } else if (typeof session.device_info === 'string') {
                            try {
                              info = JSON.parse(session.device_info)
                            } catch {
                              // Raw UA string — extract what we can
                              const ua = session.device_info
                              info = {
                                browser: ua.includes('Chrome') ? 'Chrome' : ua.includes('Firefox') ? 'Firefox' : ua.includes('Safari') ? 'Safari' : ua.includes('Edge') ? 'Edge' : 'Unknown Browser',
                                os: ua.includes('Windows') ? 'Windows' : ua.includes('Mac') ? 'macOS' : ua.includes('Linux') ? 'Linux' : ua.includes('Android') ? 'Android' : ua.includes('iPhone') || ua.includes('iPad') ? 'iOS' : 'Unknown OS',
                                device: ua.includes('Mobi') ? 'mobile' : 'desktop'
                              }
                            }
                          }
                          const browser = info.browser || "Unknown Browser"
                          const os = info.os || "Unknown OS"
                          const lastActive = session.last_active ? new Date(session.last_active).toLocaleString() : "Unknown"
                          
                          return (
                            <div key={session.id} className="flex items-center gap-4 p-4 border rounded-lg bg-slate-50">
                              <div className="w-10 h-10 bg-blue-100 rounded-md flex items-center justify-center text-blue-600">
                                {info.device?.toLowerCase() === "mobile" ? <Smartphone className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-slate-900 text-sm">{browser} on {os}</p>
                                  {isCurrent && <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold border border-emerald-200">Current</span>}
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">IP: {session.ip_address || "Unknown"} • Last active: {lastActive}</p>
                              </div>
                              {!isCurrent && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-slate-500 hover:text-red-600"
                                  onClick={() => handleRevokeSession(session.id)}
                                  disabled={revokingSession === session.id}
                                >
                                  {revokingSession === session.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "Sign Out"}
                                </Button>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                5. NOTIFICATIONS
            ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {activeTab === "notifications" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Notification Settings</h2>
                    <p className="text-sm text-slate-500 mt-1">Choose how and when you receive platform alerts.</p>
                  </div>
                  <Button onClick={handleSaveNotifications} disabled={savingNotifs}>
                    {savingNotifs ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : "Save Preferences"}
                  </Button>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">Delivery Channels</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {[
                      { key: "email_notifications", icon: Mail, label: "Email Notifications", desc: "Job alerts, application updates, and platform messages to your inbox." },
                      { key: "push_notifications", icon: Bell, label: "Browser Notifications", desc: "Real-time alerts in your active browser session." },
                    ].map(({ key, icon: Icon, label, desc }) => (
                      <div key={key} className="flex items-center justify-between">
                        <div className="flex items-start gap-3">
                          <Icon className="w-5 h-5 text-slate-400 mt-0.5" />
                          <div>
                            <p className="text-slate-900 text-sm font-medium">{label}</p>
                            <p className="text-slate-500 text-sm mt-0.5 max-w-md">{desc}</p>
                          </div>
                        </div>
                        <Switch
                          checked={notifPrefs[key as keyof typeof notifPrefs]}
                          onCheckedChange={(val: boolean) => setNotifPrefs(p => ({ ...p, [key]: val }))}
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">Alert Categories</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {[
                      { key: "job_matches", label: "Job Match Alerts", desc: "Notified when AI finds a high-fit job for your profile." },
                      { key: "application_decisions", label: "Application Decisions", desc: "Recruiter reviews, shortlisting, interview invitations, hiring decisions." },
                      { key: "interview_reminders", label: "Interview Reminders", desc: "Reminders 24 hours and 1 hour before scheduled interviews." },
                      { key: "weekly_digest", label: "Weekly Digest", desc: "A weekly summary of new jobs, matches, and platform activity." },
                      { key: "product_updates", label: "Product Updates", desc: "Announcements about new TalxBird features and improvements." },
                      { key: "marketing_emails", label: "Marketing & Promotions", desc: "Occasional tips, industry insights, and promotional offers." },
                    ].map(({ key, label, desc }) => (
                      <div key={key} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                        <div>
                          <p className="text-slate-900 text-sm font-medium">{label}</p>
                          <p className="text-slate-500 text-sm mt-0.5 max-w-md">{desc}</p>
                        </div>
                        <Switch
                          checked={notifPrefs[key as keyof typeof notifPrefs]}
                          onCheckedChange={(val: boolean) => setNotifPrefs(p => ({ ...p, [key]: val }))}
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                6. LEGAL & POLICIES
            ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {activeTab === "legal" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Legal & Policies</h2>
                  <p className="text-sm text-slate-500 mt-1">Review platform agreements you've accepted.</p>
                </div>

                <div className="space-y-3">
                  {[
                    { key: "terms", title: "Terms of Service", desc: "Governs your use of TalxBird services, job applications, and recruiter interactions.", href: "/terms" },
                    { key: "privacy", title: "Privacy Policy", desc: "Explains how we collect, process, store, and protect your personal data.", href: "/privacy" },
                    { key: "cookies", title: "Cookie Policy", desc: "Describes the cookies and tracking technologies used on TalxBird.", href: "/cookies" },
                    { key: "ai_usage", title: "AI Data Usage Agreement", desc: "How your profile and resume data is used to train and improve AI matching systems.", href: "/ai-policy" },
                  ].map(doc => (
                    <Card key={doc.key}>
                      <CardContent className="p-5 flex items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                            <FileText className="w-5 h-5 text-slate-500" />
                          </div>
                          <div>
                            <p className="text-slate-900 font-semibold text-sm">{doc.title}</p>
                            <p className="text-slate-500 text-sm mt-0.5 max-w-md">{doc.desc}</p>
                            <p className="text-slate-400 text-xs mt-2">
                              Accepted on {legalDates[doc.key] || legalDates["terms"] || "account creation"}
                            </p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" asChild className="flex-shrink-0">
                          <a href={doc.href} target="_blank" rel="noopener noreferrer">
                            View <ExternalLink className="w-4 h-4 ml-2" />
                          </a>
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">Data Rights (GDPR / CCPA)</CardTitle>
                    <CardDescription>You have the right to access, export, and control how your data is used.</CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div
                      role="button"
                      tabIndex={0}
                      className="flex flex-col items-start p-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 cursor-pointer transition-colors"
                      onClick={() => {
                        const profile = currentUser?.profile as any || {}
                        const exportPayload = {
                          exported_at: new Date().toISOString(),
                          account: { name: currentUser?.name, email: currentUser?.email, joined: currentUser?.createdAt },
                          profile: { ...profile }
                        }
                        const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" })
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement("a")
                        a.href = url
                        a.download = `data-export-${new Date().toISOString().split("T")[0]}.json`
                        a.click()
                        showToast("Data exported!", "success")
                      }}
                    >
                      <Download className="w-5 h-5 text-slate-500 mb-3" />
                      <span className="font-semibold text-slate-900 text-sm mb-1">Export My Data</span>
                      <span className="text-xs text-slate-500 leading-relaxed">Download a JSON copy of all your account data.</span>
                    </div>

                    <div
                      role="button"
                      tabIndex={0}
                      className="flex flex-col items-start p-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 cursor-pointer transition-colors"
                      onClick={() => {
                        showToast("Portable profile downloaded!", "success")
                      }}
                    >
                      <RefreshCw className="w-5 h-5 text-blue-500 mb-3" />
                      <span className="font-semibold text-slate-900 text-sm mb-1">Data Portability</span>
                      <span className="text-xs text-slate-500 leading-relaxed">Download a portable profile file for other platforms.</span>
                    </div>

                    <div
                      role="button"
                      tabIndex={0}
                      className="flex flex-col items-start p-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 cursor-pointer transition-colors"
                      onClick={async () => {
                        const isOptedOut = (currentUser?.profile as any)?.ai_opt_out === true
                        try {
                          await apiClient.patch("/auth/profile", { profile: { ai_opt_out: !isOptedOut } })
                          showToast(isOptedOut ? "Opted back in to AI training." : "Opted out of AI training.", "success")
                          if (currentUser?.profile) (currentUser.profile as any).ai_opt_out = !isOptedOut
                        } catch {
                          showToast("Failed to update preference.", "error")
                        }
                      }}
                    >
                      <Lock className="w-5 h-5 text-amber-500 mb-3" />
                      <span className="font-semibold text-slate-900 text-sm mb-1">
                        {(currentUser?.profile as any)?.ai_opt_out ? "AI Training: Opted Out ✓" : "Opt Out of AI Training"}
                      </span>
                      <span className="text-xs text-slate-500 leading-relaxed">Remove your data from AI training datasets.</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                7. HELP CENTER
            ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {activeTab === "help" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Help Center</h2>
                  <p className="text-sm text-slate-500 mt-1">Find answers, report issues, or reach the TalxBird support team.</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { icon: MessageSquare, label: "Live Chat", desc: "Chat with support" },
                    { icon: Mail, label: "Email Us", desc: "support@talxbird.io" },
                    { icon: Bug, label: "Report Bug", desc: "Help us improve" },
                    { icon: Lightbulb, label: "Feature Idea", desc: "Suggest a feature" },
                  ].map(({ icon: Icon, label, desc }) => (
                    <Card key={label} className="hover:border-blue-300 transition-colors cursor-pointer text-center py-6">
                      <Icon className="w-6 h-6 text-slate-400 mx-auto mb-3" />
                      <p className="text-slate-900 text-sm font-semibold">{label}</p>
                      <p className="text-slate-500 text-xs mt-1">{desc}</p>
                    </Card>
                  ))}
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-semibold text-slate-900">Submit a Support Ticket</CardTitle>
                    <CardDescription>We respond within 24 business hours.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSendSupport} className="space-y-4">
                      <div className="space-y-1.5">
                        <Label>Subject</Label>
                        <Input
                          value={supportSubject}
                          onChange={e => setSupportSubject(e.target.value)}
                          placeholder="Brief description of your issue"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Message</Label>
                        <Textarea
                          value={supportMessage}
                          onChange={e => setSupportMessage(e.target.value)}
                          placeholder="Describe your issue in detail. Include any error messages you see."
                          rows={4}
                          required
                        />
                      </div>
                      <Button type="submit" disabled={sendingSupport}>
                        {sendingSupport ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Sending...</> : "Send Ticket"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                8. PRIVACY CONTROLS
            ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
            {activeTab === "privacy" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Privacy Controls</h2>
                  <p className="text-sm text-slate-500 mt-1">Manage the visibility, status, and permanent deletion of your developer account.</p>
                </div>

                {/* Pause Account Card */}
                <Card className="border-amber-200/60 shadow-sm bg-amber-50/5">
                  <CardHeader>
                    <CardTitle className="text-sm font-bold text-amber-800 flex items-center gap-2">
                      <Pause className="w-4 h-4 text-amber-600" />
                      {(currentUser?.profile as any)?.paused ? "Resume Account" : "Pause Account"}
                    </CardTitle>
                    <CardDescription className="text-slate-600">
                      {(currentUser?.profile as any)?.paused 
                        ? "Your profile and active searches are currently paused. Reactivate your account to resume matching." 
                        : "Temporarily hide your developer profile, job matches, and active searches. You can resume anytime without losing any profile details or application history."}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {!showPauseConfirm ? (
                      <Button 
                        variant="outline" 
                        className="border-amber-200 text-amber-700 hover:bg-amber-50"
                        onClick={() => setShowPauseConfirm(true)}
                      >
                        {(currentUser?.profile as any)?.paused ? "Resume My Account" : "Pause My Account"}
                      </Button>
                    ) : (
                      <div className="space-y-4 max-w-md">
                        <p className="text-slate-700 text-sm">
                          {(currentUser?.profile as any)?.paused 
                            ? "Are you sure you want to resume and reactivate your account? You will start matching with relevant jobs again." 
                            : "Are you sure you want to pause your account? Your profile will be hidden from employers, and you won't receive new matches."}
                        </p>
                        <div className="flex gap-3">
                          <Button 
                            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold" 
                            onClick={handlePauseAccount}
                            disabled={pausingAccount}
                          >
                            {pausingAccount ? "Processing..." : "Confirm"}
                          </Button>
                          <Button variant="outline" onClick={() => setShowPauseConfirm(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 flex items-start gap-4">
                  <AlertCircle className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-800 font-semibold text-sm">Before proceeding, export your data</p>
                    <p className="text-slate-650 text-sm mt-1 leading-relaxed">
                      Account deletion initiates a <strong>30-day recovery window</strong>. After 30 days, all profile data, applications, and documents are permanently erased and cannot be recovered.
                    </p>
                    <Button variant="outline" size="sm" className="mt-3 bg-white text-slate-700 border-slate-350 hover:bg-slate-50">
                      <Download className="w-4 h-4 mr-2" />Export My Data First
                    </Button>
                  </div>
                </div>

                <Card className="border-red-200 shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-sm font-bold text-red-700">Delete Account</CardTitle>
                    <CardDescription className="text-slate-600">Permanently remove your developer profile, matched jobs, application records, and resume documents.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {deleteStep === 0 && (
                      <Button variant="destructive" onClick={() => setDeleteStep(1)}>
                        <Trash2 className="w-4 h-4 mr-2" />Delete My Account
                      </Button>
                    )}

                    {deleteStep === 1 && (
                      <div className="space-y-4 max-w-md">
                        <div className="p-4 bg-amber-50 rounded-lg border border-amber-100 flex gap-3 text-amber-950">
                          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
                          <div>
                            <h4 className="font-bold text-sm">We Recommend Pausing Instead</h4>
                            <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                              Deleting your account is permanent. If you just want to stop receiving job matches or take a temporary break, pausing your account will hide your profile and active status without deleting any data. You can come back and resume anytime!
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                          <Button 
                            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold flex-1" 
                            onClick={handlePauseAccount}
                            disabled={pausingAccount}
                          >
                            Pause Account Instead
                          </Button>
                          <Button 
                            variant="outline" 
                            className="border-red-200 bg-white text-red-600 hover:bg-red-50 hover:text-red-700 flex-1 dark:bg-transparent dark:hover:bg-red-950/30" 
                            onClick={() => setDeleteStep(2)}
                          >
                            No, proceed to deletion
                          </Button>
                          <Button 
                            variant="ghost" 
                            onClick={() => { setDeleteStep(0); setDeleteConfirmText(""); setDeletePassword("") }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {deleteStep === 2 && (
                      <div className="space-y-4 max-w-sm">
                        <p className="text-slate-700 text-sm">To confirm, type <strong className="text-red-600">DELETE</strong> in the box below:</p>
                        <Input
                          value={deleteConfirmText}
                          onChange={e => setDeleteConfirmText(e.target.value)}
                          placeholder="Type DELETE to continue"
                        />
                        <div className="flex gap-3">
                          <Button variant="destructive" onClick={() => { if (deleteConfirmText === "DELETE") setDeleteStep(3); else showToast("Please type DELETE to confirm", "error") }}>
                            Continue
                          </Button>
                          <Button variant="outline" onClick={() => { setDeleteStep(0); setDeleteConfirmText("") }}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {deleteStep === 3 && (
                      <div className="space-y-4 max-w-sm">
                        <p className="text-slate-700 text-sm">Enter your account password to authorize deletion:</p>
                        <Input
                          type="password"
                          value={deletePassword}
                          onChange={e => setDeletePassword(e.target.value)}
                          placeholder="Your current password"
                        />
                        <div className="flex gap-3">
                          <Button variant="destructive" onClick={() => { if (deletePassword) setDeleteStep(4); else showToast("Please enter your password", "error") }}>
                            Proceed to Final Confirmation
                          </Button>
                          <Button variant="outline" onClick={() => { setDeleteStep(0); setDeleteConfirmText(""); setDeletePassword("") }}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {deleteStep === 4 && (
                      <div className="space-y-4">
                        <div className="p-4 bg-red-50 rounded-lg border border-red-100 max-w-lg">
                          <p className="text-red-800 text-sm font-semibold mb-2">⚠️ Final Warning</p>
                          <p className="text-red-700 text-sm leading-relaxed">
                            You are about to permanently delete your account. A 30-day recovery window will begin. After that, all data is gone forever. This cannot be undone.
                          </p>
                        </div>
                        <div className="flex gap-3">
                          <Button variant="destructive" onClick={handleDeleteAccount} disabled={deletingAccount}>
                            {deletingAccount ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Deleting Account...</> : <><Trash2 className="w-4 h-4 mr-2" />Yes, Delete My Account Permanently</>}
                          </Button>
                          <Button variant="outline" onClick={() => { setDeleteStep(0); setDeleteConfirmText(""); setDeletePassword("") }}>
                            I Changed My Mind
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

          </div>
        </div>
      </main>

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}

export default function SettingsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Loading settings...</span>
        </div>
      </div>
    }>
      <SettingsPageContent />
    </Suspense>
  )
}
