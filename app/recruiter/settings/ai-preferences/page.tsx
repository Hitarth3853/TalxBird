"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/lib/user-context"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Save, 
  Bot,
  BrainCircuit,
  MessageSquare,
  Search
} from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function AIPreferencesPage() {
  const { currentUser, updateProfile } = useUser()
  const [isSaving, setIsSaving] = useState(false)
  const [savedMessage, setSavedMessage] = useState("")
  const [errorMsg, setErrorMsg] = useState("")

  const [aiPrefs, setAiPrefs] = useState({
    autoSummarizeResumes: true,
    aiCandidateRecommendations: true,
    semanticSearch: "hybrid",
    dailyBriefings: false,
    automationLevel: "assistive"
  })

  useEffect(() => {
    if (currentUser) {
      const p = currentUser.profile as any
      const currentPrefs = p?.aiPreferences || {}
      setAiPrefs({
        autoSummarizeResumes: currentPrefs.autoSummarizeResumes ?? true,
        aiCandidateRecommendations: currentPrefs.aiCandidateRecommendations ?? true,
        semanticSearch: currentPrefs.semanticSearch ?? "hybrid",
        dailyBriefings: currentPrefs.dailyBriefings ?? false,
        automationLevel: currentPrefs.automationLevel ?? "assistive"
      })
    }
  }, [currentUser])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setErrorMsg("")
    setSavedMessage("")

    try {
      await updateProfile({
        aiPreferences: aiPrefs
      })
      setSavedMessage("AI preferences updated successfully!")
      setTimeout(() => setSavedMessage(""), 3000)
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update AI preferences")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Preferences</h1>
        <p className="text-muted-foreground mt-1">Configure how TalxBird AI assists your recruitment process.</p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-destructive/20 bg-destructive/10 text-destructive flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}

      {savedMessage && (
        <div className="p-4 rounded-xl border border-success/20 bg-success/10 text-success flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{savedMessage}</p>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Core AI Features */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-emerald-500" />
              Core AI Assistance
            </CardTitle>
            <CardDescription>
              Toggle specific AI capabilities across the platform.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5 max-w-[80%]">
                <Label className="text-base">Auto-Summarize Resumes</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically generate an AI summary and extract key skills when opening a candidate's profile. Uses AI Wallet credits.
                </p>
              </div>
              <Switch 
                checked={aiPrefs.autoSummarizeResumes} 
                onCheckedChange={(c: boolean) => setAiPrefs({...aiPrefs, autoSummarizeResumes: c})} 
              />
            </div>

            <div className="flex items-center justify-between border-t border-border/40 pt-6">
              <div className="space-y-0.5 max-w-[80%]">
                <Label className="text-base">AI Candidate Recommendations</Label>
                <p className="text-sm text-muted-foreground">
                  Allow the Matching Engine to proactively suggest passive candidates for your active job postings.
                </p>
              </div>
              <Switch 
                checked={aiPrefs.aiCandidateRecommendations} 
                onCheckedChange={(c: boolean) => setAiPrefs({...aiPrefs, aiCandidateRecommendations: c})} 
              />
            </div>

            <div className="flex items-center justify-between border-t border-border/40 pt-6">
              <div className="space-y-0.5 max-w-[80%]">
                <Label className="text-base">Daily AI Briefings</Label>
                <p className="text-sm text-muted-foreground">
                  Receive a daily email summary generated by Career Agent highlighting top applicants and urgent tasks.
                </p>
              </div>
              <Switch 
                checked={aiPrefs.dailyBriefings} 
                onCheckedChange={(c: boolean) => setAiPrefs({...aiPrefs, dailyBriefings: c})} 
              />
            </div>

          </CardContent>
        </Card>

        {/* AI Behavior & Tuning */}
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Bot className="w-5 h-5 text-primary" />
              Behavior & Tuning
            </CardTitle>
            <CardDescription>
              Adjust how aggressively the AI operates and how it searches data.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="space-y-3">
              <Label>Automation Level</Label>
              <Select 
                value={aiPrefs.automationLevel} 
                onValueChange={(val: string) => setAiPrefs({...aiPrefs, automationLevel: val})}
              >
                <SelectTrigger className="w-full md:w-2/3">
                  <SelectValue placeholder="Select level..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual (AI only acts when explicitly requested)</SelectItem>
                  <SelectItem value="assistive">Assistive (AI runs in background and provides suggestions)</SelectItem>
                  <SelectItem value="autonomous">Autonomous (AI auto-rejects poor matches and schedules interviews)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground md:w-2/3">
                Autonomous mode requires Enterprise subscription and explicit Organization Owner consent.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-border/40">
              <Label>Candidate Search Mode</Label>
              <Select 
                value={aiPrefs.semanticSearch} 
                onValueChange={(val: string) => setAiPrefs({...aiPrefs, semanticSearch: val})}
              >
                <SelectTrigger className="w-full md:w-2/3">
                  <SelectValue placeholder="Select search mode..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="keyword">Keyword Only (Exact matches, fastest)</SelectItem>
                  <SelectItem value="semantic">Semantic Only (Conceptual matches, explores hidden talent)</SelectItem>
                  <SelectItem value="hybrid">Hybrid (Balanced approach, recommended)</SelectItem>
                </SelectContent>
              </Select>
            </div>

          </CardContent>
          <CardFooter className="bg-secondary/20 border-t border-border/40 py-4">
            <Button type="submit" disabled={isSaving} className="w-full sm:w-auto ml-auto">
              {isSaving ? "Saving..." : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save AI Preferences
                </>
              )}
            </Button>
          </CardFooter>
        </Card>

      </form>
    </div>
  )
}
