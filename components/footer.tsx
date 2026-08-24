"use client"
import { TalxBirdIcon } from "@/components/ui/talxbird-logo"

import Link from "next/link"

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 py-12 md:py-16 mt-auto">
      <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          
          {/* Brand & Copyright */}
          <div className="space-y-4">
            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2 group">
              <TalxBirdIcon className="h-8 w-8" />
              <span>
                Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
              </span>
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
              AI-powered job matching for the modern workforce. Connecting top talent with world-class companies.
            </p>
            <p className="text-xs text-slate-500 pt-4">
              © {new Date().getFullYear()} TalxBird Inc. All rights reserved.
            </p>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-bold text-white mb-4 tracking-wide uppercase text-xs">Company</h3>
            <ul className="space-y-3 text-sm font-medium">
              <li>
                <Link href="#" className="hover:text-white transition-colors">About Us</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">Enterprise Solutions</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">TalxBird Foundation</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">Careers</Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="font-bold text-white mb-4 tracking-wide uppercase text-xs">Support</h3>
            <ul className="space-y-3 text-sm font-medium">
              <li>
                <Link href="#" className="hover:text-white transition-colors">Help & Support</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">Trust, Safety & Security</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">Feedback</Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-bold text-white mb-4 tracking-wide uppercase text-xs">Legal</h3>
            <ul className="space-y-3 text-sm font-medium">
              <li>
                <Link href="#" className="hover:text-white transition-colors">Terms of Service</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">Cookie Policy</Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">Accessibility</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  )
}
