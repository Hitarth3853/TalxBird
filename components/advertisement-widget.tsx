"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ExternalLink, X } from "lucide-react"
import { apiClient } from "@/lib/api-client"

interface Advertisement {
  id: string
  headline: string
  description: string
  cta_text: string
  destination_url: string
  banner_url: string
}

export function AdvertisementWidget({ placement = "feed" }: { placement?: string }) {
  const [ad, setAd] = useState<Advertisement | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch ad from delivery engine
    const fetchAd = async () => {
      try {
        const data = await apiClient.get(`/advertisements/serve?placement=${placement}`)
        if (data && data.advertisement) {
          setAd(data.advertisement)
        }
      } catch (err) {
        console.error("Failed to fetch advertisement", err)
      } finally {
        setLoading(false)
      }
    }
    
    fetchAd()
  }, [placement])

  const handleCTA = async () => {
    if (!ad) return
    
    // Track click
    try {
      await apiClient.post(`/advertisements/${ad.id}/click?placement=${placement}`)
    } catch (err) {
      console.error("Failed to track ad click", err)
    }

    // Navigate to destination
    window.open(ad.destination_url, "_blank")
  }

  if (loading || !ad || dismissed) {
    return null // Don't show anything if loading or no ad
  }

  return (
    <Card className="overflow-hidden border-indigo-100 bg-indigo-50/30 dark:bg-indigo-950/20 dark:border-indigo-900/50 shadow-sm relative mb-6">
      <button 
        onClick={() => setDismissed(true)}
        className="absolute top-2 right-2 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors z-10"
        title="Dismiss ad"
      >
        <X className="w-4 h-4" />
      </button>
      
      <div className="absolute top-0 left-0 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-br-lg tracking-wider uppercase z-10">
        Advertisement
      </div>

      <div className="flex flex-col sm:flex-row h-full">
        {ad.banner_url && (
          <div className="sm:w-1/3 bg-slate-200 min-h-[120px] relative overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={ad.banner_url} 
              alt={ad.headline} 
              className="absolute inset-0 w-full h-full object-cover"
              onError={(e) => {
                // Fallback for placeholder
                e.currentTarget.style.display = 'none'
              }}
            />
          </div>
        )}
        <CardContent className="p-4 sm:p-6 flex-1 flex flex-col justify-center">
          <h4 className="font-bold text-lg text-slate-900 dark:text-white mb-1 line-clamp-1">{ad.headline}</h4>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 line-clamp-2">{ad.description}</p>
          <div>
            <Button onClick={handleCTA} size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
              {ad.cta_text || "Learn More"} <ExternalLink className="w-3 h-3 ml-1.5" />
            </Button>
          </div>
        </CardContent>
      </div>
    </Card>
  )
}
