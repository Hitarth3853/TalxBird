"use client"

import React from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { X } from "lucide-react"

interface OnboardingModalProps {
  isOpen: boolean
  onClose: () => void
}

export function OnboardingModal({ isOpen, onClose }: OnboardingModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
          />
          
          {/* Modal Body */}
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="relative z-10 w-full max-w-2xl rounded-2xl border border-white/12 bg-[#0c0a1f]/95 backdrop-blur-[24px] p-6 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]"
          >
            <button 
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-[#67e8f9] rounded-full hover:bg-white/5 transition-colors focus:outline-none"
            >
              <X className="h-5 w-5" />
            </button>
            
            <div className="text-center mb-8">
              <h3 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-[#67e8f9] via-[#a855f7] to-[#f973c6] bg-clip-text text-transparent">
                Get Started with TalxBird
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-2">
                Choose the path that aligns with your goals to access our intelligent hiring ecosystem.
              </p>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4">
              {/* 1. Applicant */}
              <Link 
                href="/register?role=applicant"
                onClick={onClose}
                className="group p-5 rounded-xl border border-white/10 bg-white/4 hover:bg-white/8 hover:border-[#67e8f9]/50 transition-all hover:scale-[1.02] flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                    👤
                  </div>
                  <h4 className="font-bold text-white text-base group-hover:text-[#67e8f9] transition-colors">Join as Candidate</h4>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-1 leading-relaxed">
                    Upload your resume, build your vector-based Career DNA, and discover matching jobs.
                  </p>
                </div>
                <span className="text-[10px] font-bold text-[#67e8f9] mt-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  Build Career DNA →
                </span>
              </Link>
              
              {/* 2. Recruiter */}
              <Link 
                href="/register?role=recruiter"
                onClick={onClose}
                className="group p-5 rounded-xl border border-white/10 bg-white/4 hover:bg-white/8 hover:border-[#a855f7]/50 transition-all hover:scale-[1.02] flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                    💼
                  </div>
                  <h4 className="font-bold text-white text-base group-hover:text-[#a855f7] transition-colors">Join as Recruiter</h4>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-1 leading-relaxed">
                    Post job listings, evaluate applicant fit scores, and collaborate on pipelines.
                  </p>
                </div>
                <span className="text-[10px] font-bold text-[#a855f7] mt-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  Access Sourcing →
                </span>
              </Link>
              
              {/* 3. Organization */}
              <Link 
                href="/register?role=recruiter"
                onClick={onClose}
                className="group p-5 rounded-xl border border-white/10 bg-white/4 hover:bg-white/8 hover:border-[#f973c6]/50 transition-all hover:scale-[1.02] flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                    🏢
                  </div>
                  <h4 className="font-bold text-white text-base group-hover:text-[#f973c6] transition-colors">Register Organization</h4>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-1 leading-relaxed">
                    Establish multi-recruiter workspaces, assign division permissions, and manage token budgets.
                  </p>
                </div>
                <span className="text-[10px] font-bold text-[#f973c6] mt-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  Create Corporate Hub →
                </span>
              </Link>
              
              {/* 4. Advertiser */}
              <Link 
                href="/register?role=advertiser"
                onClick={onClose}
                className="group p-5 rounded-xl border border-white/10 bg-white/4 hover:bg-white/8 hover:border-[#67e8f9]/50 transition-all hover:scale-[1.02] flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                    📢
                  </div>
                  <h4 className="font-bold text-white text-base group-hover:text-[#67e8f9] transition-colors">Join as Advertiser</h4>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-1 leading-relaxed">
                    Configure sponsored listings, run localized targeted campaigns, and track CTR.
                  </p>
                </div>
                <span className="text-[10px] font-bold text-[#67e8f9] mt-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  Launch Campaigns →
                </span>
              </Link>
            </div>
            
            <div className="text-center mt-6 text-slate-500 text-xs">
              Already have an account?{" "}
              <Link 
                href="/login" 
                onClick={onClose}
                className="text-white hover:text-[#67e8f9] font-bold underline"
              >
                Sign in here
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
