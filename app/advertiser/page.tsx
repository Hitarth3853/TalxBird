"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { 
  Target, 
  BarChart, 
  Users, 
  Zap, 
  ShieldCheck, 
  ArrowRight, 
  Megaphone, 
  CheckCircle2 
} from "lucide-react"

import { useUser } from "@/lib/user-context"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export default function AdvertiserPortalPage() {
  const { isAuthenticated, currentUser } = useUser()
  const router = useRouter()

  useEffect(() => {
    if (isAuthenticated && currentUser?.role === "advertiser") {
      router.push("/advertiser/dashboard")
    }
  }, [isAuthenticated, currentUser, router])

  if (isAuthenticated && currentUser?.role === "advertiser") {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto flex h-[72px] items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-indigo-600">
              <Megaphone className="h-5 w-5 text-white" />
            </div>
            <span className="text-2xl font-bold text-foreground">TalxBird Ads</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost" className="font-semibold">Log in</Button>
            </Link>
            <Link href="/register?role=advertiser">
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">Start Advertising</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-24 text-center px-4 bg-gradient-to-b from-indigo-50/50 to-background dark:from-indigo-950/20">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 px-4 py-1.5 rounded-full text-sm font-medium mb-4">
            <Target className="w-4 h-4" /> Reach top professionals
          </div>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Connect with the world's top talent and fastest-growing companies
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-balance">
            Promote your products, events, and services directly to millions of active professionals and recruiters on TalxBird.
          </p>
          <div className="pt-8">
            <Link href="/register?role=advertiser">
              <Button size="lg" className="h-14 px-8 text-lg bg-indigo-600 hover:bg-indigo-700 text-white rounded-full">
                Create your first campaign <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 bg-card">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12 text-slate-900 dark:text-white">Why advertise with us?</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card className="border-0 shadow-sm bg-slate-50 dark:bg-slate-900">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/50 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Target className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Precision Targeting</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Target your audience by industry, skills, department, or country. Reach applicants actively looking to upskill, or recruiters looking for enterprise tools.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-slate-50 dark:bg-slate-900">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/50 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <BarChart className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Measurable ROI</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Track impressions, clicks, and conversions in real-time. Our AI intelligence engine automatically optimizes your budget for maximum delivery.
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-slate-50 dark:bg-slate-900">
              <CardContent className="p-8 space-y-4">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/50 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Brand Safety</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Every ad passes through our advanced Approval Engine. We guarantee fraud protection and a safe, high-quality environment for your brand.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-bold text-center mb-12 text-slate-900 dark:text-white">Campaign Workflow</h2>
          <div className="space-y-6">
            {[
              "Create an independent Advertiser account (separate from recruiter tools).",
              "Design your campaign using our Campaign Builder.",
              "Define your audience, budget, and schedule.",
              "Our Moderation Engine reviews your ad for safety and relevance.",
              "Your ad goes live across Applicant and Recruiter dashboards."
            ].map((step, idx) => (
              <div key={idx} className="flex items-center gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold flex-shrink-0">
                  {idx + 1}
                </div>
                <p className="text-lg font-medium text-slate-800 dark:text-slate-200">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  )
}
