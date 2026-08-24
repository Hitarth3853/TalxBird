"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Copy, Check, Mail, MessageSquare, ExternalLink, QrCode } from "lucide-react"

export function ShareJobModal({ 
  job, 
  isOpen, 
  onClose 
}: { 
  job: any
  isOpen: boolean
  onClose: () => void 
}) {
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<"link" | "qr">("link")
  const [campaign, setCampaign] = useState("")
  
  if (!job) return null

  // Ensure we have the base URL
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://talxbird.com"
  
  const getJobUrl = (source?: string) => {
    let url = `${baseUrl}/jobs/${job.id}`
    const params = new URLSearchParams()
    if (source) params.append("source", source)
    if (campaign.trim()) params.append("campaign", campaign.trim())
    
    const qs = params.toString()
    if (qs) url += `?${qs}`
    return url
  }
  
  const jobUrl = getJobUrl()
  
  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy", err)
    }
  }

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${job.title} at ${job.company}`,
          text: `Check out this ${job.title} role at ${job.company} on TalxBird!`,
          url: jobUrl,
        })
      } catch (err) {
        console.error("Native share failed", err)
      }
    }
  }

  // Generate a QR code using an external reliable API that returns an image
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(getJobUrl("qr"))}`

  const shareLinks = [
    {
      name: "LinkedIn",
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(getJobUrl("linkedin"))}`,
      icon: ExternalLink,
      color: "bg-[#0A66C2] text-white hover:bg-[#084e96]"
    },
    {
      name: "X (Twitter)",
      url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(`We are hiring a ${job.title} at ${job.company}! Apply here:`)}&url=${encodeURIComponent(getJobUrl("twitter"))}`,
      icon: ExternalLink,
      color: "bg-black text-white hover:bg-zinc-800"
    },
    {
      name: "WhatsApp",
      url: `https://wa.me/?text=${encodeURIComponent(`Check out this ${job.title} role at ${job.company}! ${getJobUrl("whatsapp")}`)}`,
      icon: MessageSquare,
      color: "bg-[#25D366] text-white hover:bg-[#1da851]"
    },
    {
      name: "Email",
      url: `mailto:?subject=${encodeURIComponent(`${job.company} is hiring: ${job.title}`)}&body=${encodeURIComponent(`We are looking for a ${job.title}. Apply here: ${getJobUrl("email")}`)}`,
      icon: Mail,
      color: "bg-slate-600 text-white hover:bg-slate-700"
    }
  ]

  return (
    <Dialog open={isOpen} onOpenChange={(open: boolean) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-white border-slate-200">
        <DialogHeader>
          <DialogTitle className="text-slate-900 font-bold text-xl">Share Job Post</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-4 border-b border-slate-100 pb-2 mb-4">
          <button
            onClick={() => setActiveTab("link")}
            className={`pb-2 text-sm font-semibold transition-all border-b-2 -mb-2.5 ${
              activeTab === "link" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            Copy Link
          </button>
          <button
            onClick={() => setActiveTab("qr")}
            className={`pb-2 text-sm font-semibold transition-all border-b-2 -mb-2.5 flex items-center gap-1.5 ${
              activeTab === "qr" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <QrCode className="w-4 h-4" /> QR Code
          </button>
        </div>

        {activeTab === "link" && (
          <div className="space-y-5 py-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-800">Custom Campaign (Optional)</Label>
                <Input 
                  placeholder="e.g. fall_hiring_2026"
                  value={campaign}
                  onChange={(e) => setCampaign(e.target.value)}
                  className="bg-white border-slate-200"
                />
                <p className="text-xs text-slate-500">Add a campaign name to track this specific sharing effort in Source Analytics.</p>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-800">Public Link</Label>
                <div className="flex items-center gap-2">
                  <Input 
                    readOnly 
                    value={jobUrl}
                    className="bg-slate-50 border-slate-200 text-slate-600"
                  />
                  <Button 
                    onClick={() => handleCopy(jobUrl)} 
                    variant="outline"
                    className="flex-shrink-0 border-slate-200"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-sm font-semibold text-slate-800">Share to Network</Label>
              <div className="grid grid-cols-2 gap-2">
                {shareLinks.map((link) => (
                  <a 
                    key={link.name}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors ${link.color}`}
                  >
                    <link.icon className="w-4 h-4" /> {link.name}
                  </a>
                ))}
              </div>
            </div>

            {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
              <Button 
                onClick={handleNativeShare} 
                variant="outline" 
                className="w-full border-slate-200 text-slate-700 font-semibold mt-2"
              >
                More Sharing Options
              </Button>
            )}
          </div>
        )}

        {activeTab === "qr" && (
          <div className="flex flex-col items-center justify-center py-6 space-y-4">
            <div className="p-4 bg-white border border-slate-200 shadow-sm rounded-2xl">
              <img src={qrCodeUrl} alt="Job QR Code" className="w-48 h-48" />
            </div>
            <p className="text-sm text-slate-500 text-center max-w-[250px]">
              Candidates can scan this code to view the job and apply on their mobile devices.
            </p>
            <Button 
              onClick={() => {
                const link = document.createElement('a');
                link.href = qrCodeUrl;
                link.download = `QR_${job.company.replace(/\s+/g, '_')}_${job.title.replace(/\s+/g, '_')}.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              variant="outline"
              className="mt-2 border-slate-200"
            >
              Download QR Image
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
