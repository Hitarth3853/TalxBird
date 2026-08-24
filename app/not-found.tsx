"use client"

import Link from "next/link"
import { useUser } from "@/lib/user-context"
import { Button } from "@/components/ui/button"
import { 
  FileQuestion, 
  Home, 
  ArrowRight, 
  Sparkles,
  ChevronLeft,
  Briefcase,
  User,
  Settings
} from "lucide-react"

export default function NotFoundPage() {
  const { currentUser } = useUser()

  // Dynamic route determination based on logged in user role
  const dashboardLink = currentUser 
    ? (currentUser.role === "applicant" ? "/applicant" : "/recruiter")
    : "/"

  return (
    <div className="min-h-[calc(100vh-140px)] flex-grow flex items-center justify-center bg-white text-slate-900 font-sans relative overflow-hidden px-4 py-16">
      
      {/* Background Gradients & Mesh */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-white">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-emerald-400/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-purple-400/5 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:32px_32px] opacity-[0.15]" />
      </div>

      {/* 404 card */}
      <div className="relative z-10 max-w-xl w-full text-center space-y-8 animate-in fade-in zoom-in-95 duration-700">
        
        {/* Animated Icon Container */}
        <div className="relative w-32 h-32 mx-auto flex items-center justify-center bg-slate-50 border border-slate-100 rounded-[32px] shadow-xl">
          <div className="absolute inset-0 rounded-[32px] bg-gradient-to-tr from-emerald-400/10 to-purple-400/10 blur-[8px] opacity-60 animate-pulse" />
          <FileQuestion className="w-16 h-16 text-slate-400 animate-[bounce_4s_infinite]" />
          <Sparkles className="w-5 h-5 text-emerald-500 absolute top-4 right-4 animate-pulse" />
        </div>

        {/* Text Details */}
        <div className="space-y-3">
          <div className="text-sm font-black text-emerald-600 uppercase tracking-widest flex items-center justify-center gap-1">
            <span>Error 404</span>
            <span>•</span>
            <span>Page Not Found</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Lost in Sourcing?
          </h1>
          <p className="text-slate-500 text-base md:text-lg max-w-md mx-auto leading-relaxed">
            The page you are looking for doesn't exist, has been archived, or was moved to a new route within the updated system.
          </p>
        </div>

        {/* Quick Action Navigation Grid */}
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <Link href="/">
            <div className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-2xl text-left transition duration-200 cursor-pointer flex items-center gap-3 group">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Home className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-slate-800">Home</h4>
                <p className="text-[10px] text-slate-400">Platform landing</p>
              </div>
            </div>
          </Link>

          <Link href={dashboardLink}>
            <div className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-2xl text-left transition duration-200 cursor-pointer flex items-center gap-3 group">
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Briefcase className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-slate-800">Dashboard</h4>
                <p className="text-[10px] text-slate-400">Go to active work</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Action Button */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href={dashboardLink}>
            <Button size="lg" className="rounded-full h-12 px-8 font-bold bg-slate-900 text-white hover:bg-slate-800 shadow-md flex items-center gap-2">
              <ChevronLeft className="w-4 h-4" /> Return to Safety
            </Button>
          </Link>
          
          <Link href="/contact">
            <Button size="lg" variant="outline" className="rounded-full h-12 px-8 font-bold border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-1.5">
              Report Route <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

      </div>
    </div>
  )
}
