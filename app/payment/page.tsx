"use client"

import { useEffect, useState, Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  FileText,
  Check,
  Sparkles,
  Zap,
  Crown,
  ArrowLeft,
  Lock,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"

const PLANS = [
  {
    id: "basic",
    name: "Basic",
    price: "Free",
    priceValue: 0,
    description: "Get started with essential features",
    features: [
      "Browse all job listings",
      "Apply to up to 10 jobs per month",
      "Basic profile",
      "Email notifications",
    ],
    icon: Zap,
    popular: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$19",
    priceValue: 19,
    period: "/month",
    description: "Best for active job seekers",
    features: [
      "Everything in Basic",
      "Unlimited job applications",
      "AI Resume Builder",
      "Priority job matching",
      "Application analytics",
      "Direct recruiter messaging",
    ],
    icon: Sparkles,
    popular: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "$49",
    priceValue: 49,
    period: "/month",
    description: "For recruiters and teams",
    features: [
      "Everything in Pro",
      "Unlimited job postings",
      "Advanced analytics",
      "Team collaboration",
      "API access",
      "Dedicated support",
      "Custom branding",
    ],
    icon: Crown,
    popular: false,
  },
]

function PaymentPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { currentUser, refreshUser, getToken } = useUser()
  const token = getToken()
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const plan = searchParams.get('plan')
    if (plan) {
      if (["pro", "enterprise"].includes(plan)) {
        setSelectedPlan(plan)
      } else if (plan === "pro-applicant" || plan === "recruiter-basic") {
        setSelectedPlan("pro")
      } else if (plan === "recruiter-pro") {
        setSelectedPlan("enterprise")
      }
    }
  }, [searchParams])

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      setPaymentSuccess(true)
      if (refreshUser) {
        refreshUser()
      }
    }
  }, [searchParams, refreshUser])

  const handleSelectPlan = (planId: string) => {
    if (planId === "basic") {
      router.push(currentUser?.role === "recruiter" ? "/recruiter" : "/applicant")
      return
    }
    setSelectedPlan(planId)
  }

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!selectedPlan) {
      setError("Please select a plan before continuing")
      return
    }

    if (!token) {
      router.push('/login')
      return
    }

    setIsProcessing(true)

    try {
      const payload = await apiClient.post('/payments/create-checkout-session', { plan: selectedPlan })
      if (payload && payload.checkout_url) {
        window.location.href = payload.checkout_url
      } else {
        setError('Unable to create checkout session link')
        setIsProcessing(false)
      }
    } catch (error: any) {
      setError(error.message || 'Unable to connect to the payment service')
      setIsProcessing(false)
    }
  }

  if (paymentSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="bg-card border-border max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Payment Successful!</h2>
            <p className="text-muted-foreground mb-6">
              Your subscription has been activated. Enjoy all the premium features!
            </p>
            <Link href={currentUser?.role === "recruiter" ? "/recruiter" : "/applicant"}>
              <Button className="w-full">Go to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (selectedPlan) {
    const plan = PLANS.find(p => p.id === selectedPlan)
    
    return (
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setSelectedPlan(null)}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <Link href="/" className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold text-foreground">TalxBird</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8 max-w-lg">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">Complete Your Purchase</h1>
            <p className="text-muted-foreground">
              Subscribe to {plan?.name} for {plan?.price}{plan?.period}
            </p>
          </div>

          <Card className="bg-card border-border">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" />
                <CardTitle className="text-foreground">Secure Checkout</CardTitle>
              </div>
              <CardDescription>Stripe will handle your payment securely.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePayment} className="space-y-4">
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Selected Plan</span>
                    <span className="text-foreground font-medium">{plan?.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Price</span>
                    <span className="text-foreground font-medium">{plan?.price}{plan?.period}</span>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary p-4 text-sm text-muted-foreground">
                    After you click continue, you'll be redirected to Stripe to complete the payment.
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={isProcessing}>
                  {isProcessing ? "Redirecting..." : `Continue to Stripe Checkout`}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  By subscribing, you agree to our Terms of Service and Privacy Policy
                </p>
              </form>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">TalxBird</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Choose Your Plan</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Unlock premium features to accelerate your career or find the perfect candidates
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {PLANS.map((plan) => {
            const Icon = plan.icon
            return (
              <Card 
                key={plan.id} 
                className={`bg-card border-border relative ${
                  plan.popular ? "border-primary shadow-lg scale-105" : ""
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}
                <CardHeader className="text-center pt-8">
                  <div className={`w-12 h-12 mx-auto mb-4 rounded-xl flex items-center justify-center ${
                    plan.popular ? "bg-primary" : "bg-primary/10"
                  }`}>
                    <Icon className={`w-6 h-6 ${plan.popular ? "text-primary-foreground" : "text-primary"}`} />
                  </div>
                  <CardTitle className="text-xl text-foreground">{plan.name}</CardTitle>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-foreground">{plan.price}</span>
                    {plan.period && <span className="text-muted-foreground">{plan.period}</span>}
                  </div>
                  <CardDescription className="mt-2">{plan.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-primary flex-shrink-0" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button 
                    className="w-full" 
                    variant={plan.popular ? "default" : "outline"}
                    onClick={() => handleSelectPlan(plan.id)}
                  >
                    {plan.priceValue === 0 ? "Get Started" : "Subscribe"}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="text-center mt-12">
          <p className="text-sm text-muted-foreground">
            All plans include a 14-day money-back guarantee. No questions asked.
          </p>
        </div>
      </main>
    </div>
  )
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><p className="text-slate-500">Loading payment...</p></div>}>
      <PaymentPageContent />
    </Suspense>
  )
}
