"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useUser } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import {
  Sparkles,
  FileText,
  Keyboard,
} from "lucide-react"

export default function PostJobPage() {
  const router = useRouter()
  const { currentUser } = useUser()

  // Redirect non-recruiters
  useEffect(() => {
  }, [currentUser, router])

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <DashboardHeader type="recruiter" />
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-4xl w-full">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Create a New Job Posting</h1>
            <p className="text-slate-500 mt-3 text-lg">Choose how you want to start building your ideal candidate profile.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Link 
              href="/recruiter/post-job/ai"
              className="group flex flex-col items-center p-8 bg-white border border-emerald-100 rounded-3xl shadow-sm hover:shadow-md hover:border-emerald-300 transition-all text-center"
            >
              <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Sparkles className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Create with AI</h3>
              <p className="text-sm text-slate-500">Describe the role conversationally and let AI draft a structured posting for you.</p>
            </Link>

            <Link 
              href="/recruiter/post-job/manual"
              className="group flex flex-col items-center p-8 bg-white border border-slate-200 rounded-3xl shadow-sm hover:shadow-md hover:border-blue-300 transition-all text-center"
            >
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Keyboard className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Create Manually</h3>
              <p className="text-sm text-slate-500">Start from a blank professional template. AI Copilot is available if you need help.</p>
            </Link>

            <Link 
              href="/recruiter/post-job/import"
              className="group flex flex-col items-center p-8 bg-white border border-slate-200 rounded-3xl shadow-sm hover:shadow-md hover:border-purple-300 transition-all text-center"
            >
              <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <FileText className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Import Document</h3>
              <p className="text-sm text-slate-500">Upload an existing job description (PDF/Word) to automatically populate the form.</p>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
