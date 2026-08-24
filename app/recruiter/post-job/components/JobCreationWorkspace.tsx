"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useUser, RecruiterProfile } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sparkles,
  Bot,
  Send,
  Paperclip,
  CheckCircle2,
  Trash2,
  MapPin,
  Briefcase,
  Building,
  X,
  Loader2,
  ArrowLeft,
  ChevronRight
} from "lucide-react"
import {
  generateJobFromPrompt,
  generateJobFromDocument,
  JobDraft,
  getEmptyJobDraft
} from "../ai-service"

type Message = {
  id: string;
  role: "user" | "ai" | "system";
  text: string;
}

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Remote"]
const EXPERIENCE_LEVELS = ["Entry Level", "Mid-Level", "Senior", "Lead / Principal"]
const WORK_MODES = ["Remote", "Hybrid", "On-Site"]
const DEPARTMENTS = [
  "Engineering", "Design", "Marketing", "Sales", "Finance", 
  "Human Resources", "Operations", "Product Management", "Data Science", 
  "Cybersecurity", "Other"
]

interface JobCreationWorkspaceProps {
  mode: "ai" | "manual" | "import";
  initialMessage: string;
  triggerUploadOnMount?: boolean;
}

export function JobCreationWorkspace({ mode, initialMessage, triggerUploadOnMount }: JobCreationWorkspaceProps) {
  const router = useRouter()
  const { currentUser, addJob } = useUser()
  
  // Left Panel: AI Chat State
  const [messages, setMessages] = useState<Message[]>([
    { id: "initial", role: "ai", text: initialMessage }
  ])
  const [prompt, setPrompt] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const chatBottomRef = useRef<HTMLDivElement>(null)
  
  // Right Panel: Job Draft State
  const [draft, setDraft] = useState<JobDraft>(getEmptyJobDraft())
  const [isPublishing, setIsPublishing] = useState(false)
  const [error, setError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isProcessing])

  // Redirect non-recruiters
  useEffect(() => {
  }, [currentUser, router])

  // Trigger upload on mount if import mode
  useEffect(() => {
    if (triggerUploadOnMount && fileInputRef.current) {
      // Small timeout to ensure DOM is ready
      setTimeout(() => {
        fileInputRef.current?.click();
      }, 100);
    }
  }, [triggerUploadOnMount]);

  const profile = currentUser?.profile as RecruiterProfile | undefined
  const companyName = profile?.companyName || ((currentUser?.name || "") + "'s Company")

  // ---------------------------------------------------------------------------
  // Validation / Completion logic
  // ---------------------------------------------------------------------------
  const mandatoryFields = [
    { key: "title", label: "Job Title", check: (d: JobDraft) => !!d.title.trim() },
    { key: "department", label: "Department", check: (d: JobDraft) => !!d.department },
    { key: "location", label: "Location", check: (d: JobDraft) => !!d.location.trim() },
    { key: "type", label: "Job Type", check: (d: JobDraft) => !!d.type },
    { key: "description", label: "Description", check: (d: JobDraft) => !!d.description.trim() },
    { key: "requirements", label: "Requirements", check: (d: JobDraft) => d.requirements.length > 0 },
  ];
  
  const completedMandatoryCount = mandatoryFields.filter(f => f.check(draft)).length;
  const isPublishable = completedMandatoryCount === mandatoryFields.length;

  // ---------------------------------------------------------------------------
  // AI Interactions
  // ---------------------------------------------------------------------------
  const handleSendMessage = async () => {
    if (!prompt.trim() || isProcessing) return;
    
    const userText = prompt.trim();
    setPrompt("");
    setMessages(prev => [...prev, { id: Date.now().toString(), role: "user", text: userText }]);
    setIsProcessing(true);

    try {
      const updatedDraft = await generateJobFromPrompt(userText, draft);
      setDraft(updatedDraft);
      
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: "ai", 
        text: mode === "manual" ? "I've suggested some updates based on your request. Feel free to tweak them!" : "I've updated the job posting based on your request. You can review the changes on the right." 
      }]);
    } catch (err) {
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: "system", 
        text: "Failed to generate update. Please try again." 
      }]);
    } finally {
      setIsProcessing(false);
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMessages(prev => [...prev, { 
      id: Date.now().toString(), 
      role: "user", 
      text: `Uploaded document: ${file.name}` 
    }]);
    setIsProcessing(true);

    try {
      const parsedDraft = await generateJobFromDocument(file.name);
      setDraft(parsedDraft);
      
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: "ai", 
        text: `I've successfully parsed ${file.name} and populated the job posting. You can now edit it or ask me to modify sections!` 
      }]);
    } catch (err) {
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: "system", 
        text: "Failed to parse document. Please try again." 
      }]);
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  // ---------------------------------------------------------------------------
  // Inline Draft Handlers
  // ---------------------------------------------------------------------------
  const updateDraft = (field: keyof JobDraft, value: any) => {
    setDraft(prev => ({ ...prev, [field]: value }))
  }

  type ArrayField = "mustHaveSkills" | "niceToHaveSkills" | "requirements" | "responsibilities" | "benefits" | "screeningQuestions" | "certificationsAndLicenses" | "hiringProcess"

  const handleAddArrayItem = (field: ArrayField, value: string) => {
    if (!value.trim() || draft[field].includes(value.trim())) return;
    setDraft(prev => ({ ...prev, [field]: [...prev[field], value.trim()] }));
  }

  const handleRemoveArrayItem = (field: ArrayField, item: string) => {
    setDraft(prev => ({ ...prev, [field]: prev[field].filter(i => i !== item) }));
  }

  // ---------------------------------------------------------------------------
  // Publishing
  // ---------------------------------------------------------------------------
  const handlePublish = async () => {
    setError("");
    if (!isPublishable) {
      setError("Please complete all mandatory fields before publishing.");
      return;
    }

    setIsPublishing(true);

    const serializedScreening = draft.screeningQuestions.length > 0 ? ["--- Screening Questions ---", ...draft.screeningQuestions] : [];
    const serializedCertifications = draft.certificationsAndLicenses.length > 0 ? ["--- Certifications & Licenses ---", ...draft.certificationsAndLicenses] : [];
    const serializedHiringProcess = draft.hiringProcess.length > 0 ? ["--- Hiring Process ---", ...draft.hiringProcess.map((step, i) => `${i+1}. ${step}`)] : [];
    
    const finalRequirements = [
      ...draft.requirements,
      ...serializedCertifications,
      ...serializedHiringProcess,
      ...serializedScreening
    ];

    try {
      let finalDeadline = draft.applicationDeadline;
      if (!finalDeadline) {
        finalDeadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      } else {
        finalDeadline = new Date(finalDeadline).toISOString();
      }

      const result = await addJob({
        title: draft.title,
        company: companyName,
        location: `${draft.location} (${draft.workMode})`,
        type: draft.type as any,
        salary: draft.showSalary ? (draft.salary || "Competitive") : "Competitive (Confidential)",
        department: draft.department,
        description: draft.description,
        requirements: finalRequirements,
        mustHaveSkills: draft.mustHaveSkills,
        niceToHaveSkills: draft.niceToHaveSkills,
        minimumYearsExperience: draft.minimumYearsExperience ? Number(draft.minimumYearsExperience) : null,
        responsibilities: draft.responsibilities,
        benefits: draft.benefits,
        deadline: finalDeadline,
        maxApplicants: draft.maxApplicants ? Number(draft.maxApplicants) : null,
      });

      if (!result) {
        setError("Failed to create job posting.");
        setIsPublishing(false);
        return;
      }
      router.push("/recruiter/jobs");
    } catch (err: any) {
      setError(err?.message || "Failed to publish job.");
      setIsPublishing(false);
    }
  }

  const modeTitle = mode === "ai" ? "AI Creation" : mode === "manual" ? "Manual Creation" : "Import Document";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <DashboardHeader type="recruiter" />
      
      {/* Breadcrumbs and Top Bar */}
      <div className="bg-white border-b border-slate-100 py-3 flex-shrink-0 shadow-sm z-10">
        <div className="max-w-[1600px] mx-auto w-full px-4 flex flex-col gap-3">
          
          {/* Breadcrumb Row */}
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Link href="/recruiter" className="hover:text-emerald-600 transition-colors">Dashboard</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/recruiter/jobs" className="hover:text-emerald-600 transition-colors">Jobs</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/recruiter/post-job" className="hover:text-emerald-600 transition-colors">Create Job</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-800">{modeTitle}</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href="/recruiter/post-job">
                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-slate-800 hover:bg-slate-100">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h1 className="text-xl font-black text-slate-800 tracking-tight">Job Creation</h1>
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row items-center gap-4">
              {/* Job Completion Indicator */}
              <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
                <div className="text-xs font-semibold text-slate-500">
                  Completion: <span className="text-slate-800">{completedMandatoryCount}/{mandatoryFields.length}</span>
                </div>
                <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all ${isPublishable ? 'bg-emerald-500' : 'bg-blue-500'}`}
                    style={{ width: `${(completedMandatoryCount / mandatoryFields.length) * 100}%` }}
                  ></div>
                </div>
              </div>

              {error && <span className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-md">{error}</span>}
              
              <Button 
                onClick={handlePublish}
                disabled={isPublishing || !isPublishable}
                className={`px-6 gap-2 text-xs font-bold h-10 shadow-sm ${
                  isPublishable 
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Publish Job
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Panel Layout */}
      <main className="flex-1 max-w-[1600px] mx-auto w-full p-4 lg:p-6 flex flex-col lg:flex-row gap-6 h-[calc(100vh-140px)] overflow-hidden">
        
        {/* LEFT PANEL: AI Conversation / Copilot */}
        <div className="w-full lg:w-[350px] xl:w-[400px] flex flex-col bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex-shrink-0">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200">
                <Bot className="w-4 h-4 text-emerald-700" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  {mode === "manual" ? "AI Copilot" : "Creation Agent"}
                </h3>
                <p className="text-[10px] font-medium text-emerald-600 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Online
                </p>
              </div>
            </div>
          </div>
          
          <ScrollArea className="flex-1 p-4 bg-slate-50/30">
            <div className="space-y-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    msg.role === "user" 
                      ? "bg-emerald-600 text-white rounded-br-none" 
                      : msg.role === "system"
                      ? "bg-rose-100 text-rose-800 rounded-bl-none text-xs font-semibold"
                      : "bg-white border border-slate-200 text-slate-700 rounded-bl-none shadow-sm"
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              
              {isProcessing && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl rounded-bl-none bg-white border border-slate-200 text-slate-700 px-4 py-3 shadow-sm flex items-center gap-2">
                    <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                    <span className="text-xs font-medium text-slate-500">Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-slate-100 bg-white">
            <div className="relative flex items-center">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileUpload}
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="absolute left-2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-colors z-10 disabled:opacity-50"
                title="Upload Document"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <Textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={mode === "manual" ? "Ask Copilot for suggestions..." : "Type your hiring needs..."}
                className="w-full pl-11 pr-12 py-3 min-h-[50px] max-h-[120px] bg-slate-50 border-slate-200 rounded-2xl resize-none text-sm focus-visible:ring-1 focus-visible:ring-emerald-500"
                disabled={isProcessing}
              />
              <button 
                onClick={handleSendMessage}
                disabled={!prompt.trim() || isProcessing}
                className="absolute right-2 w-8 h-8 flex items-center justify-center text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-full transition-colors z-10"
              >
                <Send className="w-3.5 h-3.5 ml-0.5" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Structured Job Editor */}
        <div className="flex-1 bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col relative">
          <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-slate-50 to-transparent z-0 pointer-events-none"></div>
          
          <ScrollArea className="flex-1 h-full z-10 p-6 lg:p-10 relative">
            <div className={`max-w-3xl mx-auto space-y-8 pb-20 ${isProcessing && !draft.title && mode !== "manual" ? "opacity-50" : ""}`}>
              
              {/* 1. Core Header details */}
              <div className="space-y-4">
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => updateDraft("title", e.target.value)}
                  placeholder="Job Title *"
                  className="w-full text-3xl font-black text-slate-900 placeholder:text-slate-300 bg-transparent border-none focus:outline-none focus:ring-0 p-0"
                />
                
                <div className="flex flex-wrap gap-4 items-center">
                  <div className="flex items-center gap-1.5 text-sm text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                    <Building className="w-4 h-4 text-slate-400" />
                    <select 
                      value={draft.department} 
                      onChange={(e) => updateDraft("department", e.target.value)}
                      className="bg-transparent border-none p-0 focus:ring-0 font-medium text-slate-700 w-[140px] appearance-none cursor-pointer"
                    >
                      <option value="">Department... *</option>
                      {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 text-sm text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <input 
                      type="text" 
                      value={draft.location} 
                      onChange={(e) => updateDraft("location", e.target.value)}
                      placeholder="Location *"
                      className="bg-transparent border-none p-0 focus:ring-0 font-medium text-slate-700 w-[120px]"
                    />
                  </div>
                  
                  <div className="flex items-center gap-1.5 text-sm text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                    <Briefcase className="w-4 h-4 text-slate-400" />
                    <select 
                      value={draft.type} 
                      onChange={(e) => updateDraft("type", e.target.value)}
                      className="bg-transparent border-none p-0 focus:ring-0 font-medium text-slate-700 w-[110px] appearance-none cursor-pointer"
                    >
                      <option value="">Type... *</option>
                      {JOB_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. Key Attributes Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5 bg-slate-50/80 border border-slate-200 rounded-2xl">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Work Mode</span>
                  <select 
                    value={draft.workMode} 
                    onChange={(e) => updateDraft("workMode", e.target.value)}
                    className="w-full bg-transparent border-b border-dashed border-slate-300 pb-1 p-0 focus:ring-0 text-sm font-semibold text-slate-800"
                  >
                    {WORK_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Seniority</span>
                  <select 
                    value={draft.experienceLevel} 
                    onChange={(e) => updateDraft("experienceLevel", e.target.value)}
                    className="w-full bg-transparent border-b border-dashed border-slate-300 pb-1 p-0 focus:ring-0 text-sm font-semibold text-slate-800"
                  >
                    {EXPERIENCE_LEVELS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Min Exp (Yrs)</span>
                  <input 
                    type="number"
                    value={draft.minimumYearsExperience} 
                    onChange={(e) => updateDraft("minimumYearsExperience", e.target.value)}
                    className="w-full bg-transparent border-b border-dashed border-slate-300 pb-1 p-0 focus:ring-0 text-sm font-semibold text-slate-800"
                    placeholder="e.g. 3"
                  />
                </div>
                <div className="space-y-1 relative">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Salary</span>
                  <input 
                    type="text"
                    value={draft.salary} 
                    onChange={(e) => updateDraft("salary", e.target.value)}
                    className="w-full bg-transparent border-b border-dashed border-slate-300 pb-1 p-0 focus:ring-0 text-sm font-semibold text-slate-800"
                    placeholder="e.g. $120k"
                  />
                </div>
              </div>

              {/* 3. Description Section */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
                  Role Description *
                </h3>
                <Textarea 
                  value={draft.description}
                  onChange={(e) => updateDraft("description", e.target.value)}
                  className="min-h-[150px] bg-white border-slate-200 resize-y leading-relaxed text-slate-700"
                  placeholder="Describe the overall role, impact, and team..."
                />
              </div>

              {/* 4. AI Skills Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3 p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl">
                  <h3 className="text-sm font-bold text-emerald-900 flex items-center justify-between">
                    Must-Have Skills
                    <Badge variant="outline" className="bg-white text-[10px] border-emerald-200 text-emerald-700">Critical for AI Matching</Badge>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {draft.mustHaveSkills.map(s => (
                      <span key={s} className="inline-flex items-center gap-1 bg-white border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg text-xs font-semibold shadow-sm">
                        {s}
                        <button onClick={() => handleRemoveArrayItem("mustHaveSkills", s)} className="text-emerald-400 hover:text-emerald-700 ml-1"><X className="w-3 h-3"/></button>
                      </span>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Add Skill (Enter)" 
                      className="bg-transparent border-b border-emerald-200 text-xs w-32 focus:outline-none focus:border-emerald-500 text-emerald-900 placeholder:text-emerald-400"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddArrayItem("mustHaveSkills", e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                  <h3 className="text-sm font-bold text-slate-800">Nice-to-Have Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {draft.niceToHaveSkills.map(s => (
                      <span key={s} className="inline-flex items-center gap-1 bg-white border border-slate-300 text-slate-700 px-2.5 py-1 rounded-lg text-xs font-semibold shadow-sm">
                        {s}
                        <button onClick={() => handleRemoveArrayItem("niceToHaveSkills", s)} className="text-slate-400 hover:text-rose-500 ml-1"><X className="w-3 h-3"/></button>
                      </span>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Add Skill (Enter)" 
                      className="bg-transparent border-b border-slate-300 text-xs w-32 focus:outline-none focus:border-slate-500 text-slate-800 placeholder:text-slate-400"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddArrayItem("niceToHaveSkills", e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* 5. Array Lists Section */}
              <div className="space-y-8">
                {/* Responsibilities */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
                    Key Responsibilities
                  </h3>
                  <div className="space-y-2">
                    {draft.responsibilities.map((r, i) => (
                      <div key={i} className="flex gap-2 group">
                        <div className="mt-1"><div className="w-1.5 h-1.5 bg-slate-400 rounded-full"></div></div>
                        <p className="text-sm text-slate-700 flex-1">{r}</p>
                        <button onClick={() => handleRemoveArrayItem("responsibilities", r)} className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4"/></button>
                      </div>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Add Responsibility..." 
                      className="w-full text-sm bg-transparent border-b border-slate-200 py-1 focus:outline-none focus:border-emerald-500 placeholder:text-slate-300"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddArrayItem("responsibilities", e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Requirements */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
                    Requirements & Qualifications *
                  </h3>
                  <div className="space-y-2">
                    {draft.requirements.map((r, i) => (
                      <div key={i} className="flex gap-2 group">
                        <div className="mt-1"><div className="w-1.5 h-1.5 bg-slate-400 rounded-full"></div></div>
                        <p className="text-sm text-slate-700 flex-1">{r}</p>
                        <button onClick={() => handleRemoveArrayItem("requirements", r)} className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4"/></button>
                      </div>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Add Requirement..." 
                      className="w-full text-sm bg-transparent border-b border-slate-200 py-1 focus:outline-none focus:border-emerald-500 placeholder:text-slate-300"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddArrayItem("requirements", e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Certifications and Licenses */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
                    Certifications & Licenses
                  </h3>
                  <div className="space-y-2">
                    {draft.certificationsAndLicenses.map((c, i) => (
                      <div key={i} className="flex gap-2 group">
                        <div className="mt-1"><div className="w-1.5 h-1.5 bg-slate-400 rounded-full"></div></div>
                        <p className="text-sm text-slate-700 flex-1">{c}</p>
                        <button onClick={() => handleRemoveArrayItem("certificationsAndLicenses", c)} className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4"/></button>
                      </div>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Add Certification or License..." 
                      className="w-full text-sm bg-transparent border-b border-slate-200 py-1 focus:outline-none focus:border-emerald-500 placeholder:text-slate-300"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddArrayItem("certificationsAndLicenses", e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Benefits */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
                    Benefits & Perks
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {draft.benefits.map((b, i) => (
                      <span key={i} className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm">
                        {b}
                        <button onClick={() => handleRemoveArrayItem("benefits", b)} className="text-slate-400 hover:text-rose-500 ml-1"><X className="w-3.5 h-3.5"/></button>
                      </span>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Add Benefit..." 
                      className="bg-transparent border-b border-slate-300 text-sm w-40 focus:outline-none focus:border-emerald-500 text-slate-800 placeholder:text-slate-400"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddArrayItem("benefits", e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Hiring Process */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
                    Hiring Process
                  </h3>
                  <p className="text-xs text-slate-500 mb-2">Let candidates know what to expect (e.g. 1. HR Screen, 2. Technical Interview).</p>
                  <div className="space-y-2">
                    {draft.hiringProcess.map((step, i) => (
                      <div key={i} className="flex gap-2 group items-center">
                        <span className="text-xs font-bold text-slate-400 w-5">{i + 1}.</span>
                        <p className="text-sm text-slate-700 flex-1">{step}</p>
                        <button onClick={() => handleRemoveArrayItem("hiringProcess", step)} className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4"/></button>
                      </div>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Add Process Step..." 
                      className="w-full text-sm bg-transparent border-b border-slate-200 py-1 focus:outline-none focus:border-emerald-500 placeholder:text-slate-300 ml-7"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddArrayItem("hiringProcess", e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Screening Questions */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div>
                    Screening Questions
                  </h3>
                  <div className="space-y-2">
                    {draft.screeningQuestions.map((q, i) => (
                      <div key={i} className="flex gap-2 group">
                        <div className="mt-1"><div className="w-1.5 h-1.5 bg-slate-400 rounded-full"></div></div>
                        <p className="text-sm text-slate-700 flex-1">{q}</p>
                        <button onClick={() => handleRemoveArrayItem("screeningQuestions", q)} className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4"/></button>
                      </div>
                    ))}
                    <input 
                      type="text" 
                      placeholder="+ Add Question..." 
                      className="w-full text-sm bg-transparent border-b border-slate-200 py-1 focus:outline-none focus:border-emerald-500 placeholder:text-slate-300"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddArrayItem("screeningQuestions", e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Application Settings */}
              <div className="border-t border-slate-200 pt-8 mt-8">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
                  <div className="w-1.5 h-4 bg-blue-500 rounded-full"></div>
                  Application Settings
                </h3>
                <div className="grid grid-cols-2 gap-6 bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Application Deadline</label>
                    <input 
                      type="date"
                      value={draft.applicationDeadline}
                      onChange={(e) => updateDraft("applicationDeadline", e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-slate-500 tracking-wider">Max Applicants (Optional)</label>
                    <input 
                      type="number"
                      value={draft.maxApplicants}
                      onChange={(e) => updateDraft("maxApplicants", e.target.value)}
                      placeholder="e.g. 100"
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              </div>

            </div>
          </ScrollArea>
        </div>
      </main>
    </div>
  )
}
