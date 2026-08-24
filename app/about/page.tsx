"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useUser } from "@/lib/user-context"
import { NavigationService } from "@/lib/navigation-service"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { CosmicBackground } from "@/components/cosmic-background"
import { PublicHeader } from "@/components/public-header"
import { PublicFooter } from "@/components/public-footer"
import { OnboardingModal } from "@/components/onboarding-modal"
import { 
  Building2, Users, Target, Rocket, ArrowRight, FileText, 
  Sparkles, Bot, Shield, CheckCircle2, Zap, Search, Globe, 
  BrainCircuit, FileCheck, Layers, GitMerge, Lock, CheckCircle, 
  TrendingUp, Briefcase, Eye, ChevronRight, Cpu, Activity, Fingerprint
} from "lucide-react"

export default function AboutPage() {
  const { currentUser } = useUser()
  const [onboardingModalOpen, setOnboardingModalOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#0a0a14] text-[#f2f2f5] overflow-x-hidden relative font-sans">
      {/* Three.js GPU Cosmic Background */}
      <CosmicBackground />

      {/* REUSABLE PUBLIC WEBSITE HEADER */}
      <PublicHeader onGetStarted={() => setOnboardingModalOpen(true)} />

      <main className="relative z-10 pt-[100px]">
        {/* HERO SECTION */}
        <section className="relative pt-20 pb-24 px-4 text-center">
          <div className="container max-w-5xl mx-auto flex flex-col items-center">
            
            {/* AI Badge */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/8 backdrop-blur-[24px] border border-[#67e8f9]/30 text-sm font-semibold text-[#67e8f9] mb-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
            >
              <span className="w-2 h-2 rounded-full bg-[#a855f7] animate-pulse" />
              <span>The Hiring Platform of Tomorrow</span>
            </motion.div>

            {/* Main Headline */}
            <motion.h1 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-4xl sm:text-6xl lg:text-[72px] font-bold mb-8 tracking-tight leading-[1.1]"
            >
              Building the Future of Hiring with{" "}
              <span className="bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
                AI Sourcing
              </span>
            </motion.h1>

            {/* Description */}
            <motion.p 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-slate-400 text-lg md:text-xl max-w-3xl mb-12 leading-relaxed"
            >
              TalxBird is an AI-powered hiring platform connecting companies with the right talent through intelligent matching, automation, and autonomous career agents. We eliminate the recruiter overhead so you can focus on building great teams.
            </motion.p>

            {/* CTAs */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md"
            >
              <Button 
                onClick={() => setOnboardingModalOpen(true)}
                size="lg" 
                className="w-full sm:w-auto h-14 px-8 rounded-xl bg-gradient-to-r from-[#67e8f9] to-[#a855f7] text-black font-bold hover:scale-105 transition-all shadow-xl shadow-cyan-500/10"
              >
                Get Started Now <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Link href="/pricing" className="w-full sm:w-auto">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="w-full sm:w-auto h-14 px-8 rounded-xl border border-white/10 bg-white/4 hover:bg-white/8 text-white font-bold transition-all"
                >
                  Explore Platform
                </Button>
              </Link>
            </motion.div>
          </div>
        </section>

        {/* OUR STORY SECTION */}
        <section className="py-20 relative z-10 max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            
            {/* Story Card Left */}
            <div className="rounded-3xl border border-white/10 bg-white/4 backdrop-blur-[24px] p-8 sm:p-12 shadow-[0_8px_32px_rgba(0,0,0,0.3)] relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-purple-500/5 to-pink-500/5 rounded-3xl pointer-events-none" />
              <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px] opacity-[0.1]" />
              
              <div className="relative z-10">
                <h2 className="text-3xl sm:text-4xl font-bold mb-6 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
                  Our Story
                </h2>
                <div className="space-y-6 text-slate-300 text-base leading-relaxed">
                  <p>
                    TalxBird was born out of frustration with a broken recruitment landscape. Traditional hiring pipelines are incredibly slow, heavily manual, and overly reliant on outdated keyword matching rather than genuine human potential.
                  </p>
                  <p>
                    We watched brilliant applicants get lost in black holes, while hyper-growth companies struggled to evaluate technical competency and cultural alignment despite dedicating countless sourcing hours.
                  </p>
                  <p>
                    We realized that resolving hiring required a completely new technical architecture. By embedding intelligent AI agents deeply into the platform—from neural resume parsing to real-time conversation simulations—we built a bridge that seamlessly matches exceptional candidate profiles with the right organizations.
                  </p>
                </div>
              </div>
            </div>

            {/* Illustration Right */}
            <div className="relative h-[380px] sm:h-[450px] w-full rounded-3xl border border-white/10 bg-[#0c0a1f]/80 backdrop-blur-[24px] overflow-hidden flex items-center justify-center shadow-2xl">
              <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.2]" />
              
              {/* Connected Ecosystem visualization */}
              <div className="relative w-3/4 h-3/4">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#67e8f9]/50 to-[#a855f7]/50 -translate-y-1/2 rounded-full" />
                
                {/* Applicant Node */}
                <div className="absolute top-1/2 left-[15%] w-16 h-16 bg-white/4 border border-[#67e8f9]/40 rounded-2xl -translate-y-1/2 flex flex-col items-center justify-center shadow-lg hover:scale-110 transition-transform">
                  <Users className="w-6 h-6 text-[#67e8f9]" />
                  <span className="text-[9px] text-[#67e8f9] font-bold mt-1">Applicant</span>
                </div>
                
                {/* Org Node */}
                <div className="absolute top-1/2 right-[15%] w-16 h-16 bg-white/4 border border-[#f973c6]/40 rounded-2xl -translate-y-1/2 flex flex-col items-center justify-center shadow-lg hover:scale-110 transition-transform">
                  <Building2 className="w-6 h-6 text-[#f973c6]" />
                  <span className="text-[9px] text-[#f973c6] font-bold mt-1">Company</span>
                </div>
                
                {/* Central AI Node */}
                <div className="absolute top-1/2 left-1/2 w-20 h-20 bg-gradient-to-br from-[#67e8f9] to-[#a855f7] rounded-full -translate-x-1/2 -translate-y-1/2 shadow-2xl flex items-center justify-center animate-pulse">
                  <Bot className="w-8 h-8 text-black" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STATISTICS SECTION */}
        <section className="py-16 relative z-10 max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {[
              { label: "Active Organizations", value: "4,000+", icon: Building2 },
              { label: "Active Job Seekers", value: "250K+", icon: Users },
              { label: "Jobs Published", value: "1.2M", icon: Briefcase },
              { label: "Vector Matches", value: "5M+", icon: BrainCircuit },
              { label: "Global Regions", value: "120+", icon: Globe },
            ].map((stat, idx) => (
              <div key={idx} className="rounded-2xl border border-white/8 bg-white/4 backdrop-blur-[24px] p-6 text-center shadow-md relative overflow-hidden group hover:border-[#67e8f9]/50 hover:-translate-y-1 transition-all duration-300">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <stat.icon className="w-6 h-6 text-slate-500 group-hover:text-[#67e8f9] transition-colors mx-auto mb-4" />
                <div className="text-3xl font-extrabold text-white mb-1">{stat.value}</div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* MISSION, VISION, VALUES */}
        <section className="py-20 relative z-10 max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-3 gap-8">
            
            {/* Mission */}
            <div className="rounded-3xl border border-white/8 bg-white/4 backdrop-blur-[24px] p-8 shadow-md relative overflow-hidden group hover:border-[#a855f7]/50 transition-all">
              <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500/5 rounded-full blur-3xl" />
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-6">
                <Target className="w-6 h-6 text-[#a855f7]" />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Our Mission</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                To build the world's most intelligent and friction-free hiring platform. We aim to empower job seekers with smart tools to showcase their true potential while helping organizations discover exceptional candidates seamlessly.
              </p>
            </div>

            {/* Vision */}
            <div className="rounded-3xl border border-white/8 bg-white/4 backdrop-blur-[24px] p-8 shadow-md relative overflow-hidden group hover:border-[#67e8f9]/50 transition-all">
              <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/5 rounded-full blur-3xl" />
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-6">
                <Eye className="w-6 h-6 text-[#67e8f9]" />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Our Vision</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                A future where recruiting bias is eliminated through transparent, explainable AI model calculations, and where every career transition is supported by real-time vector matches, ethical data handling, and genuine fit.
              </p>
            </div>

            {/* Values */}
            <div className="rounded-3xl border border-white/8 bg-white/4 backdrop-blur-[24px] p-8 shadow-md relative overflow-hidden group hover:border-[#f973c6]/50 transition-all">
              <div className="absolute top-0 right-0 w-48 h-48 bg-pink-500/5 rounded-full blur-3xl" />
              <div className="w-12 h-12 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center mb-6">
                <Sparkles className="w-6 h-6 text-[#f973c6]" />
              </div>
              <h3 className="text-xl font-bold text-white mb-4">Our Core Values</h3>
              <ul className="space-y-3.5">
                {[
                  "Human-First Algorithmic Design",
                  "Transparency & Ethical Trust",
                  "Equal Sourcing Opportunities",
                  "Continuous System Innovation",
                  "Isolated Data Integrity & Privacy"
                ].map((value, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-slate-300 text-sm font-medium">
                    <CheckCircle2 className="w-4 h-4 text-[#f973c6] shrink-0" />
                    <span>{value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* INTELLIGENCE ECOSYSTEM */}
        <section className="py-20 relative z-10 max-w-7xl mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
              The Intelligence Ecosystem
            </h2>
            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              TalxBird operates as a network of specialized AI agents working together to dramatically accelerate the hiring lifecycle.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: "Career Agent",
                desc: "A personalized AI assistant that helps applicants build vector profiles, prepare for interview scenarios, and map career growth.",
                icon: Bot,
                color: "#67e8f9"
              },
              {
                title: "Resume Selection Agent",
                desc: "Intelligently parses, structures, and grades candidate profiles against job descriptions instantly.",
                icon: FileCheck,
                color: "#a855f7"
              },
              {
                title: "Job Creation Agent",
                desc: "Drafts highly converting, accurate, and inclusive job description parameters based on division templates.",
                icon: FileText,
                color: "#f973c6"
              },
              {
                title: "Matching Engine",
                desc: "A neural mapping pipeline that calculates multidimensional capability scores between candidates and vacancies.",
                icon: GitMerge,
                color: "#67e8f9"
              },
              {
                title: "Hiring Intelligence",
                desc: "Provides real-time pipeline status maps, candidate evaluation statistics, and predictive placement health metrics.",
                icon: BrainCircuit,
                color: "#a855f7"
              },
              {
                title: "Company Intelligence",
                desc: "Verifies organizational workspaces, aggregates division data, and establishes trust verification profiles.",
                icon: Building2,
                color: "#f973c6"
              }
            ].map((agent, idx) => (
              <div key={idx} className="rounded-2xl border border-white/8 bg-white/4 backdrop-blur-[24px] p-8 shadow-sm hover:border-white/16 hover:scale-[1.02] transition-all duration-300 relative group">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-6 shadow-sm"
                  style={{ backgroundColor: `${agent.color}10`, border: `1px solid ${agent.color}30` }}
                >
                  <agent.icon className="w-5 h-5" style={{ color: agent.color }} />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{agent.title}</h3>
                <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                  {agent.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* WHY CHOOSE US - ENTERPRISE SECTION */}
        <section className="py-20 relative z-10 max-w-7xl mx-auto px-4 border-t border-white/8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-6 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
                Why Enterprises Choose TalxBird
              </h2>
              <p className="text-slate-300 text-sm sm:text-base mb-8 leading-relaxed">
                We provide a highly scalable, secure, and modern infrastructure designed to align team efforts and handle organizational hierarchies without complex sales onboarding flows.
              </p>
              <ul className="space-y-4">
                {[
                  "Hierarchical branch, department, and invites management.",
                  "Granular role-based access controls (RBAC) per recruiter seat.",
                  "Shared company workspaces and collaborative pipeline cards.",
                  "Algorithmic decision integrity with explainable match indexes."
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-slate-400 text-sm leading-relaxed">
                    <div className="w-5 h-5 rounded-full bg-[#67e8f9]/10 border border-[#67e8f9]/30 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle className="w-3.5 h-3.5 text-[#67e8f9]" />
                    </div>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            
            {/* Visual card */}
            <div className="rounded-3xl border border-white/10 bg-white/4 backdrop-blur-[24px] p-8 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[300px]">
              <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Corporate Infrastructure</span>
                <h4 className="text-xl font-bold text-white mb-2">Centralized Token Budgeting</h4>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Allocate and distribute shared AI token budgets across departments. Enable recruiter autonomy while protecting enterprise operational bounds.
                </p>
              </div>
              <div className="mt-8 border-t border-white/8 pt-6 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Enterprise Security Ready</span>
                <Link href="/privacy" className="text-xs font-bold text-[#67e8f9] hover:underline flex items-center gap-1">
                  Privacy Policy <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ROADMAP TIMELINE */}
        <section className="py-20 relative z-10 max-w-7xl mx-auto px-4 border-t border-white/8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
              Our Journey
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Tracking our development milestones in building the bridge of future hiring.
            </p>
          </div>

          <div className="relative max-w-4xl mx-auto">
            {/* Vertical timeline line */}
            <div className="absolute left-[28px] md:left-1/2 top-0 bottom-0 w-px bg-white/10 md:-translate-x-1/2" />
            
            {[
              { year: "2024", title: "Platform Architecture", desc: "Recognized recruitment workflow gaps and structured our vector-based candidate matching schema." },
              { year: "2025", title: "Matching & Sourcing Release", desc: "Launched matching algorithms and automated resume sorting, validating pipelines with early teams." },
              { year: "2026", title: "Enterprise Workspaces Launch", desc: "Introduced branches, invite controls, compliance audit logs, and shared AI token budgets." },
              { year: "Beyond", title: "Global Scale", desc: "Continuously refining algorithm transparency and expanding data-informed talent pipelines worldwide." }
            ].map((step, idx) => (
              <div key={idx} className={`relative flex items-center mb-12 last:mb-0 ${idx % 2 === 0 ? "md:flex-row-reverse" : ""}`}>
                {/* Timeline badge */}
                <div className="absolute left-0 md:left-1/2 w-14 h-14 bg-[#0a0a14] rounded-full border border-white/12 flex items-center justify-center md:-translate-x-1/2 z-10 shadow-lg">
                  <span className="font-bold text-[11px] text-[#67e8f9]">{step.year}</span>
                </div>
                
                {/* Content card */}
                <div className={`ml-20 md:ml-0 md:w-1/2 ${idx % 2 === 0 ? "md:pl-16" : "md:pr-16 text-left md:text-right"}`}>
                  <div className="rounded-2xl border border-white/8 bg-white/4 backdrop-blur-[24px] p-6 shadow-md hover:border-white/16 transition-all">
                    <h4 className="text-lg font-bold text-white mb-1.5">{step.title}</h4>
                    <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECURITY & TRUST SECTION */}
        <section className="py-20 relative z-10 max-w-7xl mx-auto px-4 border-t border-white/8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-6 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
                Enterprise-Grade Security & Trust
              </h2>
              <p className="text-slate-400 text-sm sm:text-base mb-10 leading-relaxed">
                We handle sensitive candidate history and company data, so data safety is built into our core framework rather than added as compliance overhead.
              </p>
              <div className="grid sm:grid-cols-2 gap-8">
                {[
                  { title: "Workspace Verification", icon: Shield, desc: "Strict verification parameters limit workspace fraud." },
                  { title: "Encrypted Data", icon: Lock, desc: "Data is encrypted at rest using AES-256 and in transit." },
                  { title: "AI Model Privacy", icon: BrainCircuit, desc: "Proprietary models do not train on private data layers." },
                  { title: "Compliance Audits", icon: FileCheck, desc: "Supports compliance structures with active logs." }
                ].map((item, idx) => (
                  <div key={idx}>
                    <div className="w-10 h-10 rounded-xl bg-white/4 border border-white/8 flex items-center justify-center mb-4 text-[#67e8f9]">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-white text-sm mb-2">{item.title}</h4>
                    <p className="text-slate-400 text-xs leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Visual badge card */}
            <div className="relative h-[300px] sm:h-[400px] bg-white/4 border border-white/10 rounded-3xl overflow-hidden flex items-center justify-center shadow-lg">
              <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.2]" />
              <div className="w-32 h-32 bg-[#67e8f9]/10 rounded-full blur-3xl absolute" />
              <div className="relative z-10 w-28 h-28 bg-white/8 backdrop-blur-[24px] rounded-full shadow-2xl flex items-center justify-center border border-white/12">
                <Shield className="w-10 h-10 text-[#67e8f9] animate-pulse" />
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CALL TO ACTION */}
        <section className="py-20 relative z-10 max-w-7xl mx-auto px-4 pb-28">
          <div className="rounded-3xl border border-[#67e8f9]/30 bg-white/8 backdrop-blur-[24px] p-12 text-center relative shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-purple-500/5 to-pink-500/5 rounded-3xl pointer-events-none" />
            
            <h2 className="text-3xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent tracking-tight">
              Together, Let's Build the Future of Sourcing
            </h2>
            <p className="text-slate-400 mb-10 max-w-xl mx-auto text-base">
              Join thousands of organizations hiring smarter with explainable AI logic.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button 
                onClick={() => setOnboardingModalOpen(true)}
                size="lg" 
                className="w-full sm:w-auto h-12 px-8 rounded-xl bg-gradient-to-r from-[#67e8f9] to-[#a855f7] text-black font-bold hover:scale-105 transition-all"
              >
                Join TalxBird
              </Button>
              <Link href="/pricing" className="w-full sm:w-auto">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="w-full sm:w-auto h-12 px-8 rounded-xl border border-white/10 bg-white/4 hover:bg-white/8 text-white font-bold transition-all"
                >
                  Explore AI Platform
                </Button>
              </Link>
              <Link href="/contact" className="w-full sm:w-auto">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="w-full sm:w-auto h-12 px-8 rounded-xl border-2 border-[#67e8f9] text-[#67e8f9] font-bold hover:bg-[#67e8f9] hover:text-black transition-all"
                >
                  Contact Support
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* REUSABLE PUBLIC WEBSITE FOOTER */}
      <PublicFooter />

      {/* REUSABLE ONBOARDING MODAL */}
      <OnboardingModal isOpen={onboardingModalOpen} onClose={() => setOnboardingModalOpen(false)} />
    </div>
  )
}
