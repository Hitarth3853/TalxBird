import { CheckCircle2, Star, EyeOff } from "lucide-react"

interface CompanyHeaderProps {
  logo: string
  name: string
  verificationStatus: string
  onHide?: () => void
}

export function CompanyHeader({ logo, name, verificationStatus, onHide }: CompanyHeaderProps) {
  return (
    <div className="flex justify-between items-start gap-3">
      {logo ? (
        <img 
          src={logo} 
          alt={name} 
          className="w-14 h-14 rounded-2xl object-cover shadow-sm"
        />
      ) : (
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center font-extrabold text-primary text-xl select-none shadow-sm">
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      
      <div className="flex flex-col items-end gap-1.5 pt-1">
        <div className="flex items-center gap-2">
          {onHide && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onHide();
              }}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 p-1.5 rounded-full"
              title="Hide Company"
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>
          )}
          {verificationStatus === "ENTERPRISE" && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/30 text-orange-500 text-[10px] font-extrabold uppercase border border-orange-100 dark:border-orange-900/50">
            <Star className="w-3 h-3 fill-orange-500 text-orange-500" /> Enterprise
          </span>
        )}
        {verificationStatus === "VERIFIED" && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 text-[10px] font-extrabold uppercase border border-emerald-100 dark:border-emerald-900/50">
            <CheckCircle2 className="w-3 h-3" /> Verified
          </span>
        )}
        {verificationStatus === "COMMUNITY" && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-muted-foreground text-[10px] font-bold uppercase border border-border">
            ⚪ Community
          </span>
        )}
        </div>
      </div>
    </div>
  )
}

export function CompanyTitle({ name, type }: { name: string, type: string }) {
  return (
    <div className="space-y-1 mt-4">
      <h3 className="font-serif font-black text-2xl text-foreground line-clamp-1 group-hover:text-foreground/80 transition-colors">
        {name}
      </h3>
      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{type}</p>
    </div>
  )
}
