"use client"

import { useState, useEffect } from "react"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  Wallet, DollarSign, ArrowUpRight, HelpCircle, Receipt, 
  Settings, CreditCard, Loader2, Sparkles, Plus, Printer, CheckCircle
} from "lucide-react"

export default function BillingPage() {
  const [wallet, setWallet] = useState<any>(null)
  const [invoices, setInvoices] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refetchTrigger, setRefetchTrigger] = useState(0)

  // Topup Dialog state
  const [showTopup, setShowTopup] = useState(false)
  const [topupAmount, setTopupAmount] = useState(250)
  const [topupLoading, setTopupLoading] = useState(false)

  // Auto Topup config state
  const [autoEnabled, setAutoEnabled] = useState(false)
  const [autoThreshold, setAutoThreshold] = useState(50)
  const [autoAmount, setAutoAmount] = useState(250)
  const [autoSaving, setAutoSaving] = useState(false)

  // Coupon state
  const [couponCode, setCouponCode] = useState("")
  const [couponLoading, setCouponLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      apiClient.get("/payments/wallet"),
      apiClient.get("/payments/invoices"),
      apiClient.get("/payments/transactions")
    ])
    .then(([wData, invData, txData]) => {
      setWallet(wData)
      setInvoices(invData)
      setTransactions(txData)
      
      if (wData && wData.auto_topup) {
        setAutoEnabled(wData.auto_topup.enabled || false)
        setAutoThreshold(wData.auto_topup.threshold || 50)
        setAutoAmount(wData.auto_topup.amount || 250)
      }
    })
    .catch(err => console.error("Error loading billing workspace:", err))
    .finally(() => setLoading(false))
  }, [refetchTrigger])

  const handleTopup = async () => {
    if (topupAmount <= 0) return
    setTopupLoading(true)
    try {
      await apiClient.post("/payments/topup", { amount: topupAmount })
      setShowTopup(false)
      setRefetchTrigger(prev => prev + 1)
      alert(`Successfully topped up $${topupAmount} to Advertiser Wallet!`)
    } catch (err) {
      console.error(err)
      alert("Topup payment gateway declined. Try sandbox pre-authorizations.")
    } finally {
      setTopupLoading(false)
    }
  }

  const handleSaveAutoTopup = async () => {
    setAutoSaving(true)
    try {
      await apiClient.post("/payments/wallet/auto-topup", {
        enabled: autoEnabled,
        threshold: autoThreshold,
        amount: autoAmount
      })
      alert("Auto top-up configuration updated successfully.")
      setRefetchTrigger(prev => prev + 1)
    } catch (err) {
      console.error(err)
      alert("Error saving auto-topup config.")
    } finally {
      setAutoSaving(false)
    }
  }

  const handleApplyCoupon = async () => {
    if (!couponCode) return
    setCouponLoading(true)
    try {
      const data = await apiClient.post("/payments/coupon/apply", { code: couponCode })
      alert(data.message || "Promo code applied successfully!")
      setCouponCode("")
      setRefetchTrigger(prev => prev + 1)
    } catch (err: any) {
      alert(err.message || "Invalid or expired coupon code.")
    } finally {
      setCouponLoading(false)
    }
  }

  // Official invoice printing handler
  const handlePrintReceipt = (inv: any) => {
    const printWindow = window.open("", "_blank")
    if (!printWindow) return
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - ${inv.id}</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 40px; color: #333; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #eee; padding-bottom: 20px; }
            .details { margin: 30px 0; line-height: 1.6; }
            .table { w-full; border-collapse: collapse; margin: 30px 0; }
            .table th, .table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            .table th { background: #f5f5f5; }
            .total-box { text-align: right; margin-top: 30px; font-weight: bold; font-size: 1.1em; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h2>TALXBIRD INC.</h2>
              <p>Corporate Advertising Invoice Receipt</p>
            </div>
            <div>
              <h3>Invoice Reference: ${inv.id}</h3>
              <p>Date Issued: ${inv.date}</p>
            </div>
          </div>
          <div class="details">
            <p><strong>Billed To:</strong> Advertiser Platform Account</p>
            <p><strong>Payment Status:</strong> Paid / Succeeded</p>
            <p><strong>Billed Item:</strong> ${inv.plan}</p>
          </div>
          <table class="table" style="width: 100%;">
            <thead>
              <tr>
                <th>Description</th>
                <th>Subtotal (Excl. Tax)</th>
                <th>Taxation (GST/VAT 18%)</th>
                <th>Total Paid (Incl. Tax)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${inv.plan}</td>
                <td>$${inv.subtotal}</td>
                <td>$${inv.taxation}</td>
                <td><strong>$${inv.amount}</strong></td>
              </tr>
            </tbody>
          </table>
          <div class="total-box">
            <p>Total Paid: $${inv.amount} USD</p>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-in fade-in duration-500 pb-16">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-white flex items-center gap-2">
            Wallet & Invoicing <Wallet className="w-8 h-8 text-[#f973c6]" />
          </h2>
          <p className="text-slate-400 mt-1">
            Control credit balances, verify transaction logs, and manage corporate tax receipts.
          </p>
        </div>
        <Button 
          onClick={() => setShowTopup(true)}
          className="bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black shadow-[0_0_20px_rgba(249,115,198,0.3)] hover:scale-[1.02] transition-all"
        >
          <Plus className="w-4.5 h-4.5 mr-2 stroke-[3]" /> Top up Wallet
        </Button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-24 gap-4 bg-[#0d0a21]/40 border border-white/5 rounded-2xl">
          <Loader2 className="h-10 w-10 animate-spin text-[#f973c6]" />
          <p className="text-slate-400 text-xs font-bold">Synchronizing billing records...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Side: Balance & Config (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Top Card Stats */}
            <div className="grid gap-4 grid-cols-2">
              <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-12 h-12 bg-[#f973c6]/5 rounded-full blur-md" />
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Available Balance</div>
                <div className="text-3xl font-extrabold text-[#f973c6]">${wallet?.balance?.toLocaleString(undefined, {minimumFractionDigits: 2}) || "0.00"}</div>
                <p className="text-[9px] text-slate-500 mt-3 leading-normal">Credits consumed dynamically on active campaign impression clicks.</p>
              </Card>

              <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-5">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Pre-Authorized Card</div>
                <div className="flex items-center gap-3 mt-1.5">
                  <div className="w-10 h-7 bg-white/5 border border-white/10 rounded flex items-center justify-center font-bold text-[10px] text-white">
                    {wallet?.billing_card?.brand || "Visa"}
                  </div>
                  <div>
                    <span className="font-bold text-xs text-white">•••• •••• •••• {wallet?.billing_card?.last4 || "4242"}</span>
                    <span className="block text-[9px] text-slate-500 mt-0.5">Exp 12/28</span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Invoices History Table */}
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 overflow-hidden shadow-md">
              <CardHeader className="p-6 border-b border-white/10">
                <CardTitle className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Receipt className="w-4.5 h-4.5 text-[#f973c6]" /> Corporate Invoices (GST/VAT Included)
                </CardTitle>
                <CardDescription className="text-[10px] text-slate-400">Download official receipts with 18% GST calculation.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-white/2">
                        <th className="p-4 pl-6">Invoice ID</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Item Plan</th>
                        <th className="p-4">Subtotal (Excl. Tax)</th>
                        <th className="p-4">Tax (GST 18%)</th>
                        <th className="p-4">Total Amount</th>
                        <th className="p-4 pr-6 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-xs text-slate-300 font-semibold">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-white/2 transition-colors">
                          <td className="p-4 pl-6 font-mono text-[10px] text-[#f973c6]">{inv.id}</td>
                          <td className="p-4">{inv.date}</td>
                          <td className="p-4">{inv.plan}</td>
                          <td className="p-4 text-slate-400">${inv.subtotal}</td>
                          <td className="p-4 text-slate-400">${inv.taxation}</td>
                          <td className="p-4 text-white font-extrabold">${inv.amount}</td>
                          <td className="p-4 pr-6 text-right">
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              onClick={() => handlePrintReceipt(inv)}
                              className="h-7 w-7 text-slate-400 hover:text-white rounded-full hover:bg-white/5"
                              title="Print Receipt"
                            >
                              <Printer className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Transaction Ledger logs */}
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-6 space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Credit Ledger Logs</div>
              <div className="space-y-3.5">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex justify-between items-center p-3 bg-white/2 border border-white/5 rounded-xl text-xs">
                    <div>
                      <span className="font-extrabold text-white text-[11px] block">{tx.notes}</span>
                      <span className="text-[9px] text-slate-500 block mt-0.5">{tx.date} • {tx.id}</span>
                    </div>
                    <div className="text-right">
                      <span className={`font-black text-sm block ${tx.type === "PURCHASE" || tx.type === "REFUND" ? "text-emerald-400" : "text-rose-400"}`}>
                        {tx.type === "PURCHASE" || tx.type === "REFUND" ? "+" : "-"}${tx.credits}
                      </span>
                      <span className="text-[9px] text-slate-500 block mt-0.5">Bal: ${tx.balance_after}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

          </div>

          {/* Right Column: Topup settings & Coupons (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Auto Topup Card */}
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-6 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Settings className="w-4.5 h-4.5 text-slate-400" /> Auto Top-up Guard
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Automate top-up to prevent campaign pauses.</p>
              </div>

              <div className="space-y-4 text-xs font-semibold text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer border border-white/5 p-3 rounded-lg hover:bg-white/2">
                  <input 
                    type="checkbox" 
                    checked={autoEnabled} 
                    onChange={e => setAutoEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#f973c6]" 
                  />
                  <span>Enable Auto Top-up</span>
                </label>

                <div className="space-y-2">
                  <Label className="text-slate-400">Trigger Threshold ($)</Label>
                  <Input 
                    type="number" 
                    value={autoThreshold} 
                    onChange={e => setAutoThreshold(parseFloat(e.target.value))} 
                    className="bg-white/5 border-white/10 text-white rounded-xl h-8"
                  />
                  <span className="text-[9px] text-slate-500">Auto recharge trigger point.</span>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-400">Recharge Amount ($)</Label>
                  <Input 
                    type="number" 
                    value={autoAmount} 
                    onChange={e => setAutoAmount(parseFloat(e.target.value))} 
                    className="bg-white/5 border-white/10 text-white rounded-xl h-8"
                  />
                </div>

                <Button 
                  onClick={handleSaveAutoTopup}
                  disabled={autoSaving}
                  className="w-full h-8 text-xs font-black bg-white/5 hover:bg-white/10 border border-white/10 text-white"
                >
                  {autoSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save Configuration"}
                </Button>
              </div>
            </Card>

            {/* Coupons Card */}
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-6 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Sparkles className="w-4.5 h-4.5 text-[#f973c6]" /> Apply Promo Coupon
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Claim promotional credits to test campaigns.</p>
              </div>

              <div className="flex gap-2">
                <Input 
                  value={couponCode} 
                  onChange={e => setCouponCode(e.target.value)} 
                  placeholder="e.g. WELCOME50" 
                  className="bg-white/5 border-white/10 text-white rounded-xl h-9 placeholder-slate-600 font-bold uppercase text-center"
                />
                <Button 
                  onClick={handleApplyCoupon}
                  disabled={couponLoading || !couponCode}
                  className="bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black text-xs h-9 px-4 rounded-xl shrink-0"
                >
                  {couponLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Claim"}
                </Button>
              </div>
              <p className="text-[9px] text-slate-500 leading-normal">Test coupons: <strong>WELCOME50</strong> ($50) or <strong>TRIAL200</strong> ($200).</p>
            </Card>

          </div>

        </div>
      )}

      {/* Manual Top-up Dialog */}
      {showTopup && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm bg-[#0d0a21] border border-white/10 shadow-lg relative overflow-hidden animate-in zoom-in-95 duration-200">
            <CardHeader className="border-b border-white/10 pb-4">
              <CardTitle className="text-base font-extrabold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#f973c6]" /> Secure Topup Gateway
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Enter Credits Amount ($)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <Input 
                    type="number" 
                    value={topupAmount} 
                    onChange={e => setTopupAmount(parseFloat(e.target.value))} 
                    className="pl-9 bg-white/5 border-white/10 text-white font-black text-lg rounded-xl h-10"
                  />
                </div>
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">Billed securely using pre-authorized sandbox card. 18% GST invoice receipt generated immediately.</p>
            </CardContent>
            <CardFooter className="bg-white/2 border-t border-white/10 p-4 flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setShowTopup(false)} className="text-slate-400 hover:text-white">Cancel</Button>
              <Button 
                onClick={handleTopup} 
                disabled={topupLoading}
                className="bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black"
              >
                {topupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Complete topup"}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}

    </div>
  )
}
