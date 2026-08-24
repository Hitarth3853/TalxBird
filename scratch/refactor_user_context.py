import os
import re

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\lib\user-context.tsx"

with open(filepath, "r", encoding="utf-8") as f:
    content = f.read()

# Update RecruiterSignupData interface
old_interface = """export interface RecruiterSignupData {
  name: string
  email: string
  password?: string
  companyName: string
  companyEmail: string
  companyPhone: string
  companySize: string
  industry: string
  location: string
  website: string
  about: string
  registrationNumber: string
  foundedYear: string
  linkedIn: string
}"""

new_interface = """export interface RecruiterSignupData {
  name: string
  email: string
  password?: string
  intent: "create_org" | "join_org" | "independent"
  
  // For Create Org or Independent
  companyName?: string
  companyEmail?: string
  companyPhone?: string
  companySize?: string
  industry?: string
  location?: string
  website?: string
  about?: string
  registrationNumber?: string
  foundedYear?: string
  linkedIn?: string
  
  // For Join Org
  organization_id?: string
  branch_id?: string
  department_id?: string
  requested_role?: string
}"""

content = content.replace(old_interface, new_interface)

# Update registerRecruiter function
old_register_recruiter = """  const registerRecruiter = async (data: RecruiterSignupData) => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          role: "recruiter",
          profile: {
            companyName: data.companyName,
            companyEmail: data.companyEmail,
            companyPhone: data.companyPhone,
            companySize: data.companySize,
            industry: data.industry,
            location: data.location,
            website: data.website,
            about: data.about,
            registrationNumber: data.registrationNumber,
            foundedYear: data.foundedYear,
            linkedIn: data.linkedIn,
            verified: false,
            verificationStatus: "pending",
          },
        }),
      })"""

new_register_recruiter = """  const registerRecruiter = async (data: RecruiterSignupData) => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          role: "recruiter",
          profile: {
            intent: data.intent,
            companyName: data.companyName,
            companyEmail: data.companyEmail,
            companyPhone: data.companyPhone,
            companySize: data.companySize,
            industry: data.industry,
            location: data.location,
            website: data.website,
            about: data.about,
            registrationNumber: data.registrationNumber,
            foundedYear: data.foundedYear,
            linkedIn: data.linkedIn,
            organization_id: data.organization_id,
            branch_id: data.branch_id,
            department_id: data.department_id,
            requested_role: data.requested_role,
            verified: false,
            verificationStatus: "pending",
          },
        }),
      })"""

content = content.replace(old_register_recruiter, new_register_recruiter)

with open(filepath, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated lib/user-context.tsx")
