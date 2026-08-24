"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { DashboardHeader } from "@/components/dashboard-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowLeft, Loader2, Save } from "lucide-react"

export default function CreateAdPage() {
  const router = useRouter()
  const { currentUser } = useUser()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [formData, setFormData] = useState({
    title: "",
    company: (currentUser?.profile as any)?.company_name || (currentUser?.profile as any)?.name || "",
    description: "",
    cta: "",
    target_url: "",
    image: (currentUser?.profile as any)?.logo || (currentUser?.profile as any)?.logoUrl || "",
    start_date: new Date().toISOString().split("T")[0],
    end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    budget: 1000,
  })

  if (!currentUser || currentUser.role !== "recruiter") {
    if (typeof window !== "undefined") router.push("/")
    return null
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    
    try {
      await apiClient.post("/ads", formData)
      router.push("/recruiter")
    } catch (err: any) {
      setError(err.message || "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardHeader type="recruiter" />
      
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <Button variant="ghost" onClick={() => router.back()} className="mb-6 gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Button>
        
        <h1 className="text-3xl font-extrabold mb-8 text-foreground tracking-tight">Create Sponsored Campaign</h1>
        
        <form onSubmit={handleSubmit}>
          <Card className="bg-card border-border shadow-sm">
            <CardContent className="p-8 space-y-6">
              {error && <div className="p-3 bg-red-100 text-red-700 text-sm font-semibold rounded-lg">{error}</div>}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-bold text-foreground">Campaign Title</label>
                  <input
                    required
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g. Build Your Future at Our Company"
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Company Name</label>
                  <input
                    required
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Company Logo URL</label>
                  <input
                    required
                    name="image"
                    value={formData.image}
                    onChange={handleChange}
                    placeholder="https://..."
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-bold text-foreground">Campaign Description</label>
                  <textarea
                    required
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Describe why candidates should apply or view your campaign..."
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Call to Action (CTA)</label>
                  <input
                    required
                    name="cta"
                    value={formData.cta}
                    onChange={handleChange}
                    placeholder="e.g. Explore Openings"
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Target URL</label>
                  <input
                    required
                    type="url"
                    name="target_url"
                    value={formData.target_url}
                    onChange={handleChange}
                    placeholder="https://..."
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Start Date</label>
                  <input
                    required
                    type="date"
                    name="start_date"
                    value={formData.start_date}
                    onChange={handleChange}
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">End Date</label>
                  <input
                    required
                    type="date"
                    name="end_date"
                    value={formData.end_date}
                    onChange={handleChange}
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Budget ($)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    name="budget"
                    value={formData.budget}
                    onChange={handleChange}
                    className="w-full p-3 bg-secondary/50 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition"
                  />
                </div>
              </div>

              <div className="pt-6">
                <Button type="submit" disabled={loading} className="w-full md:w-auto px-8 bg-emerald-600 hover:bg-emerald-700 text-white border-none text-base h-12 rounded-xl">
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5 mr-2" /> Launch Campaign</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </main>
    </div>
  )
}
