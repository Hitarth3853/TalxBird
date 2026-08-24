"use client"
import { TalxBirdIcon } from "@/components/ui/talxbird-logo"

import React from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { ROUTES } from "@/lib/routes"
import { Button } from "@/components/ui/button"
import { WorkspaceSwitcher } from "@/components/workspace-switcher"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"
import { cn } from "@/lib/utils"
import { 
  FileText, 
  Bell, 
  User, 
  Settings, 
  LogOut,
  Briefcase,
  FileCheck,
  Search,
  Building2,
  Users,
  Plus,
  CreditCard,
  Bot,
  ChevronDown,
  MessageSquare,
  Star,
  Award,
  TrendingUp,
  LayoutDashboard
} from "lucide-react"

interface DashboardHeaderProps {
  type: "applicant" | "recruiter"
}

const ListItem = React.forwardRef<
  React.ElementRef<typeof Link>,
  React.ComponentPropsWithoutRef<typeof Link> & { icon?: React.ElementType, href: string }
>(({ className, title, children, icon: Icon, href, ...props }, ref) => {
  return (
    <li>
      <Link
        href={href}
        ref={ref as any}
        className={cn(
          "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
          className
        )}
        {...props}
      >
        <div className="flex items-center gap-2 text-sm font-medium leading-none">
          {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
          {title}
        </div>
        {children && (
          <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1">
            {children}
          </p>
        )}
      </Link>
    </li>
  )
})
ListItem.displayName = "ListItem"

interface NavSubmenuItem {
  href: string
  title: string
  icon: React.ElementType
  description: string
}

interface NavMenuItemConfig {
  value: string
  label: string
  items: NavSubmenuItem[]
  activePaths: string[]
}

const RECRUITER_NAV_CONFIG: NavMenuItemConfig[] = [
  {
    value: "hiring",
    label: "Hiring",
    activePaths: [ROUTES.RECRUITER.JOBS, ROUTES.RECRUITER.PROJECT_CONTRIBUTIONS],
    items: [
      {
        href: ROUTES.RECRUITER.JOBS,
        title: "Job Postings",
        icon: Briefcase,
        description: "Manage all your active and closed job postings."
      },
      {
        href: ROUTES.RECRUITER.PROJECT_CONTRIBUTIONS,
        title: "Project Gigs",
        icon: Award,
        description: "Find specialized talent for short-term projects."
      }
    ]
  },
  {
    value: "candidates",
    label: "Candidates",
    activePaths: [ROUTES.RECRUITER.APPLICANTS, ROUTES.RECRUITER.TOP_MATCHES],
    items: [
      {
        href: ROUTES.RECRUITER.APPLICANTS,
        title: "Applicants",
        icon: Users,
        description: "Review and manage candidates who have applied."
      },
      {
        href: ROUTES.RECRUITER.TOP_MATCHES,
        title: "Top Matches",
        icon: Star,
        description: "View AI-curated top candidates across your jobs."
      }
    ]
  }
]

export function DashboardHeader({ type }: DashboardHeaderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { currentUser, logout, notifications } = useUser()

  const unreadNotifications = notifications.filter(
    n => n.userId === currentUser?.id && !n.read
  ).length

  const handleLogout = () => {
    logout(ROUTES.HOME)
  }

  const applicantLinks = [
    { href: ROUTES.APPLICANT.DASHBOARD, label: "Dashboard", icon: User },
    { href: ROUTES.APPLICANT.JOBS, label: "Find Jobs", icon: Search },
    { href: ROUTES.COMPANIES, label: "Companies", icon: Building2 },
    { href: ROUTES.APPLICANT.APPLICATIONS, label: "Applications", icon: FileCheck },
    { href: ROUTES.APPLICANT.AI_AGENT, label: "AI Agent", icon: Bot },
    { href: ROUTES.APPLICANT.INTERVIEW_PREP, label: "Interview Prep", icon: MessageSquare },
  ]

  // For mobile fallback
  const recruiterMobileLinks = [
    { href: ROUTES.RECRUITER.DASHBOARD, label: "Dashboard", icon: LayoutDashboard },
    { href: ROUTES.RECRUITER.ANALYTICS, label: "Analytics", icon: TrendingUp },
    { href: ROUTES.RECRUITER.JOBS, label: "Jobs", icon: Briefcase },
    { href: ROUTES.RECRUITER.APPLICANTS, label: "Applicants", icon: Users },
    { href: ROUTES.RECRUITER.TOP_MATCHES, label: "Matches", icon: Star },
    { href: ROUTES.COMPANIES, label: "Companies", icon: Building2 },
    { href: ROUTES.RECRUITER.RESUME_SELECTOR, label: "AI Tools", icon: Bot },
  ]

  const mobileLinks = currentUser?.role === "admin" ? [] : (type === "applicant" ? applicantLinks : recruiterMobileLinks)
 
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md text-foreground shadow-sm h-16 flex items-center">
      <div className="container mx-auto flex w-full items-center justify-between gap-4 px-4 h-full">
        <div className="flex min-w-0 items-center gap-10">
          <Link href={ROUTES.HOME} className="flex items-center gap-2 shrink-0 group">
            <TalxBirdIcon className="h-8 w-8" />
            <span className="text-xl font-bold tracking-tight text-foreground hidden sm:inline-block">
              Talx<span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
            </span>
          </Link>
          <nav className="hidden items-center md:flex">
            {type === "recruiter" && currentUser?.role !== "admin" ? (
              <NavigationMenu delayDuration={0}>
                <NavigationMenuList className="gap-1">
                  <NavigationMenuItem value="dashboard">
                    <Link href={ROUTES.RECRUITER.DASHBOARD} className={cn(navigationMenuTriggerStyle(), pathname === ROUTES.RECRUITER.DASHBOARD && "bg-accent/50")}>
                      Dashboard
                    </Link>
                  </NavigationMenuItem>
                  
                  {RECRUITER_NAV_CONFIG.map((menuItem) => (
                    <NavigationMenuItem key={menuItem.value} value={menuItem.value}>
                      <NavigationMenuTrigger className={cn(
                        menuItem.activePaths.some(p => pathname.includes(p)) && "bg-accent/50"
                      )}>
                        {menuItem.label}
                      </NavigationMenuTrigger>
                      <NavigationMenuContent>
                        <ul className={cn(
                          "grid gap-3 p-4",
                          menuItem.value === "hiring" 
                            ? "w-[400px] md:w-[500px] md:grid-cols-2 lg:w-[600px]" 
                            : "w-[400px] md:w-[500px] md:grid-cols-2"
                        )}>
                          {menuItem.items.map((subItem) => (
                            <ListItem key={subItem.href} href={subItem.href} title={subItem.title} icon={subItem.icon}>
                              {subItem.description}
                            </ListItem>
                          ))}
                        </ul>
                      </NavigationMenuContent>
                    </NavigationMenuItem>
                  ))}
                  
                  <NavigationMenuItem value="analytics">
                    <Link href={ROUTES.RECRUITER.ANALYTICS} className={cn(navigationMenuTriggerStyle(), pathname === ROUTES.RECRUITER.ANALYTICS && "bg-accent/50")}>
                      Analytics
                    </Link>
                  </NavigationMenuItem>

                  <NavigationMenuItem value="discover">
                    <Link href={ROUTES.COMPANIES} className={cn(navigationMenuTriggerStyle(), pathname === ROUTES.COMPANIES && "bg-accent/50")}>
                      Discover
                    </Link>
                  </NavigationMenuItem>

                  <NavigationMenuItem value="ai-tools">
                    <Link href={ROUTES.RECRUITER.RESUME_SELECTOR} className={cn(navigationMenuTriggerStyle(), pathname === ROUTES.RECRUITER.RESUME_SELECTOR && "bg-accent/50")}>
                      AI Tools
                    </Link>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>
            ) : type === "applicant" && currentUser?.role !== "admin" ? (
              <div className="flex items-center gap-1">
                {applicantLinks.map((link) => (
                  <Link 
                    key={link.href}
                    href={link.href}
                    className={cn(navigationMenuTriggerStyle(), pathname === link.href && "bg-accent/50")}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-4 ml-auto">
          {type === "recruiter" && (
            <div className="hidden lg:flex items-center gap-4">
              <WorkspaceSwitcher />
              <Button asChild size="sm" className="font-semibold shadow-sm h-9">
                <Link href={ROUTES.RECRUITER.POST_JOB}>
                  <Plus className="w-4 h-4 mr-2" />
                  Post Job
                </Link>
              </Button>
              <div className="h-6 w-px bg-border mx-1"></div>
            </div>
          )}

          {/* Notifications */}
          <Button asChild variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground h-9 w-9">
            <Link href={type === "applicant" ? ROUTES.APPLICANT.NOTIFICATIONS : ROUTES.RECRUITER.NOTIFICATIONS}>
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground border-2 border-card">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </Link>
          </Button>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex h-9 items-center gap-2 rounded-full px-1.5 text-muted-foreground hover:text-foreground md:pl-2 md:pr-3 border border-transparent hover:border-border/50 hover:bg-accent/50 transition-all">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0 shadow-sm">
                  {(currentUser?.profile as any)?.avatar ? (
                    <img src={(currentUser?.profile as any).avatar} alt="User avatar" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-3 w-3 text-slate-600 dark:text-slate-300" />
                  )}
                </div>
                <span className="hidden max-w-[120px] truncate text-sm font-medium md:inline text-slate-700 dark:text-slate-200">{currentUser?.name || "User"}</span>
                <ChevronDown className="hidden md:inline-block h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-popover border-border">
              <div className="px-3 py-2">
                <p className="text-sm font-medium text-foreground">{currentUser?.name}</p>
                <p className="text-xs text-muted-foreground">{currentUser?.email}</p>
              </div>
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem asChild>
                <Link href={type === "applicant" ? ROUTES.APPLICANT.PROFILE : ROUTES.RECRUITER.PROFILE} className="flex items-center gap-2 cursor-pointer">
                  <User className="w-4 h-4" />
                  Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={type === "applicant" ? ROUTES.APPLICANT.SETTINGS : ROUTES.RECRUITER.SETTINGS.DASHBOARD} className="flex items-center gap-2 cursor-pointer">
                  <Settings className="w-4 h-4" />
                  Settings
                </Link>
              </DropdownMenuItem>
              {type === "recruiter" && (
                <DropdownMenuItem asChild>
                  <Link href={ROUTES.RECRUITER.ORGANIZATION.DASHBOARD} className="flex items-center gap-2 cursor-pointer">
                    <Building2 className="w-4 h-4" />
                    Organization Console
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem 
                onClick={handleLogout}
                className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="absolute top-16 left-0 right-0 overflow-x-auto border-b border-border bg-card md:hidden shadow-sm">
        <nav className="flex items-center gap-1 px-4 py-2">
          {mobileLinks.map((link) => {
            const Icon = link.icon
            const isActive = pathname === link.href || (link.href !== `/${type}` && pathname.startsWith(link.href))
            return (
              <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.98]",
                    isActive 
                      ? "bg-primary text-primary-foreground shadow-sm" 
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground active:bg-secondary/80"
                  )}
                >
                <Icon className="h-3.5 w-3.5" />
                {link.label}
              </Link>
            )
          })}
          {type === "recruiter" && (
            <Link
              href={ROUTES.RECRUITER.POST_JOB}
              className="flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.98] bg-primary/10 text-primary hover:bg-primary/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Post Job
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
