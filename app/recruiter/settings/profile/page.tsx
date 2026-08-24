"use client"

import { useState, useEffect, useRef } from "react"
import { useUser } from "@/lib/user-context"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { 
  CheckCircle2, 
  AlertTriangle, 
  Save, 
  User as UserIcon, 
  Phone, 
  Globe, 
  Clock, 
  Camera,
  Loader2,
  Upload,
  Linkedin
} from "lucide-react"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api"

export default function ProfileSettingsPage() {
  const { currentUser, updateProfile, refreshUser } = useUser()
  const [isSaving, setIsSaving] = useState(false)
  const [savedMessage, setSavedMessage] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    name: "",
    jobTitle: "",
    phone: "",
    timezone: "UTC",
    language: "en-US",
    bio: "",
    linkedIn: "",
    avatar: "",
  })

  useEffect(() => {
    if (currentUser) {
      const p = currentUser.profile as any
      setFormData({
        name: currentUser.name || "",
        jobTitle: p?.jobTitle || "Recruiter",
        phone: p?.phone || "",
        timezone: p?.timezone || "UTC",
        language: p?.language || "en-US",
        bio: p?.bio || "",
        linkedIn: p?.linkedIn || "",
        avatar: p?.avatar || "",
      })
      if (p?.avatar) setAvatarPreview(p.avatar)
    }
  }, [currentUser])

  if (!currentUser) return null

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type and size
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg("Please select a JPG, PNG, GIF, or WebP image.")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("Image must be smaller than 2MB.")
      return
    }

    setErrorMsg("")
    setIsUploadingAvatar(true)

    try {
      // Step 1: Get upload URL
      const uploadData = await apiClient.post("/storage/upload-url", {
        file_name: file.name,
        file_type: file.type,
      })

      // Step 2: Upload the file to the presigned URL (or mock-upload endpoint)
      const uploadResponse = await fetch(uploadData.upload_url, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      })

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload image")
      }

      // Step 3: Save the file URL to profile
      const fileUrl = uploadData.file_url
      setAvatarPreview(fileUrl)
      setFormData(prev => ({ ...prev, avatar: fileUrl }))
      
      // Immediately save avatar to profile
      await updateProfile({ 
        ...(currentUser.profile as any),
        avatar: fileUrl 
      })
      setSavedMessage("Profile photo updated!")
      setTimeout(() => setSavedMessage(""), 3000)
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to upload photo. Please try again.")
    } finally {
      setIsUploadingAvatar(false)
      // Reset file input so same file can be re-selected
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setErrorMsg("")
    setSavedMessage("")

    try {
      const result = await updateProfile({
        jobTitle: formData.jobTitle,
        phone: formData.phone,
        timezone: formData.timezone,
        language: formData.language,
        bio: formData.bio,
        linkedIn: formData.linkedIn,
        avatar: formData.avatar,
        name: formData.name,
      })
      
      if (result?.success === false) {
        setErrorMsg(result.message || "Failed to update profile")
      } else {
        setSavedMessage("Profile updated successfully")
        setTimeout(() => setSavedMessage(""), 3000)
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update profile")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="text-muted-foreground mt-1">Manage your personal information. Changes are visible to candidates and across the platform.</p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-destructive/20 bg-destructive/10 text-destructive flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}

      {savedMessage && (
        <div className="p-4 rounded-xl border border-green-500/20 bg-green-500/10 text-green-700 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{savedMessage}</p>
        </div>
      )}

      <form onSubmit={handleSave}>
        <Card className="border-border/60 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-primary" />
              Personal Information
            </CardTitle>
            <CardDescription>
              This information will be displayed to candidates when you interact with them across TalxBird.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {/* Avatar Section */}
            <div className="flex items-center gap-6 pb-6 border-b border-border/40">
              <div className="relative group">
                <div 
                  className="w-20 h-20 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center font-bold text-3xl text-primary uppercase overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={handleAvatarClick}
                >
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Profile photo" className="w-full h-full object-cover" />
                  ) : (
                    formData.name.charAt(0) || currentUser.name?.charAt(0) || "U"
                  )}
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="w-6 h-6 text-white" />
                  </div>
                </div>
                {isUploadingAvatar && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-full">
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Button 
                  type="button"
                  variant="outline" 
                  size="sm"
                  onClick={handleAvatarClick}
                  disabled={isUploadingAvatar}
                  className="gap-2"
                >
                  {isUploadingAvatar ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</>
                  ) : (
                    <><Upload className="w-4 h-4" /> Change Photo</>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground">JPG, PNG, GIF or WebP. Max 2MB.</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input 
                  id="name" 
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})} 
                  placeholder="John Doe" 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="jobTitle">Job Title</Label>
                <Input 
                  id="jobTitle" 
                  value={formData.jobTitle} 
                  onChange={(e) => setFormData({...formData, jobTitle: e.target.value})} 
                  placeholder="Senior Recruiter" 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input 
                  id="email" 
                  value={currentUser.email} 
                  disabled 
                  className="bg-secondary/50 text-muted-foreground"
                />
                <p className="text-xs text-muted-foreground">Email cannot be changed here.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input 
                    id="phone" 
                    className="pl-9" 
                    value={formData.phone} 
                    onChange={(e) => setFormData({...formData, phone: e.target.value})} 
                    placeholder="+1 (555) 000-0000" 
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <div className="relative">
                  <Clock className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input 
                    id="timezone" 
                    className="pl-9"
                    value={formData.timezone} 
                    onChange={(e) => setFormData({...formData, timezone: e.target.value})} 
                    placeholder="UTC" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="language">Preferred Language</Label>
                <div className="relative">
                  <Globe className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input 
                    id="language" 
                    className="pl-9"
                    value={formData.language} 
                    onChange={(e) => setFormData({...formData, language: e.target.value})} 
                    placeholder="en-US" 
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="linkedIn">LinkedIn Profile</Label>
              <div className="relative">
                <Linkedin className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <Input 
                  id="linkedIn"
                  className="pl-9"
                  value={formData.linkedIn} 
                  onChange={(e) => setFormData({...formData, linkedIn: e.target.value})} 
                  placeholder="https://linkedin.com/in/username" 
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Biography</Label>
              <Textarea 
                id="bio" 
                rows={4}
                value={formData.bio} 
                onChange={(e) => setFormData({...formData, bio: e.target.value})} 
                placeholder="A short description about your recruiting focus and expertise..." 
              />
              <p className="text-xs text-muted-foreground">Visible to candidates when you message them or review their applications.</p>
            </div>

          </CardContent>
          <CardFooter className="bg-secondary/20 border-t border-border/40 py-4">
            <Button type="submit" disabled={isSaving} className="w-full sm:w-auto ml-auto">
              {isSaving ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
              ) : (
                <><Save className="w-4 h-4 mr-2" /> Save Changes</>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  )
}
