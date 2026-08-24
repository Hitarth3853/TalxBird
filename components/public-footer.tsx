"use client"
import { TalxBirdIcon } from "@/components/ui/talxbird-logo"

import React from "react"
import Link from "next/link"
import { FileText, Heart, MessageCircle, Mail } from "lucide-react"

export function PublicFooter() {
  return (
    <footer className="border-t border-white/8 bg-white/4 backdrop-blur-[24px] py-16 px-4 relative z-10 max-w-7xl mx-auto">
      <div className="grid grid-cols-2 md:grid-cols-6 gap-8 mb-12">
        
        {/* Brand */}
        <div className="col-span-2">
          <Link href="/" className="flex items-center gap-2 mb-4 group">
            <TalxBirdIcon className="h-8 w-8" />
            <span className="font-bold text-white text-base tracking-tight">
              Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
            </span>
          </Link>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xs mb-4">
            The AI-powered hiring ecosystem for modern teams
          </p>
          <div className="flex gap-4">
            <Link href="https://github.com" className="text-slate-500 hover:text-[#67e8f9] hover:scale-125 transition-all">
              <Heart className="h-5 w-5" />
            </Link>
            <Link href="https://twitter.com" className="text-slate-500 hover:text-[#67e8f9] hover:scale-125 transition-all">
              <MessageCircle className="h-5 w-5" />
            </Link>
            <Link href="mailto:info@talxbird.io" className="text-slate-500 hover:text-[#67e8f9] hover:scale-125 transition-all">
              <Mail className="h-5 w-5" />
            </Link>
          </div>
        </div>
        
        {/* Products */}
        <div>
          <h4 className="font-bold text-white text-sm mb-4">Products</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/jobs" className="text-slate-500 hover:text-[#67e8f9] transition-all">AI Agents</Link></li>
            <li><Link href="/register?role=applicant" className="text-slate-500 hover:text-[#67e8f9] transition-all">For Applicants</Link></li>
            <li><Link href="/register?role=recruiter" className="text-slate-500 hover:text-[#67e8f9] transition-all">For Recruiters</Link></li>
            <li><Link href="/pricing" className="text-slate-500 hover:text-[#67e8f9] transition-all">For Organizations</Link></li>
          </ul>
        </div>

        {/* Solutions */}
        <div>
          <h4 className="font-bold text-white text-sm mb-4">Solutions</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/jobs" className="text-slate-500 hover:text-[#67e8f9] transition-all">Hiring Ecosystem</Link></li>
            <li><Link href="/jobs" className="text-slate-500 hover:text-[#67e8f9] transition-all">Talent Matching</Link></li>
            <li><Link href="/jobs" className="text-slate-500 hover:text-[#67e8f9] transition-all">Resume Intelligence</Link></li>
            <li><Link href="/pricing" className="text-slate-500 hover:text-[#67e8f9] transition-all">Enterprise Workspaces</Link></li>
          </ul>
        </div>

        {/* Company */}
        <div>
          <h4 className="font-bold text-white text-sm mb-4">Company</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/about" className="text-slate-500 hover:text-[#67e8f9] transition-all">About</Link></li>
            <li><Link href="/about" className="text-slate-500 hover:text-[#67e8f9] transition-all">Careers</Link></li>
            <li><Link href="/contact" className="text-slate-500 hover:text-[#67e8f9] transition-all">Contact</Link></li>
            <li><Link href="/about" className="text-slate-500 hover:text-[#67e8f9] transition-all">Press</Link></li>
          </ul>
        </div>

        {/* Resources */}
        <div>
          <h4 className="font-bold text-white text-sm mb-4">Resources</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/about" className="text-slate-500 hover:text-[#67e8f9] transition-all">Documentation</Link></li>
            <li><Link href="/about" className="text-slate-500 hover:text-[#67e8f9] transition-all">API (Coming Soon)</Link></li>
            <li><Link href="/about" className="text-slate-500 hover:text-[#67e8f9] transition-all">Status</Link></li>
            <li><Link href="/about" className="text-slate-500 hover:text-[#67e8f9] transition-all">Help Center</Link></li>
            <li><Link href="/pricing" className="text-slate-500 hover:text-[#67e8f9] transition-all">Pricing</Link></li>
          </ul>
        </div>

        {/* Legal */}
        <div>
          <h4 className="font-bold text-white text-sm mb-4">Legal</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/privacy" className="text-slate-500 hover:text-[#67e8f9] transition-all">Privacy Policy</Link></li>
            <li><Link href="/terms" className="text-slate-500 hover:text-[#67e8f9] transition-all">Terms & Conditions</Link></li>
            <li><Link href="/privacy" className="text-slate-500 hover:text-[#67e8f9] transition-all">Security</Link></li>
            <li><Link href="/privacy" className="text-slate-500 hover:text-[#67e8f9] transition-all">Cookie Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/8 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <p>© 2026 TalxBird. All rights reserved.</p>
        <div className="flex gap-4">
          <span>Powered by AI • Built for Enterprise</span>
        </div>
      </div>
    </footer>
  )
}
