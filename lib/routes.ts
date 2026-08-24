/**
 * Centralized routing configuration for TalxBird.
 * Mapped to prevent hardcoded URL strings, ensure consistency, and support build-time verification.
 */
export const ROUTES = {
  // Public & Base Routes
  HOME: "/",
  ABOUT: "/about",
  CONTACT: "/contact",
  PRICING: "/pricing",
  PRIVACY: "/privacy",
  TERMS: "/terms",
  SELECT_WORKSPACE: "/select-workspace",
  MESSAGES: "/messages",
  PAYMENT: "/payment",

  // Authentication
  AUTH: {
    LOGIN: "/login",
    REGISTER: "/register",
    FORGOT_PASSWORD: "/login/forgot-password",
    RESET_PASSWORD: "/login/reset-password",
  },

  // Applicant space
  APPLICANT: {
    DASHBOARD: "/applicant",
    JOBS: "/applicant/jobs",
    PROFILE: "/applicant/profile",
    APPLICATIONS: "/applicant/applications",
    INTERVIEW_PREP: "/applicant/interview-prep",
    AI_AGENT: "/applicant/ai-agent",
    NOTIFICATIONS: "/applicant/notifications",
    SETTINGS: "/applicant/settings",
  },

  // Recruiter space
  RECRUITER: {
    DASHBOARD: "/recruiter",
    JOBS: "/recruiter/jobs",
    JOB_DETAIL: (id: string) => `/recruiter/jobs/${id}`,
    JOB_SOURCE_ANALYTICS: (id: string) => `/recruiter/jobs/${id}/source-analytics`,
    CANDIDATE_DETAIL: (id: string) => `/recruiter/candidates/${id}`,
    POST_JOB: "/recruiter/post-job",
    POST_JOB_AI: "/recruiter/post-job/ai",
    POST_JOB_IMPORT: "/recruiter/post-job/import",
    POST_JOB_MANUAL: "/recruiter/post-job/manual",
    APPLICANTS: "/recruiter/applicants",
    ANALYTICS: "/recruiter/analytics",
    PROFILE: "/recruiter/profile",
    NOTIFICATIONS: "/recruiter/notifications",
    TOP_MATCHES: "/recruiter/top-matches",
    GLOBAL_SEARCH: "/recruiter/global-search",
    RESUME_SELECTOR: "/recruiter/ai-resume-selector",
    PROJECT_CONTRIBUTIONS: "/recruiter/project-contributions",
    ADS_CREATE: "/recruiter/ads/create",

    // Recruiter Settings
    SETTINGS: {
      DASHBOARD: "/recruiter/settings",
      PROFILE: "/recruiter/settings/profile",
      SECURITY: "/recruiter/settings/security",
      AI_PREFERENCES: "/recruiter/settings/ai-preferences",
      BILLING: "/recruiter/settings/billing",
      INTEGRATIONS: "/recruiter/settings/integrations",
      PRIVACY: "/recruiter/settings/privacy",
      DANGER: "/recruiter/settings/danger",
      ORG_PROFILE: "/recruiter/settings/organization/profile",
      WORKSPACE: "/recruiter/settings/organization/workspace",
    },

    // Recruiter Organization
    ORGANIZATION: {
      DASHBOARD: "/recruiter/organization",
      SETTINGS: "/recruiter/organization/settings",
      DEPARTMENTS: "/recruiter/organization/departments",
      BRANCHES: "/recruiter/organization/branches",
      INVITATIONS: "/recruiter/organization/invitations",
      AUDIT_LOGS: "/recruiter/organization/audit-logs",
      AI_WALLET: "/recruiter/organization/ai-wallet",
    }
  },

  // Advertiser space
  ADVERTISER: {
    ROOT: "/advertiser",
    DASHBOARD: "/advertiser/dashboard",
    CAMPAIGNS: "/advertiser/dashboard/campaigns",
    CAMPAIGNS_CREATE: "/advertiser/dashboard/campaigns/create",
    ONBOARDING: "/advertiser/onboarding",
    REGISTER: "/advertiser/register",
  },

  // Admin space
  ADMIN: {
    ROOT: "/admin",
    USERS: "/admin/users",
    PAYMENTS: "/admin/payments",
  },

  // Public/Shared dynamic pages
  COMPANIES: "/companies",
  COMPANY_DETAIL: (slug: string) => `/company/${slug}`,
  JOBS_PUBLIC: "/jobs",
  JOB_DETAIL_PUBLIC: (id: string) => `/jobs/${id}`,
};
export type RoutesType = typeof ROUTES;
