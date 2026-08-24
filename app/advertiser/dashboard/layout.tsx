"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useUser } from "@/lib/user-context"
import {
  Megaphone, LayoutDashboard, Target, Activity, Settings, LogOut,
  Bot, ShieldCheck, CreditCard, Wallet, BarChart3, FileText,
  Users, Palette, PlusSquare, HelpCircle, Bell,
  Building2, Zap, BadgeCheck, ChevronRight, TrendingUp
} from "lucide-react"
import { RoleGuard } from "@/components/role-guard"
import { useState } from "react"

const navSections = [
  {
    label: "Main",
    items: [
      { name: "Overview", href: "/advertiser/dashboard", icon: LayoutDashboard, exact: true },
    ]
  },
  {
    label: "Campaign Center",
    items: [
      { name: "Campaigns", href: "/advertiser/dashboard/campaigns", icon: Target },
    ]
  },
  {
    label: "Intelligence",
    items: [
      { name: "AI Campaign Assistant", href: "/advertiser/dashboard/ai-assistant", icon: Bot },
    ]
  },
  {
    label: "Finance",
    items: [
      { name: "Finance Hub", href: "/advertiser/dashboard/finance", icon: Wallet },
    ]
  },
  {
    label: "Account",
    items: [
      { name: "Account Management", href: "/advertiser/dashboard/account", icon: Settings },
    ]
  }
]

export default function AdvertiserDashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user, logout } = useUser()

  const verificationStatus = (user?.profile as any)?.verificationStatus
  const verificationLabel = verificationStatus === "verified" ? "Verified" : verificationStatus === "pending" ? "In Review" : "Unverified"
  const verificationColor = verificationStatus === "verified" ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30" : verificationStatus === "pending" ? "text-amber-400 bg-amber-500/10 border-amber-500/30" : "text-red-400 bg-red-500/10 border-red-500/30"

  const pageName = pathname.split("/").filter(Boolean).pop()
  const pageLabel = pageName === "dashboard" ? "Overview" : (pageName || "").replace(/-/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())

  return (
    <RoleGuard allowedRoles={["advertiser"]} requireOnboarding={false}>
      <div className="min-h-screen bg-[#080617] flex text-white">
        {/* Sidebar */}
        <aside className="w-60 bg-[#0a0820] border-r border-white/5 flex flex-col fixed inset-y-0 z-20 shadow-[4px_0_20px_rgba(0,0,0,0.5)]">
          {/* Logo */}
          <div className="h-14 flex items-center px-4 border-b border-white/5 shrink-0">
            <Link href="/advertiser/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 shadow-[0_0_12px_rgba(139,92,246,0.4)]">
                <Megaphone className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="font-black text-sm tracking-tight text-white">Ads Manager</span>
            </Link>
          </div>

          {/* Nav Sections */}
          <div className="flex-1 overflow-y-auto py-2">
            {navSections.map((section) => (
              <div key={section.label} className="mb-1 px-2">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-600 px-2 pt-3 pb-1">{section.label}</p>
                {section.items.map((item) => {
                  const itemAny = item as any
                  const isActive = itemAny.exact
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(item.href + "/")
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 mb-0.5 ${
                        isActive
                          ? "bg-violet-500/15 text-violet-300 border border-violet-500/20 shadow-[0_0_10px_rgba(139,92,246,0.1)]"
                          : "text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent"
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-violet-400" : ""}`} />
                      {item.name}
                    </Link>
                  )
                })}
              </div>
            ))}
          </div>

          {/* User + Wallet Footer */}
          <div className="border-t border-white/5 p-3 space-y-2.5 shrink-0">
            {/* Wallet Balance */}
            <Link href="/advertiser/dashboard/billing">
              <div className="bg-gradient-to-r from-violet-500/10 to-pink-500/10 border border-violet-500/20 rounded-xl px-3 py-2 hover:from-violet-500/15 hover:to-pink-500/15 transition-all cursor-pointer">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Wallet Balance</span>
                  <Wallet className="w-3 h-3 text-violet-400" />
                </div>
                <p className="text-sm font-black text-white">$1,250.00</p>
                <p className="text-[9px] text-violet-400 font-semibold mt-0.5">Add Funds ?</p>
              </div>
            </Link>

            {/* User */}
            <div className="flex items-center gap-2.5 px-1">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-xs font-black text-white shrink-0">
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
              <div className="flex-1 overflow-hidden min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">{user?.name}</p>
                <div className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded border ${verificationColor}`}>
                  <BadgeCheck className="w-2.5 h-2.5" />
                  {verificationLabel}
                </div>
              </div>
              <button
                onClick={() => logout()}
                className="text-slate-600 hover:text-red-400 transition-colors p-1 rounded"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 ml-60 flex flex-col min-h-screen">
          {/* Top Header */}
          <header className="h-14 bg-[#0a0820]/90 backdrop-blur-xl border-b border-white/5 flex items-center px-6 justify-between sticky top-0 z-10">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Building2 className="w-3.5 h-3.5" />
                <span className="font-semibold text-slate-300 truncate max-w-[120px]">{(user?.profile as any)?.companyName || "Your Company"}</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-slate-400 capitalize">{pageLabel}</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                </span>
                Live
              </div>
              <div className="hidden sm:flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-full">
                <Zap className="w-2.5 h-2.5" />
                Beta
              </div>
              <button className="relative p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                <Bell className="w-4 h-4" />
                <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-violet-500 rounded-full animate-pulse" />
              </button>
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-xs font-black text-white">
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
            </div>
          </header>

          <div className="flex-1 p-5 bg-[#080617]">
            {children}
          </div>
        </main>
      </div>
    </RoleGuard>
  )
}
