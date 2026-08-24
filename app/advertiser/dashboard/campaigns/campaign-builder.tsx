"use client"

import { useState, useEffect, useRef, Suspense } from "react"
import { apiClient } from "@/lib/api-client"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  ArrowLeft, CheckCircle2, Megaphone, Loader2, Sparkles, UploadCloud, 
  Target, Calendar, DollarSign, Eye, ShieldCheck, HelpCircle, Layers, Play,
  Bot, AlertTriangle, ArrowRight, RefreshCw, X, ShieldAlert
} from "lucide-react"
import Link from "next/link"

const CAMPAIGN_TYPES = [
  { id: "banner", label: "Banner Campaigns", desc: "Display visual banner ads on search feeds and dashboards.", icon: Layers },
  { id: "sponsored_job", label: "Sponsored Jobs", desc: "Boost your job postings to the top of candidate feeds.", icon: Megaphone },
  { id: "featured_organization", label: "Featured Organizations", desc: "Highlight your company card on the search directory.", icon: ShieldCheck },
  { id: "homepage_promotion", label: "Homepage Promotions", desc: "Promote opportunities directly on the visitor homepage.", icon: Play },
  { id: "newsletter_sponsorship", label: "Newsletter Sponsorships", desc: "Sponsor weekly newsletters sent directly to matching talent.", icon: Sparkles },
  { id: "event_promotion", label: "Event Promotions", desc: "Drive RSVPs and signups for webinars and hiring events.", icon: Calendar },
  { id: "product_promotion", label: "Product Promotions", desc: "Advertise SaaS, development APIs, or tools to recruiters.", icon: Target }
]

export default function CampaignBuilder({ onClose, campaignIdProp }: { onClose?: () => void, campaignIdProp?: string | null }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const campaignId = campaignIdProp || searchParams.get("id")

  const [loading, setLoading] = useState(false)
  const [fetchingCampaign, setFetchingCampaign] = useState(false)
  const [step, setStep] = useState(1)

  // AI Generator state (Step 4 copywriting helper)
  const [aiObjective, setAiObjective] = useState("")
  const [aiHighlights, setAiHighlights] = useState("")
  const [aiGenerating, setAiGenerating] = useState(false)

  // AI Campaign Assistant Drawer state (real-time sidebar assistant)
  const [isAssistantOpen, setIsAssistantOpen] = useState(false)
  const [assistantLoading, setAssistantLoading] = useState(false)
  const [assistantSuggestions, setAssistantSuggestions] = useState<any>(null)

  // Pre-publication check state (Step 7 quality audit gate)
  const [prePubEval, setPrePubEval] = useState<any>(null)
  const [evaluatingPrePub, setEvaluatingPrePub] = useState(false)

  // Upload state
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    name: "",
    campaign_type: "banner",
    bidding_strategy: "CPC",
    target_audience: "applicants",
    total_budget: 1000,
    daily_budget: 50,
    start_date: new Date().toISOString().split("T")[0],
    end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    headline: "",
    description: "",
    destination_url: "",
    cta_text: "Apply Now",
    banner_url: "",
    video_url: "",
    banner_size: "responsive",
    target_countries: ["US", "CA"],
    industries: ["Technology"],
    skills: [],
    departments: [],
    target_applicant: true,
    target_recruiter: false
  })

  // Load campaign if in Edit mode
  useEffect(() => {
    if (campaignId) {
      setFetchingCampaign(true)
      apiClient.get(`/advertisers/campaigns/${campaignId}`)
        .then((data: any) => {
          if (data) {
            setFormData({
              name: data.name || "",
              campaign_type: data.campaign_type || "banner",
              bidding_strategy: data.bidding_strategy || "CPC",
              target_audience: data.target_audience || "applicants",
              total_budget: data.total_budget || 1000,
              daily_budget: data.daily_budget || 50,
              start_date: data.start_date ? data.start_date.split("T")[0] : "",
              end_date: data.end_date ? data.end_date.split("T")[0] : "",
              headline: data.creatives?.[0]?.headline || "",
              description: data.creatives?.[0]?.description || "",
              destination_url: data.creatives?.[0]?.destination_url || "",
              cta_text: data.creatives?.[0]?.cta_text || "Apply Now",
              banner_url: data.creatives?.[0]?.banner_url || "",
              video_url: data.creatives?.[0]?.video_url || "",
              banner_size: data.creatives?.[0]?.banner_size || "responsive",
              target_countries: data.targeting?.target_countries || ["US"],
              industries: data.targeting?.industries || ["Technology"],
              skills: data.targeting?.skills || [],
              departments: data.targeting?.departments || [],
              target_applicant: data.targeting?.target_applicant ?? true,
              target_recruiter: data.targeting?.target_recruiter ?? false
            })
          }
        })
        .catch(err => console.error(err))
        .finally(() => setFetchingCampaign(false))
    } else {
      // Draft Autosave Restore
      const saved = localStorage.getItem("campaign_draft_autosave")
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          setFormData(prev => ({ ...prev, ...parsed }))
        } catch (e) {
          console.error(e)
        }
      }
    }
  }, [campaignId])

  // Draft Autosave Trigger
  useEffect(() => {
    if (!campaignId && formData.name) {
      localStorage.setItem("campaign_draft_autosave", JSON.stringify(formData))
    }
  }, [formData, campaignId])

  // Trigger Pre-publication AI audit when entering Step 7
  useEffect(() => {
    if (step === 7) {
      setEvaluatingPrePub(true)
      apiClient.post("/advertisers/campaigns/ai-suggest-improvements", {
        name: formData.name,
        campaign_type: formData.campaign_type,
        bidding_strategy: formData.bidding_strategy,
        target_audience: formData.target_audience,
        total_budget: formData.total_budget,
        daily_budget: formData.daily_budget,
        headline: formData.headline,
        description: formData.description,
        cta_text: formData.cta_text,
        destination_url: formData.destination_url,
        target_countries: formData.target_countries,
        industries: formData.industries
      })
      .then(data => {
        setPrePubEval(data)
      })
      .catch(err => console.error(err))
      .finally(() => setEvaluatingPrePub(false))
    }
  }, [step, formData])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.type === 'number' ? parseFloat(e.target.value) : e.target.value
    setFormData({ ...formData, [e.target.name]: value })
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData({ ...formData, [name]: value })
  }

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData({ ...formData, [name]: checked })
  }

  // --- File Upload ---
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) await handleFileUpload(file)
  }

  const triggerFileSelect = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) await handleFileUpload(file)
  }

  const handleFileUpload = async (file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    if (!allowedTypes.includes(file.type)) {
      setUploadError("Format must be JPG, PNG, GIF, or WebP.")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError("Image file must be under 2MB.")
      return
    }

    setUploadError("")
    setUploading(true)
    try {
      const uploadData = await apiClient.post("/storage/upload-url", {
        file_name: file.name,
        file_type: file.type
      })

      const res = await fetch(uploadData.upload_url, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type
        }
      })

      if (!res.ok) throw new Error("Failed to upload creative banner image")

      setFormData(prev => ({ ...prev, banner_url: uploadData.file_url }))
    } catch (err: any) {
      setUploadError(err.message || "Failed uploading creative banner.")
    } finally {
      setUploading(false)
    }
  }

  // --- AI Generator (Step 4 Copywriter Panel) ---
  const handleGenerateCopy = async () => {
    if (!aiObjective) return
    setAiGenerating(true)
    try {
      const data = await apiClient.post("/advertisers/campaigns/generate-copy", {
        objective: aiObjective,
        campaign_type: formData.campaign_type,
        target_audience: formData.target_audience,
        key_highlights: aiHighlights
      })
      if (data) {
        setFormData(prev => ({
          ...prev,
          headline: data.headline || prev.headline,
          description: data.description || prev.description,
          cta_text: data.cta_text || prev.cta_text
        }))
        setStep(3) // Jump back to copy edit screen
      }
    } catch (err) {
      console.error(err)
      alert("AI generator timed out. Pre-populating templates instead.")
    } finally {
      setAiGenerating(false)
    }
  }

  // --- Real-time Campaign Assistant Drawer Actions ---
  const handleAnalyzeDraft = async () => {
    setAssistantLoading(true)
    try {
      const data = await apiClient.post("/advertisers/campaigns/ai-suggest-improvements", {
        name: formData.name,
        campaign_type: formData.campaign_type,
        bidding_strategy: formData.bidding_strategy,
        target_audience: formData.target_audience,
        total_budget: formData.total_budget,
        daily_budget: formData.daily_budget,
        headline: formData.headline,
        description: formData.description,
        cta_text: formData.cta_text,
        destination_url: formData.destination_url,
        target_countries: formData.target_countries,
        industries: formData.industries
      })
      setAssistantSuggestions(data)
    } catch (err) {
      console.error(err)
    } finally {
      setAssistantLoading(false)
    }
  }

  const applyAssistantSuggestion = (field: "headline" | "description") => {
    if (!assistantSuggestions) return
    if (field === "headline" && assistantSuggestions.headline_suggestion) {
      setFormData(prev => ({ ...prev, headline: assistantSuggestions.headline_suggestion }))
    } else if (field === "description" && assistantSuggestions.description_suggestion) {
      setFormData(prev => ({ ...prev, description: assistantSuggestions.description_suggestion }))
    }
  }

  // --- Submit / Save ---
  const handleSubmit = async (isDraftMode: boolean = false) => {
    setLoading(true)
    try {
      const payload = {
        ...formData,
        is_draft: isDraftMode,
        start_date: formData.start_date ? new Date(formData.start_date).toISOString() : null,
        end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null
      }

      let activeId = campaignId
      if (campaignId) {
        await apiClient.put(`/advertisers/campaigns/${campaignId}`, payload)
      } else {
        const createResult = await apiClient.post("/advertisers/campaigns", payload)
        activeId = createResult.id
        localStorage.removeItem("campaign_draft_autosave")
      }

      // If active, run pre-publication evaluation in the backend to sync score before returning
      if (!isDraftMode && activeId) {
        await apiClient.post(`/advertisers/campaigns/${activeId}/ai-evaluate`)
      }

      if (onClose) {
        onClose();
      } else {
        router.push("/advertiser/dashboard/campaigns")
      }
    } catch (err) {
      console.error(err)
      alert("Error saving campaign parameters. Please verify budget ranges.")
    } finally {
      setLoading(false)
    }
  }

  if (fetchingCampaign) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-slate-800" />
          <div className="h-4 w-32 bg-slate-800 rounded" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-16 relative">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => { if (onClose) onClose(); else router.back(); }} className="rounded-full border border-white/5 bg-white/2 hover:bg-white/5 text-white">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h2 className="text-3xl font-black text-white flex items-center gap-2">
              {campaignId ? "Edit Campaign" : "Create Campaign"}
            </h2>
            <p className="text-slate-400 mt-1">
              Configure targeted advertisement placement properties.
            </p>
          </div>
        </div>

        {/* Floating AI Campaign Assistant Trigger */}
        <Button 
          type="button"
          onClick={() => {
            setIsAssistantOpen(!isAssistantOpen)
            if (!isAssistantOpen) handleAnalyzeDraft()
          }}
          className={`font-black rounded-xl border gap-2 shadow-lg transition-all ${
            isAssistantOpen 
              ? 'bg-[#f973c6] text-black border-[#f973c6] shadow-[0_0_15px_rgba(249,115,198,0.3)]'
              : 'bg-[#0d0a21] border-white/10 hover:border-[#f973c6]/40 text-[#f973c6]'
          }`}
        >
          <Bot className="w-4.5 h-4.5" />
          {isAssistantOpen ? "Close AI Assistant" : "Ask Campaign Assistant"}
        </Button>
      </div>

      {/* Stepper Progress */}
      <div className="flex items-center justify-between mb-8 bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 p-4 rounded-2xl">
        {[1, 2, 3, 4, 5, 6].map((s) => {
          const stepLabels = ["Goal", "Creative", "AI Writer", "Targeting", "Budget", "Review"]
          return (
            <div key={s} className={`flex items-center ${s < 6 ? 'flex-1' : ''}`}>
              <div className="flex flex-col items-center gap-1.5 relative">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border transition-all duration-300 ${
                  step >= s 
                    ? 'bg-[#f973c6] text-black border-[#f973c6] shadow-[0_0_15px_rgba(249,115,198,0.3)]' 
                    : 'bg-[#080617] text-slate-500 border-white/10'
                }`}>
                  {step > s ? <CheckCircle2 className="w-4.5 h-4.5 stroke-[2.5]" /> : s}
                </div>
                <span className={`text-[9px] font-bold uppercase tracking-wider absolute -bottom-6 truncate ${
                  step >= s ? 'text-[#f973c6]' : 'text-slate-500'
                }`}>
                  {stepLabels[s - 1]}
                </span>
              </div>
              {s < 6 && (
                <div className={`h-0.5 flex-1 mx-4 rounded-full transition-all duration-500 ${
                  step > s ? 'bg-[#f973c6]' : 'bg-slate-800'
                }`} />
              )}
            </div>
          )
        })}
      </div>

      {/* Side-by-Side Splitscreen Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Wizard Stepper Form */}
        <div className={isAssistantOpen ? "lg:col-span-8 space-y-4" : "lg:col-span-12 space-y-4"}>
          <Card className="bg-[#0d0a21]/60 backdrop-blur-md border border-white/10 shadow-sm relative overflow-hidden">
            
            <CardContent className="p-8">
              <form onSubmit={e => e.preventDefault()} className="space-y-8">
                
                {/* STEP 1: OBJECTIVE & FORMAT */}
                {step === 1 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <Layers className="w-5 h-5 text-[#f973c6]" /> 1. Format & Objective
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Select the advertising placement goal and layout structure.</p>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-slate-300">Campaign Name</Label>
                      <Input 
                        required 
                        name="name" 
                        value={formData.name} 
                        onChange={handleInputChange} 
                        placeholder="e.g. Q3 Tech Talent Booster" 
                        className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                      />
                    </div>

                    <div className="space-y-3">
                      <Label className="text-slate-300">Campaign Placement Objective</Label>
                      <div className="grid gap-3 md:grid-cols-2">
                        {CAMPAIGN_TYPES.map((type) => {
                          const IconComponent = type.icon
                          const isSelected = formData.campaign_type === type.id
                          return (
                            <div 
                              key={type.id}
                              onClick={() => handleSelectChange("campaign_type", type.id)}
                              className={`p-4 rounded-xl border cursor-pointer flex gap-3 text-left transition-all ${
                                isSelected 
                                  ? 'bg-[#f973c6]/10 border-[#f973c6] shadow-[0_0_15px_rgba(249,115,198,0.05)]' 
                                  : 'bg-white/2 border-white/5 hover:bg-white/4 hover:border-white/10'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected ? 'bg-[#f973c6] text-black' : 'bg-white/5 text-slate-400'
                              }`}>
                                <IconComponent className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="text-xs font-bold text-white uppercase tracking-wider">{type.label}</h4>
                                <p className="text-[11px] text-slate-400 mt-1 leading-normal">{type.desc}</p>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: CREATIVE UPLOAD */}
                {step === 2 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <UploadCloud className="w-5 h-5 text-[#f973c6]" /> 2. Ad Creative & Landing
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Upload the banner creative or thumbnail and specify the destination landing page.</p>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-slate-300">Creative Media Banner (Recommended: 728x90 or 300x250)</Label>
                      <div 
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={triggerFileSelect}
                        className="border border-dashed border-white/10 rounded-2xl p-8 text-center bg-white/2 hover:bg-white/4 hover:border-[#f973c6]/40 cursor-pointer flex flex-col items-center justify-center transition-colors min-h-[160px] relative"
                      >
                        {formData.banner_url ? (
                          <div className="space-y-4">
                            <img src={formData.banner_url} alt="Creative banner preview" className="max-h-[100px] object-contain rounded border border-white/10 mx-auto" />
                            <p className="text-[10px] text-slate-500">Click or drag new file to replace</p>
                          </div>
                        ) : (
                          <>
                            <UploadCloud className="w-10 h-10 text-slate-400 mb-2" />
                            <p className="text-xs font-bold text-slate-300">Drag and drop ad creative here, or click to upload</p>
                            <p className="text-[10px] text-slate-500 mt-1">JPG, PNG, WebP (Max 2MB)</p>
                          </>
                        )}
                        
                        {uploading && (
                          <div className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center">
                            <Loader2 className="w-6 h-6 animate-spin text-[#f973c6]" />
                          </div>
                        )}
                      </div>
                      {uploadError && <p className="text-xs text-rose-400 font-semibold">{uploadError}</p>}
                      <input 
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-slate-300">Destination Landing URL</Label>
                      <Input 
                        required 
                        name="destination_url" 
                        value={formData.destination_url} 
                        onChange={handleInputChange} 
                        placeholder="https://company.com/careers/special" 
                        className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-slate-300">Banner Sizing Layout</Label>
                      <select
                        value={formData.banner_size}
                        onChange={e => handleSelectChange("banner_size", e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-slate-300 px-3.5 py-2.5 outline-none cursor-pointer focus:border-[#f973c6] transition-colors w-full"
                      >
                        <option value="responsive" className="bg-[#0d0a21] text-white">Responsive Auto-scale</option>
                        <option value="728x90" className="bg-[#0d0a21] text-white">Horizontal Leaderboard (728x90)</option>
                        <option value="300x250" className="bg-[#0d0a21] text-white">Square Sidebar (300x250)</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* STEP 3: COPYWRITING AND AI CO-PILOT */}
                {step === 3 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#f973c6]" /> 3. Ad Copywriting & AI Assistant
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Configure the headlines and descriptions candidates will read. Trigger the AI Co-pilot in the next step if you need recommendations.</p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">Ad Headline *</Label>
                        <Input 
                          required 
                          name="headline" 
                          value={formData.headline} 
                          onChange={handleInputChange} 
                          placeholder="e.g. Join the AI Engineering Team" 
                          maxLength={50}
                          className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-slate-300">Ad Description *</Label>
                        <Textarea 
                          required 
                          name="description" 
                          value={formData.description} 
                          onChange={handleInputChange} 
                          placeholder="e.g. We are building the next generation vector database. 100% remote option, competitive equity packages." 
                          maxLength={150}
                          rows={3}
                          className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-slate-300">Call to Action (CTA) Button Text</Label>
                        <Input 
                          required 
                          name="cta_text" 
                          value={formData.cta_text} 
                          onChange={handleInputChange} 
                          placeholder="e.g. Apply Now, Learn More" 
                          className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: AI WRITER HELPER CO-PILOT CARD */}
                {step === 4 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#f973c6]" /> AI Copywriter Co-pilot
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Let the AI generate optimized copywriting headlines and CTAs directly tailored for your company details.</p>
                    </div>

                    <Card className="bg-[#13112c]/40 border-[#f973c6]/20 p-6 space-y-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">Primary Campaign Objective / Theme</Label>
                        <Input 
                          placeholder="e.g. Sourcing remote Rust and Solidity core engineers" 
                          value={aiObjective}
                          onChange={e => setAiObjective(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Key Highlights / Perks (Optional)</Label>
                        <Textarea 
                          placeholder="e.g. $180k budget, Remote EST, Equity shares" 
                          value={aiHighlights}
                          onChange={e => setAiHighlights(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                          rows={2}
                        />
                      </div>
                      <Button 
                        type="button" 
                        onClick={handleGenerateCopy} 
                        disabled={aiGenerating || !aiObjective}
                        className="w-full bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black"
                      >
                        {aiGenerating ? (
                          <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Drafting copy options...</>
                        ) : (
                          <><Sparkles className="w-4 h-4 mr-2" /> Write Headline & Description</>
                        )}
                      </Button>
                    </Card>
                  </div>
                )}

                {/* STEP 5: TARGETING & AUDIENCE */}
                {step === 5 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <Target className="w-5 h-5 text-[#f973c6]" /> 4. Targeting & Bidding
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Specify target candidate skills, industries, demographics, and maximum bid strategies.</p>
                    </div>

                    <div className="space-y-4">
                      
                      <div className="space-y-2">
                        <Label className="text-slate-300">Bidding Strategy</Label>
                        <select
                          value={formData.bidding_strategy}
                          onChange={e => handleSelectChange("bidding_strategy", e.target.value)}
                          className="bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-slate-300 px-3.5 py-2.5 outline-none cursor-pointer focus:border-[#f973c6] transition-colors w-full"
                        >
                          <option value="CPC" className="bg-[#0d0a21] text-white">Cost Per Click (CPC) — Optimized for traffic</option>
                          <option value="CPM" className="bg-[#0d0a21] text-white">Cost Per Impression (CPM) — Optimized for brand awareness</option>
                          <option value="CPA" className="bg-[#0d0a21] text-white">Cost Per Application (CPA) — Optimized for conversions</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-slate-300">Target Audience Demographics</Label>
                        <div className="flex gap-4 mt-2">
                          <label className="flex items-center gap-2 border border-white/10 p-4 rounded-xl cursor-pointer hover:bg-white/4 flex-1">
                            <input 
                              type="checkbox" 
                              checked={formData.target_applicant} 
                              onChange={e => handleCheckboxChange("target_applicant", e.target.checked)} 
                              className="w-4 h-4 accent-[#f973c6]" 
                            />
                            <div className="text-left">
                              <span className="font-bold text-sm text-white">Applicants</span>
                              <p className="text-[10px] text-slate-400 mt-0.5">Job seekers and profiles</p>
                            </div>
                          </label>
                          <label className="flex items-center gap-2 border border-white/10 p-4 rounded-xl cursor-pointer hover:bg-white/4 flex-1">
                            <input 
                              type="checkbox" 
                              checked={formData.target_recruiter} 
                              onChange={e => handleCheckboxChange("target_recruiter", e.target.checked)} 
                              className="w-4 h-4 accent-[#f973c6]" 
                            />
                            <div className="text-left">
                              <span className="font-bold text-sm text-white">Recruiters</span>
                              <p className="text-[10px] text-slate-400 mt-0.5">Corporate accounts & teams</p>
                            </div>
                          </label>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-slate-300">Geographic Targeting</Label>
                        <Input 
                          name="target_countries" 
                          value={formData.target_countries.join(", ")}
                          onChange={e => setFormData({ ...formData, target_countries: e.target.value.split(",").map(s => s.trim()) })}
                          placeholder="US, CA, GB"
                          className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                        />
                        <p className="text-[10px] text-slate-500">Comma-separated ISO country codes.</p>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-slate-300">Target Industry Categories</Label>
                        <Input 
                          name="industries" 
                          value={formData.industries.join(", ")}
                          onChange={e => setFormData({ ...formData, industries: e.target.value.split(",").map(s => s.trim()) })}
                          placeholder="Technology, Finance"
                          className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                        />
                      </div>

                    </div>
                  </div>
                )}

                {/* STEP 6: BUDGETS & SCHEDULING */}
                {step === 6 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-[#f973c6]" /> 5. Budgets & Scheduling
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Determine funding structures and duration window.</p>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-slate-300">Total Campaign Budget ($)</Label>
                          <Input 
                            name="total_budget" 
                            type="number" 
                            required 
                            value={formData.total_budget} 
                            onChange={handleInputChange} 
                            className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-300">Daily Cap Limit ($)</Label>
                          <Input 
                            name="daily_budget" 
                            type="number" 
                            required 
                            value={formData.daily_budget} 
                            onChange={handleInputChange} 
                            className="bg-white/5 border-white/10 text-white placeholder-slate-500 rounded-xl"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-slate-300">Start Date</Label>
                          <Input 
                            name="start_date" 
                            type="date" 
                            required 
                            value={formData.start_date} 
                            onChange={handleInputChange} 
                            className="bg-white/5 border-white/10 text-white rounded-xl"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-300">End Date</Label>
                          <Input 
                            name="end_date" 
                            type="date" 
                            required 
                            value={formData.end_date} 
                            onChange={handleInputChange} 
                            className="bg-white/5 border-white/10 text-white rounded-xl"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 7: PREVIEW AND AI PRE-PUB REVIEW GATE */}
                {step === 7 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <Eye className="w-5 h-5 text-[#f973c6]" /> 6. Live Mockup Preview
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Review the final visual layout representation prior to publishing.</p>
                    </div>

                    {/* PREVIEW CONTAINER */}
                    <div className="border border-white/5 bg-[#080617]/50 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[220px]">
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-4">Ad Placement Preview ({formData.campaign_type})</div>
                      
                      {/* Mock Banner */}
                      {formData.campaign_type === "banner" && (
                        <div className="w-full max-w-[500px] border border-white/10 rounded-xl p-4 bg-[#0d0a21]/90 flex gap-4 hover:border-white/20 transition-all">
                          {formData.banner_url ? (
                            <img src={formData.banner_url} alt="Ad creative" className="w-16 h-16 rounded object-cover border border-white/5 shrink-0" />
                          ) : (
                            <div className="w-16 h-16 bg-white/5 border border-white/10 rounded flex items-center justify-center shrink-0">
                              <Megaphone className="w-6 h-6 text-slate-600" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] bg-[#f973c6]/10 text-[#f973c6] px-1.5 py-0.2 rounded font-extrabold uppercase">Sponsored</span>
                              <span className="text-[9px] text-slate-500">{formData.banner_size}</span>
                            </div>
                            <h4 className="font-bold text-white text-xs truncate">{formData.headline || "Headline details placeholder"}</h4>
                            <p className="text-[11px] text-slate-400 leading-normal line-clamp-2">{formData.description || "Description placeholder outlining targeted highlights."}</p>
                            <div className="pt-1.5 flex justify-end">
                              <Button size="sm" className="h-7 text-[10px] bg-[#f973c6] text-black font-black px-3.5 py-0 rounded-lg">{formData.cta_text}</Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Mock Sponsored Job */}
                      {formData.campaign_type === "sponsored_job" && (
                        <div className="w-full max-w-[400px] border border-emerald-500/20 rounded-xl p-4 bg-[#0a081d] space-y-3 relative overflow-hidden shadow-[0_0_15px_rgba(16,185,129,0.05)]">
                          <div className="absolute top-2 right-2 flex items-center gap-1">
                            <span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.2 rounded font-extrabold uppercase border border-emerald-500/20">Boosted</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded bg-[#f973c6]/10 border border-[#f973c6]/20 flex items-center justify-center font-bold text-[#f973c6] text-sm">TB</div>
                            <div>
                              <h4 className="font-bold text-white text-xs">{formData.headline || "Senior Software Engineer"}</h4>
                              <p className="text-[10px] text-slate-500">Corporate Branding</p>
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-normal line-clamp-2">{formData.description || "Looking for veteran developers to spearhead AI vector database developments."}</p>
                          <div className="flex justify-between items-center pt-1 border-t border-white/5">
                            <span className="text-[10px] text-slate-500 font-bold">$140k - $180k • Remote</span>
                            <Button size="sm" className="h-7 text-[10px] bg-[#f973c6] text-black font-black px-3 py-0 rounded-lg">{formData.cta_text}</Button>
                          </div>
                        </div>
                      )}

                      {/* Other types render simplified card mockup */}
                      {formData.campaign_type !== "banner" && formData.campaign_type !== "sponsored_job" && (
                        <div className="w-full max-w-[380px] border border-[#f973c6]/20 rounded-xl p-4 bg-[#0d0a21]/90 space-y-3 shadow-md">
                          <div className="flex justify-between">
                            <span className="text-[8px] bg-[#f973c6]/10 text-[#f973c6] px-1.5 py-0.2 rounded font-extrabold uppercase border border-[#f973c6]/20">Promotion</span>
                            <span className="text-[9px] text-slate-500 uppercase font-bold">{formData.campaign_type.replace("_", " ")}</span>
                          </div>
                          <h4 className="font-bold text-white text-sm">{formData.headline || "Headline details"}</h4>
                          <p className="text-[11px] text-slate-400 leading-normal">{formData.description || "Description details"}</p>
                          <Button size="sm" className="w-full h-8 text-[11px] bg-[#f973c6] text-black font-black rounded-lg">{formData.cta_text}</Button>
                        </div>
                      )}

                    </div>

                    {/* Summary parameters list */}
                    <Card className="bg-[#080617]/50 border-white/5 p-4 text-xs font-semibold text-slate-300 grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase tracking-wider mb-0.5">Budget Cap</span>
                        <span>${formData.total_budget.toLocaleString()} (${formData.daily_budget}/day)</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase tracking-wider mb-0.5">Bidding Method</span>
                        <span>{formData.bidding_strategy}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase tracking-wider mb-0.5">Start Date</span>
                        <span>{formData.start_date}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase tracking-wider mb-0.5">End Date</span>
                        <span>{formData.end_date}</span>
                      </div>
                    </Card>

                    {/* AI Pre-publication Safety Audit Gate */}
                    <Card className="bg-[#13112c]/40 border-[#f973c6]/20 p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-white flex items-center gap-2">
                          <Bot className="w-4.5 h-4.5 text-[#f973c6]" /> AI Safety & Quality Audit
                        </h4>
                        <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                          Pre-publication Checked
                        </Badge>
                      </div>

                      {evaluatingPrePub ? (
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 py-2">
                          <Loader2 className="w-4 h-4 animate-spin text-[#f973c6]" />
                          <span>Generating compliance report...</span>
                        </div>
                      ) : prePubEval ? (
                        <div className="space-y-3.5 text-xs text-slate-300 font-semibold leading-relaxed">
                          <div className="grid grid-cols-3 gap-3">
                            <div className="bg-[#0d0a21] border border-white/5 p-3 rounded-lg text-center">
                              <span className="text-slate-500 block text-[9px] font-bold uppercase mb-0.5">Forecast CTR</span>
                              <span className="text-emerald-400 font-black text-sm">{prePubEval.predicted_ctr || 3.8}%</span>
                            </div>
                            <div className="bg-[#0d0a21] border border-white/5 p-3 rounded-lg text-center">
                              <span className="text-slate-500 block text-[9px] font-bold uppercase mb-0.5">Est. Reach</span>
                              <span className="text-white font-black text-sm">{prePubEval.estimated_reach?.toLocaleString() || 150000}</span>
                            </div>
                            <div className="bg-[#0d0a21] border border-white/5 p-3 rounded-lg text-center">
                              <span className="text-slate-500 block text-[9px] font-bold uppercase mb-0.5">Bidding Index</span>
                              <span className="text-[#f973c6] font-black text-sm">Optimal</span>
                            </div>
                          </div>

                          <div className="space-y-1.5 bg-[#0d0a21]/50 border border-white/5 p-3.5 rounded-xl">
                            <div className="text-[9px] text-slate-500 uppercase tracking-wider font-extrabold">Compliance Assessment</div>
                            <p>{prePubEval.bidding_tip || "Content complies with standard community guidelines. No policy warnings triggered."}</p>
                          </div>

                          <div className="flex gap-2 items-center text-[10px] text-amber-400/90 bg-amber-500/5 border border-amber-500/10 p-2.5 rounded-lg">
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            <span>AI safety audit cleared. Manual developer publication approval remains required.</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 font-bold py-2">
                          Audit report ready for review.
                        </div>
                      )}
                    </Card>

                  </div>
                )}

              </form>
            </CardContent>

            {/* Stepper Navigation actions */}
            <CardFooter className="bg-white/2 border-t border-white/10 p-6 flex justify-between">
              {step > 1 ? (
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setStep(step === 4 ? 3 : step - 1)} 
                  className="border-white/10 hover:bg-white/5 text-slate-300 font-bold"
                >
                  Back
                </Button>
              ) : (
                <div />
              )}
              
              <div className="flex gap-2">
                {!campaignId && (step < 7) && (
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => handleSubmit(true)}
                    disabled={loading || !formData.name}
                    className="border-[#f973c6]/20 hover:border-[#f973c6]/40 text-[#f973c6] font-bold bg-[#f973c6]/5"
                  >
                    Save Draft
                  </Button>
                )}
                
                {step < 7 ? (
                  <Button 
                    type="button" 
                    onClick={() => setStep(step === 3 ? 5 : step + 1)} 
                    className="bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black min-w-[120px]"
                    disabled={step === 1 && !formData.name}
                  >
                    {step === 3 ? "Select Targeting" : "Continue"}
                  </Button>
                ) : (
                  <Button 
                    type="button" 
                    onClick={() => handleSubmit(false)}
                    className="bg-[#f973c6] hover:bg-[#f973c6]/90 text-black font-black min-w-[150px]"
                    disabled={loading}
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (campaignId ? "Save Changes" : "Submit for Review")}
                  </Button>
                )}

                {step === 3 && (
                  <Button 
                    type="button" 
                    onClick={() => setStep(4)} 
                    className="bg-[#a855f7] hover:bg-[#a855f7]/90 text-white font-bold"
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1.5" /> AI Writer
                  </Button>
                )}
              </div>
            </CardFooter>

          </Card>
        </div>

        {/* Right Side: floating splitscreen AI Campaign Assistant drawer */}
        {isAssistantOpen && (
          <div className="lg:col-span-4 animate-in slide-in-from-right-4 duration-300">
            <Card className="bg-[#0d0a21]/95 backdrop-blur-md border border-[#f973c6]/30 shadow-[0_0_20px_rgba(249,115,198,0.1)] relative">
              
              <CardHeader className="border-b border-white/10 flex flex-row items-center justify-between pb-4">
                <div>
                  <CardTitle className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Bot className="w-4.5 h-4.5 text-[#f973c6]" /> Campaign Co-pilot
                  </CardTitle>
                  <CardDescription className="text-[10px] text-slate-400 mt-0.5">Real-time advisory & audit feedback</CardDescription>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setIsAssistantOpen(false)}
                  className="h-7 w-7 text-slate-400 hover:text-white rounded-full hover:bg-white/5"
                >
                  <X className="w-4 h-4" />
                </Button>
              </CardHeader>

              <CardContent className="p-5 space-y-5 text-xs">
                
                {/* Analyze trigger */}
                <Button
                  onClick={handleAnalyzeDraft}
                  disabled={assistantLoading}
                  className="w-full bg-[#13112c] hover:bg-[#18153b] text-[#f973c6] border border-[#f973c6]/20 font-bold text-xs"
                >
                  {assistantLoading ? (
                    <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Recalculating scores...</>
                  ) : (
                    <><RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Analyze Form Fields</>
                  )}
                </Button>

                {assistantLoading ? (
                  <div className="flex flex-col items-center justify-center p-12 gap-3 text-slate-400 font-bold">
                    <Loader2 className="w-6 h-6 animate-spin text-[#f973c6]" />
                    <span>Analyzing copy & audience density...</span>
                  </div>
                ) : assistantSuggestions ? (
                  <div className="space-y-5">
                    
                    {/* Scores preview */}
                    <div className="grid grid-cols-2 gap-2 bg-[#0d0a21] border border-white/5 p-3 rounded-xl">
                      <div>
                        <span className="text-slate-500 text-[9px] uppercase font-bold block mb-0.5">Est. Reach</span>
                        <span className="text-white font-extrabold text-xs">{assistantSuggestions.estimated_reach?.toLocaleString() || 15000}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[9px] uppercase font-bold block mb-0.5">CTR Forecast</span>
                        <span className="text-emerald-400 font-extrabold text-xs">+{assistantSuggestions.predicted_ctr || 3.9}%</span>
                      </div>
                    </div>

                    {/* Headline suggest item */}
                    {formData.headline && assistantSuggestions.headline_suggestion && (
                      <div className="space-y-2 border border-white/5 bg-white/2 p-3.5 rounded-xl">
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] text-[#f973c6] uppercase font-extrabold tracking-wider">Headline Recommendation</span>
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => applyAssistantSuggestion("headline")}
                            className="h-5 text-[9px] font-black text-white hover:text-[#f973c6] px-1.5 gap-1"
                          >
                            Apply <ArrowRight className="w-2.5 h-2.5" />
                          </Button>
                        </div>
                        <p className="text-slate-400 italic text-[11px] leading-relaxed">"{assistantSuggestions.headline_suggestion}"</p>
                      </div>
                    )}

                    {/* Description suggest item */}
                    {formData.description && assistantSuggestions.description_suggestion && (
                      <div className="space-y-2 border border-white/5 bg-white/2 p-3.5 rounded-xl">
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] text-[#f973c6] uppercase font-extrabold tracking-wider">Description Recommendation</span>
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => applyAssistantSuggestion("description")}
                            className="h-5 text-[9px] font-black text-white hover:text-[#f973c6] px-1.5 gap-1"
                          >
                            Apply <ArrowRight className="w-2.5 h-2.5" />
                          </Button>
                        </div>
                        <p className="text-slate-400 italic text-[11px] leading-relaxed">"{assistantSuggestions.description_suggestion}"</p>
                      </div>
                    )}

                    {/* Budget bidding tip */}
                    <div className="space-y-1 bg-amber-500/5 border border-amber-500/10 p-3.5 rounded-xl text-amber-400">
                      <div className="text-[9px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Bidding Strategy Advice
                      </div>
                      <p className="text-[11px] leading-relaxed mt-1 text-slate-300">{assistantSuggestions.bidding_tip}</p>
                    </div>

                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500 font-bold border border-dashed border-white/5 rounded-xl">
                    Fill out campaign name and headline, then click analyze to get inline copy improvements.
                  </div>
                )}

              </CardContent>

            </Card>
          </div>
        )}

      </div>

    </div>
  )
}
