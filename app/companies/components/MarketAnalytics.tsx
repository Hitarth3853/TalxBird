"use client"

import { apiClient } from "@/lib/api-client"
import { useState, useEffect } from 'react'
import { LineChartCard, BarChartCard, StatCard } from "@/components/ui/analytics"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Brain, Info } from "lucide-react"

export function MarketAnalytics() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const data = await apiClient.get("/market-trends")
        if (data) {
          setData(data)
        }
      } catch (err) {
        console.warn("Backend unavailable, using mock market analytics data.")
        // Fallback mock data when backend is not running
        setData({
          analytics: {
            overview: {
              active_recruiters: 142,
              jobs_posted_today: 89,
              interviews_scheduled: 34,
              new_companies_this_week: 12
            },
            hiring_trends: [
              { month: "Jan", jobs: 120 },
              { month: "Feb", jobs: 150 },
              { month: "Mar", jobs: 180 },
              { month: "Apr", jobs: 220 },
              { month: "May", jobs: 280 }
            ],
            tech_demand: [
              { name: "React", demand: 85 },
              { name: "Python", demand: 72 },
              { name: "TypeScript", demand: 68 },
              { name: "Node.js", demand: 54 },
              { name: "AWS", demand: 49 }
            ],
            industry_distribution: [
              { name: "FinTech", demand: 35 },
              { name: "AI/ML", demand: 28 },
              { name: "HealthTech", demand: 22 },
              { name: "E-commerce", demand: 15 }
            ]
          },
          ai_insights: {
            market_summary: "The tech hiring market is showing strong signs of recovery. AI and FinTech sectors are leading the surge in open roles.",
            key_trends: [],
            actionable_recommendations: [],
            confidence_score: 85
          },
          metadata: {
            confidence_context: "Generated from mock fallback data"
          }
        })
      } finally {
        setLoading(false)
      }
    }
    fetchAnalytics()
  }, [])

  if (loading) {
    return <div className="animate-pulse bg-slate-100 h-64 w-full rounded-3xl"></div>
  }

  if (!data || !data.analytics) {
    return <div>Failed to load market analytics.</div>
  }

  const { analytics, ai_insights, metadata } = data

  return (
    <div className="space-y-6 mb-12">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Market Analytics</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Real-time platform insights powered by AI.</p>
        </div>
        
        {metadata && (
          <div className="flex items-center text-xs text-muted-foreground bg-slate-50 px-3 py-1.5 rounded-full border">
            <Info className="h-3 w-3 mr-2" />
            {metadata.confidence_context || `Analyzed ${metadata.jobs_analyzed} jobs`}
          </div>
        )}
      </div>
      
      {ai_insights && ai_insights.market_summary && (
        <Alert className="bg-primary/5 border-primary/20">
          <Brain className="h-4 w-4 text-primary" />
          <AlertTitle className="text-primary font-semibold">AI Market Insight</AlertTitle>
          <AlertDescription className="text-sm mt-1 text-slate-700">
            {ai_insights.market_summary}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Active Recruiters" 
          value={analytics.overview?.active_recruiters?.toString() || "0"} 
          subtitle="Sourcing on platform right now"
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard 
          title="Jobs Posted" 
          value={analytics.overview?.jobs_posted_today?.toString() || "0"} 
          subtitle="Recent active roles"
          trend={{ value: 5, isPositive: true }}
        />
        <StatCard 
          title="Interviews Scheduled" 
          value={analytics.overview?.interviews_scheduled?.toString() || "0"} 
          subtitle="Platform total"
          trend={{ value: 2, isPositive: false }}
        />
        <StatCard 
          title="New Companies" 
          value={analytics.overview?.new_companies_this_week?.toString() || "0"} 
          subtitle="Joined this week"
          trend={{ value: 20, isPositive: true }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="h-[280px]">
          <LineChartCard 
            title="Hiring Trends" 
            data={analytics.hiring_trends || []} 
            dataKey="jobs" 
            xAxisKey="month" 
          />
        </div>
        <div className="h-[280px]">
          <BarChartCard 
            title="Most In-Demand Technologies" 
            data={analytics.tech_demand || []} 
            dataKey="demand" 
            yAxisKey="name" 
          />
        </div>
        <div className="h-[280px]">
          <BarChartCard 
            title="Trending Industries" 
            data={analytics.industry_distribution || []} 
            dataKey="demand" 
            yAxisKey="name" 
          />
        </div>
      </div>
    </div>
  )
}
