"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { useOrganization } from "@/hooks/use-organization"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useToast } from "@/components/ui/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Save } from "lucide-react"

export default function OrganizationSettingsPage() {
  const { getToken } = useUser()
  const token = getToken()
  const { activeOrgId, loading: orgLoading } = useOrganization()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  const [walletPolicy, setWalletPolicy] = useState("SHARED_ORGANIZATION")
  const [purchaseAuth, setPurchaseAuth] = useState("OWNER_ONLY")

  useEffect(() => {
    const fetchSettings = async () => {
      if (!token || !activeOrgId) return
      try {
        const data = await apiClient.get(`/v1/organization-management/${activeOrgId}/wallet-settings`)
        if (data) {
          setWalletPolicy(data.ai_wallet_policy || "SHARED_ORGANIZATION")
          setPurchaseAuth(data.ai_purchase_authorization || "OWNER_ONLY")
        }
      } catch (err) {
        console.error("Failed to load settings:", err)
      } finally {
        setLoading(false)
      }
    }
    
    fetchSettings()
  }, [activeOrgId, token])

  const handleSave = async () => {
    if (!token || !activeOrgId) return
    setSaving(true)
    try {
      await apiClient.put(`/v1/organization-management/${activeOrgId}/wallet-settings`, {
        ai_wallet_policy: walletPolicy,
        ai_purchase_authorization: purchaseAuth
      })
      toast({
        title: "Settings Saved",
        description: "AI Wallet Policy has been updated successfully.",
      })
    } catch (err) {
      console.error("Error saving settings:", err)
      toast({
        variant: "destructive",
        title: "Save Failed",
        description: "Could not update wallet settings.",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading || orgLoading) return <div className="p-8">Loading settings...</div>

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Organization Settings</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>AI Wallet Policy</CardTitle>
            <CardDescription>
              Configure how AI credits are distributed across branches.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <RadioGroup value={walletPolicy} onValueChange={setWalletPolicy}>
              <div className="flex items-center space-x-2 border p-4 rounded-md mb-2">
                <RadioGroupItem value="SHARED_ORGANIZATION" id="shared" />
                <div className="grid gap-1.5">
                  <Label htmlFor="shared" className="font-semibold">Shared Organization Wallet</Label>
                  <p className="text-sm text-muted-foreground">All branches consume directly from the main organization AI pool. Simple for startups.</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 border p-4 rounded-md mb-2">
                <RadioGroupItem value="BRANCH_ALLOCATION" id="allocated" />
                <div className="grid gap-1.5">
                  <Label htmlFor="allocated" className="font-semibold">Branch Wallet Allocation</Label>
                  <p className="text-sm text-muted-foreground">Organization Owner distributes a fixed monthly allowance to each branch.</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 border p-4 rounded-md">
                <RadioGroupItem value="SHARED_WITH_BRANCH_TOPUP" id="topup" />
                <div className="grid gap-1.5">
                  <Label htmlFor="topup" className="font-semibold">Shared Wallet with Branch Top-Ups</Label>
                  <p className="text-sm text-muted-foreground">Branches share the main pool, but can individually purchase extra credits if authorized.</p>
                </div>
              </div>
            </RadioGroup>

            {walletPolicy === "SHARED_WITH_BRANCH_TOPUP" && (
              <div className="pt-4 border-t">
                <Label className="mb-2 block">Purchase Authorization</Label>
                <Select value={purchaseAuth} onValueChange={setPurchaseAuth}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select authorization level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OWNER_ONLY">Owner Only</SelectItem>
                    <SelectItem value="FINANCE_MANAGERS">Finance Managers Only</SelectItem>
                    <SelectItem value="BRANCH_ADMINS">Branch Admins & Above</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-2">
                  Specifies which roles can purchase extra AI credits using the organization's billing method.
                </p>
              </div>
            )}
          </CardContent>
          <CardFooter className="bg-muted/50 py-4 px-6 border-t">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Preferences</>}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
