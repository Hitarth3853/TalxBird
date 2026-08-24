"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import { 
  Mail, 
  Phone, 
  MapPin, 
  Sparkles, 
  Send, 
  CheckCircle2, 
  ArrowLeft,
  FileText,
  Clock,
  Globe
} from "lucide-react"

export default function ContactPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setTimeout(() => {
      setSubmitting(false)
      setSubmitted(true)
      setName("")
      setEmail("")
      setSubject("")
      setMessage("")
    }, 1200)
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-emerald-100 selection:text-emerald-900 font-sans relative overflow-hidden flex flex-col justify-between">
      
      {/* Background Gradients & Mesh */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-white">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-emerald-400/10 blur-[120px]" />
        <div className="absolute top-[20%] right-[-10%] w-[40vw] h-[60vw] rounded-full bg-purple-400/10 blur-[120px]" />
        <div className="absolute bottom-[-20%] left-[20%] w-[60vw] h-[40vw] rounded-full bg-blue-400/5 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.2]" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-border/50 bg-white/85 backdrop-blur-md shadow-sm">
        <div className="container mx-auto flex h-[72px] items-center justify-between px-4 max-w-7xl">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-600">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">TalxBird</span>
          </Link>
          
          <Link href="/">
            <Button variant="ghost" className="rounded-full gap-2 text-slate-655 hover:text-slate-900 hover:bg-slate-100">
              <ArrowLeft className="w-4 h-4" /> Back to Home
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-grow py-12 md:py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          
          <div className="grid lg:grid-cols-5 gap-12 md:gap-16 items-start">
            {/* Left Info Column */}
            <div className="lg:col-span-2 space-y-8 animate-in fade-in slide-in-from-left-4 duration-700">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 mb-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-semibold text-emerald-700">Always Connected</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
                  Get in touch with us
                </h1>
                <p className="text-lg text-slate-500 leading-relaxed">
                  Have questions about TalxBird? Want to see a custom demo or explore enterprise plans? Let's build a bridge together.
                </p>
              </div>

              <div className="space-y-6 pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Email Support</h3>
                    <p className="text-sm text-slate-500 mt-1">Our team replies within 12 hours.</p>
                    <a href="mailto:support@talxbird.com" className="text-sm font-bold text-emerald-600 hover:underline mt-1 block">
                      support@talxbird.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Phone & Callback</h3>
                    <p className="text-sm text-slate-500 mt-1">Mon-Fri from 9am to 6pm EST.</p>
                    <a href="tel:+18005550199" className="text-sm font-bold text-purple-600 hover:underline mt-1 block">
                      +1 (800) 555-0199
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Global HQ</h3>
                    <p className="text-sm text-slate-500 mt-1">TalxBird Inc.</p>
                    <span className="text-sm font-semibold text-slate-700 mt-0.5 block leading-relaxed">
                      100 Bridge Parkway, Suite 500<br/>San Francisco, CA 94105
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-6 flex flex-wrap gap-4 text-xs font-bold text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  <span>99.8% SLA Response</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Globe className="w-4 h-4" />
                  <span>24/7 Global Infrastructure</span>
                </div>
              </div>
            </div>

            {/* Right Form Card Column */}
            <div className="lg:col-span-3 animate-in fade-in slide-in-from-right-4 duration-700 delay-100">
              <Card className="bg-white/70 backdrop-blur-xl border border-white/60 shadow-2xl rounded-[32px] overflow-hidden">
                <CardContent className="p-8 md:p-10">
                  {submitted ? (
                    <div className="text-center py-12 space-y-6">
                      <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-600 border border-emerald-100 animate-bounce">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-2xl font-bold text-slate-900">Message Sent Successfully!</h3>
                        <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                          Thank you for reaching out. A platform support specialist or accounts manager has been assigned to your query and will contact you shortly.
                        </p>
                      </div>
                      <Button 
                        onClick={() => setSubmitted(false)} 
                        variant="outline" 
                        className="rounded-full border-slate-200 text-slate-700 hover:bg-slate-50 mt-4"
                      >
                        Send another message
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold text-slate-900">Send us a message</h2>
                        <p className="text-xs text-slate-500">We will respond as quickly as possible.</p>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="contact_name" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Your Name</Label>
                          <Input 
                            id="contact_name"
                            required
                            placeholder="Alex Morgan" 
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="bg-white/80 border-slate-200 rounded-xl text-sm"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="contact_email" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Work Email</Label>
                          <Input 
                            id="contact_email"
                            required
                            type="email"
                            placeholder="alex@company.com" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="bg-white/80 border-slate-200 rounded-xl text-sm"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="contact_subject" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Subject</Label>
                        <Input 
                          id="contact_subject"
                          required
                          placeholder="e.g. Enterprise Platform Demo Request" 
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          className="bg-white/80 border-slate-200 rounded-xl text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="contact_message" className="text-xs font-bold text-slate-400 uppercase tracking-wider">Message</Label>
                        <Textarea 
                          id="contact_message"
                          required
                          placeholder="Write your message here..." 
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          rows={5}
                          className="bg-white/80 border-slate-200 rounded-2xl text-sm placeholder:text-slate-400 focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                        />
                      </div>

                      <Button 
                        type="submit" 
                        disabled={submitting} 
                        className="w-full rounded-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition-all"
                      >
                        {submitting ? (
                          <>⌛ Sending...</>
                        ) : (
                          <>
                            <Send className="w-4 h-4" /> Send Message
                          </>
                        )}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8 bg-white relative z-10">
        <div className="container mx-auto px-4 text-center text-xs font-semibold text-slate-400 flex flex-wrap justify-between items-center max-w-7xl gap-4">
          <p>© {new Date().getFullYear()} TalxBird Inc. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-slate-700 transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-slate-700 transition-colors">Terms of Service</Link>
          </div>
        </div>
      </footer>

    </div>
  )
}
