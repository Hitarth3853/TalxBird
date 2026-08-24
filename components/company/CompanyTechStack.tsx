interface CompanyTechStackProps {
  technologies: string[]
  maxDisplay?: number
}

export function CompanyTechStack({ technologies, maxDisplay = 4 }: CompanyTechStackProps) {
  if (!technologies || technologies.length === 0) return null

  const displayTechs = technologies.slice(0, maxDisplay)
  const remaining = technologies.length - maxDisplay

  return (
    <div className="flex flex-wrap gap-2 mt-4 mb-4">
      {displayTechs.map((tech) => (
        <span 
          key={tech} 
          className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold tracking-wide"
        >
          {tech}
        </span>
      ))}
      {remaining > 0 && (
        <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold tracking-wide">
          +{remaining}
        </span>
      )}
    </div>
  )
}
