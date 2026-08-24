"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function AdvertiserRegisterPage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to the unified, premium registration endpoint
    router.replace("/register?role=advertiser")
  }, [router])

  return (
    <div className="min-h-screen bg-[#0a0a14] flex flex-col items-center justify-center">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#f973c6]" />
        <p className="text-slate-400 text-sm font-medium">Redirecting to Advertiser registration...</p>
      </div>
    </div>
  )
}
