"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ShieldCheck, Layers, Activity, Settings, Search, AlertCircle, FileText, CheckCircle, XCircle, Loader2 } from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { apiClient } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"

interface Report {
  id: string
  reporter_id: string
  target_type: string
  target_id: string
  reason: string
  description: string | null
  status: string
  created_at: string
  resolved_at: string | null
  resolved_by_id: string | null
}

export default function AdminReportsPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  
  const [selectedReport, setSelectedReport] = useState<Report | null>(null)
  const [processing, setProcessing] = useState(false)
  
  const { toast } = useToast()

  const fetchReports = async () => {
    setLoading(true)
    try {
      const data = await apiClient.get('/reports/admin')
      setReports(data)
    } catch (err: any) {
      toast({
        title: "Error fetching reports",
        description: err.message || "Failed to load reports",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReports()
  }, [])

  const handleProcessReport = async (action: 'resolved' | 'dismissed') => {
    if (!selectedReport) return
    
    setProcessing(true)
    try {
      await apiClient.patch(`/reports/admin/${selectedReport.id}`, {
        status: action
      })
      toast({
        title: "Report Processed",
        description: `Report marked as ${action}.`
      })
      setSelectedReport(null)
      fetchReports()
    } catch (err: any) {
      toast({
        title: "Error processing report",
        description: err.data?.detail || err.message,
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  const filteredReports = reports.filter(r => 
    r.reason.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.status.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.target_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const getStatusBadge = (status: string) => {
    switch(status.toLowerCase()) {
      case 'pending':
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 uppercase">Pending</Badge>
      case 'resolved':
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 uppercase">Resolved</Badge>
      case 'dismissed':
        return <Badge className="bg-slate-500/10 text-slate-500 border-slate-500/20 uppercase">Dismissed</Badge>
      default:
        return <Badge variant="outline" className="uppercase">{status}</Badge>
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased">
      <DashboardHeader type="recruiter" />

      <div className="flex flex-1 overflow-hidden">
        {/* Left collapsable Navigation Sidebar */}
        <aside className={`bg-slate-955 border-r border-slate-800 transition-all duration-300 flex flex-col justify-between select-none ${sidebarCollapsed ? 'w-16' : 'w-64'}`}>
          <div className="py-6 space-y-6">
            <div className="px-6 flex items-center justify-between">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                  <span className="font-extrabold text-sm uppercase tracking-wider text-slate-200">Admin Console</span>
                </div>
              )}
              <button 
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 ml-auto"
              >
                <Layers className="w-4 h-4" />
              </button>
            </div>

            <nav className="space-y-1.5 px-3">
              <Link
                href="/admin"
                className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-slate-400 hover:text-slate-200 hover:bg-slate-900"
              >
                <Activity className="w-5 h-5 shrink-0" />
                {!sidebarCollapsed && <span>Overview</span>}
              </Link>
              
              <Link
                href="/admin/advertiser-moderation"
                className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-[#f973c6] hover:bg-white/5 border border-[#f973c6]/20 bg-[#f973c6]/5"
              >
                <ShieldCheck className="w-5 h-5 shrink-0 text-[#f973c6]" />
                {!sidebarCollapsed && <span>Ad Operations</span>}
              </Link>
              
              <Link
                href="/admin/inventory"
                className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-[#a78bfa] hover:bg-white/5 border border-[#a78bfa]/20 bg-[#a78bfa]/5"
              >
                <Settings className="w-5 h-5 shrink-0 text-[#a78bfa]" />
                {!sidebarCollapsed && <span>Ad Placements</span>}
              </Link>
              
              <Link
                href="/admin/verifications"
                className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-emerald-500 hover:bg-white/5 border border-emerald-500/20 bg-emerald-500/5"
              >
                <ShieldCheck className="w-5 h-5 shrink-0" />
                {!sidebarCollapsed && <span>Verifications</span>}
              </Link>

              <Link
                href="/admin/reports"
                className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all bg-rose-600 text-white shadow-md shadow-rose-500/10"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                {!sidebarCollapsed && <span>User Reports</span>}
              </Link>
            </nav>
          </div>
        </aside>

        {/* Right workspace panel */}
        <main className="flex-1 overflow-y-auto bg-slate-900 flex flex-col">
          <header className="bg-slate-950/80 border-b border-slate-850 px-8 py-4 sticky top-0 z-40 backdrop-blur flex justify-between items-center gap-6">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-450 uppercase tracking-widest">
              <Link href="/admin" className="hover:text-white">Admin</Link>
              <span>/</span>
              <span className="text-slate-200 text-capitalize">Reports</span>
            </div>

            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reports..."
                className="bg-slate-900 border-slate-800 text-xs text-white pl-9 h-9 placeholder:text-slate-500 focus:border-slate-700"
              />
            </div>
          </header>

          <div className="p-8 space-y-6">
            <Card className="bg-slate-950 border-slate-800 rounded-2.5xl shadow-xl">
              <CardHeader className="border-b border-slate-850">
                <CardTitle className="text-slate-100 font-bold text-base">User Moderation Queue</CardTitle>
                <CardDescription className="text-xs text-slate-500">Review and moderate abuse reports across the platform.</CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                {loading ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                  </div>
                ) : filteredReports.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No reports found in the queue.</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-850 bg-slate-900/50 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="p-4">Reason</th>
                        <th className="p-4">Target Type</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Date</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {filteredReports.map((report) => (
                        <tr key={report.id} className="hover:bg-slate-900/30 transition-colors">
                          <td className="p-4 font-bold text-white uppercase">{report.reason}</td>
                          <td className="p-4 text-slate-300 capitalize">{report.target_type}</td>
                          <td className="p-4">
                            {getStatusBadge(report.status)}
                          </td>
                          <td className="p-4 text-slate-400">{new Date(report.created_at).toLocaleDateString()}</td>
                          <td className="p-4 text-right">
                            <Button
                              size="sm"
                              className="bg-rose-600/10 text-rose-500 hover:bg-rose-600 hover:text-white border border-rose-500/20 font-bold h-8 text-[10px] uppercase"
                              onClick={() => setSelectedReport(report)}
                            >
                              Review
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>

            {selectedReport && (
              <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
                <DialogContent className="bg-slate-900 border border-slate-800 text-white max-w-2xl rounded-2xl shadow-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-black text-white flex items-center gap-2">
                      <AlertCircle className="text-rose-500" />
                      Review Report
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
                      Reviewing a report for <span className="uppercase text-sky-400 font-bold">{selectedReport.target_type}</span> due to <span className="uppercase font-bold text-rose-400">{selectedReport.reason}</span>.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4 my-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Report Description</h4>
                      <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-sm whitespace-pre-wrap font-mono text-slate-300 min-h-[80px]">
                        {selectedReport.description || "No additional details provided by the reporter."}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block mb-1">Target ID</span>
                        <span className="text-xs font-mono text-slate-300 break-all">{selectedReport.target_id}</span>
                      </div>
                      <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block mb-1">Reporter ID</span>
                        <span className="text-xs font-mono text-slate-300 break-all">{selectedReport.reporter_id}</span>
                      </div>
                    </div>
                  </div>

                  <DialogFooter className="pt-4 border-t border-slate-800 flex justify-end gap-2">
                    <Button type="button" variant="ghost" className="text-slate-400 hover:text-white" onClick={() => setSelectedReport(null)}>
                      Cancel
                    </Button>
                    
                    {selectedReport.status !== 'dismissed' && (
                      <Button 
                        type="button" 
                        variant="outline"
                        className="bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
                        onClick={() => handleProcessReport('dismissed')}
                        disabled={processing}
                      >
                        {processing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />}
                        Dismiss
                      </Button>
                    )}
                    
                    {selectedReport.status !== 'resolved' && (
                      <Button 
                        type="button" 
                        className="bg-emerald-600 hover:bg-emerald-700 text-white" 
                        onClick={() => handleProcessReport('resolved')}
                        disabled={processing}
                      >
                        {processing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />}
                        Resolve
                      </Button>
                    )}
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
