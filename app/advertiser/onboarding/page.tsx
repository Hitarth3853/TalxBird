"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Building, MapPin, Briefcase, Globe, Phone, ShieldCheck, ArrowRight, CheckCircle2 } from "lucide-react"

export default function AdvertiserOnboardingPage() {
  const { currentUser, updateProfile } = useUser()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [formData, setFormData] = useState({
    companyName: "",
    businessCategory: "",
    country: "",
    website: "",
    phoneNumber: "",
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData({ ...formData, [name]: value })
  }

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault()
    setStep(2)
  }

  const completeOnboarding = async () => {
    setLoading(true)
    setError("")

    try {
      const response = await updateProfile({
        ...formData,
        onboardingCompleted: true,
      })

      if (response.success) {
        setStep(3)
        setTimeout(() => {
          router.push("/advertiser/dashboard")
        }, 1500)
      } else {
        setError(response.message || "Failed to save profile")
        setLoading(false)
      }
    } catch (err) {
      setError("An unexpected error occurred.")
      setLoading(false)
    }
  }

  // Redirect if already onboarded
  useEffect(() => {
    if (currentUser?.profile && 'onboardingCompleted' in currentUser.profile && currentUser.profile.onboardingCompleted) {
      router.push("/advertiser/dashboard")
    }
  }, [currentUser, router])

  if (currentUser?.profile && 'onboardingCompleted' in currentUser.profile && currentUser.profile.onboardingCompleted) {
    return null
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Top Progress Bar */}
      <div className="w-full h-2 bg-slate-200 dark:bg-slate-800">
        <div 
          className="h-full bg-indigo-600 transition-all duration-500 ease-in-out" 
          style={{ width: `${(step / 3) * 100}%` }}
        />
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-card p-8 md:p-10 rounded-3xl shadow-lg border border-border">
          
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 text-sm font-medium">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-8 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 mb-6">
                  <Building className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Business Profile</h1>
                <p className="text-slate-500 mt-2">Tell us about your business to get started.</p>
              </div>

              <form onSubmit={handleNextStep} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name <span className="text-red-500">*</span></Label>
                  <div className="relative">
                    <Input id="companyName" name="companyName" required value={formData.companyName} onChange={handleChange} className="pl-9 h-12" placeholder="Acme Inc." />
                    <div className="absolute left-3 top-3.5 text-slate-400"><Building className="w-4 h-4" /></div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="businessCategory">Business Category <span className="text-red-500">*</span></Label>
                    <Select required value={formData.businessCategory} onValueChange={(val: string) => handleSelectChange('businessCategory', val)}>
                      <SelectTrigger className="h-12">
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-slate-400" />
                          <SelectValue placeholder="Select Category" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="technology">Technology & SaaS</SelectItem>
                        <SelectItem value="education">Education & Bootcamps</SelectItem>
                        <SelectItem value="finance">Finance & Banking</SelectItem>
                        <SelectItem value="events">Events & Conferences</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="country">Country <span className="text-red-500">*</span></Label>
                    <Select required value={formData.country} onValueChange={(val: string) => handleSelectChange('country', val)}>
                      <SelectTrigger className="h-12">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-slate-400" />
                          <SelectValue placeholder="Select Country" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="US">United States</SelectItem>
                        <SelectItem value="UK">United Kingdom</SelectItem>
                        <SelectItem value="CA">Canada</SelectItem>
                        <SelectItem value="IN">India</SelectItem>
                        <SelectItem value="AU">Australia</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="website">Website URL (Optional)</Label>
                    <div className="relative">
                      <Input id="website" name="website" value={formData.website} onChange={handleChange} className="pl-9 h-12" placeholder="https://acme.com" />
                      <div className="absolute left-3 top-3.5 text-slate-400"><Globe className="w-4 h-4" /></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Phone Number (Optional)</Label>
                    <div className="relative">
                      <Input id="phoneNumber" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} className="pl-9 h-12" placeholder="+1 (555) 000-0000" />
                      <div className="absolute left-3 top-3.5 text-slate-400"><Phone className="w-4 h-4" /></div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <Button type="submit" className="h-12 px-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-lg font-medium">
                    Continue <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </div>
              </form>
            </div>
          )}

          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500">
              <div className="mb-8 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-900/30 mb-6">
                  <ShieldCheck className="h-8 w-8 text-amber-600 dark:text-amber-400" />
                </div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Verify Your Business</h1>
                <p className="text-slate-500 mt-2 max-w-md mx-auto">Verified advertisers get up to 3x more engagement and bypass manual campaign reviews.</p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl p-6 mb-8 text-center border-dashed">
                <p className="text-slate-600 dark:text-slate-400 mb-4">
                  Business verification requires uploading official registration documents.
                </p>
                <Button variant="outline" className="bg-white dark:bg-slate-950 h-11 pointer-events-none opacity-60">
                  Upload Documents (Coming Soon)
                </Button>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border">
                <Button variant="ghost" onClick={() => setStep(1)} className="text-slate-500">
                  Back
                </Button>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <Button variant="outline" onClick={completeOnboarding} disabled={loading} className="flex-1 sm:flex-none h-12 rounded-xl">
                    Skip for now
                  </Button>
                  <Button onClick={completeOnboarding} disabled={loading} className="flex-1 sm:flex-none h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-8">
                    {loading ? "Saving..." : "Complete Setup"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-in zoom-in duration-500 text-center py-12">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-900/30 mb-6">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">You're all set!</h1>
              <p className="text-slate-500">Redirecting to your dashboard...</p>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
