"use client"

import { useState, useEffect } from "react"
import { useWorkspace } from "@/lib/workspace-context"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageLoader } from "@/components/ui/loading-states"
import { Badge } from "@/components/ui/badge"
import { ShieldCheck, ShieldAlert, FileText, CheckCircle2, Clock, XCircle, AlertCircle, Building2 } from "lucide-react"

export default function OrganizationVerificationPage() {
  const { activeOrgId, isOwnerOrAdmin, isIndependent } = useWorkspace()
  const { currentUser } = useUser()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [verificationStatus, setVerificationStatus] = useState<any>(null)

  const [targetStatus, setTargetStatus] = useState("VERIFIED")
  const [supportingDocs, setSupportingDocs] = useState("")

  useEffect(() => {
    if (activeOrgId) {
      fetchVerificationStatus()
    } else {
      setLoading(false)
    }
  }, [activeOrgId])

  const fetchVerificationStatus = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get(`/companies/${activeOrgId}/verification-status`)
      setVerificationStatus(res.active_request)
    } catch (err: any) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrgId) return

    setSubmitting(true)
    try {
      await apiClient.post(`/companies/${activeOrgId}/verify-request`, {
        target_status: targetStatus,
        supporting_docs: supportingDocs
      })
      toast({
        title: "Request Submitted",
        description: "Your verification request has been successfully submitted."
      })
      fetchVerificationStatus()
    } catch (err: any) {
      console.error(err)
      toast({
        title: "Submission Failed",
        description: err.data?.detail || err.message || "An error occurred.",
        variant: "destructive"
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <PageLoader text="Loading verification status..." />
  }

  if (!activeOrgId) {
    return (
      <div className="p-8 text-center bg-secondary/30 rounded-xl border border-border/60">
        <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-bold mb-2">No Workspace Active</h2>
        <p className="text-muted-foreground mb-4">You must be part of an organization to request verification.</p>
      </div>
    )
  }

  if (!isOwnerOrAdmin) {
    return (
      <div className="p-8 text-center bg-destructive/10 rounded-xl border border-destructive/20 text-destructive">
        <ShieldAlert className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-bold mb-2">Access Denied</h2>
        <p>You do not have permission to manage organization verification.</p>
      </div>
    )
  }

  const renderTimeline = (status: string) => {
    const steps = [
      { id: "SUBMITTED", label: "Submitted", icon: FileText },
      { id: "UNDER_REVIEW", label: "Under Review", icon: Clock },
      { id: "ADDITIONAL_INFO_REQUIRED", label: "Information Required", icon: AlertCircle },
      { id: "APPROVED", label: "Approved", icon: CheckCircle2 },
      { id: "REJECTED", label: "Rejected", icon: XCircle }
    ]

    let activeIndex = 0
    if (status === "UNDER_REVIEW") activeIndex = 1
    if (status === "ADDITIONAL_INFO_REQUIRED") activeIndex = 2
    if (status === "APPROVED") activeIndex = 3
    if (status === "REJECTED") activeIndex = 4

    return (
      <div className="mt-8 relative">
        <div className="absolute top-5 left-8 right-8 h-0.5 bg-muted"></div>
        <div className="flex justify-between relative z-10">
          {[steps[0], steps[1], status === 'REJECTED' ? steps[4] : steps[3]].map((step, idx) => {
            const isCompleted = activeIndex > idx
            const isActive = activeIndex === idx || (idx === 1 && activeIndex === 2) // Info required keeps review active visually
            const Icon = step.icon

            return (
              <div key={step.id} className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 bg-background
                  ${isCompleted ? 'border-primary text-primary' : ''}
                  ${isActive ? 'border-amber-500 text-amber-500 ring-4 ring-amber-500/20' : ''}
                  ${!isCompleted && !isActive ? 'border-muted text-muted-foreground' : ''}
                  ${step.id === 'REJECTED' && isActive ? 'border-destructive text-destructive ring-destructive/20' : ''}
                `}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="mt-3 text-sm font-medium text-center">
                  {step.id === 'APPROVED' && activeIndex === 2 ? 'Pending Approval' : step.label}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Enterprise Verification</h1>
        <p className="text-muted-foreground mt-1">
          Apply for official verification badges to build trust with top candidates.
        </p>
      </div>

      {isIndependent && (
        <Card className="border-amber-500/20 bg-amber-50/50 dark:bg-amber-950/20">
          <CardContent className="p-6 flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-amber-500 mt-1 shrink-0" />
            <div>
              <h3 className="font-semibold text-amber-900 dark:text-amber-500">Independent Recruiter Workspace</h3>
              <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                You are currently operating as an independent recruiter. Organization verification is designed for registered companies. Please upgrade your workspace to a full organization to unlock Enterprise Verification.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {verificationStatus ? (
        <Card className="border-primary/20 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Active Verification Request
            </CardTitle>
            <CardDescription>
              Your request for <Badge variant="outline" className="uppercase font-semibold">{verificationStatus.target_status}</Badge> status was submitted on {new Date(verificationStatus.created_at).toLocaleDateString()}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {renderTimeline(verificationStatus.status)}

            {verificationStatus.status === 'ADDITIONAL_INFO_REQUIRED' && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl p-4 mt-8">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-500" />
                  <h4 className="font-semibold text-amber-900 dark:text-amber-500">Action Required</h4>
                </div>
                <p className="text-sm text-amber-800 dark:text-amber-400 mb-2">
                  The review team has requested additional information before they can approve your request.
                </p>
                <div className="bg-white dark:bg-black/20 p-3 rounded-lg border text-sm italic">
                  "{verificationStatus.review_notes}"
                </div>
              </div>
            )}

            {verificationStatus.status === 'REJECTED' && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 mt-8">
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="w-5 h-5 text-destructive" />
                  <h4 className="font-semibold text-destructive">Request Declined</h4>
                </div>
                <p className="text-sm text-destructive/80 mb-2">
                  Unfortunately, your verification request was not approved at this time.
                </p>
                {verificationStatus.review_notes && (
                  <div className="bg-background/50 p-3 rounded-lg border text-sm italic">
                    "{verificationStatus.review_notes}"
                  </div>
                )}
              </div>
            )}
            
            <div className="mt-8 pt-6 border-t space-y-4">
              <h4 className="font-semibold text-sm">Submitted Documentation</h4>
              <div className="bg-muted/30 p-4 rounded-xl border text-sm whitespace-pre-wrap">
                {verificationStatus.supporting_docs || "No supporting documents provided."}
              </div>
            </div>
          </CardContent>
          {(verificationStatus.status === 'REJECTED' || verificationStatus.status === 'APPROVED') && (
             <CardFooter className="bg-muted/30 border-t p-4 flex justify-end">
               <Button variant="outline" onClick={() => setVerificationStatus(null)}>
                 Submit New Request
               </Button>
             </CardFooter>
          )}
        </Card>
      ) : (
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle>Submit Verification Request</CardTitle>
            <CardDescription>
              Provide official documentation to verify your organization's identity and legitimacy.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label>Target Verification Level</Label>
                <Select value={targetStatus} onValueChange={setTargetStatus} disabled={submitting}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select target status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VERIFIED">Verified Organization</SelectItem>
                    <SelectItem value="ENTERPRISE">Enterprise (Requires premium subscription)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Enterprise verification requires strict compliance and a dedicated account manager.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Supporting Documents & Links</Label>
                <Textarea 
                  placeholder="Please provide links to official business registration documents, tax IDs, or corporate directories. You may also provide any additional context the review team should know."
                  className="min-h-[150px]"
                  value={supportingDocs}
                  onChange={(e) => setSupportingDocs(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <Button type="submit" disabled={submitting || isIndependent} className="w-full sm:w-auto">
                {submitting ? "Submitting..." : "Submit for Review"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
