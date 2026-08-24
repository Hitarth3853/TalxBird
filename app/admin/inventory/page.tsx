"use client"

import { apiClient } from "@/lib/api-client"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { 
  Settings, Loader2, RefreshCw, BarChart2, Zap, Hourglass, 
  Layers, CheckCircle, ShieldAlert, Cpu, Edit, Save, X
} from "lucide-react"

export default function AdminInventoryPage() {
  const [placements, setPlacements] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refetchTrigger, setRefetchTrigger] = useState(0)
  
  // AI Optimization loading state
  const [optimizing, setOptimizing] = useState(false)

  // Editing placement state
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({
    name: "",
    daily_impression_capacity: 0,
    concurrent_campaign_limit: 0,
    frequency_cap: 3,
    priority: 1
  })
  const [savingId, setSavingId] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const [placementsData, statsData] = await Promise.all([
          apiClient.get("/admin/inventory/placements"),
          apiClient.get("/admin/inventory/stats")
        ])
        if (Array.isArray(placementsData)) {
          setPlacements(placementsData)
        }
        if (statsData) {
          setStats(statsData)
        }
      } catch (err) {
        console.error("Error loading inventory config:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [refetchTrigger])

  const handleStartEdit = (p: any) => {
    setEditingKey(p.placement_key)
    setEditForm({
      name: p.name,
      daily_impression_capacity: p.daily_impression_capacity,
      concurrent_campaign_limit: p.concurrent_campaign_limit,
      frequency_cap: p.frequency_cap,
      priority: p.priority
    })
  }

  const handleSaveEdit = async () => {
    if (!editingKey) return
    setSavingId(true)
    try {
      await apiClient.put(`/admin/inventory/placements/${editingKey}`, editForm)
      setEditingKey(null)
      setRefetchTrigger(prev => prev + 1)
      alert("Placement parameters updated successfully. Queue wait times recalculated.")
    } catch (err) {
      console.error(err)
      alert("Error saving placement configuration")
    } finally {
      setSavingId(false)
    }
  }

  const handleAIQueueOptimize = async () => {
    setOptimizing(true)
    try {
      const res = await apiClient.post("/advertisers/campaigns/optimize-queue")
      alert(`AI Optimizer complete!\nAdjustments made: ${res.adjustments}\nTotal optimized: ${res.total_campaigns_optimized}`)
      setRefetchTrigger(prev => prev + 1)
    } catch (err) {
      console.error(err)
      alert("Error running AI Queue Optimizer")
    } finally {
      setOptimizing(false)
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto p-6 md:p-8 animate-in fade-in duration-500 min-h-screen text-slate-100 bg-[#0a0a14]">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-white flex items-center gap-2">
            Ad Placements & Scheduling Control <span className="text-2xl">⚙️</span>
          </h2>
          <p className="text-slate-400 mt-1">
            Configure placement capacities, manage queues, and run AI-based schedule optimization.
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={handleAIQueueOptimize}
            disabled={optimizing}
            className="bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black flex items-center gap-2 shadow-[0_0_20px_rgba(249,115,198,0.3)]"
          >
            {optimizing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Cpu className="w-4 h-4" />
            )}
            AI Optimize Queue
          </Button>
          <Button
            variant="outline"
            onClick={() => setRefetchTrigger(p => p + 1)}
            className="border-white/10 text-slate-300 hover:bg-white/5"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Sync Dashboard
          </Button>
        </div>
      </div>

      {loading && !stats ? (
        <div className="flex flex-col items-center justify-center p-24 gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-[#f973c6]" />
          <p className="text-slate-400 text-xs font-bold">Retrieving inventory capacity telemetry...</p>
        </div>
      ) : (
        <>
          {/* Statistics Grid */}
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <Card className="bg-[#100e2b]/50 border border-white/10 p-5">
              <CardHeader className="p-0 pb-2 flex flex-row items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Avg Wait Time</span>
                <Hourglass className="w-4 h-4 text-purple-400" />
              </CardHeader>
              <div className="text-2xl font-black text-white">
                {stats?.average_wait_time_hours || 0.0} hrs
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Average wait for pending campaigns</p>
            </Card>

            <Card className="bg-[#100e2b]/50 border border-white/10 p-5">
              <CardHeader className="p-0 pb-2 flex flex-row items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scheduled Queue</span>
                <Layers className="w-4 h-4 text-sky-400" />
              </CardHeader>
              <div className="text-2xl font-black text-sky-400">
                {stats?.state_counts?.SCHEDULED || 0}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Ready for active release slot</p>
            </Card>

            <Card className="bg-[#100e2b]/50 border border-white/10 p-5">
              <CardHeader className="p-0 pb-2 flex flex-row items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Delivery</span>
                <Zap className="w-4 h-4 text-emerald-400" />
              </CardHeader>
              <div className="text-2xl font-black text-emerald-400">
                {stats?.state_counts?.ACTIVE || 0}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Currently rotating placements</p>
            </Card>

            <Card className="bg-[#100e2b]/50 border border-white/10 p-5">
              <CardHeader className="p-0 pb-2 flex flex-row items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pending Review</span>
                <ShieldAlert className="w-4 h-4 text-amber-400" />
              </CardHeader>
              <div className="text-2xl font-black text-amber-400">
                {stats?.state_counts?.SUBMITTED || 0}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Awaiting AI/Manual safety audit</p>
            </Card>
          </div>

          {/* Placement Placements Table */}
          <Card className="bg-[#100e2b]/50 border border-white/10 overflow-hidden shadow-xl">
            <CardHeader className="border-b border-white/10 p-6">
              <CardTitle className="text-lg font-bold text-white">Placements Capacity & Rotation limits</CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Manage how many campaigns can serve concurrently and enforce daily limits.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-white/2">
                    <th className="p-4 pl-6">Placement Key & Name</th>
                    <th className="p-4">Daily capacity</th>
                    <th className="p-4">Concurrent Limit</th>
                    <th className="p-4">Frequency Cap</th>
                    <th className="p-4">Active count</th>
                    <th className="p-4">Utilization</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm text-slate-300">
                  {placements.map(p => {
                    const isEditing = editingKey === p.placement_key
                    const stat = stats?.placements?.find((s: any) => s.placement_key === p.placement_key)
                    const activeCount = stat?.active_campaign_count || 0
                    const utilization = stat?.utilization_rate || 0.0

                    return (
                      <tr key={p.placement_key} className="hover:bg-white/2 transition-colors">
                        {/* Name & Key */}
                        <td className="p-4 pl-6">
                          <div>
                            <span className="font-bold text-white text-sm">{p.name}</span>
                            <span className="block text-[10px] font-mono text-slate-500 mt-0.5">{p.placement_key}</span>
                          </div>
                        </td>

                        {/* Capacity */}
                        <td className="p-4">
                          {isEditing ? (
                            <Input
                              type="number"
                              value={editForm.daily_impression_capacity}
                              onChange={e => setEditForm(prev => ({ ...prev, daily_impression_capacity: parseInt(e.target.value) || 0 }))}
                              className="w-24 bg-white/5 border-white/15 h-8 text-xs rounded"
                            />
                          ) : (
                            <span className="font-semibold">{p.daily_impression_capacity.toLocaleString()}</span>
                          )}
                        </td>

                        {/* Concurrent limit */}
                        <td className="p-4">
                          {isEditing ? (
                            <Input
                              type="number"
                              value={editForm.concurrent_campaign_limit}
                              onChange={e => setEditForm(prev => ({ ...prev, concurrent_campaign_limit: parseInt(e.target.value) || 0 }))}
                              className="w-20 bg-white/5 border-white/15 h-8 text-xs rounded"
                            />
                          ) : (
                            <span className="font-semibold">{p.concurrent_campaign_limit} ads</span>
                          )}
                        </td>

                        {/* Frequency Cap */}
                        <td className="p-4">
                          {isEditing ? (
                            <Input
                              type="number"
                              value={editForm.frequency_cap}
                              onChange={e => setEditForm(prev => ({ ...prev, frequency_cap: parseInt(e.target.value) || 3 }))}
                              className="w-20 bg-white/5 border-white/15 h-8 text-xs rounded"
                            />
                          ) : (
                            <span className="font-semibold">{p.frequency_cap} / user</span>
                          )}
                        </td>

                        {/* Active count */}
                        <td className="p-4">
                          <span className="font-bold text-sky-400">{activeCount} running</span>
                        </td>

                        {/* Utilization */}
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className={`font-extrabold ${utilization > 80 ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {utilization}%
                            </span>
                            <div className="w-16 h-1.5 bg-slate-800 rounded overflow-hidden">
                              <div 
                                className={`h-full ${utilization > 80 ? 'bg-amber-400' : 'bg-emerald-400'}`} 
                                style={{ width: `${Math.min(utilization, 100)}%` }} 
                              />
                            </div>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="p-4 pr-6 text-right">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                disabled={savingId}
                                onClick={handleSaveEdit}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-7.5 px-3 rounded-lg text-xs"
                              >
                                {savingId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1" />}
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingKey(null)}
                                className="text-slate-400 hover:text-white h-7.5 px-3 rounded-lg text-xs"
                              >
                                <X className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleStartEdit(p)}
                              className="text-[#f973c6] hover:bg-[#f973c6]/5 hover:text-[#f973c6]/90 h-8 px-3 rounded-lg text-xs gap-1.5"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              Configure
                            </Button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

    </div>
  )
}
