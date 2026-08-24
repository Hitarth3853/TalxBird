"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { apiRequest } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ArrowLeft, BarChart3, Users, MousePointerClick, Briefcase, Sparkles } from "lucide-react"

interface SourceData {
  source: string
  campaign: string | null
  impressions: number
  clicks: number
  applications: number
  interviews: number
  offers: number
  hires: number
  conversion_rate: number
  avg_match_score: number | null
}

export default function SourceAnalyticsPage() {
  const params = useParams()
  const router = useRouter()
  const jobId = params.id as string

  const [data, setData] = useState<SourceData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await apiRequest(`/jobs/${jobId}/source-analytics`)
        setData(res)
      } catch (err) {
        console.error("Failed to load source analytics", err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [jobId])

  const totalClicks = data.reduce((acc, curr) => acc + curr.clicks, 0)
  const totalApps = data.reduce((acc, curr) => acc + curr.applications, 0)
  const totalHires = data.reduce((acc, curr) => acc + curr.hires, 0)

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => router.back()} className="rounded-full">
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Jobs
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Source Analytics</h1>
          <p className="text-slate-500">Track and evaluate where your candidates are coming from.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
              <MousePointerClick className="w-4 h-4" /> Total Traffic (Clicks)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-slate-900">{loading ? "-" : totalClicks}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
              <Users className="w-4 h-4" /> Total Applications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-slate-900">{loading ? "-" : totalApps}</div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> Total Hires
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-slate-900">{loading ? "-" : totalHires}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-gradient-to-r from-slate-900 to-indigo-950 border-0 text-white shadow-lg overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Sparkles className="w-32 h-32" />
        </div>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="w-5 h-5 text-indigo-400" /> Hiring Intelligence Insights
          </CardTitle>
          <CardDescription className="text-indigo-200">AI-driven analysis of your sourcing performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.length > 0 ? (
              <p className="text-lg leading-relaxed">
                Based on AI Match Scores, candidates from <span className="font-bold text-indigo-300">
                  {data.reduce((prev, current) => ((prev.avg_match_score || 0) > (current.avg_match_score || 0)) ? prev : current).source}
                </span> are showing the highest technical alignment for this role.
                Additionally, <span className="font-bold text-indigo-300">
                  {data.reduce((prev, current) => (prev.conversion_rate > current.conversion_rate) ? prev : current).source}
                </span> has the highest conversion rate from click to application.
              </p>
            ) : (
              <p className="text-slate-300">Insufficient data to generate AI sourcing insights. Share your job link to start collecting data.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-slate-700" /> Platform Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[150px]">Source</TableHead>
                  <TableHead>Campaign</TableHead>
                  <TableHead className="text-right">Clicks</TableHead>
                  <TableHead className="text-right">Applications</TableHead>
                  <TableHead className="text-right">Interviews</TableHead>
                  <TableHead className="text-right">Hires</TableHead>
                  <TableHead className="text-right">Conversion</TableHead>
                  <TableHead className="text-right">Avg Match Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-slate-500">Loading data...</TableCell>
                  </TableRow>
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-slate-500">No traffic data recorded yet.</TableCell>
                  </TableRow>
                ) : (
                  data.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{row.source}</TableCell>
                      <TableCell className="text-slate-500">{row.campaign || "-"}</TableCell>
                      <TableCell className="text-right">{row.clicks}</TableCell>
                      <TableCell className="text-right font-medium">{row.applications}</TableCell>
                      <TableCell className="text-right">{row.interviews}</TableCell>
                      <TableCell className="text-right text-emerald-600 font-semibold">{row.hires}</TableCell>
                      <TableCell className="text-right">{row.conversion_rate}%</TableCell>
                      <TableCell className="text-right">
                        {row.avg_match_score ? (
                          <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                            {row.avg_match_score.toFixed(1)}%
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
