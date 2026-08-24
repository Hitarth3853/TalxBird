"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { PageLoader } from "@/components/ui/loading-states"
import { 
  Bell, 
  BellOff,
  FileCheck,
  Briefcase,
  Info,
  CheckCircle2
} from "lucide-react"

export default function RecruiterNotificationsPage() {
  const router = useRouter()
  const { currentUser, notifications, markNotificationRead, isLoaded } = useUser()

  useEffect(() => {
    if (isLoaded && (!currentUser || currentUser.role !== "recruiter")) {
      router.push("/login")
    }
  }, [currentUser, isLoaded, router])

  if (!isLoaded || !currentUser || currentUser.role !== "recruiter") {
    return <PageLoader text="Loading notifications..." />
  }

  const myNotifications = notifications
    .filter(n => n.userId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const unreadCount = myNotifications.filter(n => !n.read).length

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "application":
        return <FileCheck className="w-5 h-5 text-primary" />
      case "job":
        return <Briefcase className="w-5 h-5 text-success" />
      case "system":
        return <Info className="w-5 h-5 text-warning" />
      default:
        return <Bell className="w-5 h-5 text-muted-foreground" />
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffMins = Math.floor(diffTime / (1000 * 60))
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60))
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffMins < 1) return "Just now"
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays === 1) return "Yesterday"
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString()
  }

  const markAllAsRead = () => {
    myNotifications.forEach(n => {
      if (!n.read) {
        markNotificationRead(n.id)
      }
    })
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader type="recruiter" />

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Notifications</h1>
            <p className="text-muted-foreground">
              {unreadCount > 0 ? `You have ${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}` : "All caught up!"}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" onClick={markAllAsRead}>
              Mark all as read
            </Button>
          )}
        </div>

        {myNotifications.length === 0 ? (
          <div className="text-center py-16">
            <BellOff className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">No Notifications</h3>
            <p className="text-muted-foreground">
              {"You're all caught up! Check back later for updates."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {myNotifications.map((notification) => (
              <Card 
                key={notification.id} 
                className={`bg-card border-border transition-colors ${
                  !notification.read ? "border-primary/30 bg-primary/5" : ""
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      !notification.read ? "bg-primary/10" : "bg-secondary"
                    }`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className={`font-medium ${!notification.read ? "text-foreground" : "text-muted-foreground"}`}>
                            {notification.title}
                          </h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            {notification.message}
                          </p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(notification.createdAt)}
                        </span>
                      </div>
                      {!notification.read && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="mt-2 text-primary"
                          onClick={() => markNotificationRead(notification.id)}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Mark as read
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
