"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { NavigationService } from "@/lib/navigation-service"
import { ROUTES } from "@/lib/routes"
import { Button } from "@/components/ui/button"
import { motion, AnimatePresence } from "framer-motion"
import { CosmicBackground } from "@/components/cosmic-background"
import { PublicHeader } from "@/components/public-header"
import { PublicFooter } from "@/components/public-footer"
import { OnboardingModal } from "@/components/onboarding-modal"
import { 
  Briefcase, 
  Users, 
  FileText, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2,
  Building2,
  TrendingUp,
  Shield,
  Search,
  ChevronDown,
  Menu,
  X,
  Target,
  Database,
  Cpu,
  Fingerprint,
  Lock,
  Globe,
  Plus,
  Minus,
  Megaphone,
  Laptop,
  Heart,
  MessageCircle,
  Mail,
  Star,
  Activity,
  Zap,
  Brain
} from "lucide-react"

// --- Custom Accordion FAQ Component ---
function AccordionItem({ 
  question, 
  answer, 
  isOpen, 
  onToggle 
}: { 
  question: string 
  answer: string 
  isOpen: boolean 
  onToggle: () => void 
}) {
  return (
    <div className="border border-white/12 bg-white/8 backdrop-blur-[24px] rounded-[10px] overflow-hidden mb-3 hover:bg-white/12 hover:border-white/16 hover:shadow-[0_12px_48px_rgba(0,0,0,0.4)] transition-all duration-300">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-5 text-left text-[#f2f2f5] hover:text-[#67e8f9] transition-colors font-bold text-base focus:outline-none"
      >
        <span>{question}</span>
        <ChevronDown className={`h-5 w-5 text-slate-400 flex-shrink-0 transition-transform duration-300 ${isOpen ? "rotate-180 text-[#67e8f9]" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <div className="p-5 pt-0 text-slate-400 leading-relaxed text-sm border-t border-white/5 bg-black/20">
              {answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function LandingPage() {
  const { currentUser } = useUser()
  const router = useRouter()

  // Navigation Dropdown States
  const [activeDropdown, setActiveDropdown] = useState<"talent" | "hiring" | "organizations" | "aiPlatform" | "resources" | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileOpenSection, setMobileOpenSection] = useState<"talent" | "hiring" | "organizations" | "aiPlatform" | "resources" | null>(null)
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false)

  // Segment Tab States
  const [activeSegmentTab, setActiveSegmentTab] = useState<"applicants" | "recruiters" | "organizations" | "advertisers">("applicants")
  
  // FAQ Tab States
  const [activeFaqTab, setActiveFaqTab] = useState<"applicants" | "recruiters" | "organizations" | "security">("applicants")
  const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(null)

  // Search Fields
  const [searchQuery, setSearchQuery] = useState("")
  const [searchLocation, setSearchLocation] = useState("")

  // Live Database Jobs
  const [liveJobs, setLiveJobs] = useState<any[]>([])
  const [loadingJobs, setLoadingJobs] = useState(true)

  useEffect(() => {
    async function fetchJobs() {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"}/jobs`)
        if (response.ok) {
          const data = await response.json()
          setLiveJobs(data.slice(0, 3))
        }
      } catch (err) {
        console.error("Failed to load live jobs:", err)
      } finally {
        setLoadingJobs(false)
      }
    }
    fetchJobs()
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    let url = "/jobs"
    const params = []
    if (searchQuery.trim()) params.push(`q=${encodeURIComponent(searchQuery.trim())}`)
    if (searchLocation.trim()) params.push(`l=${encodeURIComponent(searchLocation.trim())}`)
    if (params.length > 0) url += `?${params.join("&")}`
    router.push(url)
  }

  // Accordion FAQ Data
  const faqData = {
    applicants: [
      { question: "How do I create my profile?", answer: "Sign up as an applicant and configure your details. The Career DNA agent will automatically index your profile components." },
      { question: "What is Career DNA?", answer: "Career DNA is a structured representation of your skills, experiences, and potential, analyzed semantically by our AI agents." },
      { question: "How does the AI career agent work?", answer: "It runs in the background analyzing market alignments, scouting relevant openings, and preparing mock interview setups." },
      { question: "Can I apply to multiple jobs?", answer: "Yes, you can save and submit applications to any matching position with one-click submissions." },
      { question: "How do I improve my profile?", answer: "The Career DNA dashboard highlights skill gaps and recommends target projects to optimize matching scores." },
      { question: "What if I don't have experience?", answer: "The platform evaluates academic credentials, personal projects, and verified capabilities to map your fit." },
      { question: "Is my data private?", answer: "Absolutely. Candidates have absolute authority to hide, share, or withdraw resume files instantly." },
      { question: "How are jobs matched to me?", answer: "Our semantic search indexes verify overlaps in tech stack, work style intent, and competency metrics." }
    ],
    recruiters: [
      { question: "How does the AI screen resumes?", answer: "It translates natural language search requirements and maps resume semantic meanings directly, generating instant fit breakdowns." },
      { question: "Can I customize the evaluation criteria?", answer: "Yes, you can edit required skills, preferred tech stack, and set weights for cultural fit and experience level." },
      { question: "How do we collaborate on candidates?", answer: "Leave notes directly on candidate profiles, track progress in shared columns, and sync evaluation feedback." }
    ],
    organizations: [
      { question: "What are Enterprise Workspaces?", answer: "A multi-layered company hub allowing you to oversee multiple branches, divisions, and team structures from one workspace." },
      { question: "How does the AI Wallet work?", answer: "Organizations allocate recruiter seat budgets and centralize spending for automated AI resume screenings and job creations." }
    ],
    security: [
      { question: "Is TalxBird GDPR compliant?", answer: "Yes, we implement complete data deletion commands, transparent AI matching parameters, and isolated data containers." },
      { question: "What encryption standards are used?", answer: "We enforce AES-256 encryption at rest, TLS 1.3 in transit, and multi-factor auth (MFA) protocols." }
    ]
  }

  return (
    <div className="min-h-screen bg-[#0a0a14] text-[#f2f2f5] overflow-x-hidden relative font-sans">
      {/* Three.js GPU Cosmic Background */}
      <CosmicBackground />

      <PublicHeader onGetStarted={() => setOnboardingModalOpen(true)} />

      {/* HERO SECTION */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center z-10 px-4 pt-32 pb-12">
        <div className="container max-w-5xl mx-auto flex flex-col items-center">
          
          {/* AI Badge */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/8 backdrop-blur-[24px] border border-[#67e8f9]/30 text-sm font-semibold text-[#67e8f9] mb-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
          >
            <span className="w-2 h-2 rounded-full bg-[#a855f7] animate-pulse" />
            <span>AI-Powered Hiring Ecosystem</span>
          </motion.div>

          {/* Main Headline */}
          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight mb-8 max-w-4xl text-balance leading-[1.15]"
          >
            Your AI Operating System<br />
            <span className="bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
              for Modern Hiring
            </span>
          </motion.h1>

          {/* Supporting Paragraph */}
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-base sm:text-lg md:text-xl text-slate-400 mb-12 max-w-3xl text-balance leading-[1.6]"
          >
            TalxBird connects applicants, recruiters, organizations, and AI agents into one intelligent hiring ecosystem. Discover opportunities, build teams, and scale with AI-powered precision.
          </motion.p>

          {/* CTA Buttons Row */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="flex flex-col sm:flex-row items-center gap-4 mb-10 w-full justify-center"
          >
            <Link href="/register?role=recruiter">
              <Button className="w-full sm:w-auto h-12 px-8 rounded-xl bg-gradient-to-r from-[#67e8f9] to-[#a855f7] hover:scale-105 hover:shadow-xl hover:shadow-cyan-500/10 text-black font-bold transition-all duration-300">
                Hire Talent
              </Button>
            </Link>
            <Link href="/register?role=applicant">
              <Button variant="outline" className="w-full sm:w-auto h-12 px-8 rounded-xl border-2 border-[#67e8f9] hover:bg-[#67e8f9] hover:text-black backdrop-blur-md text-[#67e8f9] font-bold transition-all duration-300 hover:scale-105">
                Find Your Next Opportunity
              </Button>
            </Link>
          </motion.div>


          {/* Live Job Search Bar */}
          <motion.form 
            onSubmit={handleSearchSubmit}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="w-full max-w-3xl p-4 rounded-2xl border border-white/12 bg-[#13112c]/40 backdrop-blur-[24px] flex flex-col gap-4 shadow-[0_8px_32px_rgba(0,0,0,0.5)] focus-within:border-[#67e8f9]/50 transition-all duration-300"
          >
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="w-full md:w-[60%] flex items-center gap-2 bg-[#0c0a1f]/60 border border-white/5 rounded-xl px-4 py-3">
                <Search className="h-5 w-5 text-slate-500 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Job title, keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent border-none text-[#f2f2f5] placeholder-slate-500 focus:outline-none focus:ring-0 text-sm"
                />
              </div>
              
              <div className="w-full md:w-[40%] flex items-center gap-2 bg-[#0c0a1f]/60 border border-white/5 rounded-xl px-4 py-3">
                <Globe className="h-5 w-5 text-slate-500 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Location..."
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  className="w-full bg-transparent border-none text-[#f2f2f5] placeholder-slate-500 focus:outline-none focus:ring-0 text-sm"
                />
              </div>
              
              <Button 
                type="submit"
                className="w-full md:w-auto h-12 rounded-xl bg-gradient-to-r from-[#67e8f9] to-[#a855f7] hover:scale-105 text-black border-none font-bold px-8 transition-transform flex items-center justify-center gap-2"
              >
                <Zap className="h-4 w-4 fill-black" /> Search
              </Button>
            </div>
            <div className="text-xs text-slate-500 flex items-center justify-center gap-1.5">
              <Database className="h-3.5 w-3.5" /> Powered by AI-Semantic Matching
            </div>
          </motion.form>

          {/* Mouse scroll icon */}
          <div className="mt-12 flex justify-center animate-bounce">
            <div className="w-6 h-10 rounded-full border-2 border-slate-500 flex justify-center p-1">
              <div className="w-1.5 h-3 bg-slate-500 rounded-full" />
            </div>
          </div>
        </div>
      </section>

      {/* AI ECOSYSTEM SECTION */}
      <section className="py-20 md:py-24 relative z-10 max-w-7xl mx-auto px-4 overflow-hidden">
        <div className="text-center mb-16">
          <motion.h2 
            initial={{ opacity: 0, y: -20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-[44px] font-bold tracking-tight mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent leading-tight"
          >
            AI-Powered Hiring<br />Intelligence
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-base sm:text-lg text-slate-400 max-w-3xl mx-auto leading-relaxed"
          >
            Six specialized AI agents working together to revolutionize every aspect of hiring, creating an intelligent ecosystem that understands talent, opportunities, and organizations.
          </motion.p>
        </div>

        <div className="relative">
          {/* Animated Connecting SVG Lines (Desktop Only) */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none hidden md:block" style={{ zIndex: 0 }}>
            <motion.path 
              d="M 16.6% 25% L 50% 25% L 83.3% 25% L 83.3% 75% L 50% 75% L 16.6% 75% Z"
              fill="none"
              stroke="#67e8f9"
              strokeWidth="1.5"
              strokeOpacity="0.2"
              strokeDasharray="10 15"
              animate={{ strokeDashoffset: [-40, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
            />
            <motion.path 
              d="M 50% 25% L 50% 75% M 16.6% 25% L 50% 75% M 83.3% 25% L 50% 75%"
              fill="none"
              stroke="#67e8f9"
              strokeWidth="1"
              strokeOpacity="0.15"
              strokeDasharray="5 10"
              animate={{ strokeDashoffset: [0, 30] }}
              transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
            />
          </svg>

          {/* Cards Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
            {[
              {
                title: "Career Agent",
                desc: "AI-powered career guidance helping applicants navigate opportunities and optimize their profiles",
                icon: Sparkles,
                boxColor: "from-cyan-500/20 to-blue-500/20 border-cyan-500/40 text-cyan-400",
                glow: "hover:shadow-[0_0_30px_rgba(103,232,249,0.1)]"
              },
              {
                title: "Resume Selection Agent",
                desc: "Intelligent resume parsing and semantic understanding for precise talent matching",
                icon: Brain,
                boxColor: "from-purple-500/20 to-indigo-500/20 border-purple-500/40 text-purple-400",
                glow: "hover:shadow-[0_0_30px_rgba(168,85,247,0.1)]"
              },
              {
                title: "Talent Evaluation Agent",
                desc: "AI-driven candidate assessment providing objective talent evaluation insights",
                icon: TrendingUp,
                boxColor: "from-pink-500/20 to-rose-500/20 border-pink-500/40 text-pink-400",
                glow: "hover:shadow-[0_0_30px_rgba(249,115,198,0.1)]"
              },
              {
                title: "Job Creation Agent",
                desc: "Automated job description generation and optimization for maximum reach",
                icon: Briefcase,
                boxColor: "from-cyan-500/20 to-blue-500/20 border-cyan-500/40 text-cyan-400",
                glow: "hover:shadow-[0_0_30px_rgba(103,232,249,0.1)]"
              },
              {
                title: "Company Intelligence Agent",
                desc: "Real-time company insights and market analysis for informed hiring decisions",
                icon: Building2,
                boxColor: "from-purple-500/20 to-indigo-500/20 border-purple-500/40 text-purple-400",
                glow: "hover:shadow-[0_0_30px_rgba(168,85,247,0.1)]"
              },
              {
                title: "Organization Intelligence Agent",
                desc: "Enterprise-level analytics and organizational hiring intelligence dashboards",
                icon: Database,
                boxColor: "from-pink-500/20 to-rose-500/20 border-pink-500/40 text-pink-400",
                glow: "hover:shadow-[0_0_30px_rgba(249,115,198,0.1)]"
              }
            ].map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={`group rounded-2xl border border-white/10 bg-[#0d0b1a]/95 backdrop-blur-[24px] p-8 h-80 flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:bg-white/8 hover:border-white/16 ${card.glow}`}
              >
                <div>
                  {/* Rotated icon box */}
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.boxColor} border rotate-12 flex items-center justify-center mb-6 group-hover:rotate-0 transition-transform duration-300 flex-shrink-0`}>
                    <card.icon className="h-5 w-5 -rotate-12 group-hover:rotate-0 transition-transform duration-300" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-white mb-3 group-hover:text-[#67e8f9] transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#67e8f9] opacity-0 group-hover:opacity-100 transition-opacity">
                  Learn more <ArrowRight className="h-3 w-3" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* USER SEGMENTS SECTION */}
      <section className="py-20 md:py-24 relative z-10 max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <motion.h2 
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-[44px] font-bold tracking-tight mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent"
          >
            Built for Every Role
          </motion.h2>
        </div>

        {/* Tab Selection */}
        <div className="flex justify-center mb-16">
          <div className="p-1 rounded-full border border-white/12 bg-white/4 backdrop-blur-[24px] flex flex-wrap justify-center gap-1">
            {(["applicants", "recruiters", "organizations", "advertisers"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveSegmentTab(tab)}
                className={`px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold capitalize transition-all duration-300 hover:scale-105 ${
                  activeSegmentTab === tab 
                    ? "bg-[#67e8f9] text-black shadow-md shadow-cyan-500/10" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Tab Panel */}
        <div className="min-h-[450px]">
          {activeSegmentTab === "applicants" && (
            <div className="grid lg:grid-cols-10 gap-12 items-center">
              <div className="lg:col-span-6">
                <h3 className="text-3xl font-bold text-white mb-6">For Applicants</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    "Career DNA Analysis - Personalized career paths",
                    "AI Career Agent - Real-time guidance",
                    "Resume Intelligence - Smart resume optimization",
                    "Profile Health Score - Completeness metrics",
                    "Semantic Job Matching - AI-powered discovery",
                    "Personalized Recommendations - Curated jobs"
                  ].map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[#67e8f9] flex-shrink-0 mt-0.5" />
                      <span className="text-slate-300 text-sm leading-relaxed">{feat}</span>
                    </div>
                  ))}
                </div>
                <Link href="/register?role=applicant">
                  <Button className="mt-8 rounded-xl bg-gradient-to-r from-[#67e8f9] to-[#a855f7] text-black font-bold px-8 h-12 hover:scale-105 transition-transform duration-300">
                    Get Started
                  </Button>
                </Link>
              </div>

              {/* Dynamic Job Preview */}
              <div className="lg:col-span-4 rounded-xl border border-white/12 bg-white/8 backdrop-blur-[24px] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(103,232,249,0.15)] transition-all duration-300">
                <h4 className="font-bold text-white text-base mb-6 flex items-center justify-between">
                  <span>Candidate DNA Preview</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-[#67e8f9] animate-ping" />
                </h4>
                {loadingJobs ? (
                  <div className="space-y-4 animate-pulse">
                    {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white/5 rounded-lg border border-white/5" />)}
                  </div>
                ) : liveJobs.length === 0 ? (
                  <div className="text-center py-8 bg-black/20 border border-dashed border-white/10 rounded-lg">
                    <Briefcase className="h-8 w-8 text-slate-500 mx-auto mb-2" />
                    <p className="text-xs text-slate-400">Database offline. Start backend to view jobs.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {liveJobs.map(job => (
                      <Link 
                        key={job.id} 
                        href={ROUTES.JOB_DETAIL_PUBLIC(job.id)}
                        className="block p-4 rounded-lg border border-white/10 bg-black/10 hover:bg-black/30 transition-all group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="font-bold text-sm text-white group-hover:text-[#67e8f9] transition-colors">{job.title}</span>
                            <span className="text-xs text-slate-500 block mt-1">{job.company}</span>
                          </div>
                          <span className="text-[10px] font-bold text-[#67e8f9] bg-[#67e8f9]/10 border border-[#67e8f9]/30 px-2 py-0.5 rounded-full capitalize">{job.type}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSegmentTab === "recruiters" && (
            <div className="grid lg:grid-cols-10 gap-12 items-center">
              <div className="lg:col-span-6">
                <h3 className="text-3xl font-bold text-white mb-6">For Recruiters</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    "AI Resume Selection - Automated screening",
                    "Talent Evaluation - Candidate assessments",
                    "Pipeline Management - Organize and track",
                    "Collaboration Tools - Shared workflows",
                    "Interview Intelligence - Insights & guides",
                    "Hiring Analytics - Metrics & reports"
                  ].map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[#a855f7] flex-shrink-0 mt-0.5" />
                      <span className="text-slate-300 text-sm leading-relaxed">{feat}</span>
                    </div>
                  ))}
                </div>
                <Link href="/register?role=recruiter">
                  <Button className="mt-8 rounded-xl bg-gradient-to-r from-[#a855f7] to-[#f973c6] text-black font-bold px-8 h-12 hover:scale-105 transition-transform duration-300">
                    Get Started
                  </Button>
                </Link>
              </div>

              {/* Mock Dashboard Preview */}
              <div className="lg:col-span-4 rounded-xl border border-white/12 bg-white/8 backdrop-blur-[24px] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(168,85,247,0.15)] transition-all duration-300">
                <h4 className="font-bold text-white text-base mb-6">Evaluation Dashboard</h4>
                <div className="space-y-3">
                  {[
                    { name: "John Doe", role: "DevOps Engineer", score: 92 },
                    { name: "Jane Smith", role: "UX Architect", score: 87 },
                    { name: "Bob Johnson", role: "AI Research Scientist", score: 81 }
                  ].map((cand, idx) => (
                    <div key={idx} className="p-3 bg-black/10 border border-white/10 rounded-lg flex items-center justify-between">
                      <div>
                        <span className="text-sm font-bold text-white">{cand.name}</span>
                        <span className="text-xs text-slate-500 block">{cand.role}</span>
                      </div>
                      <span className="text-xs font-bold text-[#a855f7] bg-[#a855f7]/10 px-2 py-1 rounded border border-[#a855f7]/30">
                        {cand.score}% Match
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSegmentTab === "organizations" && (
            <div className="grid lg:grid-cols-10 gap-12 items-center">
              <div className="lg:col-span-6">
                <h3 className="text-3xl font-bold text-white mb-6">For Organizations</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    "Enterprise Workspaces - Multi-branch hierarchies",
                    "Departments & Teams - Structure control",
                    "Role-Based Access Control - Secure access permissions",
                    "AI Wallet - Allocation & audit controls",
                    "Centralized Analytics - Platform metrics",
                    "Audit Logs - Compliance logging tracking"
                  ].map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[#f973c6] flex-shrink-0 mt-0.5" />
                      <span className="text-slate-300 text-sm leading-relaxed">{feat}</span>
                    </div>
                  ))}
                </div>
                <Link href="/pricing">
                  <Button className="mt-8 rounded-xl bg-gradient-to-r from-[#67e8f9] to-[#f973c6] text-black font-bold px-8 h-12 hover:scale-105 transition-transform duration-300">
                    Get Started
                  </Button>
                </Link>
              </div>

              {/* Mock Dashboard Preview */}
              <div className="lg:col-span-4 rounded-xl border border-white/12 bg-white/8 backdrop-blur-[24px] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(249,115,198,0.15)] transition-all duration-300">
                <h4 className="font-bold text-white text-base mb-6">Workspace Departments</h4>
                <div className="space-y-2">
                  <div className="p-3 bg-black/10 border border-white/10 rounded-lg flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Engineering Dept</span>
                    <span className="text-xs text-slate-500">14 Active seats</span>
                  </div>
                  <div className="p-3 bg-black/10 border border-white/10 rounded-lg flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Design & UX Dept</span>
                    <span className="text-xs text-slate-500">6 Active seats</span>
                  </div>
                  <div className="p-3 bg-black/10 border border-white/10 rounded-lg flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Finance Operations</span>
                    <span className="text-xs text-slate-500">4 Active seats</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSegmentTab === "advertisers" && (
            <div className="grid lg:grid-cols-10 gap-12 items-center">
              <div className="lg:col-span-6">
                <h3 className="text-3xl font-bold text-white mb-6">For Advertisers</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    "Campaign Builder - Smooth ad creation",
                    "Audience Targeting - Target filters matching jobs",
                    "Performance Analytics - CTR metrics graphs",
                    "A/B Testing - Test ad descriptions & copy",
                    "Budget Management - Spending controls limits",
                    "Sponsored Job Promotions - Dashboard ad placement"
                  ].map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[#67e8f9] flex-shrink-0 mt-0.5" />
                      <span className="text-slate-300 text-sm leading-relaxed">{feat}</span>
                    </div>
                  ))}
                </div>
                <Link href="/register?role=advertiser">
                  <Button className="mt-8 rounded-xl bg-gradient-to-r from-[#67e8f9] to-[#a855f7] text-black font-bold px-8 h-12 hover:scale-105 transition-transform duration-300">
                    Get Started
                  </Button>
                </Link>
              </div>

              {/* Mock Dashboard Preview */}
              <div className="lg:col-span-4 rounded-xl border border-white/12 bg-white/8 backdrop-blur-[24px] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(103,232,249,0.15)] transition-all duration-300">
                <h4 className="font-bold text-white text-base mb-6">Ad Performance Analytics</h4>
                <div className="p-4 bg-black/20 rounded-lg border border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 block">Avg Click-Through Rate</span>
                    <span className="text-xl font-bold text-[#67e8f9]">4.12%</span>
                  </div>
                  <TrendingUp className="h-8 w-8 text-[#67e8f9] opacity-80" />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="py-20 md:py-24 relative z-10 max-w-7xl mx-auto px-4">
        <div className="text-center mb-16">
          <motion.h2 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-3xl md:text-[44px] font-bold tracking-tight mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent"
          >
            How TalxBird Works
          </motion.h2>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Applicant Journey */}
          <div className="p-6 rounded-2xl border border-white/12 bg-white/4 backdrop-blur-[24px]">
            <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
              <span className="text-cyan-400">👤</span> For Applicants
            </h3>
            <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-[#67e8f9] before:to-[#a855f7]">
              {[
                { step: "1", title: "Create Profile", desc: "Build your profile with skills, experience, and preferences." },
                { step: "2", title: "Upload Resume", desc: "Upload or create your resume with AI-powered enhancement." },
                { step: "3", title: "Activate Career Agent", desc: "Let AI analyze your profile and find perfect matches." },
                { step: "4", title: "Discover Opportunities", desc: "Receive personalized job recommendations daily." },
                { step: "5", title: "Apply & Interview", desc: "One-click apply with interview scheduling." },
                { step: "6", title: "Get Hired & Join", desc: "Accept offer and start your new role." }
              ].map((item, idx) => (
                <div key={idx} className="flex gap-4 relative">
                  <div className="w-10 h-10 rounded-full bg-slate-950 border border-[#67e8f9]/50 text-[#67e8f9] font-bold text-sm flex items-center justify-center z-10 flex-shrink-0 hover:scale-125 transition-transform duration-300">
                    {item.step}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm sm:text-base">{item.title}</h4>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recruiter Workflow */}
          <div className="p-6 rounded-2xl border border-white/12 bg-white/4 backdrop-blur-[24px]">
            <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
              <span className="text-purple-400">💼</span> For Recruiters
            </h3>
            <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-[#a855f7] before:to-[#f973c6]">
              {[
                { step: "1", title: "Post Job", desc: "Create job posting with AI job description generator." },
                { step: "2", title: "Resume Screening", desc: "AI automatically screens and ranks applications." },
                { step: "3", title: "Candidate Ranking", desc: "View talent pool ranked by fit and match score." },
                { step: "4", title: "Evaluate Candidates", desc: "Deep-dive analysis and culture fit assessment." },
                { step: "5", title: "Interview & Collaborate", desc: "Team-based evaluation with shared insights." },
                { step: "6", title: "Make Hire Decision", desc: "Accept candidate and manage onboarding." }
              ].map((item, idx) => (
                <div key={idx} className="flex gap-4 relative">
                  <div className="w-10 h-10 rounded-full bg-slate-950 border border-[#a855f7]/50 text-[#a855f7] font-bold text-sm flex items-center justify-center z-10 flex-shrink-0 hover:scale-125 transition-transform duration-300">
                    {item.step}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm sm:text-base">{item.title}</h4>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ENTERPRISE SECTION */}
      <section className="py-20 md:py-24 relative z-10 max-w-7xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-[44px] font-bold tracking-tight mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
            Enterprise Ready
          </h2>
          <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto">
            Scale your hiring operations across organizations, departments, and teams
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Feature Lists */}
          <div className="space-y-4">
            {[
              { title: "Multi-Organization Support", desc: "Manage multiple companies from one dashboard." },
              { title: "Department & Team Management", desc: "Hierarchical structure and permissions." },
              { title: "Role-Based Access Control", desc: "Granular permission management." },
              { title: "Enterprise Security", desc: "SSO, encryption, compliance certifications." },
              { title: "AI Wallet System", desc: "Centralized budget allocation." },
              { title: "Advanced Analytics", desc: "Organization-wide hiring metrics." },
              { title: "Audit Logs", desc: "Complete activity and compliance tracking." },
              { title: "API Access", desc: "Custom integrations and workflows." }
            ].map((item, idx) => (
              <div key={idx} className="flex gap-3">
                <div className="text-[#67e8f9] text-base mt-1">✓</div>
                <div>
                  <h4 className="font-bold text-white text-sm sm:text-base">{item.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Trusted By Grid */}
          <div className="rounded-xl border border-white/12 bg-white/8 backdrop-blur-[24px] p-8 flex flex-col justify-center">
            <h4 className="font-bold text-white text-base mb-4">Trusted by</h4>
            <p className="text-xs text-slate-500 mb-6">Startups, SMEs, Enterprises, Universities, Recruitment Agencies</p>
            <div className="grid grid-cols-2 gap-4">
              {["TechCorp", "DesignStudio", "DataFlow", "FutureSystems"].map((logo) => (
                <div key={logo} className="p-4 rounded-lg bg-black/10 border border-white/10 text-center font-bold text-slate-500 text-sm">
                  {logo}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECURITY & PRIVACY SECTION */}
      <section className="py-20 md:py-24 relative z-10 max-w-7xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-[44px] font-bold tracking-tight mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
            Security & Privacy First
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Data Protection */}
          <div className="rounded-xl border border-white/12 bg-white/8 backdrop-blur-[24px] p-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            <div className="w-12 h-12 bg-cyan-950/20 border border-[#67e8f9]/30 rounded-lg flex items-center justify-center mb-6">
              <Lock className="h-6 w-6 text-[#67e8f9]" />
            </div>
            <h3 className="text-lg font-bold text-white mb-4">Data Protection</h3>
            <ul className="space-y-3 text-xs text-slate-400">
              <li>• End-to-End Encryption</li>
              <li>• Secure Authentication</li>
              <li>• GDPR Compliant</li>
              <li>• SOC 2 Certified</li>
            </ul>
          </div>

          {/* AI Transparency */}
          <div className="rounded-xl border border-white/12 bg-white/8 backdrop-blur-[24px] p-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            <div className="w-12 h-12 bg-purple-950/20 border border-[#a855f7]/30 rounded-lg flex items-center justify-center mb-6">
              <Cpu className="h-6 w-6 text-[#a855f7]" />
            </div>
            <h3 className="text-lg font-bold text-white mb-4">AI Transparency</h3>
            <ul className="space-y-3 text-xs text-slate-400">
              <li>• Explainable Decisions</li>
              <li>• Bias Detection</li>
              <li>• Audit Trails</li>
              <li>• Human Oversight</li>
            </ul>
          </div>

          {/* Compliance */}
          <div className="rounded-xl border border-white/12 bg-white/8 backdrop-blur-[24px] p-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            <div className="w-12 h-12 bg-pink-950/20 border border-[#f973c6]/30 rounded-lg flex items-center justify-center mb-6">
              <Shield className="h-6 w-6 text-[#f973c6]" />
            </div>
            <h3 className="text-lg font-bold text-white mb-4">Compliance</h3>
            <ul className="space-y-3 text-xs text-slate-400">
              <li>• Regular Audits</li>
              <li>• Data Residency</li>
              <li>• Privacy Controls</li>
              <li>• Support & Training</li>
            </ul>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS SECTION */}
      <section className="py-20 md:py-24 relative z-10 max-w-7xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-[44px] font-bold tracking-tight mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
            Trusted by Hiring Leaders
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            { name: "John Carter", company: "Aether Dynamics", role: "VP of People" },
            { name: "Elena Rostova", company: "Finflow Labs", role: "Head of Talent" },
            { name: "Marcus Aurelius", company: "Chronos AI", role: "Chief Operating Officer" }
          ].map((item, idx) => (
            <div key={idx} className="rounded-xl border border-[#67e8f9]/20 bg-white/8 backdrop-blur-[24px] p-8 h-[280px] flex flex-col justify-between hover:scale-[1.02] transition-all duration-300">
              <div>
                <div className="flex items-center gap-1 mb-4">
                  {[1, 2, 3, 4, 5].map(s => <Star key={s} className="h-4 w-4 fill-yellow-400 text-yellow-400" />)}
                </div>
                <p className="text-slate-300 italic text-base leading-relaxed">
                  "Coming soon from beta users..."
                </p>
              </div>
              <div>
                <span className="text-sm font-bold text-white block">{item.name}</span>
                <span className="text-xs text-slate-500">{item.role} @ {item.company}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TRUSTED BY / PARTNERS LOGO SECTION */}
      <section className="py-12 relative z-10 max-w-7xl mx-auto px-4 text-center">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-8">Trusted By Industry Leaders</span>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-6 items-center">
          {["Vercel", "Stripe", "Linear", "Notion", "Framer", "Apple"].map((logo) => (
            <div key={logo} className="p-4 rounded-xl border border-white/10 bg-white/4 backdrop-blur-[24px] text-center font-bold text-slate-500 text-sm hover:scale-110 hover:text-[#67e8f9] transition-all">
              {logo}
            </div>
          ))}
        </div>
      </section>
      {/* FAQ SECTION */}
      <section id="faq" className="py-20 md:py-24 relative z-10 max-w-[1000px] mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-[44px] font-bold tracking-tight mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
            Frequently Asked Questions
          </h2>
        </div>

        {/* Tab selection */}
        <div className="flex justify-center gap-2 mb-12">
          {(["applicants", "recruiters", "organizations", "security"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveFaqTab(tab)
                setFaqOpenIndex(null)
              }}
              className={`px-5 py-2 rounded-full text-xs font-bold capitalize transition-all ${
                activeFaqTab === tab 
                  ? "bg-[#67e8f9] text-black shadow-md" 
                  : "bg-white/4 text-slate-400 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* FAQ Accordion List */}
        <div>
          {faqData[activeFaqTab].map((faq, index) => (
            <AccordionItem
              key={index}
              question={faq.question}
              answer={faq.answer}
              isOpen={faqOpenIndex === index}
              onToggle={() => setFaqOpenIndex(faqOpenIndex === index ? null : index)}
            />
          ))}
        </div>
      </section>

      {/* CTA FINAL SECTION */}
      <section className="py-24 relative z-10 max-w-7xl mx-auto px-4 overflow-hidden">
        <div className="rounded-3xl border border-[#67e8f9]/30 bg-white/8 backdrop-blur-[24px] p-12 text-center relative shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-purple-500/5 to-pink-500/5 rounded-3xl pointer-events-none" />
          
          <h2 className="text-3xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent tracking-tight">
            Ready to Transform Your Hiring?
          </h2>
          <p className="text-slate-400 mb-10 max-w-xl mx-auto text-base">
            Join thousands of companies hiring smarter with AI
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register?role=applicant">
              <Button size="lg" className="w-full sm:w-auto h-12 px-8 rounded-xl bg-gradient-to-r from-[#67e8f9] to-[#a855f7] text-black font-bold hover:scale-105 transition-all">
                For Applicants
              </Button>
            </Link>
            <Link href="/register?role=recruiter">
              <Button size="lg" className="w-full sm:w-auto h-12 px-8 rounded-xl bg-gradient-to-r from-[#a855f7] to-[#f973c6] text-black font-bold hover:scale-105 transition-all">
                For Recruiters
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" className="w-full sm:w-auto h-12 px-8 rounded-xl border-2 border-[#67e8f9] text-[#67e8f9] font-bold hover:bg-[#67e8f9] hover:text-black transition-all">
                For Organizations
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" className="w-full sm:w-auto h-12 px-8 rounded-xl border-2 border-[#a855f7] text-[#a855f7] font-bold hover:bg-[#a855f7] hover:text-white transition-all">
                Enterprise
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <PublicFooter />

      {/* UNIFIED ONBOARDING MODAL */}
      <OnboardingModal isOpen={onboardingModalOpen} onClose={() => setOnboardingModalOpen(false)} />
    </div>
  )
}
