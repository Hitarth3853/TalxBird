"use client"

import { useState, useEffect, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { TagInput } from "@/components/ui/tag-input"
import { RichTextEditor } from "@/components/ui/rich-text-editor"
import { EmployerBrandScore } from "@/components/employer-brand-score"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { 
  Building2, 
  CheckCircle2, 
  AlertTriangle, 
  Save, 
  Globe, 
  MapPin, 
  Upload,
  Loader2,
  Camera,
  Image as ImageIcon,
  ExternalLink,
  Bot,
  Linkedin,
  Twitter,
  Facebook,
  Instagram,
  Youtube,
  Github
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import Link from "next/link"

const INDUSTRIES = [
  "Technology", "Healthcare", "Finance", "Education", "Manufacturing", 
  "Retail", "Construction", "Hospitality", "Transportation", "Real Estate",
  "Media & Entertainment", "Consulting", "E-commerce", "Energy & Utilities"
]

const COMPANY_SIZES = [
  "1-10 employees", "11-50 employees", "51-200 employees", 
  "201-500 employees", "501-1000 employees", "1001-5000 employees", "5000+ employees"
]

const COMPANY_TYPES = [
  "Startup", "SMB", "Enterprise", "Non-profit", "Government", "Agency"
]

export default function OrganizationProfilePage() {
  const { currentUser, refreshUser } = useUser()
  const { activeOrgId } = useWorkspace()
  const searchParams = useSearchParams()
  const router = useRouter()
  const isCreateMode = searchParams.get('action') === 'create'

  const [isSaving, setIsSaving] = useState(false)
  const [savedMessage, setSavedMessage] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const [isUploadingBanner, setIsUploadingBanner] = useState(false)
  
  const [duplicateMatches, setDuplicateMatches] = useState<any[]>([])
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  
  // For AI Generation mocking
  const [isGenerating, setIsGenerating] = useState<string | null>(null)

  const logoFileRef = useRef<HTMLInputElement>(null)
  const bannerFileRef = useRef<HTMLInputElement>(null)

  const [company, setCompany] = useState<any>(null) // Raw company for Brand Score
  const [companyData, setCompanyData] = useState({
    companyName: "",
    companySize: "",
    companyType: "Startup",
    industry: "",
    location: "",
    website: "",
    about: "",
    logo: "",
    banner: "",
    mission: "",
    vision: "",
    culture: "",
    techStack: [] as string[],
    benefits: "",
    establishedYear: "",
    showSymbolPublicly: true,
    socialLinks: {
      linkedin: "",
      twitter: "",
      facebook: "",
      instagram: "",
      youtube: "",
      github: ""
    }
  })

  useEffect(() => {
    if (activeOrgId) {
      loadCompanyDetails()
    }
  }, [currentUser, activeOrgId])

  const loadCompanyDetails = async () => {
    try {
      const data = await apiClient.get(`/companies/${activeOrgId}`)
      if (data) {
        setCompany(data)
        const metadata = data.metadata || {}
        const social = metadata.social_links || {}
        
        setCompanyData({
          companyName: data.name || "",
          companySize: data.team_size || "",
          companyType: data.company_type || "Startup",
          industry: data.industry || "",
          location: data.location || "",
          website: data.website || "",
          about: data.description || "",
          logo: data.logo || "",
          banner: data.banner || "",
          mission: data.mission || "",
          vision: data.vision || "",
          culture: data.culture || "",
          techStack: data.tech_stack ? data.tech_stack.split(',').map((t: string) => t.trim()).filter(Boolean) : [],
          benefits: data.benefits || "",
          establishedYear: data.established_year ? String(data.established_year) : "",
          showSymbolPublicly: data.show_symbol_publicly !== false,
          socialLinks: {
            linkedin: social.linkedin || data.linkedin || "",
            twitter: social.twitter || data.twitter || "",
            facebook: social.facebook || "",
            instagram: social.instagram || "",
            youtube: social.youtube || "",
            github: social.github || ""
          }
        })
      }
    } catch (err: any) {
      if (err?.message !== "Failed to fetch") {
        console.error("Failed to load company", err)
      }
    }
  }

  const uploadImage = async (file: File, type: "logo" | "banner") => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    if (!allowedTypes.includes(file.type)) {
      throw new Error("Please select a JPG, PNG, GIF, or WebP image.")
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Image must be smaller than 5MB.")
    }

    const uploadData = await apiClient.post("/storage/upload-url", {
      file_name: file.name,
      file_type: file.type,
    })

    const uploadResponse = await fetch(uploadData.upload_url, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    })

    if (!uploadResponse.ok) {
      throw new Error("Failed to upload image to storage")
    }

    return uploadData.file_url
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploadingLogo(true)
    setErrorMsg("")
    try {
      const url = await uploadImage(file, "logo")
      setCompanyData(prev => ({ ...prev, logo: url }))
      setSavedMessage("Logo uploaded! Click 'Save Organization' to persist.")
      setTimeout(() => setSavedMessage(""), 4000)
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to upload logo")
    } finally {
      setIsUploadingLogo(false)
      if (logoFileRef.current) logoFileRef.current.value = ""
    }
  }

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploadingBanner(true)
    setErrorMsg("")
    try {
      const url = await uploadImage(file, "banner")
      setCompanyData(prev => ({ ...prev, banner: url }))
      setSavedMessage("Cover image uploaded! Click 'Save Organization' to persist.")
      setTimeout(() => setSavedMessage(""), 4000)
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to upload cover image")
    } finally {
      setIsUploadingBanner(false)
      if (bannerFileRef.current) bannerFileRef.current.value = ""
    }
  }

  const handleAIGeneration = async (field: string) => {
    setIsGenerating(field)
    // Mock AI generation delay
    setTimeout(() => {
      let generatedHtml = ""
      if (field === 'about') {
        generatedHtml = "<p>We are a forward-thinking organization dedicated to innovation and excellence. Our team is passionate about solving complex problems and delivering exceptional value to our customers through cutting-edge technology and unparalleled service.</p>"
      } else if (field === 'culture') {
        generatedHtml = "<p>We foster a culture of <strong>collaboration, transparency, and continuous learning</strong>. We believe in empowering our employees, promoting work-life balance, and creating an inclusive environment where everyone's voice is heard.</p>"
      } else if (field === 'benefits') {
        generatedHtml = "<ul><li>Comprehensive Health, Dental, and Vision Insurance</li><li>Flexible Remote Work Options</li><li>Unlimited PTO</li><li>401(k) Matching</li><li>Annual Learning Stipend</li></ul>"
      }
      
      setCompanyData(prev => ({ ...prev, [field]: generatedHtml }))
      setIsGenerating(null)
    }, 1500)
  }

  const handleSave = async (e?: React.FormEvent, force = false) => {
    if (e) e.preventDefault()
    setIsSaving(true)
    setErrorMsg("")
    
    try {
      const payload = {
        name: companyData.companyName,
        team_size: companyData.companySize,
        company_type: companyData.companyType,
        industry: companyData.industry,
        location: companyData.location,
        website: companyData.website,
        description: companyData.about,
        logo: companyData.logo || null,
        banner: companyData.banner || null,
        mission: companyData.mission || null,
        vision: companyData.vision || null,
        culture: companyData.culture || null,
        tech_stack: companyData.techStack.join(','),
        benefits: companyData.benefits || null,
        established_year: companyData.establishedYear ? parseInt(companyData.establishedYear) : null,
        show_symbol_publicly: companyData.showSymbolPublicly,
        metadata: {
          ...(company?.metadata || {}),
          social_links: companyData.socialLinks
        },
        // Required schema defaults
        founders: null,
        hiring_philosophy: null,
        work_environment: null,
        growth_opportunities: null,
        funding_stage: null,
      }

      if (isCreateMode || !activeOrgId) {
        // Create new company
        const url = force ? "/companies?force_create=true" : "/companies"
        const response = await apiClient.post(url, payload)
        
        setSavedMessage("Organization created successfully!")
        setShowDuplicateModal(false)
        await refreshUser()
        
        setTimeout(() => {
          router.push("/recruiter/settings/organization/profile")
        }, 1500)
      } else {
        // Update existing company
        await apiClient.put(`/companies/${activeOrgId}`, payload)

        setSavedMessage("Organization profile updated successfully!")
        setTimeout(() => setSavedMessage(""), 4000)
        await loadCompanyDetails()
        await refreshUser()
      }
    } catch (err: any) {
      if (err.status === 409 && err.data?.detail?.matches) {
        setDuplicateMatches(err.data.detail.matches)
        setShowDuplicateModal(true)
      } else {
        setErrorMsg(err.message || "Failed to save organization. Please try again.")
      }
    } finally {
      setIsSaving(false)
    }
  }

  const handleJoinDuplicate = async (orgId: string) => {
    try {
      await apiClient.post(`/companies/${orgId}/request-join`)
      setSavedMessage("Request to join submitted successfully!")
      setShowDuplicateModal(false)
      setTimeout(() => {
        router.push("/recruiter/organization")
      }, 1500)
    } catch (e: any) {
      setErrorMsg(e.message || "Failed to request to join.")
    }
  }

  if (!activeOrgId && !isCreateMode) {
    return (
      <div className="p-8 text-center bg-secondary/30 rounded-xl border border-border/60">
        <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-bold mb-2">No Organization Found</h2>
        <p className="text-muted-foreground mb-4">You must create or join an organization to manage its profile.</p>
        <Button onClick={() => window.location.href = '/recruiter/setup'}>Setup Organization</Button>
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Employer Brand Studio</h1>
          <p className="text-muted-foreground mt-1">
            Manage your company identity, employer brand, and public profile. 
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" className="gap-2">
            <Link href={`/company/${company?.slug || activeOrgId}`} target="_blank">
              View Public Profile <ExternalLink className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </div>

      {company && <EmployerBrandScore company={company} />}

      {errorMsg && (
        <div className="p-4 rounded-xl border border-destructive/20 bg-destructive/10 text-destructive flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}

      {savedMessage && (
        <div className="p-4 rounded-xl border border-green-500/20 bg-green-500/10 text-green-700 flex items-center gap-3 sticky top-20 z-10 shadow-sm animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{savedMessage}</p>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        {/* Branding Card */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              Visual Identity
            </CardTitle>
            <CardDescription>
              Your logo and cover image are the first things candidates see.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label>Cover Image / Banner</Label>
              <div 
                className="h-40 md:h-52 w-full rounded-2xl border-2 border-dashed border-border/60 overflow-hidden relative group bg-gradient-to-r from-primary/10 to-primary/5 cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => bannerFileRef.current?.click()}
              >
                {companyData.banner ? (
                  <img src={companyData.banner} alt="Banner" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
                    <ImageIcon className="w-8 h-8 opacity-50" />
                    <span className="text-sm font-medium">Click to upload cover image</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  {isUploadingBanner ? (
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                  ) : (
                    <>
                      <Camera className="w-5 h-5 text-white" />
                      <span className="text-white text-sm font-bold">Change Cover Image</span>
                    </>
                  )}
                </div>
              </div>
              <input ref={bannerFileRef} type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
            </div>

            <div className="flex items-center gap-6 pt-4 border-t border-border/40">
              <div 
                className="w-24 h-24 rounded-2xl bg-secondary border border-border/80 flex items-center justify-center font-bold text-3xl uppercase shadow-sm overflow-hidden cursor-pointer group relative"
                onClick={() => logoFileRef.current?.click()}
              >
                {companyData.logo ? (
                  <img src={companyData.logo} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  companyData.companyName.charAt(0) || "C"
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {isUploadingLogo ? (
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                  ) : (
                    <Camera className="w-6 h-6 text-white" />
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => logoFileRef.current?.click()}
                  disabled={isUploadingLogo}
                  className="gap-2"
                >
                  {isUploadingLogo ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Upload Logo</>}
                </Button>
                <p className="text-xs text-muted-foreground">Square image recommended, min 200×200px. Max 5MB.</p>
                <input ref={logoFileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Company Details Card */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Company Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input 
                  id="companyName" 
                  value={companyData.companyName} 
                  onChange={(e) => setCompanyData({...companyData, companyName: e.target.value})} 
                  placeholder="TalxBird Inc." 
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <div className="relative">
                  <Globe className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input 
                    id="website" 
                    className="pl-9"
                    value={companyData.website} 
                    onChange={(e) => setCompanyData({...companyData, website: e.target.value})} 
                    placeholder="https://example.com" 
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label>Industry</Label>
                <Select value={companyData.industry} onValueChange={(val: string) => setCompanyData({...companyData, industry: val})}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select industry..." />
                  </SelectTrigger>
                  <SelectContent>
                    {INDUSTRIES.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Company Size</Label>
                <Select value={companyData.companySize} onValueChange={(val: string) => setCompanyData({...companyData, companySize: val})}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select size..." />
                  </SelectTrigger>
                  <SelectContent>
                    {COMPANY_SIZES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Company Type</Label>
                <Select value={companyData.companyType} onValueChange={(val: string) => setCompanyData({...companyData, companyType: val})}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select type..." />
                  </SelectTrigger>
                  <SelectContent>
                    {COMPANY_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="location">Headquarters Location</Label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input 
                    id="location" 
                    className="pl-9"
                    value={companyData.location} 
                    onChange={(e) => setCompanyData({...companyData, location: e.target.value})} 
                    placeholder="San Francisco, CA" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="establishedYear">Founded Year</Label>
                <Input 
                  id="establishedYear" 
                  type="number"
                  min="1900"
                  max={new Date().getFullYear()}
                  value={companyData.establishedYear} 
                  onChange={(e) => setCompanyData({...companyData, establishedYear: e.target.value})} 
                  placeholder="2020" 
                />
              </div>
            </div>

            <div className="space-y-2 pt-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="about">Company Description</Label>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 gap-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  onClick={() => handleAIGeneration('about')}
                  disabled={isGenerating === 'about'}
                >
                  {isGenerating === 'about' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                  Generate with AI
                </Button>
              </div>
              <RichTextEditor 
                id="about"
                value={companyData.about} 
                onChange={(val) => setCompanyData({...companyData, about: val})} 
                placeholder="We are a fast-growing startup revolutionizing..." 
              />
            </div>
          </CardContent>
        </Card>

        {/* Culture & Values Card */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Employer Brand</CardTitle>
            <CardDescription>Help candidates understand what it's like to work at your company.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="mission">Mission Statement</Label>
                <RichTextEditor 
                  value={companyData.mission}
                  onChange={(val) => setCompanyData({...companyData, mission: val})}
                  placeholder="Our mission is to..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vision">Vision Statement</Label>
                <RichTextEditor 
                  value={companyData.vision}
                  onChange={(val) => setCompanyData({...companyData, vision: val})}
                  placeholder="We envision a world where..."
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="culture">Workplace Culture</Label>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 gap-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  onClick={() => handleAIGeneration('culture')}
                  disabled={isGenerating === 'culture'}
                >
                  {isGenerating === 'culture' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                  Improve with AI
                </Button>
              </div>
              <RichTextEditor 
                id="culture"
                value={companyData.culture}
                onChange={(val) => setCompanyData({...companyData, culture: val})}
                placeholder="Describe your company's culture, values, and environment..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="techStack">Tech Stack</Label>
              <TagInput 
                value={companyData.techStack}
                onChange={(val) => setCompanyData({...companyData, techStack: val})}
                placeholder="React, Node.js, Python, AWS, PostgreSQL..."
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="benefits">Benefits & Perks</Label>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 gap-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  onClick={() => handleAIGeneration('benefits')}
                  disabled={isGenerating === 'benefits'}
                >
                  {isGenerating === 'benefits' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                  Generate List
                </Button>
              </div>
              <RichTextEditor 
                id="benefits"
                value={companyData.benefits}
                onChange={(val) => setCompanyData({...companyData, benefits: val})}
                placeholder="Health insurance, 401k matching, remote work..."
              />
            </div>
          </CardContent>
        </Card>

        {/* Social Media Links */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Social Media & Links</CardTitle>
            <CardDescription>Connect your online presence to build trust with candidates.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="linkedin">LinkedIn</Label>
              <div className="relative">
                <Linkedin className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <Input 
                  id="linkedin" 
                  className="pl-9"
                  value={companyData.socialLinks.linkedin} 
                  onChange={(e) => setCompanyData({...companyData, socialLinks: {...companyData.socialLinks, linkedin: e.target.value}})} 
                  placeholder="https://linkedin.com/company/..." 
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="twitter">X (Twitter)</Label>
              <div className="relative">
                <Twitter className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <Input 
                  id="twitter" 
                  className="pl-9"
                  value={companyData.socialLinks.twitter} 
                  onChange={(e) => setCompanyData({...companyData, socialLinks: {...companyData.socialLinks, twitter: e.target.value}})} 
                  placeholder="https://twitter.com/..." 
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="facebook">Facebook</Label>
              <div className="relative">
                <Facebook className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <Input 
                  id="facebook" 
                  className="pl-9"
                  value={companyData.socialLinks.facebook} 
                  onChange={(e) => setCompanyData({...companyData, socialLinks: {...companyData.socialLinks, facebook: e.target.value}})} 
                  placeholder="https://facebook.com/..." 
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="instagram">Instagram</Label>
              <div className="relative">
                <Instagram className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <Input 
                  id="instagram" 
                  className="pl-9"
                  value={companyData.socialLinks.instagram} 
                  onChange={(e) => setCompanyData({...companyData, socialLinks: {...companyData.socialLinks, instagram: e.target.value}})} 
                  placeholder="https://instagram.com/..." 
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="github">GitHub</Label>
              <div className="relative">
                <Github className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <Input 
                  id="github" 
                  className="pl-9"
                  value={companyData.socialLinks.github} 
                  onChange={(e) => setCompanyData({...companyData, socialLinks: {...companyData.socialLinks, github: e.target.value}})} 
                  placeholder="https://github.com/..." 
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="youtube">YouTube</Label>
              <div className="relative">
                <Youtube className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <Input 
                  id="youtube" 
                  className="pl-9"
                  value={companyData.socialLinks.youtube} 
                  onChange={(e) => setCompanyData({...companyData, socialLinks: {...companyData.socialLinks, youtube: e.target.value}})} 
                  placeholder="https://youtube.com/..." 
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Visibility Card */}
        <Card className="border-border/60 shadow-sm">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="font-semibold">Public Verification Symbol</Label>
                <p className="text-xs text-muted-foreground">Show the "Verified" badge on your public job postings and company profile.</p>
              </div>
              <Switch 
                checked={companyData.showSymbolPublicly} 
                onCheckedChange={(c: boolean) => setCompanyData({...companyData, showSymbolPublicly: c})} 
              />
            </div>
          </CardContent>
          <CardFooter className="bg-background sticky bottom-0 z-30 border-t border-border/40 p-4 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)] flex justify-between items-center rounded-b-xl">
            <Button asChild variant="ghost" size="sm" className="hidden sm:flex">
              <Link href={`/company/${company?.slug || activeOrgId}`} target="_blank">
                Preview
              </Link>
            </Button>
            <Button type="submit" disabled={isSaving} size="lg" className="w-full sm:w-auto px-8">
              {isSaving ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving Changes...</>
              ) : (
                <><Save className="w-4 h-4 mr-2" /> Save Organization Profile</>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>

      <Dialog open={showDuplicateModal} onOpenChange={setShowDuplicateModal}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <AlertTriangle className="h-6 w-6 text-amber-500" />
              Similar Organizations Found
            </DialogTitle>
            <DialogDescription>
              We detected existing organizations that closely match the details you provided. To prevent duplicate listings and keep the community trusted, please review the matches below.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-4">
            {duplicateMatches.map((match, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row gap-4 p-4 border rounded-lg hover:border-primary/50 transition-colors bg-slate-50 dark:bg-slate-900/50">
                <div className="flex-shrink-0">
                  {match.logo ? (
                    <img src={match.logo} alt={match.name} className="w-16 h-16 rounded-md object-cover border" />
                  ) : (
                    <div className="w-16 h-16 rounded-md bg-secondary flex items-center justify-center border">
                      <Building2 className="w-8 h-8 text-muted-foreground opacity-50" />
                    </div>
                  )}
                </div>
                <div className="flex-grow">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-lg flex items-center gap-2">
                        {match.name}
                        {match.verification_status === 'VERIFIED' && <Badge className="bg-blue-600 text-xs">Verified</Badge>}
                        {match.verification_status === 'ENTERPRISE' && <Badge className="bg-indigo-600 text-xs">Enterprise</Badge>}
                      </h4>
                      <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                        <Globe className="h-3 w-3" /> {match.domain}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        {match.industry && <span>{match.industry}</span>}
                        {match.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3"/>{match.location}</span>}
                      </div>
                    </div>
                    <Button onClick={() => handleJoinDuplicate(match.id)} variant="outline" className="shrink-0 ml-4">
                      Request to Join
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-amber-50 dark:bg-amber-950/30 p-4 rounded-lg border border-amber-200 dark:border-amber-900 mt-2">
            <h5 className="font-medium text-amber-900 dark:text-amber-500 mb-1">None of these match your organization?</h5>
            <p className="text-sm text-amber-700 dark:text-amber-600">
              If your organization is genuinely different, you can choose to create a new profile. Note that creating false duplicates may lead to account suspension.
            </p>
          </div>

          <DialogFooter className="mt-4 gap-2 sm:justify-between">
            <Button variant="ghost" onClick={() => setShowDuplicateModal(false)}>Cancel</Button>
            <Button 
              variant="default" 
              onClick={() => handleSave(undefined, true)}
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "I confirm this is different (Create Anyway)"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
