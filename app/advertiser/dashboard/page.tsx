"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import Link from "next/link"
import { useUser } from "@/lib/user-context"
import { useEffect, useState } from "react"
import { apiClient } from "@/lib/api-client"
import {
  Wallet, Eye, MousePointerClick, DollarSign, TrendingUp,
  Plus, Sparkles, ShieldCheck, Bell, Target, Activity,
  CheckCircle2, Clock, AlertCircle, ArrowUpRight, ArrowDownRight,
  BarChart3, Play, Pause, MoreHorizontal, RefreshCw, Bot,
  Users, BadgeCheck, ChevronRight, Flame, Brain, Calendar,
  CreditCard, Shield, Megaphone, Settings
} from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { UploadCloud } from "lucide-react"

const fmt = (n: number) => n >= 1000000 ? (n/1000000).toFixed(1)+"M" : n >= 1000 ? (n/1000).toFixed(1)+"K" : String(n)
const fmtMoney = (n: number) => "$"+n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const CHART_DAYS: string[] = []
const IMPR_DATA: number[] = []
const CLICK_DATA: number[] = []
const SPEND_DATA: number[] = []

const NOTIFICATIONS: any[] = []

const STATUS_CONFIG: Record<string, { label:string, color:string, dot:string, bg:string }> = {
  active:    { label:"Active",       color:"text-emerald-400", dot:"bg-emerald-400 animate-pulse", bg:"bg-emerald-500/10 border-emerald-500/20" },
  scheduled: { label:"Scheduled",   color:"text-blue-400",    dot:"bg-blue-400",                  bg:"bg-blue-500/10 border-blue-500/20" },
  review:    { label:"Under Review", color:"text-amber-400",   dot:"bg-amber-400 animate-pulse",   bg:"bg-amber-500/10 border-amber-500/20" },
  completed: { label:"Completed",   color:"text-slate-400",   dot:"bg-slate-400",                 bg:"bg-slate-500/10 border-slate-500/20" },
  draft:     { label:"Draft",       color:"text-slate-500",   dot:"bg-slate-500",                 bg:"bg-slate-700/20 border-slate-600/20" },
  rejected:  { label:"Rejected",    color:"text-red-400",     dot:"bg-red-400",                   bg:"bg-red-500/10 border-red-500/20" },
}

const AI_RECS: any[] = []

function Sparkline({ data, color, height = 36 }: { data: number[], color: string, height?: number }) {
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const w = 80, h = height
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w
    const y = h - ((v - min) / range) * (h - 4)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(" ")
  const lastPt = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w
    const y = h - ((v - min) / range) * (h - 4)
    return { x, y }
  }).pop()
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible shrink-0">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {lastPt && <circle cx={lastPt.x} cy={lastPt.y} r="3" fill={color} />}
    </svg>
  )
}

function AreaChart({ data, color, gradId, height=130 }: { data:number[], color:string, gradId:string, height?:number }) {
  const max = Math.max(...data)
  const W = 440, H = height
  const pts = data.map((v,i) => {
    const x = (i / (data.length-1)) * W
    const y = H - (v/max) * (H-8)
    return [x,y] as [number,number]
  })
  const lineStr = pts.map(([x,y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")
  const firstX = pts[0][0].toFixed(1)
  const lastX = pts[pts.length-1][0].toFixed(1)
  const areaPath = `M${firstX},${H} ` + pts.map(([x,y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(" ") + ` L${lastX},${H} Z`
  const lastPt = pts[pts.length-1]
  return (
    <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <polyline points={lineStr} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastPt[0]} cy={lastPt[1]} r="4" fill={color} stroke="#0a0820" strokeWidth="2" />
    </svg>
  )
}

function KPICard({ title, value, sub, change, positive, icon: Icon, accent, sparkData, sparkColor }: {
  title:string; value:string; sub?:string; change?:string; positive?:boolean; icon:any; accent:string; sparkData?:number[]; sparkColor?:string
}) {
  return (
    <Card className="bg-[#0d0a21]/80 border border-white/8 shadow-xl relative overflow-hidden hover:border-white/15 hover:-translate-y-0.5 transition-all duration-200">
      <div className={`absolute top-0 right-0 w-16 h-16 rounded-full blur-2xl opacity-25 pointer-events-none ${accent}`} />
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${accent} bg-opacity-20`}>
              <Icon className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-tight">{title}</span>
          </div>
          {sparkData && sparkColor && <Sparkline data={sparkData} color={sparkColor} />}
        </div>
        <div className="mt-1">
          <span className="text-xl font-black text-white tracking-tight">{value}</span>
          {sub && <span className="text-xs text-slate-500 ml-1">{sub}</span>}
        </div>
        {change && (
          <div className={`flex items-center gap-0.5 mt-1.5 text-[11px] font-bold ${positive ? "text-emerald-400" : "text-red-400"}`}>
            {positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {change}
            <span className="text-slate-600 font-normal ml-1">vs last 30d</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function CampaignRow({ c }: { c: any }) {
  const cfg = STATUS_CONFIG[c.status]
  const healthColor = c.health >= 90 ? "text-emerald-400 bg-emerald-500/10" : c.health >= 70 ? "text-amber-400 bg-amber-500/10" : c.health > 0 ? "text-red-400 bg-red-500/10" : "text-slate-600 bg-transparent"
  return (
    <tr className="border-b border-white/5 hover:bg-white/2 transition-colors group">
      <td className="px-4 py-3">
        <div className="font-semibold text-sm text-white group-hover:text-violet-300 transition-colors">{c.name}</div>
        <div className="text-[10px] text-slate-600 mt-0.5 flex items-center gap-1"><Users className="w-2.5 h-2.5" />{c.audience}</div>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${cfg.bg} ${cfg.color}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />{cfg.label}
        </span>
      </td>
      <td className="px-4 py-3 text-xs text-slate-300 font-medium">${c.budget}/day</td>
      <td className="px-4 py-3 text-xs text-slate-300 font-medium">{c.impressions > 0 ? fmt(c.impressions) : <span className="text-slate-600">-</span>}</td>
      <td className="px-4 py-3 text-xs text-slate-300 font-medium">{c.clicks > 0 ? fmt(c.clicks) : <span className="text-slate-600">-</span>}</td>
      <td className="px-4 py-3">{c.ctr > 0 ? <span className="text-xs font-bold text-emerald-400">{c.ctr}%</span> : <span className="text-slate-600 text-xs">-</span>}</td>
      <td className="px-4 py-3">{c.health > 0 ? <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${healthColor}`}><Activity className="w-2.5 h-2.5" />{c.health}</span> : <span className="text-slate-600 text-[10px]">N/A</span>}</td>
      <td className="px-4 py-3 text-right"><span className="text-xs font-bold text-white">{c.spend > 0 ? fmtMoney(c.spend) : <span className="text-slate-600">$0.00</span>}</span></td>
      <td className="px-4 py-3 text-right">
        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {c.status === "active" && <button className="text-amber-400 hover:bg-amber-500/10 p-1 rounded" title="Pause"><Pause className="w-3.5 h-3.5" /></button>}
          {(c.status === "draft" || c.status === "scheduled") && <button className="text-emerald-400 hover:bg-emerald-500/10 p-1 rounded" title="Launch"><Play className="w-3.5 h-3.5" /></button>}
          <button className="text-slate-400 hover:bg-white/5 p-1 rounded"><MoreHorizontal className="w-3.5 h-3.5" /></button>
        </div>
      </td>
    </tr>
  )
}

function AICard({ rec }: { rec: typeof AI_RECS[0] }) {
  const PIcon = rec.icon
  return (
    <div className={`p-3.5 rounded-xl border ${rec.color} hover:bg-opacity-20 transition-all cursor-pointer`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${rec.color}`}><PIcon className="w-3 h-3" /></div>
          <span className="text-xs font-black text-white">{rec.title}</span>
        </div>
        <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 text-[9px] font-black px-1.5 py-0.5 rounded">{rec.impact}</span>
      </div>
      <p className="text-[11px] text-slate-400 leading-relaxed">{rec.body}</p>
      <button className="text-[10px] font-bold text-violet-400 hover:text-violet-300 flex items-center gap-0.5 mt-2 transition-colors">Apply <ChevronRight className="w-2.5 h-2.5" /></button>
    </div>
  )
}

function NotifItem({ n }: { n: typeof NOTIFICATIONS[0] }) {
  const NIcon = n.icon
  const colMap: Record<string,string> = { success:"text-emerald-400 bg-emerald-500/10", info:"text-blue-400 bg-blue-500/10", warning:"text-amber-400 bg-amber-500/10", error:"text-red-400 bg-red-500/10" }
  const col = colMap[n.type] || "text-slate-400 bg-white/5"
  return (
    <div className="flex gap-3 p-3 rounded-xl hover:bg-white/3 transition-colors cursor-pointer group">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${col}`}><NIcon className="w-3.5 h-3.5" /></div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-200 group-hover:text-white transition-colors">{n.title}</p>
        <p className="text-[10px] text-slate-500 leading-relaxed mt-0.5">{n.body}</p>
        <p className="text-[9px] text-slate-600 mt-1">{n.time}</p>
      </div>
    </div>
  )
}

export default function AdvertiserOverviewPage() {
  const { user, updateProfile, isLoaded } = useUser()
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [analytics, setAnalytics] = useState<any[]>([])
  const [loadingCampaigns, setLoadingCampaigns] = useState(true)
  const [campaignFilter, setCampaignFilter] = useState("all")
  const [chartMetric, setChartMetric] = useState<"impressions"|"clicks"|"spend">("impressions")
  const [chartRange, setChartRange] = useState<"7d"|"30d">("30d")
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileData, setProfileData] = useState({ companyName:"", country:"", businessCategory:"Technology", website:"", phoneNumber:"" })
  const [isDocsOpen, setIsDocsOpen] = useState(false)
  const [docsLoading, setDocsLoading] = useState(false)
  const [docName, setDocName] = useState("")
  const [isBillingOpen, setIsBillingOpen] = useState(false)
  const [billingLoading, setBillingLoading] = useState(false)
  const [cardData, setCardData] = useState({ cardName:"", cardNumber:"", expiry:"", cvc:"" })
  const [isPrefsOpen, setIsPrefsOpen] = useState(false)
  const [prefsLoading, setPrefsLoading] = useState(false)
  const [prefData, setPrefData] = useState({ goal:"Talent Sourcing", audience:"Applicants" })

  useEffect(() => {
    if (user?.profile) {
      const p = user.profile as any
      setProfileData({ companyName:p.companyName||"", country:p.country||"", businessCategory:p.businessCategory||"Technology", website:p.website||"", phoneNumber:p.phoneNumber||"" })
      setPrefData({ goal:p.advertisingGoal||"Talent Sourcing", audience:p.targetAudience||"Applicants" })
    }
  }, [user])

  useEffect(() => {
    Promise.all([
      apiClient.get("/advertisers/campaigns"),
      apiClient.get("/advertisers/campaigns/analytics")
    ]).then(([campData, anData]) => {
      if (Array.isArray(campData)) setCampaigns(campData)
      if (Array.isArray(anData)) setAnalytics(anData)
    }).catch(()=>{}).finally(() => setLoadingCampaigns(false))
  }, [])

  const handleProfileSubmit = async (e: React.FormEvent) => { e.preventDefault(); setProfileLoading(true); try { await updateProfile({ ...(user?.profile as any), ...profileData }); setIsProfileOpen(false) } finally { setProfileLoading(false) } }
  const handleVerifySubmit = async (e: React.FormEvent) => { e.preventDefault(); setDocsLoading(true); setTimeout(async()=>{ try { await updateProfile({ ...(user?.profile as any), verificationStatus:"pending", verificationDocumentName:docName }); setIsDocsOpen(false) } finally { setDocsLoading(false) }}, 1200) }
  const handleBillingSubmit = async (e: React.FormEvent) => { e.preventDefault(); setBillingLoading(true); setTimeout(async()=>{ try { await updateProfile({ ...(user?.profile as any), billingSetup:true, cardHolderName:cardData.cardName, cardLast4:cardData.cardNumber.slice(-4) }); setIsBillingOpen(false) } finally { setBillingLoading(false) }}, 1500) }
  const handlePrefsSubmit = async (e: React.FormEvent) => { e.preventDefault(); setPrefsLoading(true); try { await updateProfile({ ...(user?.profile as any), campaignPreferencesSetup:true, advertisingGoal:prefData.goal, targetAudience:prefData.audience }); setIsPrefsOpen(false) } finally { setPrefsLoading(false) } }
  const handlePrefGoalChange = (val: string) => setPrefData(p => ({...p, goal:val}))
  const handlePrefAudienceChange = (val: string) => setPrefData(p => ({...p, audience:val}))


  const profile = user?.profile as any
  const steps = [
    { id:1, label:"Business Profile",     completed:!!(profile?.companyName && profile?.country) },
    { id:2, label:"Identity Verification",completed:profile?.verificationStatus==="pending"||profile?.verificationStatus==="verified" },
    { id:3, label:"Billing Setup",         completed:profile?.billingSetup===true },
    { id:4, label:"Campaign Preferences",  completed:profile?.campaignPreferencesSetup===true },
    { id:5, label:"First Campaign",        completed:campaigns.length>0 },
  ]
  const completedCount = steps.filter(s=>s.completed).length
  const progressPercent = Math.round((completedCount/steps.length)*100)
  const isAllOnboarded = completedCount === steps.length

  const verificationStatus = profile?.verificationStatus
  const vBadge = verificationStatus==="verified" ? {label:"Verified",color:"text-emerald-400 bg-emerald-500/10 border-emerald-500/20"} : verificationStatus==="pending" ? {label:"In Review",color:"text-amber-400 bg-amber-500/10 border-amber-500/20"} : {label:"Unverified",color:"text-red-400 bg-red-500/10 border-red-500/20"}

  const totalSpend = campaigns.reduce((acc, c) => acc + (c.spend || 0), 0)
  const totalImpressions = campaigns.reduce((acc, c) => acc + (c.impressions || 0), 0)
  const totalClicks = campaigns.reduce((acc, c) => acc + (c.clicks || 0), 0)
  const totalConversions = campaigns.reduce((acc, c) => acc + (c.conversions || 0), 0)
  const avgCtr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : "0.00"

  const sparkSpend = analytics.length > 0 ? analytics.map(a => a.spend || 0) : [0, 0, 0, 0, 0]
  const sparkImpressions = analytics.length > 0 ? analytics.map(a => a.impressions || 0) : [0, 0, 0, 0, 0]
  const sparkClicks = analytics.length > 0 ? analytics.map(a => a.clicks || 0) : [0, 0, 0, 0, 0]

  const chartData = chartMetric==="impressions" ? (sparkImpressions.length > 0 ? sparkImpressions : [0]) : chartMetric==="clicks" ? (sparkClicks.length > 0 ? sparkClicks : [0]) : (sparkSpend.length > 0 ? sparkSpend : [0])
  const chartColor = chartMetric==="impressions" ? "#7c3aed" : chartMetric==="clicks" ? "#0891b2" : "#10b981"
  const chartDays = chartRange==="7d" ? CHART_DAYS.slice(-5) : CHART_DAYS
  const chartDataSlice = chartRange==="7d" ? chartData.slice(-5) : chartData

  const allCampaigns = campaigns
  const filteredCampaigns = campaignFilter==="all" ? allCampaigns : allCampaigns.filter(c=>c.status===campaignFilter)

  if (!isLoaded) return (
    <div className="flex h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
        <p className="text-sm text-slate-500">Loading dashboard...</p>
      </div>
    </div>
  )

  return (
    <div className="space-y-5 max-w-full animate-in fade-in duration-500">

      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight text-white">
            <span className="text-slate-400 font-normal text-base">Good morning,</span> {user?.name?.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Managing campaigns for <span className="text-violet-400 font-semibold">{profile?.companyName || "your company"}</span>
            {" - "}<span className="text-slate-600">Last updated just now</span>
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/8 px-3 py-1.5 rounded-lg transition-colors">
            <RefreshCw className="w-3.5 h-3.5" />Refresh
          </button>
          <Link href="/advertiser/dashboard/campaigns/create">
            <Button size="sm" className="bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white font-bold shadow-[0_0_20px_rgba(139,92,246,0.3)] text-xs px-4 h-8">
              <Plus className="w-3.5 h-3.5 mr-1.5" />New Campaign
            </Button>
          </Link>
        </div>
      </div>

      {/* ONBOARDING BANNER */}
      {!isAllOnboarded && (
        <div className="bg-gradient-to-r from-violet-500/10 via-[#0d0a21]/80 to-pink-500/10 border border-violet-500/20 rounded-2xl p-4 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-violet-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Complete your setup &mdash; {completedCount}/{steps.length} steps done</p>
                <p className="text-xs text-slate-400 mt-0.5">Finish setup to unlock full campaign delivery and AI optimization.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {steps.map(s => (
                <div key={s.id} className={`w-2 h-2 rounded-full transition-colors ${s.completed ? "bg-violet-500" : "bg-white/15"}`} title={s.label} />
              ))}
              <span className="text-xs font-black text-white bg-violet-500/20 border border-violet-500/30 px-2.5 py-1 rounded-lg">{progressPercent}%</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            {steps.filter(s=>!s.completed).slice(0,3).map(step => (
              <div key={step.id} className="flex items-center gap-2 text-xs bg-white/5 border border-white/8 rounded-lg px-3 py-1.5">
                <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="text-slate-300 font-medium">{step.label}</span>
                {step.id===1 && <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}><DialogTrigger asChild><button className="text-violet-400 hover:text-violet-300 font-bold text-xs">Setup &rarr;</button></DialogTrigger><DialogContent className="sm:max-w-md bg-[#0d0a21] border border-white/10 text-white"><DialogHeader><DialogTitle className="text-white font-bold">Business Profile</DialogTitle><DialogDescription className="text-slate-400">Complete your advertiser credentials.</DialogDescription></DialogHeader><form onSubmit={handleProfileSubmit} className="space-y-4 py-4"><div className="space-y-2"><Label className="text-slate-300">Company Name *</Label><Input required value={profileData.companyName} onChange={e=>setProfileData({...profileData,companyName:e.target.value})} placeholder="Acme Corp" className="bg-white/5 border-white/10 text-white" /></div><div className="space-y-2"><Label className="text-slate-300">Country *</Label><Input required value={profileData.country} onChange={e=>setProfileData({...profileData,country:e.target.value})} placeholder="United States" className="bg-white/5 border-white/10 text-white" /></div><div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-slate-300">Website</Label><Input value={profileData.website} onChange={e=>setProfileData({...profileData,website:e.target.value})} placeholder="https://..." className="bg-white/5 border-white/10 text-white" /></div><div className="space-y-2"><Label className="text-slate-300">Phone</Label><Input value={profileData.phoneNumber} onChange={e=>setProfileData({...profileData,phoneNumber:e.target.value})} placeholder="+1 555-0000" className="bg-white/5 border-white/10 text-white" /></div></div><DialogFooter><Button type="button" variant="outline" onClick={()=>setIsProfileOpen(false)} className="border-white/10 text-white">Cancel</Button><Button type="submit" disabled={profileLoading} className="bg-violet-600 hover:bg-violet-500 text-white font-bold">{profileLoading?"Saving...":"Save"}</Button></DialogFooter></form></DialogContent></Dialog>}
                {step.id===2 && <Dialog open={isDocsOpen} onOpenChange={setIsDocsOpen}><DialogTrigger asChild><button className="text-violet-400 hover:text-violet-300 font-bold text-xs">Verify &rarr;</button></DialogTrigger><DialogContent className="sm:max-w-md bg-[#0d0a21] border border-white/10 text-white"><DialogHeader><DialogTitle className="text-white font-bold">Business Verification</DialogTitle><DialogDescription className="text-slate-400">Submit docs for review.</DialogDescription></DialogHeader><form onSubmit={handleVerifySubmit} className="space-y-4 py-4"><div className="space-y-2"><Label className="text-slate-300">Document Description</Label><Input required value={docName} onChange={e=>setDocName(e.target.value)} placeholder="Business Registration Cert" className="bg-white/5 border-white/10 text-white" /></div><div className="border border-dashed border-white/10 rounded-xl p-6 text-center bg-white/2 flex flex-col items-center cursor-pointer hover:bg-white/5"><UploadCloud className="w-8 h-8 text-slate-400 mb-2" /><p className="text-xs font-semibold text-slate-300">Click to upload</p><p className="text-[10px] text-slate-500 mt-1">Max 5MB</p></div><DialogFooter><Button type="button" variant="outline" onClick={()=>setIsDocsOpen(false)} className="border-white/10 text-white">Cancel</Button><Button type="submit" disabled={docsLoading} className="bg-violet-600 hover:bg-violet-500 text-white font-bold">{docsLoading?"Uploading...":"Submit"}</Button></DialogFooter></form></DialogContent></Dialog>}
                {step.id===3 && <Dialog open={isBillingOpen} onOpenChange={setIsBillingOpen}><DialogTrigger asChild><button className="text-violet-400 hover:text-violet-300 font-bold text-xs">Setup &rarr;</button></DialogTrigger><DialogContent className="sm:max-w-md bg-[#0d0a21] border border-white/10 text-white"><DialogHeader><DialogTitle className="text-white font-bold">Setup Payment</DialogTitle><DialogDescription className="text-slate-400">Link a card to fund campaigns.</DialogDescription></DialogHeader><form onSubmit={handleBillingSubmit} className="space-y-4 py-4"><div className="space-y-2"><Label className="text-slate-300">Cardholder Name</Label><Input required value={cardData.cardName} onChange={e=>setCardData({...cardData,cardName:e.target.value})} placeholder="Jane Doe" className="bg-white/5 border-white/10 text-white" /></div><div className="space-y-2"><Label className="text-slate-300">Card Number</Label><div className="relative"><Input required value={cardData.cardNumber} onChange={e=>setCardData({...cardData,cardNumber:e.target.value})} placeholder="4242 4242 4242 4242" className="pl-10 bg-white/5 border-white/10 text-white" /><CreditCard className="w-4 h-4 text-slate-500 absolute left-3 top-3" /></div></div><div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-slate-300">Expiry</Label><Input required value={cardData.expiry} onChange={e=>setCardData({...cardData,expiry:e.target.value})} placeholder="MM/YY" className="bg-white/5 border-white/10 text-white" /></div><div className="space-y-2"><Label className="text-slate-300">CVC</Label><Input required value={cardData.cvc} onChange={e=>setCardData({...cardData,cvc:e.target.value})} placeholder="123" className="bg-white/5 border-white/10 text-white" /></div></div><DialogFooter><Button type="button" variant="outline" onClick={()=>setIsBillingOpen(false)} className="border-white/10 text-white">Cancel</Button><Button type="submit" disabled={billingLoading} className="bg-violet-600 hover:bg-violet-500 text-white font-bold">{billingLoading?"Verifying...":"Link Card"}</Button></DialogFooter></form></DialogContent></Dialog>}
                {step.id===4 && <Dialog open={isPrefsOpen} onOpenChange={setIsPrefsOpen}><DialogTrigger asChild><button className="text-violet-400 hover:text-violet-300 font-bold text-xs">Configure &rarr;</button></DialogTrigger><DialogContent className="sm:max-w-md bg-[#0d0a21] border border-white/10 text-white"><DialogHeader><DialogTitle className="text-white font-bold">Campaign Preferences</DialogTitle><DialogDescription className="text-slate-400">Define advertising goals.</DialogDescription></DialogHeader><form onSubmit={handlePrefsSubmit} className="space-y-4 py-4"><div className="space-y-2"><Label className="text-slate-300">Primary Goal</Label><Select value={prefData.goal} onValueChange={handlePrefGoalChange}><SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[#0d0a21] border-white/10 text-white"><SelectItem value="Talent Sourcing" className="focus:bg-white/10">Talent Sourcing</SelectItem><SelectItem value="Employer Branding" className="focus:bg-white/10">Employer Brand</SelectItem><SelectItem value="Product Promotion" className="focus:bg-white/10">Promotion</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label className="text-slate-300">Target Audience</Label><Select value={prefData.audience} onValueChange={handlePrefAudienceChange}><SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[#0d0a21] border-white/10 text-white"><SelectItem value="Applicants" className="focus:bg-white/10">Job Seekers</SelectItem><SelectItem value="Recruiters" className="focus:bg-white/10">Recruiters</SelectItem><SelectItem value="All" className="focus:bg-white/10">All Users</SelectItem></SelectContent></Select></div><DialogFooter><Button type="button" variant="outline" onClick={()=>setIsPrefsOpen(false)} className="border-white/10 text-white">Cancel</Button><Button type="submit" disabled={prefsLoading} className="bg-violet-600 hover:bg-violet-500 text-white font-bold">{prefsLoading?"Saving...":"Confirm"}</Button></DialogFooter></form></DialogContent></Dialog>}
                {step.id===5 && <Link href="/advertiser/dashboard/campaigns/create"><button className="text-violet-400 hover:text-violet-300 font-bold text-xs">Create &rarr;</button></Link>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI GRID - ROW 1 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KPICard title="Wallet Balance" value="$1,250" sub="available" icon={Wallet} accent="bg-violet-500" sparkData={[800,950,1100,980,1300,1050,1250]} sparkColor="#7c3aed" />
        <KPICard title="Active Campaigns" value={`${campaigns.filter(c => c.status === "active").length}`} sub={`of ${campaigns.length} total`} icon={Target} accent="bg-emerald-500" sparkData={[1,2,1,3,2,2,2]} sparkColor="#10b981" />
        <KPICard title="Total Spend" value={fmtMoney(totalSpend)} icon={DollarSign} accent="bg-pink-500" sparkData={sparkSpend} sparkColor="#ec4899" />
        <KPICard title="Total Impressions" value={fmt(totalImpressions)} icon={Eye} accent="bg-cyan-500" sparkData={sparkImpressions} sparkColor="#06b6d4" />
        <KPICard title="Total Clicks" value={fmt(totalClicks)} icon={MousePointerClick} accent="bg-blue-500" sparkData={sparkClicks} sparkColor="#3b82f6" />
      </div>

      {/* KPI GRID - ROW 2 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard title="Avg. CTR" value={`${avgCtr}%`} icon={Activity} accent="bg-emerald-500" sparkData={[3.1,3.4,3.2,3.6,3.8,3.7,Number(avgCtr)]} sparkColor="#10b981" />
        <KPICard title="Conversions" value={fmt(totalConversions)} icon={TrendingUp} accent="bg-violet-500" sparkData={[0,0,0,0,0,0,totalConversions]} sparkColor="#7c3aed" />
        <Card className="bg-[#0d0a21]/80 border border-white/8 shadow-xl hover:border-white/15 transition-all duration-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-emerald-500/20"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /></div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Campaign Health</span>
            </div>
            <div className="flex items-end gap-1.5">
              <span className="text-xl font-black text-white">100</span>
              <span className="text-xs text-emerald-400 font-bold mb-0.5">/ 100</span>
            </div>
            <Progress value={100} className="h-1.5 mt-2 bg-white/10 [&>div]:bg-gradient-to-r [&>div]:from-emerald-500 [&>div]:to-emerald-400" />
            <p className="text-[10px] text-slate-500 mt-1.5">Excellent - Priority dispatch</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0d0a21]/80 border border-white/8 shadow-xl hover:border-white/15 transition-all duration-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-amber-500/20"><BadgeCheck className="w-3.5 h-3.5 text-amber-400" /></div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Verification</span>
            </div>
            <div className={`inline-flex items-center gap-1.5 text-sm font-black px-2.5 py-1 rounded-lg border ${vBadge.color}`}>
              <ShieldCheck className="w-3.5 h-3.5" />{vBadge.label}
            </div>
            <p className="text-[10px] text-slate-500 mt-2">
              {verificationStatus==="verified" ? "Full access unlocked" : verificationStatus==="pending" ? "Under review - 24h ETA" : "Submit docs to unlock premium slots"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* CHART + NOTIFICATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 bg-[#0d0a21]/80 border border-white/8 shadow-xl">
          <CardHeader className="pb-0 flex flex-row items-start justify-between flex-wrap gap-2">
            <div>
              <CardTitle className="text-sm font-black text-white">Performance Analytics</CardTitle>
              <CardDescription className="text-slate-500 text-xs mt-0.5">Impressions, clicks, and spend over time.</CardDescription>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex bg-white/5 border border-white/8 rounded-lg p-0.5">
                {(["impressions","clicks","spend"] as const).map(m=>(
                  <button key={m} onClick={()=>setChartMetric(m)} className={`px-2.5 py-1 rounded-md text-[10px] font-bold capitalize transition-all ${chartMetric===m?"bg-violet-500/20 text-violet-300 border border-violet-500/30":"text-slate-500 hover:text-slate-300"}`}>{m}</button>
                ))}
              </div>
              <div className="flex bg-white/5 border border-white/8 rounded-lg p-0.5">
                {(["7d","30d"] as const).map(r=>(
                  <button key={r} onClick={()=>setChartRange(r)} className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all ${chartRange===r?"bg-white/10 text-white":"text-slate-500 hover:text-slate-300"}`}>{r}</button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="relative h-[140px] w-full">
              <div className="h-full">
                {analytics.length > 0 ? (
                  <AreaChart data={chartDataSlice} color={chartColor} gradId={`grad_${chartMetric}`} height={130} />
                ) : (
                  <div className="h-full flex items-center justify-center border-b border-dashed border-white/10">
                    <span className="text-slate-500 text-xs">No analytics data available</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-between mt-1 px-1">
              {chartDays.map((d,i)=>(<span key={i} className="text-[9px] text-slate-600 font-medium">{d}</span>))}
            </div>
            <div className="flex items-center gap-6 mt-4 pt-3 border-t border-white/5">
              <div><p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Total</p><p className="text-sm font-black text-white mt-0.5">{chartMetric==="impressions"?fmt(totalImpressions):chartMetric==="clicks"?fmt(totalClicks):fmtMoney(totalSpend)}</p></div>
              <div><p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Daily Avg</p><p className="text-sm font-black text-white mt-0.5">{chartMetric==="impressions"?fmt(totalImpressions/Math.max(1, analytics.length)):chartMetric==="clicks"?fmt(totalClicks/Math.max(1, analytics.length)):fmtMoney(totalSpend/Math.max(1, analytics.length))}</p></div>
              <div><p className="text-[9px] text-slate-500 uppercase tracking-wider font-bold">Best Day</p><p className="text-sm font-black text-emerald-400 mt-0.5">{chartMetric==="impressions"?fmt(Math.max(...sparkImpressions)):chartMetric==="clicks"?fmt(Math.max(...sparkClicks)):fmtMoney(Math.max(...sparkSpend))}</p></div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0d0a21]/80 border border-white/8 shadow-xl flex flex-col">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-black text-white flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 text-violet-400" />Notifications
              <span className="w-4 h-4 rounded-full bg-violet-500 text-[9px] font-black flex items-center justify-center shrink-0">{NOTIFICATIONS.length}</span>
            </CardTitle>
            <button className="text-[10px] text-slate-500 hover:text-violet-400 transition-colors font-semibold">Mark read</button>
          </CardHeader>
          <CardContent className="flex-1 space-y-1 pt-0 overflow-y-auto max-h-[320px]">
            {NOTIFICATIONS.length > 0 ? NOTIFICATIONS.map(n=><NotifItem key={n.id} n={n} />) : <div className="p-4 text-center text-xs text-slate-500">No new notifications</div>}
          </CardContent>
          <div className="px-4 pb-3 border-t border-white/5 pt-2">
            <button className="text-[10px] text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-0.5">View all <ChevronRight className="w-2.5 h-2.5" /></button>
          </div>
        </Card>
      </div>

      {/* CAMPAIGN PERFORMANCE TABLE */}
      <Card className="bg-[#0d0a21]/80 border border-white/8 shadow-xl">
        <CardHeader className="flex flex-row items-center justify-between pb-0 flex-wrap gap-2">
          <div>
            <CardTitle className="text-sm font-black text-white">Campaign Performance</CardTitle>
            <CardDescription className="text-slate-500 text-xs mt-0.5">All campaigns with real-time metrics and quick actions.</CardDescription>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="hidden sm:flex items-center gap-0.5 bg-white/5 border border-white/8 rounded-lg p-0.5">
              {["all","active","scheduled","review","draft","completed"].map(f=>(
                <button key={f} onClick={()=>setCampaignFilter(f)}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold capitalize transition-all ${campaignFilter===f?"bg-violet-500/20 text-violet-300 border border-violet-500/30":"text-slate-500 hover:text-slate-300"}`}>
                  {f==="all"?"All":STATUS_CONFIG[f]?.label||f}
                </button>
              ))}
            </div>
            <Link href="/advertiser/dashboard/campaigns/create">
              <Button size="sm" className="bg-violet-600/80 hover:bg-violet-600 text-white text-[11px] font-bold h-7 px-3 gap-1">
                <Plus className="w-3 h-3" />New
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="pt-3 p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/5 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-2.5">Campaign</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Budget</th>
                  <th className="px-4 py-2.5">Impressions</th>
                  <th className="px-4 py-2.5">Clicks</th>
                  <th className="px-4 py-2.5">CTR</th>
                  <th className="px-4 py-2.5">Health</th>
                  <th className="px-4 py-2.5 text-right">Spend</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCampaigns.map(c=><CampaignRow key={c.id} c={c} />)}
              </tbody>
            </table>
            {filteredCampaigns.length===0 && (
              <div className="py-12 text-center">
                <Target className="w-8 h-8 text-slate-700 mx-auto mb-3" />
                <p className="text-sm text-slate-500 font-semibold">No campaigns found</p>
                <p className="text-xs text-slate-600 mt-1">Change filter or <Link href="/advertiser/dashboard/campaigns/create" className="text-violet-400 hover:text-violet-300">create one</Link></p>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
            <span className="text-[11px] text-slate-500">{filteredCampaigns.length} campaign{filteredCampaigns.length!==1?"s":""}</span>
            <Link href="/advertiser/dashboard/campaigns" className="text-[11px] text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-0.5">
              Campaign Manager <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* AI ASSISTANT + ACCOUNT STATUS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 bg-[#0d0a21]/80 border border-violet-500/15 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />
          <CardHeader className="flex flex-row items-start justify-between pb-2 flex-wrap gap-2">
            <div>
              <CardTitle className="text-sm font-black text-white flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center shadow-[0_0_10px_rgba(139,92,246,0.4)]">
                  <Bot className="w-3.5 h-3.5 text-white" />
                </div>
                AI Campaign Assistant
                <span className="text-[9px] font-black bg-gradient-to-r from-violet-500 to-pink-500 text-white px-1.5 py-0.5 rounded-full">AI</span>
              </CardTitle>
              <CardDescription className="text-slate-500 text-xs mt-0.5">Actionable intelligence to maximize campaign ROI.</CardDescription>
            </div>
            <Link href="/advertiser/dashboard/ai-assistant">
              <Button variant="outline" size="sm" className="text-[10px] border-violet-500/30 text-violet-400 hover:bg-violet-500/10 h-7 px-2.5">
                Full Assistant <ChevronRight className="w-3 h-3 ml-0.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-0">
            <div className="grid grid-cols-4 gap-2">
              {[
                {label:"Campaign Health",value:94,color:"text-emerald-400",bg:"bg-emerald-500/10 border-emerald-500/20"},
                {label:"Audience Match",value:87,color:"text-blue-400",bg:"bg-blue-500/10 border-blue-500/20"},
                {label:"Budget Efficiency",value:79,color:"text-amber-400",bg:"bg-amber-500/10 border-amber-500/20"},
                {label:"Safety Score",value:97,color:"text-violet-400",bg:"bg-violet-500/10 border-violet-500/20"},
              ].map(s=>(
                <div key={s.label} className={`${s.bg} border rounded-xl p-3 text-center`}>
                  <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
                  <p className="text-[9px] text-slate-500 leading-tight mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              {AI_RECS.map((rec,i)=><AICard key={i} rec={rec} />)}
            </div>
            <Link href="/advertiser/dashboard/ai-assistant" className="flex items-center justify-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors py-1.5 border border-violet-500/20 rounded-xl hover:bg-violet-500/5">
              <Sparkles className="w-3 h-3" />View all AI recommendations<ChevronRight className="w-3 h-3" />
            </Link>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="bg-[#0d0a21]/80 border border-white/8 shadow-xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black text-white flex items-center gap-2 uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />Account Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              {[
                {label:"Verification",value:vBadge.label,color:vBadge.color},
                {label:"Policy Compliance",value:"100%",color:"text-emerald-400 bg-emerald-500/10 border-emerald-500/20"},
                {label:"Payment Method",value:profile?.cardLast4?`**** ${profile.cardLast4}`:"Not linked",color:profile?.cardLast4?"text-slate-300 bg-slate-700/20 border-slate-600/20":"text-amber-400 bg-amber-500/10 border-amber-500/20"},
                {label:"Ad Priority",value:"High",color:"text-violet-400 bg-violet-500/10 border-violet-500/20"},
              ].map(item=>(
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">{item.label}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded border ${item.color}`}>{item.value}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-white/5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] text-slate-500 font-medium">Account Score</span>
                  <span className="text-[11px] font-black text-emerald-400">94/100</span>
                </div>
                <Progress value={94} className="h-1 bg-white/10 [&>div]:bg-gradient-to-r [&>div]:from-emerald-500 [&>div]:to-violet-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0d0a21]/80 border border-white/8 shadow-xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black text-white uppercase tracking-wider">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 pt-0">
              {[
                {label:"Create Campaign",href:"/advertiser/dashboard/campaigns/create",icon:Plus,color:"text-violet-400"},
                {label:"View Analytics",href:"/advertiser/dashboard/analytics",icon:BarChart3,color:"text-blue-400"},
                {label:"Add Wallet Funds",href:"/advertiser/dashboard/billing",icon:Wallet,color:"text-emerald-400"},
                {label:"Check Verification",href:"/advertiser/dashboard/verification",icon:ShieldCheck,color:"text-amber-400"},
                {label:"AI Assistant",href:"/advertiser/dashboard/ai-assistant",icon:Bot,color:"text-pink-400"},
              ].map(action=>{
                const AIcon=action.icon
                return (
                  <Link key={action.href} href={action.href}>
                    <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors group">
                      <AIcon className={`w-3.5 h-3.5 ${action.color} shrink-0`} />
                      <span className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors font-medium">{action.label}</span>
                      <ChevronRight className="w-3 h-3 text-slate-600 ml-auto group-hover:text-slate-400 transition-colors" />
                    </div>
                  </Link>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>

    </div>
  )
}

