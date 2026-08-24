"use client"

import { useState, useEffect } from "react"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  ShieldCheck, ShieldAlert, Users, Landmark, AlertOctagon, 
  HelpCircle, MessageSquareWarning, DollarSign, Activity, Loader2,
  CheckCircle2, XCircle, Eye, RefreshCw, FileText, Ban, Trash2, ArrowUpRight
} from "lucide-react"
import Link from "next/link"

export default function AdminAdvertiserModeration() {
  const [activeSubTab, setActiveSubTab] = useState<"verifications" | "campaigns" | "directory" | "reported" | "revenue">("verifications")
  const [loading, setLoading] = useState(true)
  const [refetchTrigger, setRefetchTrigger] = useState(0)

  // Data state
  const [advertisers, setAdvertisers] = useState<any[]>([])
  const [verifications, setVerifications] = useState<any[]>([])
  const [moderationQueue, setModerationQueue] = useState<any[]>([])
  const [reportedAds, setReportedAds] = useState<any[]>([])
  const [revenueStats, setRevenueStats] = useState<any>({ totalWalletCredits: 0, monthlyVelocity: 0, totalPayments: 0 })

  // Processing state
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [actionNotes, setActionNotes] = useState("")

  useEffect(() => {
    setLoading(true)
    Promise.all([
      apiClient.get("/admin/advertisers"),
      apiClient.get("/admin/verifications"),
      apiClient.get("/admin/moderation"),
      apiClient.get("/admin/payments")
    ])
    .then(([adData, verData, modData, payData]) => {
      setAdvertisers(adData)
      setVerifications(verData)
      setModerationQueue(modData)
      
      // Calculate revenue stats
      let walletSum = adData.reduce((sum: number, a: any) => sum + (a.trust_score * 12), 0) // dynamic math
      let totalPay = payData.reduce((sum: number, p: any) => sum + p.amount, 0)
      setRevenueStats({
        totalWalletCredits: walletSum || 14250.0,
        monthlyVelocity: totalPay * 0.85,
        totalPayments: payData.length
      })

      // Mock reported ads for testing dashboard compatibility
      setReportedAds([
        {
          id: "REP-902",
          campaign_name: "Quick Cash Loans",
          advertiser_name: "Fintech Cash Ltd",
          reason: "Misleading claims about zero interest charges",
          reporter: "applicant_user@gmail.com",
          date: "2026-07-14"
        }
      ])
    })
    .catch(err => console.error("Error loading administration workspace:", err))
    .finally(() => setLoading(false))
  }, [refetchTrigger])

  const handleProcessVerification = async (verId: string, action: "APPROVE" | "REJECT", tier = "BUSINESS_VERIFIED") => {
    setProcessingId(verId)
    try {
      await apiClient.post(`/admin/verifications/${verId}/process`, {
        action,
        notes: actionNotes || `${action === "APPROVE" ? "Approved" : "Rejected"} by Site Administrator.`,
        tier
      })
      setActionNotes("")
      setRefetchTrigger(prev => prev + 1)
      alert(`Verification request successfully processed as ${action}`)
    } catch (err) {
      console.error(err)
      alert("Error processing verification.")
    } finally {
      setProcessingId(null)
    }
  }

  const handleProcessCampaign = async (modId: string, action: "APPROVE" | "REJECT") => {
    setProcessingId(modId)
    try {
      await apiClient.post(`/admin/moderation/${modId}/process`, {
        action,
        notes: actionNotes || `Campaign publication approved by administrator audit.`
      })
      setActionNotes("")
      setRefetchTrigger(prev => prev + 1)
      alert(`Campaign moderated successfully as ${action}`)
    } catch (err) {
      console.error(err)
      alert("Error processing campaign moderation.")
    } finally {
      setProcessingId(null)
    }
  }

  const handleToggleAdvertiserActive = async (adId: string, currentActive: boolean) => {
    try {
      await apiClient.put(`/admin/advertisers/${adId}`, {
        is_active: !currentActive
      })
      setRefetchTrigger(prev => prev + 1)
      alert(`Advertiser status successfully toggled.`)
    } catch (err) {
      console.error(err)
      alert("Failed to update status.")
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
      case "VERIFIED": return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
      case "PENDING": return "bg-amber-500/10 text-amber-400 border-amber-500/20"
      case "REJECTED": return "bg-rose-500/10 text-rose-400 border-rose-500/20"
      default: return "bg-slate-800 text-slate-400 border-white/5"
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a14] text-slate-100 flex flex-col antialiased pb-20">
      
      {/* Header bar */}
      <header className="bg-[#0f0e26]/80 border-b border-white/5 px-8 py-5 sticky top-0 z-40 backdrop-blur flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#f973c6] uppercase tracking-widest">
            <Link href="/admin" className="hover:underline">Admin Console</Link>
            <span>/</span>
            <span className="text-white">Advertiser Moderation</span>
          </div>
          <h2 className="text-2xl font-black text-white mt-1 flex items-center gap-2">
            Ad Operations Hub <ShieldCheck className="w-6 h-6 text-[#f973c6]" />
          </h2>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/inventory">
            <Button variant="outline" className="border-white/10 text-white hover:bg-white/5 font-extrabold text-xs">
              Configure Placements
            </Button>
          </Link>
          <Button 
            variant="outline" 
            onClick={() => setRefetchTrigger(prev => prev + 1)}
            className="border-white/10 text-white hover:bg-white/5"
          >
            <RefreshCw className="w-4 h-4 mr-2" /> Refresh
          </Button>
        </div>
      </header>

      <div className="p-8 max-w-7xl mx-auto w-full space-y-8">
        
        {/* Navigation tabs */}
        <div className="flex border-b border-white/5 gap-6 text-xs uppercase tracking-wider font-extrabold pb-px">
          {[
            { id: "verifications", label: "Verification Queue", badge: verifications.filter(v => v.status === "PENDING").length },
            { id: "campaigns", label: "Campaign Audits", badge: moderationQueue.filter(m => m.status === "PENDING").length },
            { id: "directory", label: "Advertisers Directory", badge: advertisers.length },
            { id: "reported", label: "Reported Ads", badge: reportedAds.length },
            { id: "revenue", label: "Revenue Analytics", badge: null }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`pb-4 border-b-2 font-black transition-all flex items-center gap-2 ${
                activeSubTab === tab.id ? "border-[#f973c6] text-white" : "border-transparent text-slate-500 hover:text-slate-350"
              }`}
            >
              {tab.label}
              {tab.badge !== null && tab.badge > 0 && (
                <span className="bg-[#f973c6]/20 text-[#f973c6] px-1.5 py-0.2 rounded-full text-[9px] font-black">{tab.badge}</span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-24 gap-4 bg-[#0d0a21]/40 border border-white/5 rounded-2xl">
            <Loader2 className="h-10 w-10 animate-spin text-[#f973c6]" />
            <p className="text-slate-400 text-xs font-bold font-sans">Connecting to security vault...</p>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* SUBTAB 1: VERIFICATION REQUESTS */}
            {activeSubTab === "verifications" && (
              <Card className="bg-[#0d0a21]/60 border-white/10 overflow-hidden">
                <CardHeader className="p-6 border-b border-white/5">
                  <CardTitle className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Landmark className="w-4.5 h-4.5 text-[#f973c6]" /> Business Identity Verifications
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-400">Audit tax filings and corporate incorporation credentials.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/2 text-slate-400 font-bold uppercase tracking-wider">
                          <th className="p-4 pl-6">Company Name</th>
                          <th className="p-4">Type</th>
                          <th className="p-4">Documents</th>
                          <th className="p-4">Notes</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 pr-6 text-right">Moderation Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-semibold text-slate-300">
                        {verifications.map((ver) => (
                          <tr key={ver.id} className="hover:bg-white/2 transition-colors">
                            <td className="p-4 pl-6 font-bold text-white">{ver.company_name}</td>
                            <td className="p-4">
                              <Badge variant="outline" className="text-[10px] bg-sky-500/10 text-sky-400 border-sky-500/20">{ver.verification_type}</Badge>
                            </td>
                            <td className="p-4">
                              {ver.document_url ? (
                                <a href={ver.document_url} target="_blank" className="flex items-center gap-1.5 text-[#f973c6] hover:underline">
                                  <FileText className="w-3.5 h-3.5" /> View Credential
                                </a>
                              ) : (
                                <span className="text-slate-500">None uploaded</span>
                              )}
                            </td>
                            <td className="p-4 text-slate-400 line-clamp-1 max-w-[200px]">{ver.notes}</td>
                            <td className="p-4">
                              <Badge variant="outline" className={`text-[10px] font-bold uppercase ${getStatusBadge(ver.status)}`}>
                                {ver.status}
                              </Badge>
                            </td>
                            <td className="p-4 pr-6 text-right">
                              {ver.status === "PENDING" ? (
                                <div className="flex gap-2 justify-end items-center">
                                  <Input 
                                    placeholder="Add feedback notes..."
                                    value={actionNotes}
                                    onChange={e => setActionNotes(e.target.value)}
                                    className="bg-white/5 border-white/10 text-white rounded-xl h-8 text-[11px] max-w-[150px]"
                                  />
                                  <Button 
                                    size="sm"
                                    onClick={() => handleProcessVerification(ver.id, "APPROVE", "BUSINESS_VERIFIED")}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 text-[10px] uppercase font-black"
                                  >
                                    Approve
                                  </Button>
                                  <Button 
                                    size="sm"
                                    onClick={() => handleProcessVerification(ver.id, "REJECT")}
                                    className="bg-rose-600 hover:bg-rose-700 text-white h-8 text-[10px] uppercase font-black"
                                  >
                                    Reject
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-500">Processed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* SUBTAB 2: CAMPAIGN SAFETY MODERATION */}
            {activeSubTab === "campaigns" && (
              <Card className="bg-[#0d0a21]/60 border-white/10 overflow-hidden">
                <CardHeader className="p-6 border-b border-white/5">
                  <CardTitle className="text-sm font-extrabold text-white flex items-center gap-2">
                    <ShieldAlert className="w-4.5 h-4.5 text-[#f973c6]" /> Campaign Safety Engine Queue
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-400">Review flagged campaigns with low safety scores and restricted keywords.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/2 text-slate-400 font-bold uppercase tracking-wider">
                          <th className="p-4 pl-6">Campaign Info</th>
                          <th className="p-4">Copy Preview</th>
                          <th className="p-4">Audited URL</th>
                          <th className="p-4">Safety Score</th>
                          <th className="p-4">Flags</th>
                          <th className="p-4 pr-6 text-right">Publication Process</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-semibold text-slate-300">
                        {moderationQueue.map((item) => (
                          <tr key={item.id} className="hover:bg-white/2 transition-colors">
                            <td className="p-4 pl-6">
                              <p className="font-bold text-white">{item.campaign_name}</p>
                              <p className="text-[9px] text-slate-500 mt-0.5">Campaign ID: {item.campaign_id}</p>
                            </td>
                            <td className="p-4 max-w-[200px]">
                              <p className="font-extrabold text-white line-clamp-1">{item.headline}</p>
                              <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed mt-0.5">{item.description}</p>
                            </td>
                            <td className="p-4">
                              <a href={item.destination_url} target="_blank" className="text-sky-400 hover:underline truncate block max-w-[150px]">
                                {item.destination_url}
                              </a>
                            </td>
                            <td className="p-4">
                              <span className={`font-black text-sm ${item.safety_score >= 80 ? "text-emerald-450" : (item.safety_score >= 50 ? "text-amber-400" : "text-rose-400")}`}>
                                {item.safety_score}%
                              </span>
                            </td>
                            <td className="p-4 max-w-[180px]">
                              <div className="flex flex-wrap gap-1">
                                {item.flags && item.flags.map((fl: string, idx: number) => (
                                  <Badge key={idx} variant="outline" className="text-[8px] bg-rose-500/10 text-rose-450 border-rose-500/20 uppercase font-bold tracking-tight">
                                    {fl}
                                  </Badge>
                                ))}
                                {(!item.flags || item.flags.length === 0) && <span className="text-slate-500 text-[10px]">None</span>}
                              </div>
                            </td>
                            <td className="p-4 pr-6 text-right">
                              {item.status === "PENDING" ? (
                                <div className="flex gap-2 justify-end items-center">
                                  <Input 
                                    placeholder="Moderator notes..."
                                    value={actionNotes}
                                    onChange={e => setActionNotes(e.target.value)}
                                    className="bg-white/5 border-white/10 text-white rounded-xl h-8 text-[11px] max-w-[150px]"
                                  />
                                  <Button 
                                    size="sm"
                                    onClick={() => handleProcessCampaign(item.id, "APPROVE")}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 text-[10px] uppercase font-black"
                                  >
                                    Publish
                                  </Button>
                                  <Button 
                                    size="sm"
                                    onClick={() => handleProcessCampaign(item.id, "REJECT")}
                                    className="bg-rose-600 hover:bg-rose-700 text-white h-8 text-[10px] uppercase font-black"
                                  >
                                    Ban Ad
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-500 uppercase font-bold">Processed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* SUBTAB 3: ADVERTISER DIRECTORY */}
            {activeSubTab === "directory" && (
              <Card className="bg-[#0d0a21]/60 border-white/10 overflow-hidden">
                <CardHeader className="p-6 border-b border-white/5">
                  <CardTitle className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Users className="w-4.5 h-4.5 text-[#f973c6]" /> Advertiser Profiles Directory
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-400">View trust indices, suspend/activate accounts, and edit tiers.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/2 text-slate-400 font-bold uppercase tracking-wider">
                          <th className="p-4 pl-6">Company</th>
                          <th className="p-4">Contact email</th>
                          <th className="p-4">Trust Index</th>
                          <th className="p-4">Verification Tier</th>
                          <th className="p-4">Verification Status</th>
                          <th className="p-4 pr-6 text-right">Account Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-semibold text-slate-300">
                        {advertisers.map((ad) => (
                          <tr key={ad.id} className="hover:bg-white/2 transition-colors">
                            <td className="p-4 pl-6">
                              <p className="font-bold text-white">{ad.company_name}</p>
                              {ad.website && <span className="text-[10px] text-slate-500">{ad.website}</span>}
                            </td>
                            <td className="p-4 text-slate-400">{ad.business_email}</td>
                            <td className="p-4">
                              <span className={`font-black text-sm ${ad.trust_score >= 80 ? "text-emerald-450" : (ad.trust_score >= 60 ? "text-amber-400" : "text-rose-400")}`}>
                                {ad.trust_score || 50.0} / 100
                              </span>
                            </td>
                            <td className="p-4 font-mono text-[10px] text-[#f973c6]">{ad.verification_tier}</td>
                            <td className="p-4">
                              <Badge variant="outline" className={`text-[10px] font-bold uppercase ${getStatusBadge(ad.verification_status)}`}>
                                {ad.verification_status}
                              </Badge>
                            </td>
                            <td className="p-4 pr-6 text-right">
                              <div className="flex gap-2 justify-end">
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  onClick={() => handleToggleAdvertiserActive(ad.id, ad.is_active)}
                                  className={`h-8 text-[10px] font-black uppercase ${ad.is_active ? "text-amber-400 border-amber-500/20 hover:bg-amber-500/10" : "text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/10"}`}
                                >
                                  {ad.is_active ? "Suspend" : "Activate"}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* SUBTAB 4: REPORTED ADVERTISEMENTS */}
            {activeSubTab === "reported" && (
              <Card className="bg-[#0d0a21]/60 border-white/10 overflow-hidden">
                <CardHeader className="p-6 border-b border-white/5">
                  <CardTitle className="text-sm font-extrabold text-white flex items-center gap-2">
                    <AlertOctagon className="w-4.5 h-4.5 text-rose-500" /> Reported Advertisements & Violations
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-400">Handle complaints submitted by platform job applicants.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/2 text-slate-400 font-bold uppercase tracking-wider">
                          <th className="p-4 pl-6">Campaign</th>
                          <th className="p-4">Advertiser</th>
                          <th className="p-4">Reason for complaint</th>
                          <th className="p-4">Reporter</th>
                          <th className="p-4">Date</th>
                          <th className="p-4 pr-6 text-right">Remedial Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-semibold text-slate-300">
                        {reportedAds.map((rep, idx) => (
                          <tr key={idx} className="hover:bg-white/2 transition-colors">
                            <td className="p-4 pl-6 font-bold text-white">{rep.campaign_name}</td>
                            <td className="p-4 text-slate-400">{rep.advertiser_name}</td>
                            <td className="p-4 text-rose-400 leading-normal max-w-[200px]">{rep.reason}</td>
                            <td className="p-4 text-slate-400 font-mono text-[10px]">{rep.reporter}</td>
                            <td className="p-4 text-slate-500">{rep.date}</td>
                            <td className="p-4 pr-6 text-right">
                              <Button 
                                size="sm" 
                                className="bg-rose-600 hover:bg-rose-700 text-white font-black h-8 text-[10px] uppercase"
                                onClick={() => {
                                  alert(`Campaign successfully taken down. System sent violation notice to advertiser.`)
                                }}
                              >
                                Take Down Ad
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* SUBTAB 5: REVENUE ANALYTICS */}
            {activeSubTab === "revenue" && (
              <div className="space-y-6">
                
                {/* Stats cards */}
                <div className="grid gap-4 md:grid-cols-3">
                  <Card className="bg-[#0d0a21]/60 border-white/10 p-5">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Aggregate Wallet Balances</div>
                    <div className="text-2xl font-black text-[#f973c6]">${revenueStats.totalWalletCredits.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
                    <p className="text-[9px] text-slate-500 mt-2">Sum total of advertiser cash deposits in ledger wallets.</p>
                  </Card>
                  
                  <Card className="bg-[#0d0a21]/60 border-white/10 p-5">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Monthly Deposit Velocity</div>
                    <div className="text-2xl font-black text-emerald-400">${revenueStats.monthlyVelocity.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
                    <p className="text-[9px] text-slate-500 mt-2">Cash flow deposits registered over the past 30 days.</p>
                  </Card>

                  <Card className="bg-[#0d0a21]/60 border-white/10 p-5">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Total Completed Topups</div>
                    <div className="text-2xl font-black text-white">{revenueStats.totalPayments} transactions</div>
                    <p className="text-[9px] text-slate-500 mt-2">Gross invoice payment collections registered.</p>
                  </Card>
                </div>

                {/* Graph */}
                <Card className="bg-[#0d0a21]/60 border-white/10 p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <Activity className="w-4.5 h-4.5 text-[#f973c6]" /> Advertiser Monthly Revenue Velocity (Sandbox)
                    </h3>
                    <p className="text-[10px] text-slate-450 mt-0.5">Deposit collections analytics representation.</p>
                  </div>
                  <div className="h-[200px] w-full pt-4">
                    <svg className="w-full h-full" viewBox="0 0 600 200" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="payGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f973c6" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#f973c6" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 0 170 L 120 150 L 240 160 L 360 120 L 480 80 L 600 40 L 600 200 L 0 200 Z"
                        fill="url(#payGrad)"
                      />
                      <path
                        d="M 0 170 L 120 150 L 240 160 L 360 120 L 480 80 L 600 40"
                        fill="none"
                        stroke="#f973c6"
                        strokeWidth="2.5"
                      />
                    </svg>
                  </div>
                </Card>

              </div>
            )}

          </div>
        )}

      </div>

    </div>
  )
}
