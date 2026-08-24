"use client"

import { useState, useEffect } from "react"
import { Search, Building2, MapPin, Users, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { apiClient } from "@/lib/api-client"

export function OrganizationSearch({ onSelectOrganization }: { onSelectOrganization: (org: any) => void }) {
  const [searchTerm, setSearchTerm] = useState("")
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchTerm.length >= 2) {
        searchOrganizations(searchTerm)
      } else {
        setResults([])
      }
    }, 300)

    return () => clearTimeout(delayDebounceFn)
  }, [searchTerm])

  const searchOrganizations = async (query: string) => {
    setLoading(true)
    try {
      const response = await apiClient.get(`/companies/explorer?search=${encodeURIComponent(query)}&limit=5`)
      setResults(response.data || [])
    } catch (error) {
      console.error("Failed to search organizations", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4 w-full max-w-2xl mx-auto">
      <div className="relative">
        <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search for your company by name or domain..."
          className="pl-10 h-12 text-lg"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {loading && <Loader2 className="absolute right-3 top-3 h-5 w-5 animate-spin text-muted-foreground" />}
      </div>

      {results.length > 0 && (
        <div className="space-y-3 mt-4">
          <p className="text-sm text-muted-foreground font-medium px-1">Matching Organizations</p>
          {results.map((org) => (
            <Card
              key={org.id}
              className="p-4 cursor-pointer hover:border-primary/50 hover:bg-slate-50 transition-all flex items-start gap-4"
              onClick={() => onSelectOrganization(org)}
            >
              <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 border overflow-hidden">
                {org.logo ? (
                  <img src={org.logo} alt={org.name} className="w-full h-full object-cover" />
                ) : (
                  <Building2 className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-semibold text-base truncate">{org.name}</h4>
                  {org.verification_status === "ENTERPRISE" && (
                    <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600">Enterprise</Badge>
                  )}
                  {org.verification_status === "VERIFIED" && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700">Verified</Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {org.location || "Global"}</span>
                  <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {org.industry || org.company_type}</span>
                  <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {org.team_size}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {searchTerm.length >= 2 && !loading && results.length === 0 && (
        <div className="text-center p-8 border rounded-lg bg-slate-50 mt-4">
          <Building2 className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-50" />
          <h4 className="font-semibold text-foreground">No organizations found</h4>
          <p className="text-muted-foreground text-sm mt-1">We couldn't find any organization matching "{searchTerm}".</p>
        </div>
      )}
    </div>
  )
}
