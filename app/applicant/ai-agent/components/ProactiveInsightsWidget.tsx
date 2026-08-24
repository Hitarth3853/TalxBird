"use client"

import { Lightbulb, ArrowRight, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

interface ProactiveInsightsWidgetProps {
  insights: {
    greeting: string
    recommendations: string[]
  } | null
}

export function ProactiveInsightsWidget({ insights }: ProactiveInsightsWidgetProps) {
  if (!insights) return null

  return (
    <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
      {/* Decorative background element */}
      <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
      
      <div className="flex items-start gap-4 relative z-10">
        <div className="bg-white/20 p-3 rounded-xl shrink-0">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold mb-2">{insights.greeting}</h2>
          
          <ul className="mt-4 space-y-3">
            {insights.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-3 bg-black/10 rounded-lg p-3">
                <Lightbulb className="w-5 h-5 text-yellow-300 shrink-0 mt-0.5" />
                <span className="text-sm font-medium leading-relaxed">{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
