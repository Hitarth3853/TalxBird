"use client"

import React from "react"
import { ProfileProvider } from "./components/profile-context"
import { ProfileHeaderActions } from "./components/ProfileHeaderActions"
import { ProfileHero } from "./components/ProfileHero"
import { ProfileAbout } from "./components/ProfileAbout"
import { ProfileExperience } from "./components/ProfileExperience"
import { ProfileEducation, ProfileCertifications } from "./components/ProfileEducation"
import { ProfileSkills, ProfileFeaturedWork } from "./components/ProfileSkillsFeatured"
import { ProfileAnalytics, ProfileVerification, ProfileConnectedPlatforms, ProfileResume } from "./components/ProfileSidebar"

export default function ApplicantProfilePage() {
  return (
    <ProfileProvider isOwner={true}>
      <div className="min-h-screen bg-slate-50/50 pb-20 relative">
        <ProfileHeaderActions />
        
        <ProfileHero />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* LEFT COLUMN (Main Content) */}
            <div className="lg:col-span-2 space-y-6">
              <ProfileAbout />
              <ProfileExperience />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ProfileEducation />
                <ProfileCertifications />
              </div>

              <ProfileFeaturedWork />
            </div>

            {/* RIGHT COLUMN (Sidebar) */}
            <div className="space-y-6">
              <ProfileAnalytics />
              <ProfileVerification />
              <ProfileSkills />
              <ProfileConnectedPlatforms />
              <ProfileResume />
            </div>

          </div>
        </div>
      </div>
    </ProfileProvider>
  )
}
