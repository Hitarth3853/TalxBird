"use client"

import { apiClient } from "@/lib/api-client"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Plus, Search, Megaphone, Loader2, Play, Pause, Archive, Copy, Edit2, 
  Trash2, ChevronDown, CheckSquare, Square, Filter, Eye, MousePointerClick, 
  BarChart2, DollarSign, Wallet, ArrowUpRight, CheckCircle2, ShieldAlert, Clock
} from "lucide-react"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { useRouter } from "next/navigation"
import CampaignBuilder from "./campaign-builder"

const CAMPAIGN_TYPES = [
  { id: "all", label: "All Formats" },
  { id: "banner", label: "Banner Campaigns" },
  { id: "sponsored_job", label: "Sponsored Jobs" },
  { id: "featured_organization", label: "Featured Organizations" },
  { id: "homepage_promotion", label: "Homepage Promotions" },
  { id: "newsletter_sponsorship", label: "Newsletter Sponsorships" },
  { id: "event_promotion", label: "Event Promotions" },
  { id: "product_promotion", label: "Product Promotions" }
]

const CAMPAIGN_STATUSES = [
  { id: "all", label: "All Statuses" },
  { id: "ACTIVE", label: "Active" },
  { id: "SCHEDULED", label: "Scheduled" },
  { id: "WAITING_CONFIRMATION", label: "Pending Confirmation" },
  { id: "WAITING_PAYMENT", label: "Waiting Payment" },
  { id: "AI_REVIEW", label: "AI Safety Review" },
  { id: "ADMIN_REVIEW", label: "Admin Review" },
  { id: "APPROVED", label: "Approved" },
  { id: "PAUSED", label: "Paused" },
  { id: "DRAFT", label: "Draft" },
  { id: "REJECTED", label: "Rejected" },
  { id: "CANCELLED", label: "Cancelled" },
  { id: "COMPLETED", label: "Completed" },
  { id: "ARCHIVED", label: "Archived" }
]

export default function CampaignsListPage() {
  const router = useRouter()
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refetchTrigger, setRefetchTrigger] = useState(0)
  
  // Builder state
  const [isBuilderOpen, setIsBuilderOpen] = useState(false)
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null)

  // Filters state
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")

  // Selected campaigns for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Action status loading states
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)
  const [bulkActionLoading, setBulkActionLoading] = useState(false)

  // Wallet State
  const [walletBalance, setWalletBalance] = useState<number>(1250.00)

  // Timeline State
  const [timelineCampaignId, setTimelineCampaignId] = useState<string | null>(null)
  const [timelineEvents, setTimelineEvents] = useState<any[]>([])
  const [timelineLoading, setTimelineLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    apiClient.get("/advertisers/campaigns")
      .then(data => {
        if (Array.isArray(data)) {
          setCampaigns(data)
        }
      })
      .catch(err => console.error("Error fetching campaigns:", err))
      .finally(() => setLoading(false))
  }, [refetchTrigger])

  useEffect(() => {
    apiClient.get("/payments/wallet")
      .then(data => {
        if (data && typeof data.balance === 'number') {
          setWalletBalance(data.balance)
        }
      })
      .catch(err => console.error("Error fetching wallet balance:", err))
  }, [refetchTrigger])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE": return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
      case "SCHEDULED": return "bg-sky-500/10 text-sky-400 border-sky-500/20"
      case "WAITING_CONFIRMATION": return "bg-purple-500/15 text-purple-400 border-purple-500/30 animate-pulse"
      case "WAITING_PAYMENT": return "bg-pink-500/10 text-pink-400 border-pink-500/20"
      case "AI_REVIEW": return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20 animate-pulse"
      case "ADMIN_REVIEW": return "bg-amber-500/10 text-amber-400 border-amber-500/20"
      case "APPROVED": return "bg-teal-500/10 text-teal-400 border-teal-500/20"
      case "PAUSED": return "bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
      case "DRAFT": return "bg-slate-500/10 text-slate-400 border-slate-500/20"
      case "REJECTED": return "bg-rose-500/10 text-rose-400 border-rose-500/20"
      case "CANCELLED": return "bg-red-500/10 text-red-400 border-red-500/20"
      case "COMPLETED": return "bg-zinc-800 text-zinc-400 border-zinc-700"
      case "ARCHIVED": return "bg-zinc-850 text-zinc-500 border-zinc-800"
      default: return "bg-slate-500/10 text-slate-400 border border-slate-500/20"
    }
  }

  const getCampaignTypeLabel = (type: string) => {
    const matched = CAMPAIGN_TYPES.find(t => t.id === type)
    return matched ? matched.label : type
  }

  // --- Campaign Operations ---
  
  const handleToggleStatus = async (c: any) => {
    const nextStatus = c.status === "ACTIVE" ? "PAUSED" : "ACTIVE"
    setActionLoadingId(c.id)
    try {
      await apiClient.put(`/advertisers/campaigns/${c.id}`, { status: nextStatus })
      setRefetchTrigger(prev => prev + 1)
    } catch (err) {
      console.error(err)
      alert("Error toggling campaign status")
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleDuplicate = async (id: string) => {
    setActionLoadingId(id)
    try {
      await apiClient.post(`/advertisers/campaigns/${id}/duplicate`)
      setRefetchTrigger(prev => prev + 1)
    } catch (err) {
      console.error(err)
      alert("Error duplicating campaign")
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleArchive = async (id: string) => {
    if (!confirm("Are you sure you want to archive this campaign? It will cease active promotion.")) return
    setActionLoadingId(id)
    try {
      await apiClient.delete(`/advertisers/campaigns/${id}`)
      setRefetchTrigger(prev => prev + 1)
    } catch (err) {
      console.error(err)
      alert("Error archiving campaign")
    } finally {
      setActionLoadingId(null)
    }
  }

  // --- Reservation Payments ---

  const handleConfirmReservation = async (id: string) => {
    setActionLoadingId(id)
    try {
      await apiClient.post(`/advertisers/campaigns/${id}/confirm-reservation`)
      setRefetchTrigger(prev => prev + 1)
      alert("Reservation paid and slots secured successfully!")
    } catch (err: any) {
      console.error(err)
      alert(err?.detail || "Error confirming reservation. Please check your wallet credits.")
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleCancelReservation = async (id: string) => {
    if (!confirm("Are you sure you want to cancel this reservation? If paid, credits will be refunded to your wallet.")) return
    setActionLoadingId(id)
    try {
      await apiClient.post(`/advertisers/campaigns/${id}/cancel-reservation`)
      setRefetchTrigger(prev => prev + 1)
      alert("Reservation cancelled.")
    } catch (err) {
      console.error(err)
      alert("Error cancelling reservation")
    } finally {
      setActionLoadingId(null)
    }
  }

  // --- View Timeline ---

  const handleViewTimeline = async (id: string) => {
    setTimelineCampaignId(id)
    setTimelineLoading(true)
    try {
      const data = await apiClient.get(`/advertisers/campaigns/${id}/delivery-timeline`)
      if (data && Array.isArray(data.timeline)) {
        setTimelineEvents(data.timeline)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setTimelineLoading(false)
    }
  }

  // --- Bulk Actions ---

  const handleSelectAll = () => {
    if (selectedIds.length === filteredCampaigns.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(filteredCampaigns.map(c => c.id))
    }
  }

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  const handleBulkAction = async (action: "PAUSE" | "ACTIVATE" | "ARCHIVE") => {
    if (selectedIds.length === 0) return
    if (action === "ARCHIVE" && !confirm(`Are you sure you want to archive ${selectedIds.length} campaigns?`)) return
    
    setBulkActionLoading(true)
    try {
      await apiClient.post("/advertisers/campaigns/bulk-action", {
        campaign_ids: selectedIds,
        action: action
      })
      setSelectedIds([])
      setRefetchTrigger(prev => prev + 1)
    } catch (err) {
      console.error(err)
      alert("Error applying bulk action")
    } finally {
      setBulkActionLoading(false)
    }
  }

  // --- Filtering Logic ---
  const filteredCampaigns = campaigns.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (c.creatives?.[0]?.headline || "").toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || c.status === statusFilter
    const matchesType = typeFilter === "all" || c.campaign_type === typeFilter
    return matchesSearch && matchesStatus && matchesType
  })

  // --- Metrics Aggregations ---
  const totalImpressions = filteredCampaigns.reduce((acc, c) => acc + (c.analytics?.impressions || 0), 0)
  const totalClicks = filteredCampaigns.reduce((acc, c) => acc + (c.analytics?.clicks || 0), 0)
  const totalSpend = filteredCampaigns.reduce((acc, c) => acc + (c.spent_budget || 0), 0)
  const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0.0

  if (isBuilderOpen) {
    return (
      <CampaignBuilder 
        campaignIdProp={editingCampaignId} 
        onClose={() => {
          setIsBuilderOpen(false)
          setEditingCampaignId(null)
          setRefetchTrigger(prev => prev + 1)
        }} 
      />
    )
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-white">
            Ad Campaign Manager
          </h2>
          <p className="text-slate-400 mt-1">
            Build, reserve slots, and schedule targeted promotional campaigns.
          </p>
        </div>
        <Button onClick={() => { setEditingCampaignId(null); setIsBuilderOpen(true); }} className="bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black shadow-[0_0_20px_rgba(249,115,198,0.3)] hover:scale-[1.02] transition-all">
          <Plus className="w-4.5 h-4.5 mr-2 stroke-[3]" />
          New Campaign
        </Button>
      </div>

      {/* Metrics Bar */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-4">
          <CardHeader className="p-0 pb-1.5 flex flex-row items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Impressions</span>
            <Eye className="w-3.5 h-3.5 text-slate-500" />
          </CardHeader>
          <div className="text-xl font-extrabold text-white">{totalImpressions.toLocaleString()}</div>
        </Card>
        <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-4">
          <CardHeader className="p-0 pb-1.5 flex flex-row items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Clicks Generated</span>
            <MousePointerClick className="w-3.5 h-3.5 text-slate-500" />
          </CardHeader>
          <div className="text-xl font-extrabold text-white">{totalClicks.toLocaleString()}</div>
        </Card>
        <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-4">
          <CardHeader className="p-0 pb-1.5 flex flex-row items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Avg CTR</span>
            <BarChart2 className="w-3.5 h-3.5 text-[#f973c6]" />
          </CardHeader>
          <div className="text-xl font-extrabold text-emerald-400">{avgCTR.toFixed(2)}%</div>
        </Card>
        <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-4">
          <CardHeader className="p-0 pb-1.5 flex flex-row items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Spend Analytics</span>
            <DollarSign className="w-3.5 h-3.5 text-slate-500" />
          </CardHeader>
          <div className="text-xl font-extrabold text-white">${totalSpend.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
        </Card>
        <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-[#f973c6]/20 p-4 col-span-2 lg:col-span-1 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-12 h-12 bg-[#f973c6]/5 rounded-full blur-md" />
          <CardHeader className="p-0 pb-1.5 flex flex-row items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wallet Credits</span>
            <Wallet className="w-3.5 h-3.5 text-[#f973c6]" />
          </CardHeader>
          <div className="text-xl font-extrabold text-[#f973c6]">${walletBalance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
        </Card>
      </div>

      {/* Campaign List Workspace */}
      <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 overflow-hidden shadow-md">
        
        {/* Filters and Search Panel */}
        <div className="p-6 border-b border-white/10 space-y-4">
          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
            
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Search by campaign name or headline..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl" 
              />
            </div>

            {/* Campaign Type Dropdown */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-slate-300 px-3.5 py-2.5 outline-none cursor-pointer focus:border-[#f973c6] transition-colors"
              >
                {CAMPAIGN_TYPES.map(t => (
                  <option key={t.id} value={t.id} className="bg-[#0d0a21] text-white font-semibold">{t.label}</option>
                ))}
              </select>
            </div>

            {/* Campaign Status Dropdown */}
            <div>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-slate-300 px-3.5 py-2.5 outline-none cursor-pointer focus:border-[#f973c6] transition-colors w-full md:w-auto"
              >
                {CAMPAIGN_STATUSES.map(s => (
                  <option key={s.id} value={s.id} className="bg-[#0d0a21] text-white font-semibold">{s.label}</option>
                ))}
              </select>
            </div>

          </div>

          {/* Bulk Actions Panel */}
          {selectedIds.length > 0 && (
            <div className="flex items-center justify-between p-3.5 bg-[#13112c]/60 border border-[#f973c6]/20 rounded-xl animate-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                <span className="text-[#f973c6]">{selectedIds.length}</span> campaigns selected
              </div>
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => handleBulkAction("PAUSE")} 
                  disabled={bulkActionLoading}
                  className="h-8 text-xs font-bold border-white/10 hover:bg-white/5 text-slate-300 gap-1.5"
                >
                  <Pause className="w-3.5 h-3.5" /> Pause
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => handleBulkAction("ACTIVATE")} 
                  disabled={bulkActionLoading}
                  className="h-8 text-xs font-bold border-white/10 hover:bg-white/5 text-slate-300 gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> Activate
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => handleBulkAction("ARCHIVE")} 
                  disabled={bulkActionLoading}
                  className="h-8 text-xs font-bold border-white/10 hover:bg-red-500/10 hover:border-red-500/20 text-rose-400 gap-1.5"
                >
                  <Archive className="w-3.5 h-3.5" /> Archive
                </Button>
              </div>
            </div>
          )}

        </div>

        {/* Tabular List Workspace */}
        <div className="p-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-24 gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-[#f973c6]" />
              <p className="text-slate-400 text-xs font-bold">Synchronizing index logs...</p>
            </div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="text-center p-20 max-w-md mx-auto">
              <Megaphone className="h-16 w-16 text-[#f973c6]/20 mx-auto mb-6" />
              <h3 className="text-xl font-bold text-white mb-2">No campaigns match filters</h3>
              <p className="text-slate-400 text-xs leading-relaxed mb-6">
                Try modifying your query tags or create your next campaign to target recruitment channels.
              </p>
              <Button onClick={() => { setEditingCampaignId(null); setIsBuilderOpen(true); }} className="bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black shadow-sm">
                Create Campaign
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-white/2">
                    <th className="p-4 pl-6 w-12">
                      <button onClick={handleSelectAll} className="text-slate-400 hover:text-white">
                        {selectedIds.length === filteredCampaigns.length ? (
                          <CheckSquare className="w-4 h-4 text-[#f973c6]" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </th>
                    <th className="p-4">Campaign Name & Type</th>
                    <th className="p-4">Status & Reservation Details</th>
                    <th className="p-4">Spend Tracker</th>
                    <th className="p-4">Telemetry Metrics</th>
                    <th className="p-4">Sparkline Trend</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm text-slate-300">
                  {filteredCampaigns.map((c) => {
                    const creative = c.creatives?.[0]
                    const isSelected = selectedIds.includes(c.id)
                    const isActionLoading = actionLoadingId === c.id
                    const progressPercent = c.total_budget > 0 ? (c.spent_budget / c.total_budget) * 100 : 0
                    
                    return (
                      <tr key={c.id} className={`hover:bg-white/2 transition-colors ${isSelected ? 'bg-[#13112c]/20' : ''}`}>
                        
                        {/* Checkbox selector */}
                        <td className="p-4 pl-6 valign-top pt-5">
                          <button onClick={() => handleSelectRow(c.id)} className="text-slate-400 hover:text-white">
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-[#f973c6]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </td>

                        {/* Name and Format */}
                        <td className="p-4 valign-top pt-5">
                          <div className="min-w-[180px]">
                            <button onClick={() => { setEditingCampaignId(c.id); setIsBuilderOpen(true); }} className="font-bold text-white text-sm hover:text-[#f973c6] transition-colors leading-tight">
                                {c.name}
                            </button>
                            <p className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-wider">
                              {getCampaignTypeLabel(c.campaign_type)}
                            </p>
                          </div>
                        </td>

                        {/* Status badge & Reservation Info */}
                        <td className="p-4 valign-top pt-5">
                          <div className="space-y-2 max-w-md">
                            <Badge variant="outline" className={`text-[10px] font-bold uppercase px-2.5 py-0.5 ${getStatusColor(c.status)}`}>
                              {c.status.replace("_", " ")}
                            </Badge>
                            {c.notes && c.status === "REJECTED" && (
                              <p className="text-[10px] text-rose-400 mt-1 italic max-w-xs">{c.notes}</p>
                            )}

                            {/* WAITING FOR RESERVATION & PAYMENT */}
                            {(c.status === "WAITING_CONFIRMATION" || c.status === "WAITING_PAYMENT" || c.status === "APPROVED") && (
                              <div className="p-3 bg-purple-950/40 border border-purple-500/20 rounded-xl space-y-2">
                                <div className="grid grid-cols-2 gap-2 text-[10px] text-purple-300">
                                  <div>
                                    <span className="font-bold">Queue Position:</span>{" "}
                                    <span className="text-white font-extrabold bg-purple-500/25 px-1.5 py-0.5 rounded">#{c.queue_position || 1}</span>
                                  </div>
                                  <div>
                                    <span className="font-bold">Wait Time:</span>{" "}
                                    <span className="text-white font-extrabold">
                                      {c.estimated_wait_time ? `${Math.round(c.estimated_wait_time / 86400)}d` : "Immediate"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="font-bold">Est Start:</span>{" "}
                                    <span className="text-white font-extrabold">
                                      {c.estimated_start_date ? new Date(c.estimated_start_date).toLocaleDateString() : "Immediate"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="font-bold">Daily Impr:</span>{" "}
                                    <span className="text-emerald-400 font-extrabold">{c.expected_daily_impressions?.toLocaleString() || "10,000"}</span>
                                  </div>
                                </div>
                                <div className="flex gap-2 pt-1">
                                  <Button
                                    size="sm"
                                    disabled={isActionLoading}
                                    onClick={() => handleConfirmReservation(c.id)}
                                    className="bg-purple-600 hover:bg-purple-700 text-white font-bold h-6 text-[10px] px-2"
                                  >
                                    Reserve & Pay (${c.total_budget})
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={isActionLoading}
                                    onClick={() => handleCancelReservation(c.id)}
                                    className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/5 h-6 text-[10px] px-2"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            )}

                            {/* SCHEDULED DETAILS */}
                            {c.status === "SCHEDULED" && (
                              <div className="p-3 bg-sky-950/40 border border-sky-500/20 rounded-xl space-y-1 text-[10px]">
                                <div className="flex justify-between text-sky-300">
                                  <span><span className="font-bold">Reservation ID:</span> <span className="font-mono text-white">{c.reservation_id || "Paid"}</span></span>
                                  <span><span className="font-bold">Pacing:</span> <span className="text-white uppercase">{c.pacing_mode || "Even"}</span></span>
                                </div>
                                <div className="text-slate-400">
                                  Starts: {c.estimated_start_date ? new Date(c.estimated_start_date).toLocaleDateString() : "Scheduled"}
                                </div>
                                <div className="pt-1 text-right">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={isActionLoading}
                                    onClick={() => handleCancelReservation(c.id)}
                                    className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/5 h-5 text-[9px] px-1.5"
                                  >
                                    Cancel & Refund
                                  </Button>
                                </div>
                              </div>
                            )}

                          </div>
                        </td>

                        {/* Spend progress bar */}
                        <td className="p-4 valign-top pt-5">
                          <div className="min-w-[150px] space-y-1.5">
                            <div className="flex justify-between text-xs font-semibold text-slate-400">
                              <span>${c.spent_budget.toLocaleString()}</span>
                              <span>of ${c.total_budget.toLocaleString()}</span>
                            </div>
                            <div className="h-1 w-full bg-slate-800 rounded overflow-hidden">
                              <div 
                                className={`h-full ${progressPercent > 90 ? 'bg-amber-500' : 'bg-[#f973c6]'}`} 
                                style={{ width: `${Math.min(progressPercent, 100)}%` }} 
                              />
                            </div>
                          </div>
                        </td>

                        {/* Telemetry Metrics */}
                        <td className="p-4 valign-top pt-5">
                          <div className="text-xs space-y-0.5 font-semibold text-slate-300">
                            <div><span className="text-slate-500">Impr:</span> {c.analytics?.impressions?.toLocaleString() || 0}</div>
                            <div><span className="text-slate-500">Clicks:</span> {c.analytics?.clicks?.toLocaleString() || 0}</div>
                            <div><span className="text-slate-500">CTR:</span> <span className="text-emerald-400">{c.analytics?.ctr || 0}%</span></div>
                          </div>
                        </td>

                        {/* SVG sparkline */}
                        <td className="p-4 valign-top pt-5">
                          <div className="w-16 h-8 flex items-end">
                            <svg className="w-full h-full text-[#f973c6]" viewBox="0 0 100 30" preserveAspectRatio="none">
                              <path 
                                d="M0,25 Q15,10 30,18 T60,5 T90,20 L100,20" 
                                fill="none" 
                                stroke="currentColor" 
                                strokeWidth="2" 
                                className={c.status === "ACTIVE" ? "stroke-[#f973c6]" : "stroke-slate-600"}
                              />
                            </svg>
                          </div>
                        </td>

                        {/* Action buttons */}
                        <td className="p-4 pr-6 text-right valign-top pt-4">
                          <div className="flex items-center justify-end gap-1">
                            
                            {/* Timeline Button */}
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => handleViewTimeline(c.id)}
                              className="h-8 w-8 text-slate-400 hover:text-white hover:bg-white/5"
                              title="View Delivery Timeline"
                            >
                              <Clock className="w-4 h-4" />
                            </Button>

                            {/* Pause/Play switch */}
                            {c.status !== "ARCHIVED" && c.status !== "DRAFT" && c.status !== "WAITING_CONFIRMATION" && c.status !== "WAITING_PAYMENT" && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                disabled={isActionLoading}
                                onClick={() => handleToggleStatus(c)}
                                className="h-8 w-8 text-slate-400 hover:text-white hover:bg-white/5"
                                title={c.status === "ACTIVE" ? "Pause Campaign" : "Activate Campaign"}
                              >
                                {isActionLoading ? (
                                  <Loader2 className="w-4 h-4 animate-spin text-[#f973c6]" />
                                ) : c.status === "ACTIVE" ? (
                                  <Pause className="w-4 h-4" />
                                ) : (
                                  <Play className="w-4 h-4" />
                                )}
                              </Button>
                            )}

                            {/* Edit link */}
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => { setEditingCampaignId(c.id); setIsBuilderOpen(true); }}
                              className="h-8 w-8 text-slate-400 hover:text-white hover:bg-white/5"
                              title="Edit Campaign"
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>

                            {/* Duplicate */}
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              disabled={isActionLoading}
                              onClick={() => handleDuplicate(c.id)}
                              className="h-8 w-8 text-slate-400 hover:text-white hover:bg-white/5"
                              title="Duplicate Configuration"
                            >
                              <Copy className="w-4 h-4" />
                            </Button>

                            {/* Archive */}
                            {c.status !== "ARCHIVED" && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                disabled={isActionLoading}
                                onClick={() => handleArchive(c.id)}
                                className="h-8 w-8 text-rose-400/70 hover:text-rose-400 hover:bg-rose-500/5"
                                title="Archive Campaign"
                              >
                                <Archive className="w-4 h-4" />
                              </Button>
                            )}

                          </div>
                        </td>

                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </Card>

      {/* Timeline Modal */}
      {timelineCampaignId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0b0a19] border border-white/10 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-[#13112c]/40">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                Campaign Lifecycle Timeline <span className="text-sky-400">⏱️</span>
              </h3>
              <button 
                onClick={() => setTimelineCampaignId(null)}
                className="text-slate-400 hover:text-white font-bold text-sm"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
              {timelineLoading ? (
                <div className="flex flex-col items-center justify-center p-12 gap-2">
                  <Loader2 className="w-8 h-8 animate-spin text-[#f973c6]" />
                  <p className="text-xs text-slate-400 font-bold">Retrieving audit trace...</p>
                </div>
              ) : timelineEvents.length === 0 ? (
                <p className="text-slate-400 text-xs text-center py-8">No state events logged for this campaign yet.</p>
              ) : (
                <div className="relative pl-6 border-l border-white/10 space-y-6">
                  {timelineEvents.map((evt, idx) => (
                    <div key={idx} className="relative">
                      {/* Node indicator */}
                      <div className="absolute -left-[30px] top-1.5 w-4 h-4 rounded-full border-2 border-[#f973c6] bg-[#0b0a19] flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#f973c6]" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white leading-none">{evt.title}</h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{evt.description}</p>
                        <span className="text-[10px] text-slate-500 font-semibold block mt-1">
                          {new Date(evt.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 bg-[#13112c]/40 border-t border-white/10 flex justify-end">
              <Button 
                onClick={() => setTimelineCampaignId(null)}
                className="bg-white/5 hover:bg-white/10 text-white font-bold border border-white/10 text-xs"
              >
                Close Log
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

