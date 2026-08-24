"use client"

import { useState } from "react"
import { PageHeader } from "@/components/ui/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useToast } from "@/components/ui/use-toast"
import { 
  CreditCard, 
  Plus, 
  Trash2, 
  Download, 
  Building,
  CheckCircle,
  Lock,
  Globe
} from "lucide-react"

interface Invoice {
  id: string
  date: string
  amount: string
  status: "paid" | "failed" | "pending"
  pdfUrl: string
}

export default function BillingPaymentsPage() {
  const { toast } = useToast()
  const [isEditingAddress, setIsEditingAddress] = useState(false)
  const [address, setAddress] = useState({
    companyName: "Hemal Corp",
    street: "123 Innovation Way, Suite 400",
    city: "Mumbai",
    state: "MH",
    zip: "400001",
    country: "India"
  })
  
  const [invoices, setInvoices] = useState<Invoice[]>([
    { id: "INV-2026-003", date: "2026-06-12", amount: "$499.00", status: "paid", pdfUrl: "#" },
    { id: "INV-2026-002", date: "2026-05-12", amount: "$499.00", status: "paid", pdfUrl: "#" },
    { id: "INV-2026-001", date: "2026-04-12", amount: "$499.00", status: "paid", pdfUrl: "#" },
  ])

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault()
    setIsEditingAddress(false)
    toast({
      title: "Billing Address Updated",
      description: "Your organization's billing address has been saved.",
    })
  }

  const handleDownloadInvoice = (id: string) => {
    toast({
      title: "Downloading Invoice",
      description: `Invoice ${id} PDF download started.`,
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Billing & Payments" 
        description="Manage payment options, credit cards, billing addresses, and view your invoice history."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Payment Methods */}
        <div className="md:col-span-2 space-y-6">
          <Card className="border-border/60 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Saved Cards</CardTitle>
                <CardDescription>Primary cards used for subscription renewals and top-ups.</CardDescription>
              </div>
              <Button size="sm" variant="outline">
                <Plus className="w-4 h-4 mr-2" /> Add Card
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border border-primary/20 bg-primary/[0.02] rounded-xl">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-8 bg-slate-900 rounded flex items-center justify-center text-white font-extrabold text-[10px] tracking-widest shrink-0">
                    VISA
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground flex items-center gap-2">
                      Visa ending in 4242
                      <Badge variant="default" className="text-[10px] px-1.5 py-0.5 bg-emerald-500 text-white font-bold">Default</Badge>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">Expires 12/2028</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-muted/20 border-t border-border/40 py-3 text-xs text-muted-foreground flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Payments are processed securely via Stripe. We do not store full card credentials.</span>
            </CardFooter>
          </Card>

          {/* Invoice History */}
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle>Invoice History</CardTitle>
              <CardDescription>Download past invoices for your accounts.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Billing Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Download</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-bold">{inv.id}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(inv.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-sm font-semibold">{inv.amount}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={inv.status === "paid" ? "default" : "destructive"}
                          className={inv.status === "paid" ? "bg-emerald-500/10 text-emerald-600 font-bold border-emerald-500/20" : ""}
                        >
                          {inv.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDownloadInvoice(inv.id)}
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4 text-muted-foreground" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Billing Address / Details */}
        <div className="md:col-span-1">
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="w-5 h-5 text-primary" /> Billing Profile
              </CardTitle>
              <CardDescription>Organization information printed on tax receipts.</CardDescription>
            </CardHeader>
            <CardContent>
              {!isEditingAddress ? (
                <div className="space-y-4">
                  <div className="text-sm space-y-1.5 p-4 bg-muted/20 border rounded-xl">
                    <p className="font-bold text-foreground">{address.companyName}</p>
                    <p className="text-muted-foreground">{address.street}</p>
                    <p className="text-muted-foreground">{address.city}, {address.state} {address.zip}</p>
                    <p className="text-muted-foreground flex items-center gap-1 mt-1">
                      <Globe className="w-3.5 h-3.5" /> {address.country}
                    </p>
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => setIsEditingAddress(true)}>
                    Edit Address Details
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSaveAddress} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input 
                      id="companyName" 
                      value={address.companyName} 
                      onChange={(e) => setAddress({...address, companyName: e.target.value})}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="street">Street Address</Label>
                    <Input 
                      id="street" 
                      value={address.street} 
                      onChange={(e) => setAddress({...address, street: e.target.value})}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="city">City</Label>
                      <Input 
                        id="city" 
                        value={address.city} 
                        onChange={(e) => setAddress({...address, city: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="state">State</Label>
                      <Input 
                        id="state" 
                        value={address.state} 
                        onChange={(e) => setAddress({...address, state: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="zip">ZIP / Postal Code</Label>
                      <Input 
                        id="zip" 
                        value={address.zip} 
                        onChange={(e) => setAddress({...address, zip: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="country">Country</Label>
                      <Input 
                        id="country" 
                        value={address.country} 
                        onChange={(e) => setAddress({...address, country: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button type="submit" className="w-full">Save Changes</Button>
                    <Button variant="outline" className="w-full" onClick={() => setIsEditingAddress(false)}>Cancel</Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}
