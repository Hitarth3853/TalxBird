"use client"

import React, { useRef, useState } from "react"
import { useProfileEditor } from "./profile-context"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose
} from "@/components/ui/dialog"
import { User, MapPin, Briefcase, Calendar, CheckCircle2, Share2, Camera, Copy, Check } from "lucide-react"

export function ProfileHero() {
  const { isEditing, isOwner, profile, draftProfile, updateDraft } = useProfileEditor()
  const data = isEditing ? draftProfile : profile

  const avatarInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const [copied, setCopied] = useState(false)

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'coverUrl') => {
    const file = e.target.files?.[0]
    if (file) {
      const url = URL.createObjectURL(file)
      updateDraft({ [type]: url })
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText("https://talxbird.ai/in/alexsterling")
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      {/* HEADER BANNER */}
      <div 
        className="h-48 w-full bg-gradient-to-r from-emerald-600 to-teal-800 relative group bg-cover bg-center"
        style={(data as any).coverUrl ? { backgroundImage: `url(${(data as any).coverUrl})` } : {}}
      >
        {isEditing && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
            <input type="file" ref={coverInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'coverUrl')} />
            <Button variant="secondary" className="font-bold" onClick={() => coverInputRef.current?.click()}>
              <Camera className="w-4 h-4 mr-2"/> Change Cover
            </Button>
          </div>
        )}
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl -mt-20 relative z-10">
        <Card className="border-border shadow-sm mb-6 bg-white overflow-visible">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              
              {/* Avatar */}
              <div className="relative shrink-0 group/avatar">
                <div className="w-32 h-32 rounded-full border-4 border-white shadow-md overflow-hidden bg-slate-100 flex items-center justify-center -mt-16 relative">
                  {data.avatar ? (
                    <img src={data.avatar} alt={data.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-12 h-12 text-slate-400" />
                  )}
                  {isEditing && (
                    <div 
                      className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-opacity cursor-pointer"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <input type="file" ref={avatarInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'avatar')} />
                      <Camera className="w-6 h-6 text-white"/>
                    </div>
                  )}
                </div>
                {data.isVerified && !isEditing && (
                  <div className="absolute bottom-1 right-1 bg-white rounded-full p-0.5 shadow-sm" title="Verified Profile">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 space-y-3 w-full">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1 w-full space-y-2">
                    {isEditing ? (
                      <>
                        <Input 
                          value={data.name} 
                          onChange={e => updateDraft({ name: e.target.value })} 
                          className="text-2xl font-extrabold h-auto py-1 px-2 -ml-2" 
                          placeholder="Your Name"
                        />
                        <Input 
                          value={data.headline} 
                          onChange={e => updateDraft({ headline: e.target.value })} 
                          className="text-lg font-medium h-auto py-1 px-2 -ml-2" 
                          placeholder="Professional Headline"
                        />
                      </>
                    ) : (
                      <>
                        <h1 className="text-3xl font-extrabold text-slate-900 flex items-center gap-2">
                          {data.name}
                        </h1>
                        <p className="text-lg text-slate-700 font-medium mt-1">{data.headline}</p>
                      </>
                    )}
                  </div>
                  
                  {isOwner && !isEditing && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="font-bold border-slate-200">
                            <Share2 className="w-4 h-4 mr-2" /> Share
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Share Profile</DialogTitle>
                            <DialogDescription>
                              Anyone with this link will be able to view your professional profile.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="flex items-center space-x-2 pt-4">
                            <div className="grid flex-1 gap-2">
                              <Input
                                id="link"
                                defaultValue="https://talxbird.ai/in/alexsterling"
                                readOnly
                                className="bg-slate-50 border-slate-200 text-slate-600 font-mono text-xs"
                              />
                            </div>
                            <Button size="sm" className="px-3" onClick={handleCopyLink}>
                              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                            </Button>
                          </div>
                          <DialogFooter className="sm:justify-start">
                            <DialogClose asChild>
                              <Button type="button" variant="secondary" className="mt-4">
                                Close
                              </Button>
                            </DialogClose>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500 font-medium">
                  {isEditing ? (
                    <>
                      <div className="flex items-center gap-1.5 w-full max-w-[200px]">
                        <Briefcase className="w-4 h-4 shrink-0" />
                        <Input value={data.organization} onChange={e => updateDraft({ organization: e.target.value })} className="h-7 text-xs" placeholder="Organization" />
                      </div>
                      <div className="flex items-center gap-1.5 w-full max-w-[200px]">
                        <MapPin className="w-4 h-4 shrink-0" />
                        <Input value={data.location} onChange={e => updateDraft({ location: e.target.value })} className="h-7 text-xs" placeholder="Location" />
                      </div>
                      <div className="flex items-center gap-1.5 w-full max-w-[150px]">
                        <Calendar className="w-4 h-4 shrink-0" />
                        <Input value={data.yearsExperience} onChange={e => updateDraft({ yearsExperience: e.target.value })} className="h-7 text-xs" placeholder="Experience" />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5"><Briefcase className="w-4 h-4" /> {data.organization}</div>
                      <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {data.location}</div>
                      <div className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {data.yearsExperience}</div>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {isEditing ? (
                    <>
                      <Input value={data.status} onChange={e => updateDraft({ status: e.target.value })} className="h-7 text-xs w-32 font-bold" placeholder="Status" />
                      <Input value={data.availability} onChange={e => updateDraft({ availability: e.target.value })} className="h-7 text-xs w-40 font-bold" placeholder="Availability" />
                    </>
                  ) : (
                    <>
                      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 font-bold px-3 py-1">
                        {data.status}
                      </Badge>
                      <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50 font-bold px-3 py-1">
                        {data.availability}
                      </Badge>
                    </>
                  )}
                </div>
              </div>

            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
