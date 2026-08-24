"use client"

import { Search, Filter, X } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { STATUS_OPTIONS } from "./constants"

interface FilterBarProps {
  searchTerm: string
  onSearchChange: (val: string) => void
  activeStatuses: string[]
  onStatusChange: (statuses: string[]) => void
  totalCount: number
}

export function FilterBar({ searchTerm, onSearchChange, activeStatuses, onStatusChange, totalCount }: FilterBarProps) {
  
  const toggleStatus = (statusValue: string) => {
    if (activeStatuses.includes(statusValue)) {
      onStatusChange(activeStatuses.filter(s => s !== statusValue))
    } else {
      onStatusChange([...activeStatuses, statusValue])
    }
  }

  const clearFilters = () => {
    onSearchChange("")
    onStatusChange([])
  }

  const hasFilters = searchTerm.length > 0 || activeStatuses.length > 0

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
      <div className="relative flex-1 w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input 
          placeholder="Search by company or job title..." 
          className="pl-9 bg-card border-border h-11 rounded-xl shadow-sm focus-visible:ring-primary/20"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchTerm && (
          <button 
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 w-full sm:w-auto">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-11 rounded-xl bg-card border-border shadow-sm gap-2 whitespace-nowrap">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span>Status Filter</span>
              {activeStatuses.length > 0 && (
                <span className="flex items-center justify-center bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 rounded-full ml-1">
                  {activeStatuses.length}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-popover border-border rounded-xl shadow-lg p-1">
            <DropdownMenuLabel className="font-semibold text-foreground py-2 px-2">Filter by Status</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-border" />
            {STATUS_OPTIONS.filter(o => o.value !== "all").map((option) => (
              <DropdownMenuCheckboxItem
                key={option.value}
                checked={activeStatuses.includes(option.value)}
                onCheckedChange={() => toggleStatus(option.value)}
                className="rounded-lg cursor-pointer my-0.5"
              >
                {option.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {hasFilters && (
          <Button 
            variant="ghost" 
            onClick={clearFilters}
            className="h-11 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary px-3"
          >
            Clear
          </Button>
        )}

        <div className="hidden md:flex items-center justify-center h-11 px-4 bg-secondary/50 border border-border rounded-xl shadow-sm text-sm font-semibold text-foreground whitespace-nowrap ml-auto">
          {totalCount} {totalCount === 1 ? 'Result' : 'Results'}
        </div>
      </div>
    </div>
  )
}
