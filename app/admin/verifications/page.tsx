"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ShieldCheck, Layers, Bot, Building2, Briefcase, Activity, Megaphone, Bell, Cpu, History, Play, Users, Search, AlertCircle, FileText, Settings, ShieldAlert, DollarSign, Loader2 } from "lucide-react"
import { DashboardHeader } from "@/components/dashboard-header"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiClient } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"
import { PageLoader } from "@/components/ui/loading-states"

interface VerificationRequest {
  id: string
  organization_id: string
  requester_id: string
  target_status: string
  status: string
  supporting_docs: string
  review_notes: string
  created_at: string
  organization_name: string
}

export default function AdminVerificationsPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [requests, setRequests] = useState<VerificationRequest[]>([])
  const [loading, setLoading] = useState(true)
  
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null)
  const [action, setAction] = useState<string>("APPROVED")
  const [notes, setNotes] = useState("")
  const [processing, setProcessing] = useState(false)
  
  const { toast } = useToast()

  const fetchRequests = async () => {
    setLoading(true)
    try {
      const data = await apiClient.get('/admin/verifications/organizations')
      setRequests(data)
    } catch (err: any) {
      toast({
        title: "Error fetching verifications",
        description: err.message || "Failed to load verification requests",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [])

  const handleProcessRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRequest) return
    
    setProcessing(true)
    try {
      await apiClient.post(`/admin/verifications/organizations/${selectedRequest.id}/process`, {
        action,
        notes
      })
      toast({
        title: "Request Processed",
        description: `Verification request marked as ${action}.`
      })
      setSelectedRequest(null)
      fetchRequests()
    } catch (err: any) {
      toast({
        title: "Error processing request",
        description: err.data?.detail || err.message,
        variant: "destructive"
      })
    } finally {
      setProcessing(false)
    }
  }

  const filteredRequests = requests.filter(r => 
    r.organization_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.status.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.target_status.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'SUBMITTED':
      case 'UNDER_REVIEW':
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20">{status}</Badge>
      case 'APPROVED':
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">{status}</Badge>
      case 'REJECTED':
        return <Badge className="bg-rose-500/10 text-rose-500 border-rose-500/20">{status}</Badge>
      case 'ADDITIONAL_INFO_REQUIRED':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20">INFO REQUIRED</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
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
                className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all bg-emerald-600 text-white shadow-md shadow-emerald-500/10"
              >
                <ShieldCheck className="w-5 h-5 shrink-0" />
                {!sidebarCollapsed && <span>Verifications</span>}
              </Link>

              <Link
                href="/admin/reports"
                className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-rose-500 hover:bg-white/5 border border-rose-500/20 bg-rose-500/5"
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
              <span className="text-slate-200 text-capitalize">Verifications</span>
            </div>

            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search requests..."
                className="bg-slate-900 border-slate-800 text-xs text-white pl-9 h-9 placeholder:text-slate-500 focus:border-slate-700"
              />
            </div>
          </header>

          <div className="p-8 space-y-6">
            <Card className="bg-slate-950 border-slate-800 rounded-2.5xl shadow-xl">
              <CardHeader className="border-b border-slate-850">
                <CardTitle className="text-slate-100 font-bold text-base">Enterprise Verification Queue</CardTitle>
                <CardDescription className="text-xs text-slate-500">Review and process organization verification applications.</CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                {loading ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                  </div>
                ) : filteredRequests.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">
                    <ShieldCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No verification requests found.</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-850 bg-slate-900/50 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="p-4">Organization</th>
                        <th className="p-4">Target Tier</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Requested On</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {filteredRequests.map((req) => (
                        <tr key={req.id} className="hover:bg-slate-900/30 transition-colors">
                          <td className="p-4 font-bold text-white">{req.organization_name}</td>
                          <td className="p-4 font-semibold uppercase text-sky-400">{req.target_status}</td>
                          <td className="p-4">
                            {getStatusBadge(req.status)}
                          </td>
                          <td className="p-4 text-slate-400">{req.created_at}</td>
                          <td className="p-4 text-right">
                            <Button
                              size="sm"
                              className="bg-emerald-600/10 text-emerald-500 hover:bg-emerald-600 hover:text-white border border-emerald-500/20 font-bold h-8 text-[10px] uppercase"
                              onClick={() => {
                                setSelectedRequest(req)
                                setAction('UNDER_REVIEW') // default action
                                setNotes(req.review_notes || '')
                              }}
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

            {selectedRequest && (
              <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
                <DialogContent className="bg-slate-900 border border-slate-800 text-white max-w-2xl rounded-2xl shadow-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-black text-white flex items-center gap-2">
                      <ShieldCheck className="text-emerald-500" />
                      Review Verification Request
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
                      Organization: <span className="font-bold text-white">{selectedRequest.organization_name}</span> is applying for <span className="uppercase text-sky-400 font-bold">{selectedRequest.target_status}</span>.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4 my-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Supporting Documents</h4>
                      <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-sm whitespace-pre-wrap font-mono text-slate-300">
                        {selectedRequest.supporting_docs || "No documents provided."}
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleProcessRequest} className="space-y-4 pt-4 border-t border-slate-800">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Review Action</Label>
                      <Select value={action} onValueChange={setAction} disabled={processing}>
                        <SelectTrigger className="bg-slate-950 border-slate-800 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-800 text-white">
                          <SelectItem value="UNDER_REVIEW">Mark as Under Review</SelectItem>
                          <SelectItem value="ADDITIONAL_INFO_REQUIRED">Request Additional Info</SelectItem>
                          <SelectItem value="APPROVED" className="text-emerald-500">Approve & Verify</SelectItem>
                          <SelectItem value="REJECTED" className="text-rose-500">Reject Application</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Review Notes (Sent to Requester)</Label>
                      <Textarea 
                        placeholder="Explain the decision or what additional information is needed..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="bg-slate-950 border-slate-800 text-white min-h-[100px]"
                        disabled={processing}
                      />
                    </div>

                    <DialogFooter className="pt-4">
                      <Button type="button" variant="ghost" className="text-slate-400 hover:text-white" onClick={() => setSelectedRequest(null)}>
                        Cancel
                      </Button>
                      <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white" disabled={processing}>
                        {processing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                        Process Request
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
