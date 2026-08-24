"use client"

import React, { useState, useRef } from "react"
import { useProfileEditor } from "./profile-context"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog"
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger 
} from "@/components/ui/alert-dialog"
import { 
  TrendingUp, ShieldCheck, Mail, Smartphone, FileText, User, Linkedin, Globe, ExternalLink, Download, Upload, Link as LinkIcon, Trash2, Plus, Briefcase, Code, GraduationCap, Palette, Database, BookOpen, X
} from "lucide-react"

export function ProfileAnalytics() {
  const { isEditing, isOwner, profile } = useProfileEditor()
  if (!isOwner || isEditing) return null

  return (
    <Card className="border-border shadow-sm border-t-4 border-t-indigo-500">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-extrabold text-slate-900 flex items-center justify-between">
          <span className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-indigo-500" /> Private Analytics</span>
          <Badge variant="outline" className="text-[10px] bg-slate-50 border-slate-200">Only You</Badge>
        </CardTitle>
        <CardDescription className="text-xs">Your performance over the last 30 days.</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <div className="text-2xl font-black text-slate-800">{profile.analytics.profileViews}</div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">Profile Views</div>
          </div>
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <div className="text-2xl font-black text-slate-800">{profile.analytics.searchAppearances}</div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">Search Hits</div>
          </div>
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <div className="text-2xl font-black text-emerald-600">{profile.analytics.matchScore}%</div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">AI Match Score</div>
          </div>
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <div className="text-2xl font-black text-indigo-600">{profile.analytics.interviewRequests}</div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">Interviews</div>
          </div>
        </div>
        
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-600">Profile Completion</span>
            <span className="text-emerald-600">{profile.analytics.completion}%</span>
          </div>
          <Progress value={profile.analytics.completion} className="h-2 bg-slate-100 [&>div]:bg-emerald-500" />
        </div>
      </CardContent>
    </Card>
  )
}

export function ProfileVerification() {
  const { isEditing } = useProfileEditor()
  if (isEditing) return null

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Trust & Verification
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
            <Mail className="w-4 h-4 text-slate-400" /> Email Verified
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
            <Smartphone className="w-4 h-4 text-slate-400" /> Phone Verified
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
            <FileText className="w-4 h-4 text-slate-400" /> Resume Parsed
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
            <User className="w-4 h-4 text-slate-400" /> ID Verification
          </div>
          <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-600 border-amber-200">Pending</Badge>
        </div>
      </CardContent>
    </Card>
  )
}

function CheckCircle2(props: any) {
  return <ShieldCheck {...props} /> 
}

const PLATFORM_OPTIONS = [
  { id: "linkedin", name: "LinkedIn", icon: Linkedin, color: "text-[#0A66C2]", bg: "bg-[#0A66C2]/10" },
  { id: "github", name: "GitHub", icon: Code, color: "text-slate-800", bg: "bg-slate-100" },
  { id: "website", name: "Portfolio Website", icon: Globe, color: "text-slate-700", bg: "bg-slate-100" },
  { id: "behance", name: "Behance", icon: Briefcase, color: "text-blue-600", bg: "bg-blue-50" },
  { id: "dribbble", name: "Dribbble", icon: Palette, color: "text-pink-500", bg: "bg-pink-50" },
  { id: "kaggle", name: "Kaggle", icon: Database, color: "text-blue-500", bg: "bg-blue-50" },
  { id: "researchgate", name: "ResearchGate", icon: GraduationCap, color: "text-teal-600", bg: "bg-teal-50" },
  { id: "googlescholar", name: "Google Scholar", icon: BookOpen, color: "text-blue-700", bg: "bg-blue-50" },
]

export function ProfileConnectedPlatforms() {
  const { isEditing } = useProfileEditor()
  const [platforms, setPlatforms] = useState([
    { id: "linkedin", name: "LinkedIn", url: "linkedin.com/in/alexs", icon: Linkedin, color: "text-[#0A66C2]", bg: "bg-[#0A66C2]/10" },
    { id: "website", name: "Portfolio Website", url: "alexsterling.dev", icon: Globe, color: "text-slate-700", bg: "bg-slate-100" }
  ])

  const [platformToRemove, setPlatformToRemove] = useState<string | null>(null)
  
  // Modal states
  const [isConnectOpen, setIsConnectOpen] = useState(false)
  const [selectedPlatformDef, setSelectedPlatformDef] = useState<any>(null)
  const [connectUrl, setConnectUrl] = useState("")

  const handleDisconnect = () => {
    if (platformToRemove) {
      setPlatforms(platforms.filter(p => p.id !== platformToRemove))
      setPlatformToRemove(null)
    }
  }

  const handleConnect = () => {
    if (selectedPlatformDef && connectUrl) {
      setPlatforms([...platforms, { ...selectedPlatformDef, url: connectUrl.replace(/^https?:\/\//, '') }])
      setIsConnectOpen(false)
      setSelectedPlatformDef(null)
      setConnectUrl("")
    }
  }

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold">Connected Platforms</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isEditing ? (
          <>
            {platforms.map(p => (
              <div key={p.id} className="flex items-center justify-between p-2 rounded-lg border border-slate-200 bg-slate-50">
                <div className="flex items-center gap-2">
                  <p.icon className={`w-4 h-4 ${p.color}`} />
                  <span className="text-xs font-bold">{p.name}</span>
                </div>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" onClick={() => setPlatformToRemove(p.id)} className="h-6 text-[10px] text-red-500 border-red-200 hover:bg-red-50">Disconnect</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Disconnect {p.name}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will remove {p.name} from your profile. You can always reconnect it later.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDisconnect} className="bg-red-500 hover:bg-red-600">Disconnect</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}

            <Dialog open={isConnectOpen} onOpenChange={setIsConnectOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full text-xs text-emerald-600 mt-2"><Plus className="w-3 h-3 mr-1"/> Add Platform</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Connect a Platform</DialogTitle>
                  <DialogDescription>
                    Add professional networks or portfolios to your profile.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {!selectedPlatformDef ? (
                    <div className="grid grid-cols-2 gap-3">
                      {PLATFORM_OPTIONS.filter(po => !platforms.find(p => p.id === po.id)).map(po => (
                        <Button 
                          key={po.id} 
                          variant="outline" 
                          className="h-auto py-3 justify-start gap-3" 
                          onClick={() => setSelectedPlatformDef(po)}
                        >
                          <po.icon className={`w-5 h-5 ${po.color}`} />
                          <span className="font-semibold text-xs">{po.name}</span>
                        </Button>
                      ))}
                      {PLATFORM_OPTIONS.filter(po => !platforms.find(p => p.id === po.id)).length === 0 && (
                        <p className="text-sm text-slate-500 col-span-2 text-center">All platforms are connected!</p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Button variant="ghost" size="sm" className="-ml-2 h-8" onClick={() => setSelectedPlatformDef(null)}>Back</Button>
                        <div className="flex items-center gap-2 font-bold text-sm">
                          <selectedPlatformDef.icon className={`w-4 h-4 ${selectedPlatformDef.color}`} />
                          Connecting {selectedPlatformDef.name}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Profile URL or Username</Label>
                        <Input 
                          placeholder={`e.g. ${selectedPlatformDef.id}.com/in/yourname`} 
                          value={connectUrl}
                          onChange={e => setConnectUrl(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
                {selectedPlatformDef && (
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsConnectOpen(false)}>Cancel</Button>
                    <Button onClick={handleConnect} disabled={!connectUrl} className="bg-emerald-600 hover:bg-emerald-700">Connect Platform</Button>
                  </DialogFooter>
                )}
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <>
            {platforms.length === 0 && <p className="text-xs text-slate-500 italic">No platforms connected.</p>}
            {platforms.map(p => (
              <a key={p.id} href={`https://${p.url}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg transition-colors group">
                <div className={`w-8 h-8 rounded ${p.bg} flex items-center justify-center shrink-0`}>
                  <p.icon className={`w-4 h-4 ${p.color}`} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-bold text-slate-800">{p.name}</p>
                  <p className="text-[10px] text-slate-500 truncate">{p.url}</p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 shrink-0" />
              </a>
            ))}
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function ProfileResume() {
  const { isEditing } = useProfileEditor()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [resumeData, setResumeData] = useState<{ filename: string, timestamp: string } | null>({
    filename: "Resume.pdf",
    timestamp: "Updated 2 days ago"
  })
  
  const [isDeleting, setIsDeleting] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setResumeData({
        filename: file.name,
        timestamp: "Updated just now"
      })
    }
  }

  const handleDelete = () => {
    setResumeData(null)
    setIsDeleting(false)
  }

  return (
    <Card className="border-border shadow-sm">
      <CardContent className="p-4 flex flex-col gap-3">
        {resumeData ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 overflow-hidden cursor-pointer group" onClick={() => setIsPreviewOpen(true)}>
                <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0 group-hover:bg-red-100 transition-colors">
                  <FileText className="w-5 h-5 text-red-500" />
                </div>
                <div className="overflow-hidden">
                  <h4 className="text-sm font-bold text-slate-900 truncate group-hover:text-emerald-600 transition-colors">{resumeData.filename}</h4>
                  <p className="text-[10px] text-slate-500">{resumeData.timestamp}</p>
                </div>
              </div>
              {!isEditing && (
                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-emerald-600 shrink-0">
                  <Download className="w-4 h-4" />
                </Button>
              )}
            </div>
            
            {isEditing && (
              <div className="flex items-center gap-2 mt-2 pt-3 border-t border-slate-100">
                <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileChange} accept=".pdf,.doc,.docx" />
                <Button size="sm" variant="outline" className="w-full text-xs h-8" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-3 h-3 mr-1" /> Replace
                </Button>
                
                <AlertDialog open={isDeleting} onOpenChange={setIsDeleting}>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="ghost" className="text-xs h-8 text-red-500 hover:text-red-600 hover:bg-red-50">
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Resume?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to remove your resume? This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
            
            {/* Resume Preview Modal */}
            <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
              <DialogContent className="sm:max-w-3xl h-[80vh] flex flex-col p-0 overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-white z-10">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-red-500" />
                    <h3 className="font-bold text-slate-900">{resumeData.filename}</h3>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setIsPreviewOpen(false)}><X className="w-4 h-4" /></Button>
                </div>
                <div className="flex-1 bg-slate-100 overflow-y-auto p-4 md:p-8 flex items-start justify-center">
                  {/* Mock PDF Resume Document */}
                  <div className="bg-white w-full max-w-[210mm] min-h-[297mm] shadow-xl p-8 md:p-12 text-sm text-slate-800 space-y-6 rounded-sm">
                    <div className="text-center border-b-2 border-slate-800 pb-6 mb-6">
                      <h1 className="text-3xl font-black uppercase tracking-widest text-slate-900 mb-2">Alex Sterling</h1>
                      <p className="text-slate-600 flex justify-center gap-4 flex-wrap text-xs font-semibold">
                        <span>alex.sterling@example.com</span>
                        <span>•</span>
                        <span>(555) 123-4567</span>
                        <span>•</span>
                        <span>San Francisco, CA</span>
                        <span>•</span>
                        <span>linkedin.com/in/alexs</span>
                      </p>
                    </div>
                    
                    <div className="space-y-4">
                      <h2 className="text-lg font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">Professional Summary</h2>
                      <p className="text-slate-700 leading-relaxed">
                        Results-driven Senior Full Stack Engineer with over 6 years of experience designing and implementing scalable web applications. Proven track record of improving system performance, mentoring junior developers, and leading successful product launches.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <h2 className="text-lg font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">Experience</h2>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between items-baseline">
                          <h3 className="font-bold text-slate-900">Senior Full Stack Developer</h3>
                          <span className="font-semibold text-slate-500 text-xs">Jan 2021 - Present</span>
                        </div>
                        <p className="text-slate-600 font-semibold italic text-xs">TechNova Solutions</p>
                        <ul className="list-disc list-inside text-slate-700 space-y-1.5 pt-1 pl-2 text-xs leading-relaxed">
                          <li>Architected and developed a microservices-based SaaS platform serving 50k+ daily active users.</li>
                          <li>Reduced application load times by 40% through code splitting, caching strategies, and database query optimization.</li>
                          <li>Led a team of 4 developers in the successful migration of a legacy Angular application to React and Next.js.</li>
                        </ul>
                      </div>
                      
                      <div className="space-y-2 pt-2">
                        <div className="flex justify-between items-baseline">
                          <h3 className="font-bold text-slate-900">Software Engineer</h3>
                          <span className="font-semibold text-slate-500 text-xs">Jun 2018 - Dec 2020</span>
                        </div>
                        <p className="text-slate-600 font-semibold italic text-xs">Innovatech Inc.</p>
                        <ul className="list-disc list-inside text-slate-700 space-y-1.5 pt-1 pl-2 text-xs leading-relaxed">
                          <li>Developed RESTful APIs using Node.js and Express, supporting the main consumer-facing mobile application.</li>
                          <li>Implemented CI/CD pipelines using GitHub Actions, reducing deployment time by 60%.</li>
                          <li>Collaborated closely with UX designers to ensure pixel-perfect implementation of new product features.</li>
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-4 pt-2">
                      <h2 className="text-lg font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">Education</h2>
                      <div className="flex justify-between items-baseline">
                        <div>
                          <h3 className="font-bold text-slate-900">B.S. in Computer Science</h3>
                          <p className="text-slate-600 text-xs mt-1">University of Technology</p>
                        </div>
                        <span className="font-semibold text-slate-500 text-xs">May 2018</span>
                      </div>
                    </div>

                    <div className="space-y-4 pt-2">
                      <h2 className="text-lg font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">Skills</h2>
                      <div className="grid grid-cols-2 gap-2 text-slate-700 text-xs font-medium">
                        <p><span className="font-bold text-slate-900">Languages:</span> JavaScript, TypeScript, Python, SQL</p>
                        <p><span className="font-bold text-slate-900">Frameworks:</span> React, Next.js, Node.js, Express</p>
                        <p><span className="font-bold text-slate-900">Databases:</span> PostgreSQL, MongoDB, Redis</p>
                        <p><span className="font-bold text-slate-900">Tools:</span> Git, Docker, AWS, Figma</p>
                      </div>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2">
              <FileText className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-sm font-bold text-slate-700">No Resume Uploaded</p>
            {isEditing && (
              <>
                <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileChange} accept=".pdf,.doc,.docx" />
                <Button size="sm" onClick={() => fileInputRef.current?.click()} className="mt-3 bg-emerald-600 hover:bg-emerald-700">
                  <Upload className="w-3 h-3 mr-1" /> Upload Resume
                </Button>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
