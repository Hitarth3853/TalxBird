"use client"

import { useEffect, use } from "react"
import { useRouter } from "next/navigation"

export default function CompanyRedirectPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const resolvedParams = use(params)
  const id = resolvedParams.id
  
  useEffect(() => {
    if (id) {
      router.replace(`/company/${id}`)
    }
  }, [id, router])

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm font-medium text-muted-foreground animate-pulse">Redirecting to public company profile...</p>
    </div>
  )
}
