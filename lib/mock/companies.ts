export interface CompanyAIVerdict {
  aiScore: number
  trustScore: number
  whyRecommended: string
  recruiterResponseRate: number
  hiringActivity: string // "High", "Medium", "Low"
  careerGrowthPotential: string // "Excellent", "Good", "Moderate"
  remoteFriendliness: string // "Remote-First", "Hybrid", "Onsite"
  salaryTransparency: boolean
  overallRecommendation: string // "Highly Recommended", "Recommended", "Consider"
}

export interface Company {
  id: string
  logo: string
  name: string
  tagline: string
  type: string // "Startup", "Enterprise", "Scale-up", "Agency", "Open Source"
  hiringStatus: string // "Actively Hiring", "Quiet", "Recruiting Soon"
  trustScore: number // 0-100
  aiScore: number // 0-100
  rating: number // 0.0 - 5.0
  responseRate: number // percentage
  size: string
  headquarters: string
  foundedYear: number
  fundingStage: string
  about: string
  aiInsight: string // personalized match
  techStack: string[]
  openJobsCount: number
  internshipCount: number
  recruiterActivity: string
  remotePolicy: string // "Remote", "Hybrid", "Onsite"
  benefits: string[]
  salaryTransparency: boolean
  diversityBadge: boolean
  verificationStatus: "VERIFIED" | "ENTERPRISE" | "COMMUNITY" | "UNVERIFIED"
  aiVerdict: CompanyAIVerdict
}
