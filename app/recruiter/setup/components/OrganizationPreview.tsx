"use client"

import { useState } from "react"
import { Building2, MapPin, Users, Globe, ArrowLeft, Loader2, CheckCircle2, FileText, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiClient } from "@/lib/api-client"

export function OrganizationPreview({ 
  organization, 
  onBack,
  onRequestSuccess
}: { 
  organization: any, 
  onBack: () => void,
  onRequestSuccess: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    message: "",
    current_job_title: "",
    current_employer: "",
    years_of_experience: "",
    work_location: "",
    linkedin_url: "",
    portfolio_url: "",
    resume_url: "",
    employee_id: "",
    requested_role: "MEMBER"
  })

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await apiClient.post(`/companies/${organization.id}/request-join`, {
        ...formData,
        years_of_experience: formData.years_of_experience ? parseInt(formData.years_of_experience) : null
      })
      onRequestSuccess()
    } catch (err: any) {
      console.error("Failed to request access", err)
      setError(err.response?.data?.detail || err.message || "Failed to submit access request.")
    } finally {
      setLoading(false)
    }
  }

  if (showForm) {
    return (
      <div className="space-y-6 w-full max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Button variant="ghost" className="gap-2 -ml-4" onClick={() => setShowForm(false)}>
          <ArrowLeft className="w-4 h-4" /> Back to Organization Profile
        </Button>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle>Request Access to {organization.name}</CardTitle>
            <CardDescription>
              To help {organization.name} verify your identity and role, please provide the following information. This ensures a secure workspace for all members.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleRequestAccess}>
            <CardContent className="space-y-6">
              {error && (
                <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm font-medium">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="message">Why are you requesting access? <span className="text-destructive">*</span></Label>
                <Textarea 
                  id="message" 
                  placeholder="E.g., I recently joined the hiring team and need access to manage candidate pipelines..." 
                  required
                  value={formData.message}
                  onChange={e => setFormData({...formData, message: e.target.value})}
                  className="min-h-[100px]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Current Job Title</Label>
                  <Input 
                    placeholder="E.g., Senior Recruiter" 
                    value={formData.current_job_title}
                    onChange={e => setFormData({...formData, current_job_title: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Current Employer</Label>
                  <Input 
                    placeholder="Should match organization name ideally" 
                    value={formData.current_employer}
                    onChange={e => setFormData({...formData, current_employer: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Years of Experience</Label>
                  <Input 
                    type="number"
                    min="0"
                    placeholder="E.g., 5" 
                    value={formData.years_of_experience}
                    onChange={e => setFormData({...formData, years_of_experience: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Work Location</Label>
                  <Input 
                    placeholder="E.g., New York, NY or Remote" 
                    value={formData.work_location}
                    onChange={e => setFormData({...formData, work_location: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Requested Role</Label>
                  <Select value={formData.requested_role} onValueChange={(v: string) => setFormData({...formData, requested_role: v})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MEMBER">Standard Member</SelectItem>
                      <SelectItem value="HIRING_MANAGER">Hiring Manager</SelectItem>
                      <SelectItem value="ADMIN">Administrator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Employee ID (Optional)</Label>
                  <Input 
                    placeholder="Internal company ID" 
                    value={formData.employee_id}
                    onChange={e => setFormData({...formData, employee_id: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-border">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4" /> Supporting Links
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>LinkedIn Profile URL</Label>
                    <Input 
                      type="url"
                      placeholder="https://linkedin.com/in/..." 
                      value={formData.linkedin_url}
                      onChange={e => setFormData({...formData, linkedin_url: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Resume Link (Optional)</Label>
                    <Input 
                      type="url"
                      placeholder="Link to hosted resume PDF" 
                      value={formData.resume_url}
                      onChange={e => setFormData({...formData, resume_url: e.target.value})}
                    />
                  </div>
                </div>
              </div>

            </CardContent>
            <CardFooter className="bg-muted/30 border-t border-border flex justify-end gap-3 rounded-b-xl py-4">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Submit Request
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 w-full max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Button variant="ghost" className="gap-2 -ml-4" onClick={onBack}>
        <ArrowLeft className="w-4 h-4" /> Back to Search
      </Button>
      
      <Card className="border-border shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="h-32 bg-gradient-to-r from-slate-100 to-slate-200 w-full relative">
          {organization.banner && (
            <img src={organization.banner} alt="Banner" className="w-full h-full object-cover" />
          )}
        </div>
        
        <CardContent className="pt-0 relative px-6 pb-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end -mt-12 mb-6">
            <div className="w-24 h-24 rounded-xl bg-white flex items-center justify-center border-4 border-white shadow-sm overflow-hidden shrink-0">
              {organization.logo ? (
                <img src={organization.logo} alt={organization.name} className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-10 h-10 text-slate-300" />
              )}
            </div>
            
            <div className="flex-1 pb-2">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-bold text-foreground">{organization.name}</h2>
                {organization.verification_status === "ENTERPRISE" && (
                  <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600">Enterprise</Badge>
                )}
                {organization.verification_status === "VERIFIED" && (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">Verified</Badge>
                )}
              </div>
              <a href={organization.website} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                <Globe className="w-3 h-3" /> {organization.domain || new URL(organization.website).hostname}
              </a>
            </div>
            
            <div className="pb-2 w-full sm:w-auto flex flex-col gap-2">
              <Button 
                className="w-full sm:w-auto font-semibold shadow-sm" 
                size="lg"
                onClick={() => setShowForm(true)}
              >
                Request Access
              </Button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 border-y mb-6 bg-slate-50/50 rounded-lg px-4">
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Industry</span>
              <p className="text-sm font-medium flex items-center gap-1.5"><Building2 className="w-4 h-4 text-slate-400" /> {organization.industry}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Location</span>
              <p className="text-sm font-medium flex items-center gap-1.5"><MapPin className="w-4 h-4 text-slate-400" /> {organization.location || "Global"}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Team Size</span>
              <p className="text-sm font-medium flex items-center gap-1.5"><Users className="w-4 h-4 text-slate-400" /> {organization.team_size}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Trust Score</span>
              <p className="text-sm font-medium flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {organization.trust_score}/100</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">About {organization.name}</h3>
            <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap">
              {organization.description || "No description provided."}
            </p>
          </div>
          
        </CardContent>
      </Card>
    </div>
  )
}
