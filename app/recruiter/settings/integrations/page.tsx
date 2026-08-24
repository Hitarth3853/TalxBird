"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  CheckCircle2, 
  Cpu, 
  Calendar,
  Mail,
  MessageSquare,
  Github,
  Linkedin,
  RefreshCw
} from "lucide-react"

export default function IntegrationsPage() {
  const [connecting, setConnecting] = useState<string | null>(null)
  const [connected, setConnected] = useState<Record<string, boolean>>({
    google_calendar: true,
    slack: true,
    linkedin: false,
    github: false,
    microsoft_teams: false,
    zoom: false
  })

  const [savedMessage, setSavedMessage] = useState("")

  const handleToggle = (id: string) => {
    setConnecting(id)
    setTimeout(() => {
      setConnected(prev => ({ ...prev, [id]: !prev[id] }))
      setConnecting(null)
      setSavedMessage(`Integration status for ${id.replace('_', ' ')} updated.`)
      setTimeout(() => setSavedMessage(""), 3000)
    }, 1000)
  }

  const integrations = [
    {
      id: "google_calendar",
      name: "Google Calendar",
      description: "Automatically schedule interviews and block out busy times.",
      icon: Calendar,
      category: "Scheduling"
    },
    {
      id: "microsoft_teams",
      name: "Microsoft Teams",
      description: "Generate Teams meeting links for video interviews automatically.",
      icon: MessageSquare,
      category: "Communication"
    },
    {
      id: "slack",
      name: "Slack",
      description: "Receive notifications for new applications and team mentions directly in Slack.",
      icon: MessageSquare,
      category: "Communication"
    },
    {
      id: "zoom",
      name: "Zoom",
      description: "Create Zoom meetings instantly when scheduling candidate interviews.",
      icon: Cpu,
      category: "Communication"
    },
    {
      id: "linkedin",
      name: "LinkedIn Recruiter",
      description: "Sync candidate profiles, InMails, and job postings with LinkedIn.",
      icon: Linkedin,
      category: "Sourcing"
    },
    {
      id: "github",
      name: "GitHub",
      description: "Allow AI to analyze public candidate repositories to verify coding skills.",
      icon: Github,
      category: "Sourcing"
    }
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Integrations</h1>
        <p className="text-muted-foreground mt-1">Connect third-party tools to streamline your recruitment workflow.</p>
      </div>

      {savedMessage && (
        <div className="p-4 rounded-xl border border-success/20 bg-success/10 text-success flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{savedMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {integrations.map((int) => {
          const Icon = int.icon
          const isConnected = connected[int.id]
          const isConnecting = connecting === int.id

          return (
            <Card key={int.id} className={`border-border/60 transition-colors ${isConnected ? 'border-primary/30 bg-primary/[0.02]' : ''}`}>
              <CardContent className="p-6 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
                
                <div className="flex gap-4 items-start">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isConnected ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base flex items-center gap-2">
                      {int.name}
                      {isConnected && <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full">Connected</span>}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">{int.description}</p>
                  </div>
                </div>

                <div className="w-full sm:w-auto">
                  <Button 
                    variant={isConnected ? "outline" : "default"} 
                    className={`w-full sm:w-auto ${isConnected ? 'border-destructive/30 hover:bg-destructive/10 text-destructive' : ''}`}
                    onClick={() => handleToggle(int.id)}
                    disabled={isConnecting}
                  >
                    {isConnecting ? (
                      <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Processing</>
                    ) : isConnected ? (
                      'Disconnect'
                    ) : (
                      'Connect'
                    )}
                  </Button>
                </div>

              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
