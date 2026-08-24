"use client"
import { TalxBirdIcon } from "@/components/ui/talxbird-logo"

import { useState, Suspense, FormEvent, useEffect } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useUser, RecruiterSignupData } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  Eye, EyeOff, AlertCircle, Building2, UserPlus, Briefcase, Search, 
  CheckCircle2, Sparkles, Megaphone, Target, ArrowRight, ArrowLeft, 
  Users, Shield, Zap, Lock, Compass
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

const industries = [
  "Technology", "Healthcare", "Finance & Banking", "Manufacturing", "Retail & E-commerce",
  "Education", "Construction", "Real Estate", "Transportation & Logistics", "Energy & Utilities",
  "Media & Entertainment", "Hospitality & Tourism", "Agriculture", "Legal Services",
  "Consulting", "Telecommunications", "Automotive", "Pharmaceutical", "Insurance",
  "Government", "Non-profit", "Other"
]

const companySizes = [
  "1-10 employees", "11-50 employees", "51-200 employees", "201-500 employees",
  "501-1000 employees", "1001-5000 employees", "5000+ employees"
]

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTarget = searchParams.get("redirect")
  
  const rawRole = searchParams.get("role")
  const role = (rawRole === "applicant" || rawRole === "recruiter" || rawRole === "advertiser") ? rawRole : null
  
  const { register, registerRecruiter, registerAdvertiser } = useUser()
  const [step, setStep] = useState(1)
  const [recruiterIntent, setRecruiterIntent] = useState<"create_org" | "join_org" | "independent" | null>(null)

  // Basic Account Details
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  
  // Recruiter Data
  const [recruiterData, setRecruiterData] = useState<Partial<RecruiterSignupData> & {
    organization_id?: string
    branch_id?: string
    department_id?: string
    requested_role?: string
  }>({
    companyName: "",
    companyEmail: "",
    companyPhone: "",
    companySize: "1-10 employees",
    industry: "Technology",
    location: "",
    website: "",
    about: "",
    organization_id: "",
    branch_id: "",
    department_id: "",
    requested_role: "MEMBER"
  })

  // Advertiser Data
  const [advertiserData, setAdvertiserData] = useState({
    companyName: "",
    businessCategory: "Technology",
    country: "",
    website: "",
    phoneNumber: ""
  })
  
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Search org state
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)

  // Search org effect
  useEffect(() => {
    if (recruiterIntent !== "join_org" || searchQuery.length < 2) return
    const timer = setTimeout(async () => {
      setIsSearching(true)
      try {
        const data = await apiClient.get(`/companies?search=${searchQuery}`)
        setSearchResults(data || [])
      } catch (err) {
        console.error(err)
      } finally {
        setIsSearching(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [searchQuery, recruiterIntent])

  // Safe reset when changing account types
  const handleResetRole = () => {
    setName("")
    setEmail("")
    setPassword("")
    setConfirmPassword("")
    setRecruiterIntent(null)
    setRecruiterData({
      companyName: "",
      companyEmail: "",
      companyPhone: "",
      companySize: "1-10 employees",
      industry: "Technology",
      location: "",
      website: "",
      about: "",
      organization_id: "",
      branch_id: "",
      department_id: "",
      requested_role: "MEMBER"
    })
    setAdvertiserData({
      companyName: "",
      businessCategory: "Technology",
      country: "",
      website: "",
      phoneNumber: ""
    })
    setStep(1)
    setError("")
    setAcceptTerms(false)
    
    // Direct navigation back to register without role query param
    router.push(redirectTarget ? `/register?redirect=${encodeURIComponent(redirectTarget)}` : "/register")
  }

  const validateStep1 = () => {
    setError("")
    if (!name || !email || !password || !confirmPassword) {
      setError("Please fill in all basic information fields")
      return false
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return false
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      return false
    }
    return true
  }

  const handleNext = () => {
    if (validateStep1()) {
      setStep(step + 1)
    }
  }

  const handleBack = () => {
    setStep(step - 1)
    setError("")
  }

  const selectRole = (selectedRole: string) => {
    router.push(`/register?role=${selectedRole}${redirectTarget ? `&redirect=${encodeURIComponent(redirectTarget)}` : ""}`)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    
    try {
      if (role === "applicant" && step === 1) {
        if (!validateStep1()) return
        if (!acceptTerms) {
          setError("Please accept the terms and conditions")
          return
        }
        setIsLoading(true)
        const result = await register(email, password, name, "applicant")
        if (result.success) {
          router.push(redirectTarget || "/applicant")
        } else {
          setError(result.message)
        }
        return
      }

      if (role === "advertiser" && step === 1) {
        if (!validateStep1()) return
        if (!acceptTerms) {
          setError("Please accept the terms and conditions")
          return
        }
        setIsLoading(true)
        const result = await registerAdvertiser({
          name, email, password
        })
        if (result.success) {
          router.push(redirectTarget || "/advertiser/dashboard")
        } else {
          setError(result.message)
        }
        return
      }

      if (role === "recruiter" && step === 3) {
        if (recruiterIntent === "create_org" && (!recruiterData.companyName || !recruiterData.website)) {
          setError("Please fill in company name and website")
          return
        }
        if (recruiterIntent === "join_org" && !recruiterData.organization_id) {
          setError("Please select an organization to join")
          return
        }
        if (!acceptTerms) {
          setError("Please accept the terms and conditions")
          return
        }

        setIsLoading(true)
        const finalData: RecruiterSignupData = {
          name, email, password,
          intent: recruiterIntent!,
          ...recruiterData
        } as RecruiterSignupData

        const result = await registerRecruiter(finalData)
        if (result.success) {
          router.push(redirectTarget || "/recruiter")
        } else {
          setError(result.message)
        }
      }
    } catch (err: any) {
      console.error("Registration failure:", err)
      setError(err?.message || "An unexpected error occurred during registration. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const renderProgressBar = (current: number, total: number, colorClass: string) => {
    const pct = (current / total) * 100
    return (
      <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mb-8">
        <div 
          className={`h-full ${colorClass} transition-all duration-500 ease-out`} 
          style={{ width: `${pct}%` }}
        />
      </div>
    )
  }

  const renderStep1 = (accentColor: string) => (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-slate-300">Full Name *</Label>
          <Input 
            id="name" 
            placeholder="John Doe" 
            value={name} 
            onChange={(e) => setName(e.target.value)}
            className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-slate-300">Email *</Label>
          <Input 
            id="email" 
            type="email" 
            placeholder="john@example.com" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)}
            className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="password" className="text-slate-300">Password *</Label>
          <div className="relative">
            <Input 
              id="password" 
              type={showPassword ? "text" : "password"} 
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400 pr-10"
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors">
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword" className="text-slate-300">Confirm Password *</Label>
          <div className="relative">
            <Input 
              id="confirmPassword" 
              type={showConfirmPassword ? "text" : "password"} 
              value={confirmPassword} 
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400 pr-10"
            />
            <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors">
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {role === "applicant" && (
        <div className="flex items-center space-x-2 pt-2">
          <input 
            type="checkbox" 
            id="terms" 
            checked={acceptTerms} 
            onChange={(e) => setAcceptTerms(e.target.checked)} 
            className="rounded border-white/10 bg-white/5 text-[#67e8f9] focus:ring-[#67e8f9]/50 h-4 w-4" 
          />
          <Label htmlFor="terms" className="text-sm font-normal text-slate-400">
            I accept the <Link href="/terms" className="text-[#67e8f9] hover:underline">Terms of Service</Link> and <Link href="/privacy" className="text-[#67e8f9] hover:underline">Privacy Policy</Link>
          </Label>
        </div>
      )}

      <Button 
        type={role === "applicant" ? "submit" : "button"} 
        className={`w-full mt-6 text-black font-bold h-11 transition-all duration-300 hover:scale-[1.02] ${accentColor}`} 
        onClick={role === "applicant" ? handleSubmit : handleNext}
        disabled={isLoading}
      >
        {isLoading ? "Creating account..." : (role === "applicant" ? "Create Candidate Account" : "Continue")}
      </Button>
    </div>
  )

  const renderStep2Recruiter = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
      <h3 className="text-lg font-bold text-center text-[#a855f7] mb-2">Workspace Sourcing Intent</h3>
      <p className="text-xs text-slate-400 text-center mb-6 leading-relaxed">Choose how you plan to manage pipelines and search matches on TalxBird.</p>
      
      <div className="grid grid-cols-1 gap-4">
        
        {/* Option 1: Create */}
        <div 
          onClick={() => setRecruiterIntent("create_org")}
          className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${recruiterIntent === "create_org" ? "border-[#a855f7] bg-[#a855f7]/10" : "border-white/10 bg-white/4 hover:border-white/20"}`}
        >
          <div className="flex items-start gap-4">
            <div className={`p-2.5 rounded-xl ${recruiterIntent === "create_org" ? "bg-[#a855f7] text-black" : "bg-white/5 text-slate-400"}`}>
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Create a New Organization</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mt-1">Register a new company workspace namespace on TalxBird as the Owner.</p>
            </div>
          </div>
        </div>

        {/* Option 2: Join */}
        <div 
          onClick={() => setRecruiterIntent("join_org")}
          className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${recruiterIntent === "join_org" ? "border-[#a855f7] bg-[#a855f7]/10" : "border-white/10 bg-white/4 hover:border-white/20"}`}
        >
          <div className="flex items-start gap-4">
            <div className={`p-2.5 rounded-xl ${recruiterIntent === "join_org" ? "bg-[#a855f7] text-black" : "bg-white/5 text-slate-400"}`}>
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Join an Existing Organization</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mt-1">Request team access to join a corporate hub that is already registered.</p>
            </div>
          </div>
        </div>

        {/* Option 3: Independent */}
        <div 
          onClick={() => setRecruiterIntent("independent")}
          className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${recruiterIntent === "independent" ? "border-[#a855f7] bg-[#a855f7]/10" : "border-white/10 bg-white/4 hover:border-white/20"}`}
        >
          <div className="flex items-start gap-4">
            <div className={`p-2.5 rounded-xl ${recruiterIntent === "independent" ? "bg-[#a855f7] text-black" : "bg-white/5 text-slate-400"}`}>
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Independent Recruiter / Agency</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mt-1">Configure a personal workspace for sourcing without linking a corporate domain.</p>
            </div>
          </div>
        </div>

      </div>
      
      <div className="flex gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={handleBack} className="w-1/3 hover:bg-white/5 text-white">Back</Button>
        <Button type="button" onClick={() => setStep(3)} disabled={!recruiterIntent} className="w-2/3 bg-[#a855f7] hover:bg-[#a855f7]/90 text-black font-bold">Continue</Button>
      </div>
    </div>
  )

  const renderStep3Recruiter = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-8 duration-500">
      
      {recruiterIntent === "create_org" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="companyName" className="text-slate-300">Company Name *</Label>
              <Input 
                id="companyName" 
                value={recruiterData.companyName} 
                onChange={(e) => setRecruiterData({...recruiterData, companyName: e.target.value})}
                className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="website" className="text-slate-300">Website *</Label>
              <Input 
                id="website" 
                placeholder="https://example.com" 
                value={recruiterData.website} 
                onChange={(e) => setRecruiterData({...recruiterData, website: e.target.value})}
                className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Industry</Label>
              <Select value={recruiterData.industry} onValueChange={(val: string) => setRecruiterData({...recruiterData, industry: val})}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue placeholder="Select Industry" /></SelectTrigger>
                <SelectContent className="bg-[#0d0a21] border-white/10 text-white">{industries.map(i => <SelectItem key={i} value={i} className="focus:bg-white/10 focus:text-white">{i}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Company Size</Label>
              <Select value={recruiterData.companySize} onValueChange={(val: string) => setRecruiterData({...recruiterData, companySize: val})}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue placeholder="Select Size" /></SelectTrigger>
                <SelectContent className="bg-[#0d0a21] border-white/10 text-white">{companySizes.map(s => <SelectItem key={s} value={s} className="focus:bg-white/10 focus:text-white">{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="about" className="text-slate-300">Company Description</Label>
            <Textarea 
              id="about" 
              rows={3} 
              value={recruiterData.about} 
              onChange={(e) => setRecruiterData({...recruiterData, about: e.target.value})}
              className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
            />
          </div>
        </div>
      )}

      {recruiterIntent === "join_org" && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Search Organization *</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input 
                placeholder="Enter organization name or domain..." 
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setRecruiterData({...recruiterData, organization_id: ""}) // clear selection on new search
                }}
                className="pl-9 bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
              />
            </div>
            {isSearching && <p className="text-xs text-slate-400 mt-2">Searching...</p>}
            
            {searchResults.length > 0 && !recruiterData.organization_id && (
              <div className="mt-2 border border-white/10 rounded-xl divide-y divide-white/5 max-h-48 overflow-y-auto bg-[#0d0a21] shadow-xl">
                {searchResults.map(org => (
                  <div 
                    key={org.id} 
                    className="p-3 hover:bg-white/5 cursor-pointer flex justify-between items-center transition-colors"
                    onClick={() => setRecruiterData({...recruiterData, organization_id: org.id})}
                  >
                    <div>
                      <p className="font-bold text-xs text-white">{org.name}</p>
                      <p className="text-[10px] text-slate-400">{org.domain}</p>
                    </div>
                    <Button variant="ghost" size="sm" className="text-[#a855f7] hover:text-[#a855f7]/80 hover:bg-white/5 text-xs font-bold">Select</Button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {recruiterData.organization_id && (
            <div className="p-4 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between">
              <div>
                <p className="text-[9px] text-[#a855f7] font-bold uppercase tracking-wider">Selected Corporate Hub</p>
                <p className="font-bold text-white text-sm mt-0.5">{searchResults.find(o => o.id === recruiterData.organization_id)?.name}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setRecruiterData({...recruiterData, organization_id: ""})} className="text-slate-400 hover:text-white hover:bg-white/5 font-semibold text-xs">Change</Button>
            </div>
          )}
          
          <div className="space-y-2">
            <Label className="text-slate-300">Requested Role *</Label>
            <Select value={recruiterData.requested_role} onValueChange={(val: string) => setRecruiterData({...recruiterData, requested_role: val})}>
              <SelectTrigger className="bg-white/5 border-white/10 text-white"><SelectValue placeholder="Select Role" /></SelectTrigger>
              <SelectContent className="bg-[#0d0a21] border-white/10 text-white">
                <SelectItem value="MEMBER" className="focus:bg-white/10 focus:text-white">Standard Member</SelectItem>
                <SelectItem value="RECRUITER" className="focus:bg-white/10 focus:text-white">Recruiter</SelectItem>
                <SelectItem value="ORG_ADMIN" className="focus:bg-white/10 focus:text-white">Organization Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {recruiterIntent === "independent" && (
        <div className="space-y-4">
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            You are setting up a Personal Recruiter Workspace. You can optionally provide agency details below, or proceed to finalize onboarding.
          </p>
          <div className="space-y-2">
            <Label htmlFor="agencyName" className="text-slate-300">Agency Name (Optional)</Label>
            <Input 
              id="agencyName" 
              value={recruiterData.companyName} 
              onChange={(e) => setRecruiterData({...recruiterData, companyName: e.target.value})}
              className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="agencyWebsite" className="text-slate-300">Website (Optional)</Label>
            <Input 
              id="agencyWebsite" 
              value={recruiterData.website} 
              onChange={(e) => setRecruiterData({...recruiterData, website: e.target.value})}
              className="bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
            />
          </div>
        </div>
      )}

      <div className="flex items-center space-x-2 pt-4">
        <input 
          type="checkbox" 
          id="termsRec" 
          checked={acceptTerms} 
          onChange={(e) => setAcceptTerms(e.target.checked)} 
          className="rounded border-white/10 bg-white/5 text-[#a855f7] focus:ring-[#a855f7]/50 h-4 w-4" 
        />
        <Label htmlFor="termsRec" className="text-sm font-normal text-slate-400">
          I accept the <Link href="/terms" className="text-[#a855f7] hover:underline">Terms of Service</Link> and <Link href="/privacy" className="text-[#a855f7] hover:underline">Privacy Policy</Link>
        </Label>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="button" variant="ghost" onClick={handleBack} className="w-1/3 hover:bg-white/5 text-white">Back</Button>
        <Button type="submit" onClick={handleSubmit} disabled={isLoading} className="w-2/3 bg-[#a855f7] hover:bg-[#a855f7]/90 text-black font-bold h-11 transition-all duration-300 hover:scale-[1.02]">
          {isLoading ? "Processing..." : "Complete Registration"}
        </Button>
      </div>
    </div>
  )



  // 1. Render Account Type Selection mode if no valid role query parameter is present
  if (!role) {
    return (
      <div className="min-h-screen bg-[#0a0a14] text-white flex items-center justify-center p-4 relative overflow-hidden">
        {/* Glowing Background Radial Highlights */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#67e8f9]/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#a855f7]/5 blur-[120px] pointer-events-none" />
        
        <div className="max-w-4xl w-full relative z-10 py-12">
          <div className="text-center mb-12">
            <Link href="/" className="inline-flex items-center gap-2 mb-4 group justify-center w-full">
              <TalxBirdIcon className="h-9 w-9" />
              <span className="text-3xl font-black tracking-tighter text-white">
                Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
              </span>
            </Link>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-2">
              Join the TalxBird Ecosystem
            </h1>
            <p className="text-slate-400 text-sm max-w-xl mx-auto mt-3 leading-relaxed">
              Select your path to activate customized artificial intelligence engines, team workspace collaboration, or partner campaign analytics.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Applicant */}
            <div 
              onClick={() => selectRole("applicant")}
              className="group p-6 rounded-3xl border border-white/10 bg-white/4 hover:bg-white/8 hover:border-[#67e8f9]/50 hover:scale-[1.03] hover:shadow-[0_8px_30px_rgb(103,232,249,0.1)] transition-all duration-300 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">
                  👤
                </div>
                <h3 className="text-xl font-bold text-white group-hover:text-[#67e8f9] transition-colors">Candidate</h3>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Upload resumes, build your multi-dimensional vector Career DNA, explore matches, and launch prep agents.
                </p>
              </div>
              <span className="text-xs font-bold text-[#67e8f9] mt-6 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Create Account <ArrowRight className="w-4 h-4" />
              </span>
            </div>

            {/* Card 2: Recruiter */}
            <div 
              onClick={() => selectRole("recruiter")}
              className="group p-6 rounded-3xl border border-white/10 bg-white/4 hover:bg-white/8 hover:border-[#a855f7]/50 hover:scale-[1.03] hover:shadow-[0_8px_30px_rgb(168,85,247,0.1)] transition-all duration-300 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">
                  💼
                </div>
                <h3 className="text-xl font-bold text-white group-hover:text-[#a855f7] transition-colors">Recruiter</h3>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Optimize listings, score candidates using automated AI models, and consolidate departmental branch workspaces.
                </p>
              </div>
              <span className="text-xs font-bold text-[#a855f7] mt-6 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Configure Workspace <ArrowRight className="w-4 h-4" />
              </span>
            </div>

            {/* Card 3: Advertiser */}
            <div 
              onClick={() => selectRole("advertiser")}
              className="group p-6 rounded-3xl border border-white/10 bg-white/4 hover:bg-white/8 hover:border-[#f973c6]/50 hover:scale-[1.03] hover:shadow-[0_8px_30px_rgb(249,115,198,0.1)] transition-all duration-300 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">
                  📢
                </div>
                <h3 className="text-xl font-bold text-white group-hover:text-[#f973c6] transition-colors">Advertiser</h3>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Sponsor featured listings, run target-specific search banners, and monitor telemetry click graphs.
                </p>
              </div>
              <span className="text-xs font-bold text-[#f973c6] mt-6 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Register Hub <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          <div className="text-center mt-12 text-slate-500 text-xs">
            Already have an account?{" "}
            <Link href="/login" className="text-white hover:text-[#67e8f9] underline font-bold transition-colors">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Define role branding details
  const getRoleBranding = () => {
    switch (role) {
      case "applicant":
        return {
          title: "Candidate Registration",
          desc: "Step 1: Account Details — Create your account to build your vector-based Career DNA.",
          glow: "shadow-[0_0_50px_rgba(103,232,249,0.06)] border-[#67e8f9]/20",
          progressColor: "bg-[#67e8f9]",
          buttonColor: "bg-[#67e8f9] hover:bg-[#67e8f9]/90 text-black",
          accentColorText: "text-[#67e8f9]",
          totalSteps: 1,
          illustration: <Sparkles className="w-8 h-8 text-[#67e8f9]" />
        }
      case "recruiter":
        return {
          title: "Recruiter Workspace Setup",
          desc: `Step ${step} of 3: ${step === 1 ? "Provide your basic recruiter credentials." : step === 2 ? "Select workspace sourcing intent." : "Configure company workspace profile details."}`,
          glow: "shadow-[0_0_50px_rgba(168,85,247,0.06)] border-[#a855f7]/20",
          progressColor: "bg-[#a855f7]",
          buttonColor: "bg-[#a855f7] hover:bg-[#a855f7]/90 text-black",
          accentColorText: "text-[#a855f7]",
          totalSteps: 3,
          illustration: <Building2 className="w-8 h-8 text-[#a855f7]" />
        }
      case "advertiser":
        return {
          title: "Advertiser Account Setup",
          desc: "Create your credentials to launch promotional campaigns.",
          glow: "shadow-[0_0_50px_rgba(249,115,198,0.06)] border-[#f973c6]/20",
          progressColor: "bg-[#f973c6]",
          buttonColor: "bg-[#f973c6] hover:bg-[#f973c6]/90 text-black",
          accentColorText: "text-[#f973c6]",
          totalSteps: 1,
          illustration: <Megaphone className="w-8 h-8 text-[#f973c6]" />
        }
    }
  }

  const branding = getRoleBranding()

  // 2. Render Form Mode for pre-selected role
  return (
    <div className="min-h-screen bg-[#0a0a14] text-white flex items-center justify-center p-4 relative overflow-hidden">
      {/* Soft Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#67e8f9]/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#a855f7]/5 blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-xl relative z-10 py-12">
        <Card className={`w-full bg-[#0d0a21]/80 backdrop-blur-[24px] border rounded-3xl p-8 sm:p-10 text-white transition-all duration-500 ${branding.glow}`}>
          
          <CardHeader className="text-center p-0 mb-6">
            <Link href="/" className="inline-flex items-center gap-2 mb-6 group justify-center w-full">
              <TalxBirdIcon className="h-8 w-8" />
              <span className="text-2xl font-black tracking-tighter text-white">
                Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
              </span>
            </Link>
            
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 border border-white/10 mx-auto mb-4">
              {branding.illustration}
            </div>

            <CardTitle className="text-2xl font-bold tracking-tight text-white">
              {branding.title}
            </CardTitle>
            <CardDescription className="text-slate-400 text-xs mt-1.5 leading-relaxed">
              {branding.desc}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <p className="text-xs text-red-300 leading-normal">{error}</p>
              </div>
            )}

            {branding.totalSteps > 1 && renderProgressBar(step, branding.totalSteps, branding.progressColor)}

            <form onSubmit={(e) => e.preventDefault()}>
              {step === 1 && renderStep1(branding.buttonColor)}
              {step === 2 && role === "recruiter" && renderStep2Recruiter()}
              {step === 3 && role === "recruiter" && renderStep3Recruiter()}
            </form>
          </CardContent>

          <CardFooter className="flex flex-col items-center justify-center p-0 mt-8 border-t border-white/5 pt-6 gap-4">
            {step === 1 && (
              <p className="text-xs text-slate-400">
                Already have an account?{" "}
                <Link href="/login" className="text-white font-bold hover:text-[#67e8f9] underline transition-colors">
                  Sign in
                </Link>
              </p>
            )}

            {/* Back action to safely change account type */}
            <button 
              type="button"
              onClick={handleResetRole}
              className="text-slate-400 hover:text-white transition-colors text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer mt-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Change Account Type
            </button>
          </CardFooter>

        </Card>
      </div>
    </div>
  )
}

function RegisterPageContent() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a14] flex items-center justify-center text-cyan-400">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a14] flex items-center justify-center text-slate-400"><p>Loading...</p></div>}>
      <RegisterPageContent />
    </Suspense>
  )
}
