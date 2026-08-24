"use client"

import { useState, useEffect } from "react"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  Download, 
  CheckCircle2, 
  AlertTriangle,
  FileText,
  Clock,
  ShieldAlert
} from "lucide-react"

export default function PrivacyPage() {
  const [exports, setExports] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  useEffect(() => {
    fetchExports()
  }, [])

  const fetchExports = async () => {
    setLoading(true)
    try {
      const data = await apiClient.get("/privacy/exports")
      if (data) {
        setExports(data)
      }
    } catch (err) {
      console.error("Failed to fetch exports", err)
    } finally {
      setLoading(false)
    }
  }

  const handleRequestExport = async () => {
    setExporting(true)
    setMessage(null)
    try {
      const data = await apiClient.post("/privacy/export")
      if (data) {
        setMessage({ type: 'success', text: data.message })
        fetchExports()
      }
    } catch (err) {
      setMessage({ type: 'error', text: "Network error occurred." })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Data Export & Privacy</h1>
        <p className="text-muted-foreground mt-1">Manage your data and download a copy of your information.</p>
      </div>

      {message && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 ${
          message.type === 'success'
            ? "border-success/20 bg-success/10 text-success" 
            : "border-destructive/20 bg-destructive/10 text-destructive"
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}

      {/* Data Export Card */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Download className="w-5 h-5 text-primary" />
            Export Account Data
          </CardTitle>
          <CardDescription>
            Request a copy of your personal data, AI preferences, and organization settings. 
            This process may take a few minutes. You will receive an email when it's ready.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-secondary/40 rounded-lg p-4 text-sm text-muted-foreground border border-border/40">
            <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4" /> What's included?
            </h4>
            <ul className="list-disc pl-5 space-y-1">
              <li>Recruiter profile information and preferences</li>
              <li>Organization details and workspace settings</li>
              <li>AI configurations and tuning history</li>
              <li>Security audit logs and active session history</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="bg-secondary/20 border-t border-border/40 py-4">
          <Button onClick={handleRequestExport} disabled={exporting} className="w-full sm:w-auto ml-auto">
            {exporting ? "Requesting..." : "Request Data Archive"}
          </Button>
        </CardFooter>
      </Card>

      {/* Previous Exports */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Recent Export Requests
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : exports.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recent export requests.</p>
          ) : (
            <div className="space-y-3">
              {exports.map((exp) => (
                <div key={exp.id} className="flex items-center justify-between p-3 rounded-lg border border-border/60">
                  <div>
                    <p className="font-medium text-sm flex items-center gap-2">
                      Data Archive
                      <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                        exp.status === 'COMPLETED' ? 'bg-success/10 text-success' : 'bg-secondary text-muted-foreground'
                      }`}>
                        {exp.status}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Requested on {new Date(exp.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" disabled={exp.status !== 'COMPLETED'}>
                    Download
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>


    </div>
  )
}
