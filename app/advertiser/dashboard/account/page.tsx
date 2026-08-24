"use client"

import { useState, useEffect, useRef } from "react"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  ShieldCheck, ShieldAlert, Bot, Sparkles, UploadCloud, Loader2, 
  CheckCircle2, AlertTriangle, FileText, Globe, Mail, Landmark
} from "lucide-react"

export default function AccountPage() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [refetchTrigger, setRefetchTrigger] = useState(0)

  // Forms state
  const [website, setWebsite] = useState("")
  const [businessEmail, setBusinessEmail] = useState("")
  const [taxId, setTaxId] = useState("")
  const [uploadedDocs, setUploadedDocs] = useState<string[]>([])
  
  // File upload state
  const [uploadingFile, setUploadingFile] = useState(false)
  const [uploadError, setUploadError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setLoading(true)
    apiClient.get("/auth/me")
      .then((user: any) => {
        if (user && user.profile) {
          setProfile(user.profile)
          setWebsite(user.profile.website || "")
          setBusinessEmail(user.profile.businessEmail || user.email || "")
          setTaxId(user.profile.tax_id || "")
          setUploadedDocs(user.profile.verification_documents || [])
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }, [refetchTrigger])

  const handleFileUpload = async (file: File) => {
    setUploadingFile(true)
    setUploadError("")
    try {
      const uploadData = await apiClient.post("/storage/upload-url", {
        file_name: file.name,
        file_type: file.type
      })

      const res = await fetch(uploadData.upload_url, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type }
      })

      if (!res.ok) throw new Error("Upload body error")

      const nextDocs = [...uploadedDocs, uploadData.file_url]
      setUploadedDocs(nextDocs)
      
      // Update profile immediately on document addition
      await apiClient.put("/users/profile", {
        verification_documents: nextDocs
      })
    } catch (err) {
      setUploadError("Document upload failed. Ensure file is PDF/JPG under 5MB.")
    } finally {
      setUploadingFile(false)
    }
  }

  const triggerFileSelect = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileUpload(file)
  }

  const handleSubmitVerification = async () => {
    setSubmitting(true)
    try {
      // 1. Save profile details
      await apiClient.put("/users/profile", {
        website: website,
        tax_id: taxId,
        verification_status: "PENDING",
        verification_tier: "UNVERIFIED" // Kept unverified until admin process
      })
      
      // 2. Log verification request in DB
      await apiClient.post("/admin/verifications", {
        verification_type: "BUSINESS",
        document_url: uploadedDocs[0] || "",
        notes: `GST Registration number: ${taxId}. Submitted website domain verification.`
      })

      setRefetchTrigger(prev => prev + 1)
      alert("Verification request submitted successfully for Administrator audit.")
    } catch (err) {
      console.error(err)
      alert("Error submitting request.")
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "VERIFIED": return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
      case "PENDING": return "bg-amber-500/10 text-amber-400 border-amber-500/20"
      case "REJECTED": return "bg-rose-500/10 text-rose-400 border-rose-500/20"
      default: return "bg-slate-500/10 text-slate-400 border-white/5"
    }
  }

  const getTierName = (tier: string) => {
    switch (tier) {
      case "BUSINESS_VERIFIED": return "Business Verified (Tier 2)"
      case "PREMIUM_ADVERTISER": return "Premium Partner (Tier 3)"
      case "ENTERPRISE_VERIFIED": return "Enterprise (Tier 4)"
      default: return "Unverified Sandbox (Tier 1)"
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-in fade-in duration-500 pb-16">
      
      {/* Header */}
      <div>
        <h2 className="text-3xl font-black text-white flex items-center gap-2">
          Account Management <ShieldCheck className="w-8 h-8 text-[#f973c6]" />
        </h2>
        <p className="text-slate-400 mt-1">
          Complete company credentials to unlock extended budget limits and target premium talent.
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-24 gap-4 bg-[#0d0a21]/40 border border-white/5 rounded-2xl">
          <Loader2 className="h-10 w-10 animate-spin text-[#f973c6]" />
          <p className="text-slate-400 text-xs font-bold">Synchronizing verification state...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Tiers and Documents Form (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Tiers Card */}
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-6 space-y-4">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-400">Moderation Tiers</h3>
              
              <div className="grid gap-4 md:grid-cols-2">
                <div className={`p-4 rounded-xl border ${profile?.verification_tier === "UNVERIFIED" ? "bg-[#f973c6]/5 border-[#f973c6]" : "bg-white/2 border-white/5 opacity-60"}`}>
                  <h4 className="font-extrabold text-white text-xs uppercase">Tier 1: Unverified Sandbox</h4>
                  <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">Default limits. Daily budget caps restricted to $100. Campaign delivery flagged under verification filters.</p>
                </div>
                <div className={`p-4 rounded-xl border ${profile?.verification_tier === "BUSINESS_VERIFIED" ? "bg-[#f973c6]/5 border-[#f973c6]" : "bg-white/2 border-white/5 opacity-60"}`}>
                  <h4 className="font-extrabold text-white text-xs uppercase">Tier 2: Business Verified</h4>
                  <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">Tax ID (GST/PAN) and company domain verified. Daily limits increased to $2,500. Standard placement search index.</p>
                </div>
                <div className={`p-4 rounded-xl border ${profile?.verification_tier === "PREMIUM_ADVERTISER" ? "bg-[#f973c6]/5 border-[#f973c6]" : "bg-white/2 border-white/5 opacity-60"}`}>
                  <h4 className="font-extrabold text-white text-xs uppercase">Tier 3: Premium Partner</h4>
                  <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">Card pre-authorizations completed. Campaign bidding priority boost. Unlimited campaign reach caps.</p>
                </div>
                <div className={`p-4 rounded-xl border ${profile?.verification_tier === "ENTERPRISE_VERIFIED" ? "bg-[#f973c6]/5 border-[#f973c6]" : "bg-white/2 border-white/5 opacity-60"}`}>
                  <h4 className="font-extrabold text-white text-xs uppercase">Tier 4: Enterprise Verified</h4>
                  <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">Corporate verification audit done. Post-paid invoicing enabled. Priority placement and account manager.</p>
                </div>
              </div>
            </Card>

            {/* Document Uploader Form */}
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-6 space-y-6">
              <div>
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <Landmark className="w-4.5 h-4.5 text-[#f973c6]" /> Business Identity Documents
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Please provide valid corporate incorporation details.</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-slate-300">GST / Tax registration Number</Label>
                  <Input 
                    value={taxId} 
                    onChange={e => setTaxId(e.target.value)} 
                    placeholder="e.g. 27AAACQ1234A1Z1" 
                    className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">Company Website</Label>
                  <Input 
                    value={website} 
                    onChange={e => setWebsite(e.target.value)} 
                    placeholder="https://company.com" 
                    className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                  />
                </div>
              </div>

              {/* Drag drop files */}
              <div className="space-y-3">
                <Label className="text-slate-300">Incorporation / Tax Certificates Documents</Label>
                <div 
                  onClick={triggerFileSelect}
                  className="border border-dashed border-white/10 hover:border-[#f973c6]/40 bg-white/2 rounded-2xl p-6 text-center cursor-pointer flex flex-col items-center justify-center transition-colors relative"
                >
                  <UploadCloud className="w-8 h-8 text-slate-500 mb-2" />
                  <p className="text-xs font-bold text-slate-300">Upload incorporation files, PDF, or JPG images</p>
                  <p className="text-[9px] text-slate-500 mt-1">Upload at least one file proving company incorporation details (Max 5MB)</p>
                  
                  {uploadingFile && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-2xl">
                      <Loader2 className="w-5 h-5 animate-spin text-[#f973c6]" />
                    </div>
                  )}
                </div>
                {uploadError && <p className="text-xs text-rose-400 font-semibold">{uploadError}</p>}
                <input 
                  ref={fileInputRef} 
                  type="file" 
                  accept=".pdf,image/*" 
                  onChange={handleFileChange} 
                  className="hidden" 
                />

                {uploadedDocs.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Uploaded documents ({uploadedDocs.length})</div>
                    {uploadedDocs.map((url, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-white/2 border border-white/5 rounded-xl text-xs font-bold text-slate-300">
                        <span className="flex items-center gap-2"><FileText className="w-4 h-4 text-slate-400" /> Certificate_Document_{i + 1}.pdf</span>
                        <a href={url} target="_blank" className="text-[#f973c6] hover:underline">View doc</a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {profile?.verification_status !== "PENDING" && profile?.verification_status !== "VERIFIED" && (
                <Button 
                  onClick={handleSubmitVerification}
                  disabled={submitting || !taxId || uploadedDocs.length === 0}
                  className="w-full bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black text-sm"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit for Verification"}
                </Button>
              )}

            </Card>

          </div>

          {/* Right Column: Status and Audits Feed (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Status Card */}
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-5 space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Status Summary</div>
              
              <div className="space-y-3 font-semibold text-xs text-slate-300">
                <div className="flex justify-between items-center">
                  <span>Current Tier</span>
                  <Badge variant="outline" className="bg-[#f973c6]/10 text-[#f973c6] border-[#f973c6]/20 font-bold uppercase">
                    {getTierName(profile?.verification_tier)}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span>Verification Status</span>
                  <Badge variant="outline" className={`font-bold uppercase ${getStatusBadge(profile?.verification_status)}`}>
                    {profile?.verification_status || "UNVERIFIED"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span>Trust Score</span>
                  <span className="text-emerald-400 font-extrabold text-sm">{profile?.trust_score || 50.0} / 100</span>
                </div>
              </div>

              {profile?.verification_status === "PENDING" && (
                <div className="bg-amber-500/5 border border-amber-500/10 p-3 rounded-lg text-[10px] text-amber-400 leading-normal flex gap-2">
                  <AlertTriangle className="w-4.5 h-4.5 shrink-0" />
                  <span>Company documents uploaded. Verification is pending manual administrator review. Allow 24 hours.</span>
                </div>
              )}
            </Card>

            {/* Email and Domain Val Card */}
            <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-5 space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Credential Audits</div>
              
              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-300">
                    <Globe className="w-4 h-4 text-slate-400" /> Website HTTPS Check
                  </div>
                  {website.startsWith("https") ? (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[9px] font-bold">Pass</Badge>
                  ) : (
                    <Badge variant="outline" className="bg-rose-500/10 text-rose-400 border-rose-500/20 text-[9px] font-bold">Incomplete</Badge>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-300">
                    <Mail className="w-4 h-4 text-slate-400" /> Company Domain Match
                  </div>
                  {businessEmail.split("@")[1] && website.includes(businessEmail.split("@")[1]) ? (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[9px] font-bold">Matched</Badge>
                  ) : (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[9px] font-bold">Mismatch</Badge>
                  )}
                </div>
              </div>
            </Card>

          </div>

        </div>
      )}

    </div>
  )
}
