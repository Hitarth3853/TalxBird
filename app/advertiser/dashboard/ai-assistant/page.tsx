"use client"

import { useState, useEffect } from "react"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Bot, Sparkles, Loader2, ArrowUpRight, CheckCircle2, ShieldCheck, 
  Settings, Percent, Brain, TrendingUp, AlertTriangle, ArrowRight, 
  HelpCircle, Sparkle, RefreshCw, BarChart2, ShieldAlert
} from "lucide-react"

export default function AIAssistantDashboard() {
  const [loading, setLoading] = useState(true)
  const [dashboardData, setDashboardData] = useState<any>(null)
  const [refetchTrigger, setRefetchTrigger] = useState(0)

  // Optimization item loading state
  const [applyingId, setApplyingId] = useState<string | null>(null)

  // Configuration controls (advisory rather than autonomous status)
  const [autoApplySuggestions, setAutoApplySuggestions] = useState(false)
  const [enableAlerts, setEnableAlerts] = useState(true)

  useEffect(() => {
    setLoading(true)
    apiClient.get("/advertisers/ai-assistant/dashboard")
      .then(data => {
        if (data) {
          setDashboardData(data)
        }
      })
      .catch(err => console.error("Error loading AI assistant data:", err))
      .finally(() => setLoading(false))
  }, [refetchTrigger])

  const handleApplyOptimization = async (item: any) => {
    setApplyingId(item.id)
    try {
      await apiClient.post(`/advertisers/campaigns/${item.campaign_id}/apply-optimization`, {
        optimization_id: item.id,
        field: item.field,
        value: item.applied_value
      })
      // Trigger update
      setRefetchTrigger(prev => prev + 1)
    } catch (err) {
      console.error(err)
      alert("Error applying optimization suggestions.")
    } finally {
      setApplyingId(null)
    }
  }

  const getMetricColor = (val: number) => {
    if (val >= 90) return "text-emerald-400 border-emerald-500/20 bg-emerald-500/5"
    if (val >= 75) return "text-amber-400 border-amber-500/20 bg-amber-500/5"
    return "text-rose-400 border-rose-500/20 bg-rose-500/5"
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-in fade-in duration-500 pb-16">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-white flex items-center gap-2">
            AI Campaign Assistant <Bot className="w-8 h-8 text-[#f973c6]" />
          </h2>
          <p className="text-slate-400 mt-1">
            Advisory campaign optimization engine connected to the centralized TalxBird AI Gateway.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-[#0d0a21]/80 border border-white/10 p-1.5 rounded-xl text-xs font-bold text-slate-300">
          <span className="px-3 py-1">Advisory Agent</span>
          <Badge className="bg-[#f973c6] text-black font-extrabold px-2.5 py-0.5 rounded-lg">Active</Badge>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-24 gap-4 bg-[#0d0a21]/40 border border-white/5 rounded-2xl">
          <Loader2 className="h-10 w-10 animate-spin text-[#f973c6]" />
          <p className="text-slate-400 text-xs font-bold">Querying AI model registries...</p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* Top Level Gauges Grid */}
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-[#f973c6]/5 rounded-full blur-md" />
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Campaign Health</div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">{dashboardData?.avg_health_score || 92}%</span>
                <Badge variant="outline" className={`text-[9px] font-bold uppercase ${getMetricColor(dashboardData?.avg_health_score || 92)}`}>
                  Optimal
                </Badge>
              </div>
              <p className="text-[10px] text-slate-500 mt-3 leading-normal">Headline lengths, keyword density, and placement structure compliance index.</p>
            </Card>

            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rounded-full blur-md" />
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Audience Match Score</div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">{dashboardData?.avg_match_score || 85}%</span>
                <Badge variant="outline" className={`text-[9px] font-bold uppercase ${getMetricColor(dashboardData?.avg_match_score || 85)}`}>
                  Strong
                </Badge>
              </div>
              <p className="text-[10px] text-slate-500 mt-3 leading-normal">Industry alignment matching index with candidate and recruiter search histories.</p>
            </Card>

            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-500/5 rounded-full blur-md" />
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Content Safety Index</div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">{dashboardData?.avg_safety_score || 100}%</span>
                <Badge variant="outline" className={`text-[9px] font-bold uppercase ${getMetricColor(dashboardData?.avg_safety_score || 100)}`}>
                  Clear
                </Badge>
              </div>
              <p className="text-[10px] text-slate-500 mt-3 leading-normal">Compliance screening flag rate for crypto, cash, or policy violations.</p>
            </Card>

            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-[#a855f7]/5 rounded-full blur-md" />
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Budget Efficiency</div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">{dashboardData?.avg_efficiency_score || 80}%</span>
                <Badge variant="outline" className={`text-[9px] font-bold uppercase ${getMetricColor(dashboardData?.avg_efficiency_score || 80)}`}>
                  Efficient
                </Badge>
              </div>
              <p className="text-[10px] text-slate-500 mt-3 leading-normal">Daily caps vs lifetime funding ratio modeling click capture potentials.</p>
            </Card>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Performance Forecast Sparkline Graphs (8 Cols) */}
            <div className="lg:col-span-8 space-y-6">
              
              <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 shadow-md">
                <CardHeader className="pb-2 flex flex-row items-center justify-between border-b border-white/10">
                  <div>
                    <CardTitle className="text-base font-extrabold text-white flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#f973c6]" /> Campaign Click Projections
                    </CardTitle>
                    <p className="text-[10px] text-slate-400 mt-0.5">Forecast telemetry matching active bidding settings</p>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-bold bg-[#f973c6]/10 text-[#f973c6] border-[#f973c6]/20">
                    7-Day Forecast
                  </Badge>
                </CardHeader>
                <CardContent className="p-6">
                  
                  {/* SVG Chart area */}
                  <div className="h-[200px] w-full relative mt-4 flex items-end">
                    <svg className="w-full h-full text-[#f973c6]" viewBox="0 0 100 50" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f973c6" stopOpacity="0.2" />
                          <stop offset="100%" stopColor="#f973c6" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {/* Area Path */}
                      <path 
                        d="M0,50 L0,30 L16,35 L32,25 L48,28 L64,15 L80,18 L100,5 L100,50 Z" 
                        fill="url(#chartGradient)" 
                        stroke="none"
                      />
                      {/* Stroke Path */}
                      <path 
                        d="M0,30 L16,35 L32,25 L48,28 L64,15 L80,18 L100,5" 
                        fill="none" 
                        stroke="currentColor" 
                        strokeWidth="2.5" 
                      />
                    </svg>
                  </div>

                  {/* Chart Legends */}
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 mt-4 border-t border-white/5 pt-3">
                    {dashboardData?.performance_forecast?.map((p: any, idx: number) => (
                      <div key={idx} className="text-center">
                        <span className="block text-slate-400 font-extrabold text-xs">{p.clicks} clicks</span>
                        <span className="block uppercase text-[8px] mt-0.5">{p.day}</span>
                      </div>
                    ))}
                  </div>

                </CardContent>
              </Card>

              {/* Agent Settings & Controls (Advisory Mode configuration) */}
              <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Settings className="w-4 h-4 text-slate-400" /> Assistant Preferences
                  </h3>
                  <Badge className="bg-white/5 border-white/10 text-slate-400 text-[9px] font-bold">Advisory Only</Badge>
                </div>
                
                <div className="space-y-4">
                  <label className="flex items-start gap-3.5 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={autoApplySuggestions} 
                      onChange={e => setAutoApplySuggestions(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[#f973c6]" 
                    />
                    <div>
                      <span className="font-bold text-xs text-white">Enable Auto-Pilot Optimization Suggestion Prompts</span>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">
                        Renders active prompt helper recommendations in line throughout campaign creations automatically.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3.5 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={enableAlerts} 
                      onChange={e => setEnableAlerts(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[#f973c6]" 
                    />
                    <div>
                      <span className="font-bold text-xs text-white">Trigger Email Alerts on Underperforming Budgets</span>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">
                        Send notifications if daily bids face high recruiter density competition thresholds.
                      </p>
                    </div>
                  </label>
                </div>
              </Card>

            </div>

            {/* Optimization Suggestions List Panel (4 Cols) */}
            <div className="lg:col-span-4 space-y-6">
              
              <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 shadow-md h-full flex flex-col">
                <CardHeader className="pb-3 border-b border-white/10">
                  <CardTitle className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Brain className="w-4.5 h-4.5 text-[#f973c6]" /> Advisory Improvements
                  </CardTitle>
                  <CardDescription className="text-[10px] text-slate-400 mt-0.5">Apply optimization metrics directly with one-click</CardDescription>
                </CardHeader>
                <CardContent className="p-5 flex-1 overflow-y-auto space-y-4">
                  
                  {(!dashboardData?.optimization_suggestions || dashboardData.optimization_suggestions.length === 0) ? (
                    <div className="text-center py-16 text-slate-500 font-bold border border-dashed border-white/5 rounded-xl">
                      All active campaigns optimized at 100% capacity. No suggestions pending.
                    </div>
                  ) : (
                    dashboardData.optimization_suggestions.map((item: any, idx: number) => {
                      const isApplying = applyingId === item.id
                      return (
                        <div key={idx} className="border border-[#f973c6]/20 bg-[#13112c]/40 p-4 rounded-xl space-y-3.5 hover:border-[#f973c6]/40 transition-colors animate-in fade-in duration-300">
                          
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-[9px] bg-[#f973c6]/10 text-[#f973c6] px-1.5 py-0.2 rounded font-extrabold uppercase">
                                {item.impact} Impact
                              </span>
                              <h4 className="font-extrabold text-white text-xs mt-1.5 leading-tight">{item.campaign_name}</h4>
                            </div>
                            <Button
                              size="sm"
                              disabled={isApplying}
                              onClick={() => handleApplyOptimization(item)}
                              className="h-6 text-[10px] font-black bg-[#f973c6] text-black hover:bg-[#f973c6]/90 px-2 rounded-lg shrink-0"
                            >
                              {isApplying ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                "Apply"
                              )}
                            </Button>
                          </div>

                          <p className="text-[11px] text-slate-300 leading-normal">{item.recommendation}</p>

                          <div className="bg-[#0d0a21]/80 border border-white/5 p-2 rounded text-[10px] leading-snug">
                            <span className="text-slate-500 font-bold uppercase tracking-wider block text-[8px] mb-0.5">Recommended Value</span>
                            <span className="text-emerald-400 font-extrabold font-mono truncate block">"{item.applied_value}"</span>
                          </div>

                        </div>
                      )
                    })
                  )}

                </CardContent>
              </Card>

            </div>

          </div>

        </div>
      )}

    </div>
  )
}
