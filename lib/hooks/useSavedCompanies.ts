"use client"

import { useState, useEffect } from "react"

export function useSavedCompanies() {
  const [savedCompanyIds, setSavedCompanyIds] = useState<string[]>([])

  useEffect(() => {
    // Load saved companies from local storage on mount
    const saved = localStorage.getItem("savedCompanies")
    if (saved) {
      try {
        setSavedCompanyIds(JSON.parse(saved))
      } catch (e) {
        console.error("Failed to parse saved companies", e)
      }
    }
  }, [])

  const toggleSavedCompany = (companyId: string) => {
    setSavedCompanyIds((prev) => {
      let next
      if (prev.includes(companyId)) {
        next = prev.filter(id => id !== companyId)
      } else {
        next = [...prev, companyId]
      }
      localStorage.setItem("savedCompanies", JSON.stringify(next))
      return next
    })
  }

  const isSaved = (companyId: string) => {
    return savedCompanyIds.includes(companyId)
  }

  return {
    savedCompanyIds,
    toggleSavedCompany,
    isSaved
  }
}
