"use client"

import { useState, useEffect } from "react"
import { PageHeader } from "@/components/ui/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { 
  Key, 
  Plus, 
  Copy, 
  Check, 
  Trash2, 
  AlertCircle, 
  ExternalLink,
  ShieldCheck,
  Code
} from "lucide-react"

interface ApiKey {
  id: string
  name: string
  keyPrefix: string
  fullKey?: string // Only visible during creation
  scope: "read" | "write"
  createdAt: string
  lastUsed: string
}

export default function ApiKeysPage() {
  const { toast } = useToast()
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [keyName, setKeyName] = useState("")
  const [keyScope, setKeyScope] = useState<"read" | "write">("read")
  
  // States for newly generated key
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<ApiKey | null>(null)
  const [showKeyDialog, setShowKeyDialog] = useState(false)
  
  // Revoke state
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKey | null>(null)
  
  // Copied states for key IDs
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [copiedCurl, setCopiedCurl] = useState(false)

  // Seed / Load keys from localStorage
  useEffect(() => {
    const stored = localStorage.getItem("tb_api_keys")
    if (stored) {
      setKeys(JSON.parse(stored))
    } else {
      const initialKeys: ApiKey[] = [
        {
          id: "key_1",
          name: "Main Production Portal",
          keyPrefix: "tb_live_5a7f9b8c",
          scope: "write",
          createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days ago
          lastUsed: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        },
        {
          id: "key_2",
          name: "Staging Test Env",
          keyPrefix: "tb_test_9c2b4d1a",
          scope: "read",
          createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days ago
          lastUsed: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
        }
      ]
      setKeys(initialKeys)
      localStorage.setItem("tb_api_keys", JSON.stringify(initialKeys))
    }
  }, [])

  const saveKeys = (newKeys: ApiKey[]) => {
    setKeys(newKeys)
    localStorage.setItem("tb_api_keys", JSON.stringify(newKeys))
  }

  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault()
    if (!keyName.trim()) return

    const randomSuffix = Array.from({ length: 32 }, () => 
      Math.random().toString(36).charAt(2)
    ).join("")
    
    const tokenPrefix = keyScope === "write" ? "tb_live_" : "tb_test_"
    const generatedSecret = `${tokenPrefix}${randomSuffix.substring(0, 24)}`
    
    const newKey: ApiKey = {
      id: `key_${Math.random().toString(36).substring(2, 11)}`,
      name: keyName,
      keyPrefix: generatedSecret.substring(0, 12),
      fullKey: generatedSecret,
      scope: keyScope,
      createdAt: new Date().toISOString(),
      lastUsed: "Never"
    }

    const updatedKeys = [...keys, { ...newKey, fullKey: undefined }] // Don't store the full key in the list for security
    saveKeys(updatedKeys)
    
    setNewlyCreatedKey(newKey)
    setKeyName("")
    setKeyScope("read")
    setIsCreateOpen(false)
    setShowKeyDialog(true)
    
    toast({
      title: "API Key Generated",
      description: `Successfully created key "${newKey.name}".`,
    })
  }

  const handleRevokeKey = () => {
    if (!keyToRevoke) return
    const updatedKeys = keys.filter(k => k.id !== keyToRevoke.id)
    saveKeys(updatedKeys)
    setKeyToRevoke(null)
    toast({
      title: "API Key Revoked",
      description: "The API key has been permanently deactivated.",
      variant: "destructive"
    })
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
    toast({
      title: "Copied to Clipboard",
      description: "API key copied successfully.",
    })
  }

  const copyCurlToClipboard = () => {
    const curlCmd = `curl -X GET "https://api.talxbird.io/v1/jobs" \\\n  -H "Authorization: Bearer tb_live_YOUR_API_KEY_HERE" \\\n  -H "Content-Type: application/json"`
    navigator.clipboard.writeText(curlCmd)
    setCopiedCurl(true)
    setTimeout(() => setCopiedCurl(false), 2000)
    toast({
      title: "cURL Command Copied",
      description: "Example cURL command copied to clipboard.",
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title="API Keys" 
        description="Authenticate programmatic requests to the TalxBird developer platform API."
      >
        <Button onClick={() => setIsCreateOpen(true)} className="w-full md:w-auto">
          <Plus className="w-4 h-4 mr-2" /> Generate API Key
        </Button>
      </PageHeader>

      {/* Main Keys Card */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle>Active API Credentials</CardTitle>
          <CardDescription>
            Manage existing developer keys. Keep your credentials secure and never share them in client-side code.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key Name</TableHead>
                <TableHead>Secret Prefix</TableHead>
                <TableHead>Access Scope</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Last Active</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No active API keys found. Click "Generate API Key" to create your first token.
                  </TableCell>
                </TableRow>
              ) : (
                keys.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell className="font-bold text-foreground">{k.name}</TableCell>
                    <TableCell className="font-mono text-xs">
                      <span className="text-muted-foreground">{k.keyPrefix}</span>
                      <span className="text-muted-foreground/40 font-sans">••••••••••••••••</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={k.scope === "write" ? "default" : "secondary"}>
                        {k.scope === "write" ? "Read/Write" : "Read-Only"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(k.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {k.lastUsed === "Never" ? "Never" : new Date(k.lastUsed).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-destructive hover:bg-destructive/10"
                        onClick={() => setKeyToRevoke(k)}
                        title="Revoke Key"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Developer Docs Quickstart */}
      <Card className="border-border/60 shadow-sm bg-muted/20">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Code className="w-5 h-5 text-primary" /> API Integration Quickstart
          </CardTitle>
          <CardDescription>
            You can use TalxBird API keys to query active job postings, check candidate pipeline updates, or submit application form inputs directly from your custom website.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Example request header</Label>
            <div className="relative">
              <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed">
                {`curl -X GET "https://api.talxbird.io/v1/jobs" \\
  -H "Authorization: Bearer tb_live_YOUR_API_KEY_HERE" \\
  -H "Content-Type: application/json"`}
              </pre>
              <Button 
                size="icon" 
                variant="ghost" 
                className="absolute top-2 right-2 text-slate-400 hover:text-slate-200 hover:bg-white/10"
                onClick={copyCurlToClipboard}
              >
                {copiedCurl ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertCircle className="w-4 h-4 text-primary" />
            <span>
              For comprehensive routing and payload specs, please check the general developer portal.
            </span>
            <a 
              href="https://docs.talxbird.io" 
              target="_blank" 
              rel="noreferrer" 
              className="text-primary hover:underline font-bold flex items-center gap-0.5 ml-auto"
            >
              Developer Docs <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Create Key Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <form onSubmit={handleCreateKey}>
            <DialogHeader>
              <DialogTitle>Generate API Key</DialogTitle>
              <DialogDescription>
                Create a new developer token to authorize your external programs.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="key-name">Key Name</Label>
                <Input 
                  id="key-name" 
                  value={keyName} 
                  onChange={(e) => setKeyName(e.target.value)} 
                  placeholder="e.g., WordPress Sourcing Widget"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="scope">Access Scope</Label>
                <select 
                  id="scope"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={keyScope}
                  onChange={(e) => setKeyScope(e.target.value as any)}
                >
                  <option value="read">Read-Only (Access job posts, candidates list)</option>
                  <option value="write">Read/Write (Manage postings, create applicants)</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Generate Secret Key</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Display Newly Generated Secret Key */}
      <Dialog open={showKeyDialog} onOpenChange={setShowKeyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <ShieldCheck className="w-5 h-5" /> API Key Successfully Generated
            </DialogTitle>
            <DialogDescription>
              Please copy your new API key now. For your security, this key will not be displayed again.
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 bg-muted rounded-xl space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-muted-foreground uppercase">Key Secret</Label>
              <div className="flex gap-2">
                <Input 
                  readOnly 
                  value={newlyCreatedKey?.fullKey || ""} 
                  className="font-mono text-sm bg-background"
                />
                <Button 
                  size="icon" 
                  onClick={() => newlyCreatedKey && copyToClipboard(newlyCreatedKey.fullKey || "", "new_key")}
                >
                  {copiedId === "new_key" ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-800 rounded-lg flex items-start gap-2.5 text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Warning:</strong> Treat this key as a password. If compromised, anyone can access your candidate data.
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowKeyDialog(false)}>I have copied it safely</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Confirmation Dialog */}
      <Dialog open={!!keyToRevoke} onOpenChange={(open: boolean) => !open && setKeyToRevoke(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertCircle className="w-5 h-5" /> Revoke API Key
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to revoke "{keyToRevoke?.name}"?
            </DialogDescription>
          </DialogHeader>
          <div className="text-sm text-muted-foreground py-2 leading-relaxed">
            This action is permanent and cannot be undone. Any integrations or scripts currently using this key prefix (<code className="font-mono bg-muted px-1.5 py-0.5 rounded text-foreground">{keyToRevoke?.keyPrefix}</code>) will immediately stop working and receive 401 Unauthorized errors.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKeyToRevoke(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleRevokeKey}>Yes, Revoke Key</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
