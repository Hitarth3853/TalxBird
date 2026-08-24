"use client"

import React, { useRef, useEffect } from "react"
import { Bold, Italic, List, ListOrdered, Heading1, Heading2, Link as LinkIcon, RemoveFormatting } from "lucide-react"

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  id?: string
}

export function RichTextEditor({ value, onChange, placeholder, className, id }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value
    }
  }, [value])

  const execCommand = (command: string, arg?: string) => {
    document.execCommand(command, false, arg)
    editorRef.current?.focus()
    onChange(editorRef.current?.innerHTML || "")
  }

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML)
    }
  }

  const insertLink = () => {
    const url = prompt("Enter link URL:")
    if (url) {
      execCommand("createLink", url)
    }
  }

  return (
    <div className={`border border-input rounded-md overflow-hidden bg-background focus-within:ring-1 focus-within:ring-ring ${className}`} id={id}>
      <div className="flex flex-wrap items-center gap-1 p-1 border-b border-border bg-muted/20">
        <button type="button" onClick={() => execCommand("bold")} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded" title="Bold">
          <Bold className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => execCommand("italic")} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded" title="Italic">
          <Italic className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-border mx-1" />
        <button type="button" onClick={() => execCommand("formatBlock", "H1")} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded" title="Heading 1">
          <Heading1 className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => execCommand("formatBlock", "H2")} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded" title="Heading 2">
          <Heading2 className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-border mx-1" />
        <button type="button" onClick={() => execCommand("insertUnorderedList")} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded" title="Bullet List">
          <List className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => execCommand("insertOrderedList")} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded" title="Numbered List">
          <ListOrdered className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-border mx-1" />
        <button type="button" onClick={insertLink} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded" title="Insert Link">
          <LinkIcon className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => execCommand("removeFormat")} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded" title="Clear Formatting">
          <RemoveFormatting className="w-4 h-4" />
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onBlur={handleInput}
        className="p-3 min-h-[150px] outline-none prose prose-sm max-w-none text-foreground bg-transparent"
        data-placeholder={placeholder}
      />
    </div>
  )
}
