"use client"

import { useEffect, useMemo, useRef, useState, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MessageCircle, Send, AlertCircle, Flag } from "lucide-react"
import { ReportModal } from "@/components/report-modal"

function MessagesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { currentUser, token } = useUser()
  
  const initialRoom = searchParams.get("room") || "global"
  const [room, setRoom] = useState(initialRoom)
  const [message, setMessage] = useState("")
  const [messages, setMessages] = useState<string[]>([])
  const [error, setError] = useState("")
  const [partnerName, setPartnerName] = useState("")
  const [showReportDialog, setShowReportDialog] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)

  const partnerId = useMemo(() => {
    return room.startsWith("chat_") ? room.replace("chat_", "") : null
  }, [room])

  useEffect(() => {
    if (!partnerId || !token) {
      setPartnerName("")
      return
    }

    const fetchPartner = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
        const response = await fetch(`${API_URL}/auth/users/${partnerId}`, {
        })
        if (response.ok) {
          const userData = await response.json()
          setPartnerName(userData.name)
        } else {
          setPartnerName("Chat User")
        }
      } catch (err) {
        setPartnerName("Chat User")
      }
    }

    fetchPartner()
  }, [partnerId])

  const wsUrl = useMemo(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
    const wsBase = apiBase.replace("http://", "ws://").replace("https://", "wss://")
    return `${wsBase}/ws?room=${encodeURIComponent(room)}`
  }, [room])

  useEffect(() => {
    if (!currentUser || !token) {
      router.push("/login")
      return
    }

    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      setMessages((prev) => [...prev, `Connected to chat room ${room}`])
    }

    ws.onmessage = (event) => {
      setMessages((prev) => [...prev, event.data])
    }

    ws.onerror = () => {
      setError("Unable to connect to chat. Please try again.")
    }

    ws.onclose = () => {
      setMessages((prev) => [...prev, "Chat disconnected."])
    }

    return () => {
      ws.close()
    }
  }, [currentUser, router, wsUrl, room])

  const sendMessage = () => {
    if (!message.trim()) return
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setError("Chat is not connected yet")
      return
    }
    if (!currentUser) return

    const payload = `${currentUser.name}: ${message}`
    ws.send(payload)
    setMessage("")
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Card className="bg-card border-border">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <MessageCircle className="w-6 h-6 text-primary" />
                <CardTitle>
                  {partnerId && partnerName ? `Chat with ${partnerName}` : "Real-Time Messaging"}
                </CardTitle>
              </div>
              {partnerId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowReportDialog(true)}
                  className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive border-border gap-2"
                >
                  <Flag className="w-4 h-4" />
                  Report User
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Room</label>
              <Input value={room} onChange={(e) => setRoom(e.target.value)} />
            </div>

            <div className="h-80 overflow-y-auto rounded-xl border border-border bg-muted p-4 text-sm text-foreground">
              {messages.length === 0 ? (
                <p className="text-muted-foreground">Waiting for messages...</p>
              ) : (
                messages.map((msg, index) => (
                  <div key={index} className="py-1 border-b border-border last:border-0">
                    {msg}
                  </div>
                ))
              )}
            </div>

            <div className="flex gap-3">
              <Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Type a message" />
              <Button onClick={sendMessage} className="flex items-center gap-2">
                <Send className="w-4 h-4" />
                Send
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>

      {partnerId && (
        <ReportModal
          isOpen={showReportDialog}
          onClose={() => setShowReportDialog(false)}
          targetType="user"
          targetId={partnerId}
          targetName={partnerName || "User"}
        />
      )}
    </div>
  )
}

function MessagesPageContent() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
        Loading chat...
      </div>
    }>
      <MessagesContent />
    </Suspense>
  )
}


export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><p className="text-slate-500">Loading...</p></div>}>
      <MessagesPageContent />
    </Suspense>
  )
}
