"use client"

import { useState, FormEvent, useRef, useEffect, use } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  FileText, 
  ArrowLeft, 
  Mail, 
  Phone, 
  MessageSquare, 
  AlertCircle, 
  CheckCircle2, 
  Lock, 
  Eye, 
  EyeOff,
  Timer
} from "lucide-react"

type RecoveryStep = 1 | 2 | 3 | 4 | 5

export default function ForgotPasswordPage() {
  const router = useRouter()

  // Mode and Recovery State
  const [recoveryMode, setRecoveryMode] = useState<"password" | "details">("password")
  const [step, setStep] = useState<RecoveryStep>(1)
  const [identifier, setIdentifier] = useState("")
  const [channel, setChannel] = useState<"email" | "sms" | "whatsapp">("email")
  const [otp, setOtp] = useState<string[]>(new Array(6).fill(""))
  const [token, setToken] = useState("")
  
  // Recovered details state
  const [recoveredEmail, setRecoveredEmail] = useState("")
  const [recoveredName, setRecoveredName] = useState("")

  // Reset Password State
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  // Status & UI State
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [devOtp, setDevOtp] = useState("")
  const [countdown, setCountdown] = useState(300) // 5 minutes code expiry countdown

  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // Pre-fill email/mode parameters if passed from login page
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const emailParam = params.get("email")
      const modeParam = params.get("mode")
      if (emailParam) {
        setIdentifier(emailParam)
      }
      if (modeParam === "details") {
        setRecoveryMode("details")
        setChannel("sms") // Default details recovery to SMS (forgot email)
      }
    }
  }, [])

  // Expiry Countdown Timer
  useEffect(() => {
    if (step !== 3 || countdown <= 0) return

    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [step, countdown])

  // Auto focus first OTP box on entering Step 3
  useEffect(() => {
    if (step === 3) {
      setTimeout(() => {
        inputRefs.current[0]?.focus()
      }, 150)
    }
  }, [step])

  const handleIdentifierSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError("")
    if (!identifier.trim()) {
      setError(
        recoveryMode === "details"
          ? "Please enter your registered phone number"
          : "Please enter your email or phone number"
      )
      return
    }
    setStep(2)
  }

  const handleSendOTP = async () => {
    setError("")
    setIsLoading(true)
    setDevOtp("")
    setCountdown(300) // Reset timer to 5 minutes

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/auth/otp/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ identifier, channel }),
      })

      const data = await response.json()
      if (response.ok) {
        if (data.dev_otp) {
          setDevOtp(data.dev_otp)
        }
        setStep(3)
      } else {
        setError(data.detail || "Failed to dispatch verification code. Please try again.")
      }
    } catch (err) {
      console.error(err)
      setError("Server connection failed. Please try again later.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleOtpChange = (val: string, index: number) => {
    if (isNaN(Number(val))) return // Only allow digits

    const newOtp = [...otp]
    newOtp[index] = val.substring(val.length - 1) // Store only the last character entered
    setOtp(newOtp)

    // Move to next block if filled
    if (val !== "" && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      if (otp[index] === "" && index > 0) {
        // Clear previous box and focus it
        const newOtp = [...otp]
        newOtp[index - 1] = ""
        setOtp(newOtp)
        inputRefs.current[index - 1]?.focus()
      } else {
        // Clear current box
        const newOtp = [...otp]
        newOtp[index] = ""
        setOtp(newOtp)
      }
    }
  }

  const handleVerifyOTP = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    
    const code = otp.join("")
    if (code.length < 6) {
      setError("Please enter the complete 6-digit verification code")
      return
    }

    setIsLoading(true)

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/auth/otp/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ identifier, otp_code: code }),
      })

      const data = await response.json()
      if (response.ok) {
        setToken(data.token)
        if (recoveryMode === "details") {
          await fetchRecoveredDetails(data.token)
        } else {
          setStep(4)
        }
      } else {
        setError(data.detail || "Invalid or expired verification code")
      }
    } catch (err) {
      console.error(err)
      setError("Server connection failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchRecoveredDetails = async (verifyToken: string) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/auth/recover-details`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token: verifyToken }),
      })
      const data = await response.json()
      if (response.ok) {
        setRecoveredEmail(data.email)
        setRecoveredName(data.name)
        setStep(5)
      } else {
        setError(data.detail || "Failed to retrieve account details.")
        setStep(1)
      }
    } catch (err) {
      setError("Server connection failed during details retrieval.")
      setStep(1)
    }
  }

  const handlePasswordResetSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")

    if (password.length < 6) {
      setError("Password must be at least 6 characters long")
      return
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setIsLoading(true)

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, new_password: password }),
      })

      const data = await response.json()
      if (response.ok) {
        setStep(5)
      } else {
        setError(data.detail || "Failed to update your password. Reset token may have expired.")
      }
    } catch (err) {
      console.error(err)
      setError("Server connection failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s < 10 ? "0" : ""}${s}`
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold text-foreground">TalxBird</span>
          </Link>
        </div>

        <Card className="bg-card border-border shadow-xl backdrop-blur-sm relative overflow-hidden">
          {/* Subtle Progress Bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-secondary">
            <div 
              className="bg-primary h-1 transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>

          <CardHeader>
            {step < 5 && (
              <div className="mb-4">
                <button
                  onClick={() => {
                    setError("")
                    if (step === 2) setStep(1)
                    else if (step === 3) setStep(2)
                    else if (step === 4) setStep(3)
                    else router.push("/login")
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
              </div>
            )}
            
            {step === 1 && (
              <>
                <CardTitle className="text-2xl text-foreground">
                  {recoveryMode === "details" ? "Recover Login Email" : "Account Recovery"}
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                  {recoveryMode === "details"
                    ? "Step 1: Enter your registered phone number."
                    : "Step 1: Enter your registered email address or phone number."}
                </CardDescription>
              </>
            )}

            {step === 2 && (
              <>
                <CardTitle className="text-2xl text-foreground">Choose Delivery</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Step 2: Select a preferred channel to receive your 6-digit OTP code.
                </CardDescription>
              </>
            )}

            {step === 3 && (
              <>
                <CardTitle className="text-2xl text-foreground">Verify OTP</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Step 3: Enter the verification code sent to <span className="font-bold text-foreground break-all">{identifier}</span>.
                </CardDescription>
              </>
            )}

            {step === 4 && (
              <>
                <CardTitle className="text-2xl text-foreground">Create New Password</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Step 4: Create a secure new password for your account.
                </CardDescription>
              </>
            )}

            {step === 5 && (
              <>
                <CardTitle className="text-2xl text-foreground text-center">
                  {recoveryMode === "details" ? "Recovery Complete" : "Reset Complete"}
                </CardTitle>
                <CardDescription className="text-muted-foreground text-center">
                  {recoveryMode === "details"
                    ? "Your registered email has been successfully retrieved."
                    : "Your TalxBird account password has been updated successfully."}
                </CardDescription>
              </>
            )}
          </CardHeader>

          <CardContent>
            {error && (
              <div className="mb-4 flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-xs md:text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* STEP 1: IDENTIFIER INPUT */}
            {step === 1 && (
              <form onSubmit={handleIdentifierSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="identifier" className="text-foreground font-semibold">
                    {recoveryMode === "details" ? "Registered Phone Number" : "Email or Phone"}
                  </Label>
                  <Input
                    id="identifier"
                    type="text"
                    required
                    placeholder={recoveryMode === "details" ? "e.g. +1234567890" : "e.g. name@company.com or +1234567890"}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                  />
                </div>
                <Button type="submit" className="w-full font-bold">
                  Continue
                </Button>
              </form>
            )}

            {/* STEP 2: CHANNEL SELECTION */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Delivery Channels</label>
                  
                  {/* Email Channel Card (hidden for details mode) */}
                  {recoveryMode !== "details" && (
                    <div 
                      onClick={() => setChannel("email")}
                      className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center gap-4 ${
                        channel === "email" 
                          ? "bg-primary/5 border-primary shadow-sm ring-1 ring-primary/25" 
                          : "bg-card border-border hover:bg-secondary/40"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm text-foreground">Email OTP</h4>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">Send code to your inbox</p>
                      </div>
                    </div>
                  )}

                  {/* SMS Channel Card */}
                  <div 
                    onClick={() => setChannel("sms")}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center gap-4 ${
                      channel === "sms" 
                        ? "bg-primary/5 border-primary shadow-sm ring-1 ring-primary/25" 
                        : "bg-card border-border hover:bg-secondary/40"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-foreground">SMS OTP</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">Send text verification code</p>
                    </div>
                  </div>

                  {/* WhatsApp Channel Card */}
                  <div 
                    onClick={() => setChannel("whatsapp")}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center gap-4 ${
                      channel === "whatsapp" 
                        ? "bg-primary/5 border-primary shadow-sm ring-1 ring-primary/25" 
                        : "bg-card border-border hover:bg-secondary/40"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                        WhatsApp OTP
                        <Badge variant="outline" className="text-[9px] h-4 px-1 py-0 uppercase border-primary/20 text-primary bg-primary/5 shrink-0">Future</Badge>
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">Receive secure WhatsApp code</p>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleSendOTP} 
                  disabled={isLoading}
                  className="w-full font-bold mt-2"
                >
                  {isLoading ? "Sending Code..." : "Send Verification Code"}
                </Button>
              </div>
            )}

            {/* STEP 3: OTP ENTRY */}
            {step === 3 && (
              <form onSubmit={handleVerifyOTP} className="space-y-6">
                <div className="flex justify-between items-center gap-2 max-w-[280px] mx-auto py-2">
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      type="text"
                      ref={(el) => { inputRefs.current[idx] = el }}
                      value={digit}
                      onChange={(e) => handleOtpChange(e.target.value, idx)}
                      onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                      className="w-10 h-12 text-center text-xl font-bold bg-input border border-border rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/10 focus:outline-none transition-all cursor-text"
                      maxLength={1}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs font-semibold px-1">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Timer className="w-4 h-4 text-muted-foreground/80" />
                    Code expires in: <span className={countdown < 60 ? "text-destructive animate-pulse" : "text-foreground"}>{formatTimer(countdown)}</span>
                  </span>
                  {countdown === 0 ? (
                    <button 
                      type="button" 
                      onClick={handleSendOTP} 
                      className="text-primary hover:underline"
                    >
                      Resend Code
                    </button>
                  ) : (
                    <span className="text-muted-foreground/60">Resend blocked</span>
                  )}
                </div>

                <Button type="submit" disabled={isLoading} className="w-full font-bold">
                  {isLoading ? "Verifying..." : "Verify Code"}
                </Button>

                {devOtp && (
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-2">
                    <span className="text-xs text-primary font-bold uppercase tracking-wider block">Local Dev Code Preview</span>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      SMTP or SMS dispatch simulated. Enter this code to verify your request:
                    </p>
                    <div className="flex gap-2 items-center">
                      <span className="text-lg font-mono font-extrabold text-primary select-all tracking-wider px-3 py-1.5 bg-card border border-border rounded-lg">
                        {devOtp}
                      </span>
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* STEP 4: PASSWORD RESET INPUT */}
            {step === 4 && (
              <form onSubmit={handlePasswordResetSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset_password" className="text-foreground font-semibold">New Password</Label>
                  <div className="relative">
                    <Input
                      id="reset_password"
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Enter new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reset_confirmPassword" className="text-foreground font-semibold">Confirm Password</Label>
                  <Input
                    id="reset_confirmPassword"
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                <Button type="submit" disabled={isLoading} className="w-full font-bold">
                  {isLoading ? "Updating Password..." : "Update Password"}
                </Button>
              </form>
            )}

            {/* STEP 5: SUCCESS BLOCK */}
            {step === 5 && (
              <div className="space-y-6 text-center py-4">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-600 mx-auto border border-emerald-500/20 shadow-sm animate-bounce">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                
                {recoveryMode === "details" ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-foreground">Email Recovered</h3>
                      <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                        Hello <span className="font-bold text-foreground">{recoveredName}</span>, we found your registered email:
                      </p>
                    </div>

                    <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-1.5 text-center max-w-xs mx-auto">
                      <span className="text-[10px] text-primary font-bold uppercase tracking-wider block">Registered Email</span>
                      <p className="text-sm font-mono font-extrabold text-foreground select-all break-all">
                        {recoveredEmail}
                      </p>
                    </div>

                    <p className="text-[10px] text-muted-foreground max-w-xs mx-auto">
                      Please copy your email and proceed to sign in.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-foreground">Password Changed Successfully</h3>
                    <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                      Your password has been reset. You can now use your new password to sign in.
                    </p>
                  </div>
                )}

                <Link href="/login" className="block w-full">
                  <Button className="w-full font-bold">
                    Proceed to Sign In
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Badge({ children, className, variant = "default" }: { children: React.ReactNode, className?: string, variant?: "default" | "outline" }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
      variant === "outline"
        ? "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
        : "border-transparent bg-primary text-primary-foreground hover:bg-primary/80"
    } ${className}`}>
      {children}
    </span>
  )
}
