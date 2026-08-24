"use client"

import { useState, useEffect } from "react"
import { useUser, RecruiterProfile } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { 
  CreditCard, 
  Sparkles,
  ArrowUpRight,
  ExternalLink,
  History,
  Building2,
  Users
} from "lucide-react"

export default function BillingPage() {
  const { currentUser } = useUser()
  const { isIndependent, activeOrgId } = useWorkspace()
  const [company, setCompany] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (activeOrgId && !isIndependent) {
      const fetchCompany = async () => {
        try {
          const data = await apiClient.get(`/companies/${activeOrgId}`)
          setCompany(data)
        } catch (err) {
          console.error("Failed to load company billing information", err)
        } finally {
          setLoading(false)
        }
      }
      fetchCompany()
    } else {
      setLoading(false)
    }
  }, [activeOrgId, isIndependent])

  if (!currentUser) return null
  const profile = currentUser.profile as RecruiterProfile

  const personalPlan = ((currentUser?.profile as any)?.plan as string) || "Free"

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscription & Billing</h1>
          <p className="text-muted-foreground mt-1">
            {isIndependent 
              ? "Manage your recruiter workspace subscription and AI credits."
              : "Manage your organization's subscription plan and AI credits."}
          </p>
        </div>
        <Button asChild>
          <Link href="/pricing">Upgrade Plan</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Current Plan Card */}
        <Card className="border-border/60 shadow-sm relative overflow-hidden bg-white">
          <div className="absolute top-0 right-0 p-4">
            <div className="bg-emerald-500/10 text-emerald-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              Active
            </div>
          </div>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              Current Plan
            </CardTitle>
            <CardDescription>
              {isIndependent 
                ? "Your workspace is currently on:"
                : "Your organization is currently subscribed to:"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {loading ? (
              <div className="flex justify-center items-center py-6">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              <>
                <div className="flex items-end gap-2">
                  <span className="text-4xl font-extrabold capitalize">
                    {isIndependent ? personalPlan : (company?.subscription_plan || 'basic')}
                  </span>
                </div>
                
                {!isIndependent && (
                  <div className="space-y-3 pt-4 border-t border-border/40 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Users className="w-4 h-4" /> Recruiter Seats
                      </span>
                      <span className="font-medium">1 / {company?.team_size === "1-10" ? 10 : company?.team_size === "11-50" ? 50 : 100}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-500" /> AI Features
                      </span>
                      <span className="font-medium">Unlimited</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <CreditCard className="w-4 h-4" /> Billing Cycle
                      </span>
                      <span className="font-medium">Annual</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* AI Wallet Overview */}
        <Card className="border-border/60 shadow-sm bg-primary/[0.02] border-primary/20 bg-white">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-500" />
              AI Wallet
            </CardTitle>
            <CardDescription>
              {isIndependent 
                ? "Your workspace's AI consumption and credit balance."
                : "Your organization's AI consumption and credit balance."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-end gap-2">
              <span className="text-4xl font-extrabold text-emerald-600">8,450</span>
              <span className="text-muted-foreground mb-1">credits remaining</span>
            </div>
            
            <div className="space-y-3 pt-4 border-t border-border/40">
              <div className="w-full bg-secondary rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '45%' }}></div>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>11,550 used this month</span>
                <span>20,000 total allocation</span>
              </div>
            </div>

            {!isIndependent && (
              <div className="pt-4 flex gap-3">
                <Button asChild variant="default" className="w-full">
                  <Link href="/recruiter/organization?tab=billing">
                    Manage Wallet
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

      </div>

      {/* Recent Invoices - only show for corporate paid workspaces */}
      {!isIndependent && (
        <Card className="border-border/60 shadow-sm mt-6 bg-white">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Recent Invoices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-0">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between py-4 border-b border-border/40 last:border-0">
                  <div>
                    <p className="font-medium text-sm">INV-2026-00{i}</p>
                    <p className="text-xs text-muted-foreground">{i === 1 ? 'Oct' : i === 2 ? 'Sep' : 'Aug'} 12, 2026</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-medium text-sm">$499.00</p>
                      <p className="text-xs text-emerald-600 font-medium bg-emerald-500/10 px-2 rounded-full w-fit ml-auto">Paid</p>
                    </div>
                    <Button variant="ghost" size="icon">
                      <ExternalLink className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
