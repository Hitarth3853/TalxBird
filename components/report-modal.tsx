"use client"

import { useState } from "react"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react"

interface ReportModalProps {
  isOpen: boolean
  onClose: () => void
  targetType: "company" | "job" | "user"
  targetId: string
  targetName: string
}

export function ReportModal({ isOpen, onClose, targetType, targetId, targetName }: ReportModalProps) {
  const { currentUser } = useUser()
  const [reason, setReason] = useState<string>("")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState<{ success: boolean; message: string } | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) {
      setStatus({ success: false, message: "Please log in to submit a report." })
      return
    }
    if (!reason) {
      setStatus({ success: false, message: "Please select a reason for reporting." })
      return
    }

    setSubmitting(true)
    setStatus(null)

    try {
      const data = await apiClient.post("/reports", {
        target_type: targetType,
        target_id: targetId,
        reason,
        description: description || null,
      })

      if (data) {
        setStatus({
          success: true,
          message: `Thank you. The report has been submitted and will be reviewed by our moderation team.`,
        })
        setReason("")
        setDescription("")
      }
    } catch (err: any) {
      setStatus({
        success: false,
        message: err.message || "An error occurred while connecting to the server. Please try again.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleClose = () => {
    setStatus(null)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-border sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-foreground flex items-center gap-2">
            Report {targetType.charAt(0).toUpperCase() + targetType.slice(1)}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            You are reporting <strong className="text-foreground">{targetName}</strong>. Please provide details below.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {status && (
            <div
              className={`flex items-start gap-2 p-3 border rounded-lg text-sm ${
                status.success
                  ? "bg-success/10 border-success/20 text-success"
                  : "bg-destructive/10 border-destructive/20 text-destructive"
              }`}
            >
              {status.success ? (
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
              )}
              <span>{status.message}</span>
            </div>
          )}

          {!status?.success && (
            <>
              <div className="space-y-2">
                <Label htmlFor="reason" className="text-foreground">
                  Reason for reporting
                </Label>
                <Select value={reason} onValueChange={setReason}>
                  <SelectTrigger id="reason" className="bg-input border-border text-foreground">
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border text-foreground">
                    <SelectItem value="spam">Spam or misleading content</SelectItem>
                    <SelectItem value="fraud">Fraud, scam, or phishing</SelectItem>
                    <SelectItem value="harassment">Harassment or abusive behavior</SelectItem>
                    <SelectItem value="inappropriate">Inappropriate, hateful, or explicit content</SelectItem>
                    <SelectItem value="other">Other reason</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-foreground">
                  Additional Details (Optional)
                </Label>
                <Textarea
                  id="description"
                  placeholder="Describe the issue in more detail..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground min-h-[100px]"
                />
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting || !reason}>
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Report"
                  )}
                </Button>
              </DialogFooter>
            </>
          )}

          {status?.success && (
            <DialogFooter className="pt-2">
              <Button type="button" onClick={handleClose} className="w-full">
                Close
              </Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
