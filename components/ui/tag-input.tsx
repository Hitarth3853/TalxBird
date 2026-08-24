"use client"

import React, { useState, KeyboardEvent } from "react"
import { X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"

interface TagInputProps {
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  className?: string
}

export function TagInput({ value, onChange, placeholder, className }: TagInputProps) {
  const [inputValue, setInputValue] = useState("")

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      const newTag = inputValue.trim().replace(/^,/, '').replace(/,$/, '')
      if (newTag && !value.includes(newTag)) {
        onChange([...value, newTag])
      }
      setInputValue("")
    } else if (e.key === "Backspace" && !inputValue && value.length > 0) {
      // Remove last tag if backspace is pressed and input is empty
      onChange(value.slice(0, -1))
    }
  }

  const removeTag = (tagToRemove: string) => {
    onChange(value.filter((tag) => tag !== tagToRemove))
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 p-2 border border-input rounded-md bg-transparent focus-within:ring-1 focus-within:ring-ring ${className}`}>
      {value.map((tag) => (
        <Badge key={tag} variant="secondary" className="gap-1 px-2 py-1 bg-secondary text-secondary-foreground text-sm flex items-center">
          {tag}
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground rounded-full p-0.5 outline-none focus:ring-1 focus:ring-ring"
            onClick={() => removeTag(tag)}
          >
            <X className="w-3 h-3" />
            <span className="sr-only">Remove tag {tag}</span>
          </button>
        </Badge>
      ))}
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={value.length === 0 ? placeholder : "Type and press enter..."}
        className="flex-1 min-w-[120px] bg-transparent outline-none border-none text-sm placeholder:text-muted-foreground p-1 focus:ring-0"
      />
    </div>
  )
}
