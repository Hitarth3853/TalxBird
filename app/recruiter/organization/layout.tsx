"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { useWorkspace } from "@/lib/workspace-context"
import { DashboardHeader } from "@/components/dashboard-header"
import {
  Users,
  Building,
  Briefcase,
  Mail,
  Shield,
  Building2,
  FolderTree,
  Sparkles,
  Settings
} from "lucide-react"

export default function OrganizationLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { currentUser, isLoaded } = useUser()
  const { isOrgLoaded, isIndependent, hasPermission, isOwnerOrAdmin } = useWorkspace()

  useEffect(() => {
    if (!isLoaded || !isOrgLoaded) return

    if (!currentUser) {
      router.push("/login")
      return
    }
    if (currentUser.role !== "recruiter") {
      router.push("/")
      return
    }

    // Independent recruiters should not access the organization management UI
    if (isIndependent) {
      router.replace("/recruiter/settings/organization")
      return
    }
    
    // We allow access even if not admin so they can see basic org data,
    // actual permissions should be handled at the page level.

  }, [currentUser, isLoaded, isOrgLoaded, isIndependent, router])

  if (!isLoaded || !isOrgLoaded) return <div className="min-h-screen bg-background" />
  if (!currentUser || currentUser.role !== "recruiter" || isIndependent) return <div className="min-h-screen bg-background" />

  const navItems = [
    {
      title: "Directory",
      href: "/recruiter/organization",
      icon: Users,
      exact: true
    },
    {
      title: "AI Wallet & Usage",
      href: "/recruiter/organization/ai-wallet",
      icon: Sparkles,
    },
    {
      title: "Branches",
      href: "/recruiter/organization/branches",
      icon: Building2,
    },
    {
      title: "Departments",
      href: "/recruiter/organization/departments",
      icon: FolderTree,
    },
    {
      title: "Invitations",
      href: "/recruiter/organization/invitations",
      icon: Mail,
    },
    {
      title: "Audit Logs",
      href: "/recruiter/organization/audit-logs",
      icon: Shield,
    },
    {
      title: "Settings",
      href: "/recruiter/settings/organization/profile",
      icon: Settings,
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <DashboardHeader type="recruiter" />
      
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="hidden w-64 flex-col border-r bg-card md:flex">
          <div className="p-6">
            <h2 className="text-lg font-semibold tracking-tight">Organization</h2>
            <p className="text-sm text-muted-foreground">Manage your enterprise</p>
          </div>
          <nav className="flex-1 space-y-1 p-4">
            {navItems.map((item) => {
              const isActive = item.exact 
                ? pathname === item.href
                : pathname.startsWith(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive 
                      ? "bg-primary text-primary-foreground" 
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.title}
                </Link>
              )
            })}
          </nav>
        </aside>

        {/* Mobile Navigation */}
        <div className="border-b bg-card md:hidden">
          <nav className="flex overflow-x-auto p-4 gap-2 scrollbar-none">
            {navItems.map((item) => {
              const isActive = item.exact 
                ? pathname === item.href
                : pathname.startsWith(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    isActive 
                      ? "bg-primary text-primary-foreground" 
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.title}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="container mx-auto max-w-6xl p-6 md:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
