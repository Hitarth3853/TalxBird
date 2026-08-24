"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { DashboardHeader } from "@/components/dashboard-header"
import { useUser } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { cn } from "@/lib/utils"
import {
  User as UserIcon,
  Shield,
  Bell,
  Building2,
  Briefcase,
  Users,
  Sparkles,
  Cpu,
  Key,
  CreditCard,
  FileText,
  Download,
  ShieldAlert,
  LogOut,
  AlertTriangle
} from "lucide-react"

interface SettingsItem {
  title: string
  href: string
  icon: any
  danger?: boolean
  isShortcut?: boolean
}

interface SettingsGroup {
  title: string
  items: SettingsItem[]
}

const SETTINGS_GROUPS: SettingsGroup[] = [
  {
    title: "Account",
    items: [
      { title: "My Profile", href: "/recruiter/settings/profile", icon: UserIcon },
      { title: "Password & Security", href: "/recruiter/settings/security", icon: Shield },
      { title: "Notification Preferences", href: "/recruiter/settings/notifications", icon: Bell },
    ]
  },
  {
    title: "Organization",
    items: [
      { title: "Organization Profile", href: "/recruiter/settings/organization/profile", icon: Building2 },
      { title: "Workspace Settings", href: "/recruiter/settings/organization/workspace", icon: Briefcase },
      { title: "Members & Requests", href: "/recruiter/settings/organization/members", icon: Users },
      { title: "Verification", href: "/recruiter/settings/organization/verification", icon: Shield },
    ]
  },
  {
    title: "AI & Integrations",
    items: [
      { title: "AI Preferences", href: "/recruiter/settings/ai-preferences", icon: Sparkles },
      { title: "Integrations", href: "/recruiter/settings/integrations", icon: Cpu },
      { title: "API Keys", href: "/recruiter/settings/api-keys", icon: Key },
    ]
  },
  {
    title: "Billing",
    items: [
      { title: "Subscription", href: "/recruiter/settings/billing", icon: CreditCard },
      { title: "Billing & Payments", href: "/recruiter/settings/billing/payments", icon: FileText },
      { title: "Tax Information", href: "/recruiter/settings/billing/tax", icon: FileText },
    ]
  },
  {
    title: "Privacy & Data",
    items: [
      { title: "Documents", href: "/recruiter/settings/privacy/documents", icon: FileText },
      { title: "Data Export", href: "/recruiter/settings/privacy", icon: Download },
      { title: "Privacy Controls", href: "/recruiter/settings/privacy/controls", icon: ShieldAlert },
    ]
  }
]

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { currentUser } = useUser()
  const { isIndependent, isOrgLoaded } = useWorkspace()

  if (!currentUser || currentUser.role !== "recruiter" && (currentUser.role as string) !== "independent_recruiter" && (currentUser.role as string) !== "org_owner" && (currentUser.role as string) !== "org_admin" && (currentUser.role as string) !== "recruiter_member") {
    return null
  }

  if (!isOrgLoaded) return <div className="min-h-screen bg-background" />

  const getSettingsGroups = (): SettingsGroup[] => {
    return SETTINGS_GROUPS.map((group) => {
      if (group.title === "Organization") {
        if (isIndependent) {
          return {
            title: "Recruiter Organization",
            items: [
              { title: "Recruiter Organization", href: "/recruiter/settings/organization", icon: Building2 },
            ]
          }
        }
      }
      return group
    })
  }

  const activeGroups = getSettingsGroups()

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader type="recruiter" />
      
      <div className="container mx-auto px-4 py-8 max-w-[1200px]">
        <div className="flex flex-col space-y-8 lg:flex-row lg:space-x-12 lg:space-y-0">
          
          <aside className="lg:w-1/4">
            <nav className="flex flex-col space-y-8 sticky top-24">
              {activeGroups.map((group) => (
                <div key={group.title} className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-3">
                    {group.title}
                  </h4>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const isActive = pathname === item.href || (
                        !activeGroups.flatMap(g => g.items).some(other => other.href !== item.href && other.href.startsWith(item.href + '/')) &&
                        pathname.startsWith(item.href + '/')
                      )
                      const Icon = item.icon
                      
                      return (
                        <Link
                          key={item.title}
                          href={item.href}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                            isActive 
                              ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20" 
                              : item.danger
                                ? "text-destructive hover:bg-destructive/10"
                                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                          )}
                        >
                          <Icon className={cn("w-4 h-4", isActive ? "text-primary-foreground" : item.danger ? "text-destructive" : "opacity-70")} />
                          {item.title}
                          {item.isShortcut && <span className="ml-auto opacity-50">↗</span>}
                        </Link>
                      )
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>

          <main className="flex-1 max-w-3xl">
            {children}
          </main>
          
        </div>
      </div>
    </div>
  )
}
