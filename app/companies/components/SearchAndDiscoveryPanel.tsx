"use client"

import { useState, useEffect } from "react"
import { Search, SlidersHorizontal, X } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { useSavedCompanies } from "@/lib/saved-companies-context"
import { MultiSelect } from "@/components/ui/multi-select"
import {
  COMPANY_INDUSTRIES,
  COMPANY_TYPES,
  REMOTE_POLICIES,
  COMPANY_SIZES,
  FUNDING_STAGES,
  VERIFICATION_STATUSES,
  DEFAULT_TECHNOLOGIES,
  DEFAULT_BENEFITS
} from "@/lib/constants/company-filters"

export interface FilterState {
  quick: string[]
  industries: string[]
  companyTypes: string[]
  remotePolicies: string[]
  sizes: string[]
  fundingStages: string[]
  technologies: string[]
  benefits: string[]
  verificationStatuses: string[]
}

export const defaultFilterState: FilterState = {
  quick: [],
  industries: [],
  companyTypes: [],
  remotePolicies: [],
  sizes: [],
  fundingStages: [],
  technologies: [],
  benefits: [],
  verificationStatuses: []
}

interface SearchPanelProps {
  onSearch: (term: string) => void
  onFilterChange: (filters: FilterState) => void
  onClear: () => void
  currentSearchTerm?: string
  currentFilters?: FilterState
}

const quickFilters = ["Following", "Actively Hiring", "Remote First", "AI Companies", "Top Rated", "Recently Added"]

export function SearchAndDiscoveryPanel({ 
  onSearch, 
  onFilterChange, 
  onClear, 
  currentSearchTerm = "", 
  currentFilters = defaultFilterState 
}: SearchPanelProps) {
  const { savedCompanies } = useSavedCompanies()
  const [inputValue, setInputValue] = useState(currentSearchTerm)
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Sync internal input value if cleared from outside
  useEffect(() => {
    setInputValue(currentSearchTerm)
  }, [currentSearchTerm])

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      onSearch(inputValue)
    }, 300)
    return () => clearTimeout(handler)
  }, [inputValue, onSearch])

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)
  }

  const handleQuickFilter = (filter: string) => {
    const newQuick = currentFilters.quick.includes(filter)
      ? currentFilters.quick.filter(f => f !== filter)
      : [...currentFilters.quick, filter]
      
    onFilterChange({ ...currentFilters, quick: newQuick })
  }

  const handleAdvancedFilter = (key: keyof FilterState, values: string[]) => {
    onFilterChange({ ...currentFilters, [key]: values })
  }

  const handleClear = () => {
    setInputValue("")
    onClear()
  }

  // Convert string array to MultiSelect options
  const toOptions = (arr: string[]) => arr.map(item => ({ value: item, label: item }))

  return (
    <div className="bg-card/70 backdrop-blur-xl border border-border p-6 rounded-3xl shadow-sm space-y-4 mb-8">
      {/* Search Bar */}
      <div className="relative flex items-center rounded-2xl bg-background border border-border shadow-inner focus-within:border-[var(--company-primary)]/50 focus-within:ring-4 focus-within:ring-[var(--company-primary)]/10 transition-all">
        <Search className="absolute left-5 w-6 h-6 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          value={inputValue}
          onChange={handleSearch}
          placeholder="Search companies by name, technology, industry..."
          className="w-full pl-14 pr-4 py-4 bg-transparent border-0 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-0 text-base cursor-text caret-[var(--company-primary)] font-medium"
        />
        {inputValue && (
          <button onClick={handleClear} className="absolute right-5 text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Quick Filters */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-xs font-bold text-muted-foreground uppercase mr-2">Quick Filters:</span>
        {quickFilters.map((filter) => (
          <button
            key={filter}
            onClick={() => handleQuickFilter(filter)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
              currentFilters.quick.includes(filter) 
                ? "bg-[var(--company-primary)] text-white border-[var(--company-primary)]" 
                : "bg-secondary text-secondary-foreground border-border hover:bg-secondary/80"
            }`}
          >
            {filter === "Following" ? `Following (${savedCompanies.filter(c => c.status !== 'Removed by User').length})` : filter}
          </button>
        ))}
        
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="ml-auto text-xs font-bold text-[var(--company-primary)] hover:text-[var(--company-primary)]/80 hover:bg-[var(--company-primary)]/10"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
          {showAdvanced ? "Hide Advanced" : "Advanced Filters"}
        </Button>
      </div>

      {/* Advanced Filters (Collapsible) */}
      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-border mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Industry</Label>
            <MultiSelect
              options={toOptions(COMPANY_INDUSTRIES)}
              selected={currentFilters.industries}
              onChange={(val) => handleAdvancedFilter("industries", val)}
              placeholder="Select industries..."
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Company Type</Label>
            <MultiSelect
              options={toOptions(COMPANY_TYPES)}
              selected={currentFilters.companyTypes}
              onChange={(val) => handleAdvancedFilter("companyTypes", val)}
              placeholder="Select types..."
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Company Size</Label>
            <MultiSelect
              options={toOptions(COMPANY_SIZES)}
              selected={currentFilters.sizes}
              onChange={(val) => handleAdvancedFilter("sizes", val)}
              placeholder="Select sizes..."
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Remote Policy</Label>
            <MultiSelect
              options={toOptions(REMOTE_POLICIES)}
              selected={currentFilters.remotePolicies}
              onChange={(val) => handleAdvancedFilter("remotePolicies", val)}
              placeholder="Select policies..."
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Funding Stage</Label>
            <MultiSelect
              options={toOptions(FUNDING_STAGES)}
              selected={currentFilters.fundingStages}
              onChange={(val) => handleAdvancedFilter("fundingStages", val)}
              placeholder="Select funding stages..."
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Technologies</Label>
            <MultiSelect
              options={toOptions(DEFAULT_TECHNOLOGIES)}
              selected={currentFilters.technologies}
              onChange={(val) => handleAdvancedFilter("technologies", val)}
              placeholder="Select technologies..."
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Benefits</Label>
            <MultiSelect
              options={toOptions(DEFAULT_BENEFITS)}
              selected={currentFilters.benefits}
              onChange={(val) => handleAdvancedFilter("benefits", val)}
              placeholder="Select benefits..."
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase">Verification</Label>
            <MultiSelect
              options={toOptions(VERIFICATION_STATUSES)}
              selected={currentFilters.verificationStatuses}
              onChange={(val) => handleAdvancedFilter("verificationStatuses", val)}
              placeholder="Select status..."
            />
          </div>
        </div>
      )}
    </div>
  )
}
