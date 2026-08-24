"use client"

import { useState } from "react"
import { PageHeader } from "@/components/ui/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { 
  ShieldAlert, 
  FileText, 
  Upload, 
  CheckCircle,
  FileCheck
} from "lucide-react"

export default function TaxInformationPage() {
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)
  const [taxDetails, setTaxDetails] = useState({
    taxIdType: "GSTIN",
    taxIdNumber: "27AAAAA1111A1Z1",
    legalName: "Hemal Corp Private Limited",
    billingCountry: "India"
  })

  const [uploadedFile, setUploadedFile] = useState<string | null>("w9_form_hemal_corp_2026.pdf")
  const [isUploading, setIsUploading] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setIsEditing(false)
    toast({
      title: "Tax Settings Saved",
      description: "Your tax identification details have been updated.",
    })
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setIsUploading(true)
      setTimeout(() => {
        setUploadedFile(file.name)
        setIsUploading(false)
        toast({
          title: "Document Uploaded",
          description: `Successfully uploaded ${file.name}.`,
        })
      }, 1500)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Tax Information" 
        description="Verify your tax status, add local tax registration IDs, and upload tax residency documents."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Tax Identity Details */}
        <div className="md:col-span-2">
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle>Tax Identification</CardTitle>
              <CardDescription>
                We use these details to calculate taxes on invoices. Ensure the legal entity name matches exactly.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 p-4 bg-muted/20 border rounded-xl">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Legal Entity Name</p>
                      <p className="text-sm font-bold text-foreground">{taxDetails.legalName}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Tax Residency</p>
                      <p className="text-sm font-bold text-foreground">{taxDetails.billingCountry}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Tax ID Type</p>
                      <p className="text-sm font-bold text-foreground">{taxDetails.taxIdType}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase font-semibold">Tax Registration ID</p>
                      <p className="text-sm font-mono font-bold text-emerald-600 flex items-center gap-1.5">
                        {taxDetails.taxIdNumber}
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[9px] px-1 py-0 font-bold uppercase">Active</Badge>
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" className="w-full md:w-auto" onClick={() => setIsEditing(true)}>
                    Update Tax Registry
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSave} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="legalName">Legal Business Name</Label>
                      <Input 
                        id="legalName" 
                        value={taxDetails.legalName} 
                        onChange={(e) => setTaxDetails({...taxDetails, legalName: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="billingCountry">Tax Residency Country</Label>
                      <Input 
                        id="billingCountry" 
                        value={taxDetails.billingCountry} 
                        onChange={(e) => setTaxDetails({...taxDetails, billingCountry: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="taxIdType">Tax Registration Type</Label>
                      <select 
                        id="taxIdType"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        value={taxDetails.taxIdType}
                        onChange={(e) => setTaxDetails({...taxDetails, taxIdType: e.target.value})}
                      >
                        <option value="GSTIN">GST / GSTIN (India)</option>
                        <option value="VAT">VAT (Europe / UK)</option>
                        <option value="EIN">EIN / SSN (US)</option>
                        <option value="PAN">PAN (India Corporate)</option>
                        <option value="Other">Other Registration ID</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="taxIdNumber">Tax Registration ID Number</Label>
                      <Input 
                        id="taxIdNumber" 
                        value={taxDetails.taxIdNumber} 
                        onChange={(e) => setTaxDetails({...taxDetails, taxIdNumber: e.target.value})}
                        placeholder="Enter tax registration number"
                        required
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                    <Button type="submit">Save Tax Profile</Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tax Certificates / W-9 Upload */}
        <div className="md:col-span-1">
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" /> Tax Documents
              </CardTitle>
              <CardDescription>Upload forms for compliance checks.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {uploadedFile ? (
                <div className="p-4 bg-emerald-500/[0.03] border border-emerald-500/10 rounded-xl space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center shrink-0">
                      <FileCheck className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-foreground truncate">{uploadedFile}</p>
                      <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mt-0.5">
                        <CheckCircle className="w-3 h-3" /> Verified Status
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="w-full text-xs text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => setUploadedFile(null)}>
                    Remove Document
                  </Button>
                </div>
              ) : (
                <div className="border border-dashed border-border/60 p-6 rounded-xl text-center space-y-3">
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto" />
                  <div>
                    <p className="text-xs font-bold">Upload Tax Certificate</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">PDF, PNG, or JPG up to 5MB</p>
                  </div>
                  <Label className="block">
                    <span className="bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-1.5 rounded-lg text-xs font-bold inline-block cursor-pointer">
                      {isUploading ? "Uploading..." : "Select File"}
                    </span>
                    <input 
                      type="file" 
                      accept=".pdf,.png,.jpg,.jpeg" 
                      onChange={handleFileUpload} 
                      className="hidden" 
                      disabled={isUploading}
                    />
                  </Label>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}
