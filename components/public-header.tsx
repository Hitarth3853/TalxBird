"use client"
import { TalxBirdIcon, TalxBirdLogo } from "@/components/ui/talxbird-logo"

import React, { useState } from "react"
import Link from "next/link"
import { useUser } from "@/lib/user-context"
import { NavigationService } from "@/lib/navigation-service"
import { Button } from "@/components/ui/button"
import { motion, AnimatePresence } from "framer-motion"
import { 
  ChevronDown, 
  Menu, 
  X, 
  FileText, 
  Sparkles, 
  Briefcase, 
  Building2, 
  TrendingUp, 
  Search, 
  Plus, 
  Users, 
  Database, 
  Globe, 
  Shield, 
  Zap, 
  Brain, 
  Target, 
  Fingerprint, 
  Activity, 
  Mail, 
  MessageCircle, 
  Lock, 
  Cpu
} from "lucide-react"

interface PublicHeaderProps {
  onGetStarted: () => void
}

export function PublicHeader({ onGetStarted }: PublicHeaderProps) {
  const { currentUser } = useUser()
  const [activeDropdown, setActiveDropdown] = useState<"talent" | "hiring" | "organizations" | "aiPlatform" | "resources" | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileOpenSection, setMobileOpenSection] = useState<"talent" | "hiring" | "organizations" | "aiPlatform" | "resources" | null>(null)

  return (
    <>
      {/* FLOATING GLASS NAVIGATION BAR */}
      <header className="fixed left-0 right-0 top-6 z-50 px-4">
        <nav className="container max-w-7xl mx-auto h-[60px] rounded-2xl border border-white/12 bg-white/8 backdrop-blur-[24px] flex items-center justify-between px-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)] transition-all duration-300 hover:bg-white/12 hover:border-white/16 hover:shadow-[0_12px_48px_rgba(0,0,0,0.4)]">
          <Link href="/" className="flex items-center gap-2 group transition-all duration-300">
            <TalxBirdIcon className="h-8 w-8" />
            <span className="text-xl font-bold text-white tracking-tight font-sans transition-transform duration-300 group-hover:scale-[1.03]">
              Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
            </span>
          </Link>
          
          {/* Desktop Navigation Links */}
          <div className="hidden xl:flex items-center gap-6 relative">
            
            {/* 1. Talent Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setActiveDropdown("talent")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button className="flex items-center gap-1 text-sm font-semibold text-slate-300 hover:text-[#67e8f9] transition-colors py-2 focus:outline-none">
                Talent <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${activeDropdown === "talent" ? "rotate-180 text-[#67e8f9]" : ""}`} />
              </button>
              <AnimatePresence>
                {activeDropdown === "talent" && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[340px] rounded-xl border border-white/12 bg-[#0c0a1f]/95 backdrop-blur-[24px] p-4 shadow-2xl z-50 flex flex-col gap-1"
                  >
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 mb-2">Candidates & Growth</span>
                    {[
                      { name: "Career Agent", desc: "Interactive mock interviews & prep", href: "/login?returnUrl=/applicant/ai-agent", icon: Sparkles },
                      { name: "Explore Opportunities", desc: "Discover semantic matched roles", href: "/jobs", icon: Briefcase },
                      { name: "Featured Companies", desc: "Browse top verified workspaces", href: "/companies", icon: Building2 },
                      { name: "Career Resources", desc: "Resume tips, documentation & tools", href: "/about", icon: FileText },
                      { name: "Success Stories", desc: "Read student & placement stories", href: "/about", icon: TrendingUp }
                    ].map((item) => (
                      <Link 
                        key={item.name} 
                        href={item.href}
                        className="flex items-start gap-3 hover:bg-white/5 p-2 rounded-lg transition-all group"
                      >
                        <item.icon className="h-4.5 w-4.5 text-slate-400 group-hover:text-[#67e8f9] mt-0.5 flex-shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-white group-hover:text-[#67e8f9] transition-colors block">{item.name}</span>
                          <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{item.desc}</span>
                        </div>
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 2. Hiring Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setActiveDropdown("hiring")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button className="flex items-center gap-1 text-sm font-semibold text-slate-300 hover:text-[#67e8f9] transition-colors py-2 focus:outline-none">
                Hiring <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${activeDropdown === "hiring" ? "rotate-180 text-[#a855f7]" : ""}`} />
              </button>
              <AnimatePresence>
                {activeDropdown === "hiring" && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[460px] rounded-xl border border-white/12 bg-[#0c0a1f]/95 backdrop-blur-[24px] p-4 shadow-2xl z-50 flex flex-col gap-1"
                  >
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 mb-2">Recruiters & Sourcing</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { name: "AI Resume Selection", desc: "Automated batch resume scoring", href: "/login?returnUrl=/recruiter/ai-resume-selector", icon: FileText },
                        { name: "Talent Search", desc: "Semantic keyword candidates search", href: "/login?returnUrl=/recruiter/global-search", icon: Search },
                        { name: "Job Creation", desc: "Optimize postings with AI drafts", href: "/login?returnUrl=/recruiter/post-job", icon: Plus },
                        { name: "Hiring Intelligence", desc: "Platform analytics & metrics maps", href: "/login?returnUrl=/recruiter/analytics", icon: TrendingUp },
                        { name: "Candidate Pipelines", desc: "Organize applications in Kanban", href: "/login?returnUrl=/recruiter/applicants", icon: Users },
                        { name: "Recruiter Pricing", desc: "Transparent pay-per-candidate seat", href: "/pricing", icon: Database }
                      ].map((item) => (
                        <Link 
                          key={item.name} 
                          href={item.href}
                          className="flex items-start gap-3 hover:bg-white/5 p-2 rounded-lg transition-all group"
                        >
                          <item.icon className="h-4.5 w-4.5 text-slate-400 group-hover:text-[#a855f7] mt-0.5 flex-shrink-0" />
                          <div>
                            <span className="text-xs font-bold text-white group-hover:text-[#a855f7] transition-colors block">{item.name}</span>
                            <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{item.desc}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 3. Organizations Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setActiveDropdown("organizations")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button className="flex items-center gap-1 text-sm font-semibold text-slate-300 hover:text-[#67e8f9] transition-colors py-2 focus:outline-none">
                Organizations <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${activeDropdown === "organizations" ? "rotate-180 text-[#f973c6]" : ""}`} />
              </button>
              <AnimatePresence>
                {activeDropdown === "organizations" && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[520px] rounded-xl border border-white/12 bg-[#0c0a1f]/95 backdrop-blur-[24px] p-4 shadow-2xl z-50 flex flex-col gap-1"
                  >
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 mb-2">Enterprise Capabilities</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { name: "Organization Workspaces", desc: "Consolidated corporate namespace", href: "/login?returnUrl=/recruiter/organization", icon: Building2 },
                        { name: "Branch & Department", desc: "Manage branches and departments", href: "/login?returnUrl=/recruiter/organization/branches", icon: Globe },
                        { name: "Team Collaboration", desc: "Send seat invites to recruiters", href: "/login?returnUrl=/recruiter/organization/invitations", icon: Users },
                        { name: "Organization Intelligence", desc: "RBAC compliance audit records", href: "/login?returnUrl=/recruiter/organization/audit-logs", icon: Database },
                        { name: "Enterprise Security", desc: "MFA & end-to-end data isolation", href: "/privacy", icon: Shield },
                        { name: "AI Wallet Management", desc: "Allocate shared token pools", href: "/login?returnUrl=/recruiter/organization/ai-wallet", icon: Zap },
                        { name: "Organization Pricing", desc: "Centralized contract management", href: "/pricing", icon: Database }
                      ].map((item) => (
                        <Link 
                          key={item.name} 
                          href={item.href}
                          className="flex items-start gap-3 hover:bg-white/5 p-2 rounded-lg transition-all group"
                        >
                          <item.icon className="h-4.5 w-4.5 text-slate-400 group-hover:text-[#f973c6] mt-0.5 flex-shrink-0" />
                          <div>
                            <span className="text-xs font-bold text-white group-hover:text-[#f973c6] transition-colors block">{item.name}</span>
                            <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{item.desc}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                    
                    {/* Divider & Direct Actions */}
                    <div className="h-px bg-white/10 my-3" />
                    <div className="flex items-center justify-between gap-3 px-2 pb-1">
                      <Link 
                        href="/login?returnUrl=/recruiter/organization" 
                        className="text-xs font-bold text-slate-400 hover:text-white transition-colors"
                      >
                        Organization Login →
                      </Link>
                      <Link 
                        href="/register?role=recruiter" 
                        className="text-xs font-bold text-[#67e8f9] hover:underline"
                      >
                        Create Organization Account
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 4. AI Platform Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setActiveDropdown("aiPlatform")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button className="flex items-center gap-1 text-sm font-semibold text-slate-300 hover:text-[#67e8f9] transition-colors py-2 focus:outline-none">
                AI Platform <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${activeDropdown === "aiPlatform" ? "rotate-180 text-[#67e8f9]" : ""}`} />
              </button>
              <AnimatePresence>
                {activeDropdown === "aiPlatform" && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[540px] rounded-xl border border-white/12 bg-[#0c0a1f]/95 backdrop-blur-[24px] p-4 shadow-2xl z-50 flex flex-col gap-1"
                  >
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 mb-2">Value-Driven AI Ecosystem</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { name: "AI-Powered Hiring", desc: "Automate sourcing and qualification to find top talent faster", href: "/about", icon: Sparkles },
                        { name: "Intelligent Candidate Matching", desc: "Form precise connections between candidates and ideal open roles", href: "/jobs", icon: Target },
                        { name: "Career Growth & Guidance", desc: "Equip professionals with adaptive coaching and preparation resources", href: "/about", icon: TrendingUp },
                        { name: "Resume & Profile Insights", desc: "Extract and showcase core strengths for optimized market positioning", href: "/about", icon: FileText },
                        { name: "Enterprise Workforce Intelligence", desc: "Align team efforts with shared budgets and centralized security", href: "/pricing", icon: Building2 },
                        { name: "AI Hiring Analytics", desc: "Provide talent acquisition leaders with real-time data and pipeline insights", href: "/about", icon: Activity }
                      ].map((item) => (
                        <Link 
                          key={item.name} 
                          href={item.href}
                          className="flex items-start gap-3 hover:bg-white/5 p-2 rounded-lg transition-all group"
                        >
                          <item.icon className="h-4.5 w-4.5 text-slate-400 group-hover:text-[#67e8f9] mt-0.5 flex-shrink-0" />
                          <div>
                            <span className="text-xs font-bold text-white group-hover:text-[#67e8f9] transition-colors block">{item.name}</span>
                            <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{item.desc}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Pricing direct link */}
            <Link href="/pricing" className="text-sm font-semibold text-slate-300 hover:text-[#67e8f9] transition-colors">
              Pricing
            </Link>

            {/* 5. Resources Dropdown */}
            <div 
              className="relative"
              onMouseEnter={() => setActiveDropdown("resources")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button className="flex items-center gap-1 text-sm font-semibold text-slate-300 hover:text-[#67e8f9] transition-colors py-2 focus:outline-none">
                Resources <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${activeDropdown === "resources" ? "rotate-180 text-slate-400" : ""}`} />
              </button>
              <AnimatePresence>
                {activeDropdown === "resources" && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[480px] rounded-xl border border-white/12 bg-[#0c0a1f]/95 backdrop-blur-[24px] p-4 shadow-2xl z-50 flex flex-col gap-1"
                  >
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 mb-2">Knowledge Hub</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { name: "Help Center", desc: "User guides & system manuals", href: "/about", icon: Mail },
                        { name: "Contact Us", desc: "Get in touch with support teams", href: "/contact", icon: Mail },
                        { name: "FAQ", desc: "Frequently asked user questions", href: "/#faq", icon: MessageCircle },
                        { name: "Documentation", desc: "Developer integration guides", href: "/about", icon: FileText },
                        { name: "Security", desc: "Corporate security policies", href: "/privacy", icon: Shield },
                        { name: "Privacy Policy", desc: "User data policies & controls", href: "/privacy", icon: Lock },
                        { name: "Terms & Conditions", desc: "Platform platform rules", href: "/terms", icon: Lock },
                        { name: "Cookie Policy", desc: "Details on telemetry tracers", href: "/privacy", icon: Fingerprint },
                        { name: "AI Transparency", desc: "Algorithmic decision ethics", href: "/privacy", icon: Cpu }
                      ].map((item) => (
                        <Link 
                          key={item.name} 
                          href={item.href}
                          className="flex items-start gap-3 hover:bg-white/5 p-2 rounded-lg transition-all group"
                        >
                          <item.icon className="h-4.5 w-4.5 text-slate-400 group-hover:text-[#67e8f9] mt-0.5 flex-shrink-0" />
                          <div>
                            <span className="text-xs font-bold text-white group-hover:text-[#67e8f9] transition-colors block">{item.name}</span>
                            <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">{item.desc}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
          </div>
          
          {/* Action CTAs */}
          <div className="hidden xl:flex items-center gap-3">
            {/* Highlighted Advertise button */}
            <Link 
              href="/register?role=advertiser"
              className="text-[#67e8f9] bg-[#67e8f9]/10 border border-[#67e8f9]/30 rounded-full px-3.5 py-1.5 hover:scale-105 transition-all text-xs font-bold mr-1 hover:bg-[#67e8f9]/20 shadow-[0_0_15px_rgba(103,232,249,0.15)]"
            >
              Advertise
            </Link>
            
            {currentUser ? (
              <Link href={NavigationService.getDashboardRoute(currentUser)}>
                <Button className="h-10 px-5 rounded-[8px] bg-[#67e8f9] hover:bg-[#67e8f9]/90 text-black font-bold shadow-lg shadow-cyan-500/10 transition-all duration-300 hover:scale-105">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button className="h-10 px-4 rounded-[8px] bg-[#67e8f9] hover:bg-[#67e8f9]/90 text-black font-bold shadow-lg shadow-cyan-500/10 transition-all duration-300 hover:scale-105">
                    Login
                  </Button>
                </Link>
                <Button 
                  onClick={onGetStarted}
                  className="h-10 px-5 rounded-[8px] bg-gradient-to-r from-[#67e8f9] to-[#f973c6] hover:from-[#67e8f9]/90 hover:to-[#f973c6]/90 text-black font-bold shadow-xl shadow-cyan-500/10 transition-all duration-300 hover:scale-105"
                >
                  Get Started
                </Button>
              </>
            )}
          </div>

          {/* Hamburger Menu Toggle (Mobile) */}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 text-slate-400 hover:text-[#67e8f9] focus:outline-none"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </nav>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-x-0 top-[90px] bottom-6 z-40 mx-4 p-6 rounded-2xl border border-white/12 bg-white/8 backdrop-blur-[24px] xl:hidden shadow-2xl flex flex-col gap-4 overflow-y-auto"
          >
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">TalxBird Ecosystem</span>
              
              {/* Mobile sections */}
              {[
                {
                  id: "talent" as const,
                  label: "Talent",
                  links: [
                    { name: "Career Agent", href: "/login?returnUrl=/applicant/ai-agent" },
                    { name: "Explore Opportunities", href: "/jobs" },
                    { name: "Featured Companies", href: "/companies" },
                    { name: "Career Resources", href: "/about" },
                    { name: "Success Stories", href: "/about" }
                  ]
                },
                {
                  id: "hiring" as const,
                  label: "Hiring",
                  links: [
                    { name: "AI Resume Selection", href: "/login?returnUrl=/recruiter/ai-resume-selector" },
                    { name: "Talent Search", href: "/login?returnUrl=/recruiter/global-search" },
                    { name: "Job Creation", href: "/login?returnUrl=/recruiter/post-job" },
                    { name: "Hiring Intelligence", href: "/login?returnUrl=/recruiter/analytics" },
                    { name: "Candidate Pipelines", href: "/login?returnUrl=/recruiter/applicants" },
                    { name: "Recruiter Pricing", href: "/pricing" }
                  ]
                },
                {
                  id: "organizations" as const,
                  label: "Organizations",
                  links: [
                    { name: "Organization Workspaces", href: "/login?returnUrl=/recruiter/organization" },
                    { name: "Branch & Department", href: "/login?returnUrl=/recruiter/organization/branches" },
                    { name: "Team Collaboration", href: "/login?returnUrl=/recruiter/organization/invitations" },
                    { name: "Organization Intelligence", href: "/login?returnUrl=/recruiter/organization/audit-logs" },
                    { name: "Enterprise Security", href: "/privacy" },
                    { name: "AI Wallet Management", href: "/login?returnUrl=/recruiter/organization/ai-wallet" },
                    { name: "Organization Pricing", href: "/pricing" },
                    { name: "Organization Login", href: "/login?returnUrl=/recruiter/organization" },
                    { name: "Create Organization Account", href: "/register?role=recruiter" }
                  ]
                },
                {
                  id: "aiPlatform" as const,
                  label: "AI Platform",
                  links: [
                    { name: "AI-Powered Hiring", href: "/about" },
                    { name: "Intelligent Candidate Matching", href: "/jobs" },
                    { name: "Career Growth & Guidance", href: "/about" },
                    { name: "Resume & Profile Insights", href: "/about" },
                    { name: "Enterprise Workforce Intelligence", href: "/pricing" },
                    { name: "AI Hiring Analytics", href: "/about" }
                  ]
                },
                {
                  id: "resources" as const,
                  label: "Resources",
                  links: [
                    { name: "Help Center", href: "/about" },
                    { name: "Contact Us", href: "/contact" },
                    { name: "FAQ", href: "/#faq" },
                    { name: "Documentation", href: "/about" },
                    { name: "Security", href: "/privacy" },
                    { name: "Privacy Policy", href: "/privacy" },
                    { name: "Terms & Conditions", href: "/terms" },
                    { name: "Cookie Policy", href: "/privacy" },
                    { name: "AI Transparency", href: "/privacy" }
                  ]
                }
              ].map((section) => (
                <div key={section.id} className="border-b border-white/5 pb-2">
                  <button 
                    onClick={() => setMobileOpenSection(mobileOpenSection === section.id ? null : section.id)}
                    className="w-full flex items-center justify-between py-2 text-sm font-bold text-slate-300 hover:text-white focus:outline-none"
                  >
                    <span>{section.label}</span>
                    <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${mobileOpenSection === section.id ? "rotate-180 text-[#67e8f9]" : ""}`} />
                  </button>
                  <AnimatePresence>
                    {mobileOpenSection === section.id && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="pl-4 flex flex-col gap-2 pt-1 pb-2"
                      >
                        {section.links.map((link) => (
                          <Link 
                            key={link.name} 
                            href={link.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="text-xs text-slate-400 hover:text-[#67e8f9] py-1 block"
                          >
                            {link.name}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}

              <Link 
                href="/pricing" 
                onClick={() => setMobileMenuOpen(false)} 
                className="text-sm font-bold text-slate-300 hover:text-[#67e8f9] py-2 border-b border-white/5"
              >
                Pricing
              </Link>
              
              <Link 
                href="/register?role=advertiser" 
                onClick={() => setMobileMenuOpen(false)} 
                className="text-sm font-bold text-[#67e8f9] py-2 border-b border-white/5"
              >
                Advertise on TalxBird
              </Link>
            </div>
            
            <div className="h-px bg-white/10 my-1" />

            <div className="flex flex-col gap-2">
              {currentUser ? (
                <Link href={NavigationService.getDashboardRoute(currentUser)} onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full h-11 rounded-[8px] bg-gradient-to-r from-[#67e8f9] to-[#f973c6] text-black font-bold">
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full h-11 rounded-[8px] bg-[#67e8f9] text-black font-bold">
                      Login
                    </Button>
                  </Link>
                  <Button 
                    onClick={() => {
                      setMobileMenuOpen(false)
                      onGetStarted()
                    }}
                    className="w-full h-11 rounded-[8px] bg-gradient-to-r from-[#67e8f9] to-[#f973c6] text-black font-bold"
                  >
                    Get Started
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
