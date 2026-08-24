"use client"

import { useState, useEffect } from "react"
import { apiClient } from "@/lib/api-client"
import { useOrganization } from "@/hooks/use-organization"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Wallet, Sparkles, Building2, TrendingUp, AlertCircle, PlusCircle } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useToast } from "@/components/ui/use-toast"

interface WalletSettings {
  subscription_plan: string
  ai_wallet_policy: string
  ai_purchase_authorization: string
}

interface OrganizationWallet {
  balance_credits: number
  lifetime_consumed: number
}

interface BranchWallet {
  branch_id: string
  balance_credits: number
  lifetime_consumed: number
}

interface Branch {
  id: string
  name: string
}

export default function AIWalletPage() {
  const { activeOrgId, loading: orgLoading } = useOrganization()
  const { toast } = useToast()
  
  const [settings, setSettings] = useState<WalletSettings | null>(null)
  const [orgWallet, setOrgWallet] = useState<OrganizationWallet | null>(null)
  const [branchWallets, setBranchWallets] = useState<BranchWallet[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      if (!activeOrgId) return
      try {
        const [settingsData, wData, branchesData] = await Promise.all([
          apiClient.get(`/v1/organization-management/${activeOrgId}/wallet-settings`),
          apiClient.get(`/v1/organization-management/${activeOrgId}/wallets`),
          apiClient.get(`/v1/organization-management/${activeOrgId}/branches`)
        ])
        
        if (settingsData) setSettings(settingsData)
        if (wData) {
          setOrgWallet(wData.organization_wallet)
          setBranchWallets(wData.branch_wallets)
        }
        if (branchesData) {
          setBranches(branchesData)
        }
      } catch (err) {
        console.error("Failed to fetch wallet data:", err)
      } finally {
        setLoading(false)
      }
    }
    
    fetchData()
  }, [activeOrgId])

  if (orgLoading || loading) return <div className="p-8">Loading AI Wallet Data...</div>
  if (!settings || !orgWallet) return <div className="p-8">Failed to load wallet data.</div>

  const formatPolicy = (policy: string) => {
    switch (policy) {
      case "SHARED_ORGANIZATION": return "Shared Organization Wallet"
      case "BRANCH_ALLOCATION": return "Branch Wallet Allocation"
      case "SHARED_WITH_BRANCH_TOPUP": return "Shared Wallet with Branch Top-Ups"
      default: return policy
    }
  }

  const getBranchName = (branchId: string) => {
    return branches.find(b => b.id === branchId)?.name || "Unknown Branch"
  }

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">AI Wallet & Usage</h2>
        <div className="flex items-center space-x-2">
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Purchase Organization Credits
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Subscription Plan
            </CardTitle>
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">{settings.subscription_plan}</div>
            <p className="text-xs text-muted-foreground">
              Organization Level
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Org AI Credits Available
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orgWallet.balance_credits.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Credits remaining in pool
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Lifetime Consumed
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orgWallet.lifetime_consumed.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Total organization-wide consumption
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Wallet Policy
            </CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-md font-bold leading-tight">{formatPolicy(settings.ai_wallet_policy)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {settings.ai_purchase_authorization === 'OWNER_ONLY' ? 'Purchases restricted to Owner' : 'Branches can purchase top-ups'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-7 mt-4">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Branch AI Wallets</CardTitle>
            <CardDescription>
              AI credit balances and consumption across all active branches.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {branchWallets.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                <AlertCircle className="mb-4 h-8 w-8" />
                <p>No branch wallets provisioned.</p>
                <p className="text-sm">Branches inherit from the organization wallet by default.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Branch</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="text-right">Consumed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branchWallets.map((wallet) => (
                    <TableRow key={wallet.branch_id}>
                      <TableCell className="font-medium">
                        {getBranchName(wallet.branch_id)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant={wallet.balance_credits > 0 ? "default" : "secondary"}>
                          {wallet.balance_credits.toLocaleString()} CR
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {wallet.lifetime_consumed.toLocaleString()} CR
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
        
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Wallet Allocation Rules</CardTitle>
            <CardDescription>
              How AI credits are distributed based on your policy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium">Shared Pool Usage</span>
                <span className="text-sm text-muted-foreground">Unlimited / Limited</span>
              </div>
              <Progress value={33} className="h-2" />
              <p className="text-xs text-muted-foreground mt-2">
                All branches draw from the {orgWallet.balance_credits} CR pool unless specific limits are set.
              </p>
            </div>
            
            <div className="rounded-lg border p-4 bg-muted/50">
              <h4 className="text-sm font-semibold flex items-center mb-2">
                <Sparkles className="h-4 w-4 mr-2" />
                Enterprise Tip
              </h4>
              <p className="text-sm text-muted-foreground">
                To prevent a single branch from consuming all credits, switch to <strong>Branch Wallet Allocation</strong> in Organization Settings. This allows you to cap consumption per branch.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
