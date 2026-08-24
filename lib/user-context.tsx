"use client"

import { createContext, useContext, useState, useEffect, ReactNode } from "react"
import { authManager } from "./auth-manager"
import { normalizePipelineStatus } from "@/lib/hiring-pipeline"

export interface User {
  id: string
  email: string
  password?: string
  name: string
  role: "applicant" | "recruiter" | "admin" | "advertiser" | "super_admin" | "ops_support" | "moderator" | "independent_recruiter" | "org_owner" | "org_admin" | "recruiter_member"
  createdAt: string
  profile?: ApplicantProfile | RecruiterProfile | AdvertiserProfile
  companyId?: string
}

export interface ApplicantProfile {
  phone: string
  location: string
  title: string
  skills: string[]
  experience: string
  education: string
  about: string
  resume?: ResumeData
  timezone?: string
  available_hours_per_day?: number
  available_start_date?: string
  hourly_rate?: number
  preferred_role?: string
  preferred_job_titles?: string[]
  work_mode?: "Remote" | "Hybrid" | "On-site"
  preferred_locations?: string[]
  employment_type?: "Full-time" | "Internship" | "Part-time" | "Contract"
  experience_level?: string
  expected_salary?: string
  notice_period?: string
  preferred_industries?: string[]
  career_categories?: string[]
  job_alert_status?: boolean
  savedJobs?: string[]
}


export interface AdvertiserProfile {
  companyName: string
  businessEmail: string
  businessCategory: string
  country: string
  website?: string
  phoneNumber?: string
  trustScore?: number
  verificationStatus?: string
}

export interface RecruiterProfile {
  companyName: string
  companySize: string
  industry: string
  location: string
  website: string
  about: string
  logo?: string
  companyEmail: string
  companyPhone: string
  registrationNumber: string
  foundedYear: string
  linkedIn: string
  verified: boolean
  verificationStatus: "pending" | "verified" | "rejected"
  banner?: string
  mission?: string
  vision?: string
  culture?: string
  techStack?: string
  hiringPhilosophy?: string
  workEnvironment?: string
  benefits?: string
  growthOpportunities?: string
  establishedYear?: string
  showSymbolPublicly?: boolean
}

export interface ResumeData {
  fileName: string
  content: string
  uploadedAt: string
  fileUrl?: string
}

export interface Job {
  id: string
  recruiterId: string
  title: string
  company: string
  location: string
  type: "Full-time" | "Part-time" | "Contract" | "Internship" | "Remote"
  salary: string
  department: string
  description: string
  requirements: string[]
  mustHaveSkills?: string[]
  niceToHaveSkills?: string[]
  minimumYearsExperience?: number | null
  responsibilities: string[]
  benefits: string[]
  deadline: string
  maxApplicants?: number | null
  postedAt: string
  status: "active" | "closed"
  intelligence?: Record<string, any>
  applicants_count?: number
  applicantsCount?: number
}


export interface Match {
  id: string
  jobId: string
  applicantId: string
  score: number
  reason: any
  recommendation: string
  decisionStatus: string
}

export interface Application {
  id: string
  jobId: string
  applicantId: string
  status: "applied" | "pending" | "reviewed" | "shortlisted" | "interviewed" | "selected" | "rejected" | "hired"
  appliedAt: string
  coverLetter: string
  resume?: ResumeData
  recruiterNotes?: string
  hiringManagerNotes?: string
  hiredAt?: string | null
}

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  read: boolean
  createdAt: string
  type: "application" | "job" | "system"
}


export interface AdvertiserSignupData {
  name: string
  email: string
  password: string
  companyName?: string
  businessCategory?: string
  country?: string
  website?: string
  phoneNumber?: string
}

export interface RecruiterSignupData {
  name: string
  email: string
  password: string
  companyName: string
  companyEmail: string
  companyPhone: string
  companySize: string
  industry: string
  location: string
  website: string
  registrationNumber: string
  foundedYear: string
  linkedIn: string
  about: string
}

interface UserContextType {
  currentUser: User | null
  /** Alias for currentUser — used by RoleGuard and NavigationService consumers */
  user: User | null
  /** Whether the user is currently authenticated */
  isAuthenticated: boolean
  users: User[]
  jobs: Job[]
  isLoaded: boolean
  applications: Application[]
  matches: Match[]
  notifications: Notification[]
  login: (email: string, password: string) => Promise<{ success: boolean; message: string; user?: User; token?: string }>
  register: (email: string, password: string, name: string, role: "applicant" | "recruiter") => Promise<{ success: boolean; message: string; user?: User }>
  registerAdvertiser: (data: AdvertiserSignupData) => Promise<{ success: boolean; message: string; user?: User }>
  registerRecruiter: (data: RecruiterSignupData) => Promise<{ success: boolean; message: string; user?: User }>
  logout: (redirectTo?: string) => Promise<void>
  updateProfile: (profile: Record<string, any>) => Promise<{ success: boolean; message: string }>
  addJob: (job: Omit<Job, "id" | "recruiterId" | "postedAt" | "status">) => Promise<Job | null>
  applyToJob: (jobId: string, coverLetter: string) => Promise<{ success: boolean; message: string }>
  updateApplicationStatus: (applicationId: string, status: Application["status"]) => void
  revokeApplication: (applicationId: string) => Promise<{ success: boolean; message: string }>
  toggleSavedJob: (jobId: string) => void
  updateApplicationRecord: (applicationId: string, updates: Partial<Pick<Application, "status" | "recruiterNotes" | "hiringManagerNotes">>) => Promise<void>
  addNotification: (notification: Omit<Notification, "id" | "createdAt" | "read">) => void
  markNotificationRead: (notificationId: string) => void
  updateResume: (resume: ResumeData) => Promise<void>
  deleteJob: (jobId: string) => void
  refreshUser: () => Promise<void>
  token: string | null
  getToken: () => string | null
}

const UserContext = createContext<UserContextType | undefined>(undefined)

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4001/api"

const STORAGE_KEYS = {
  USERS: "resume_platform_users",
  CURRENT_USER: "resume_platform_current_user",
  JOBS: "resume_platform_jobs",
  APPLICATIONS: "resume_platform_applications",
  NOTIFICATIONS: "resume_platform_notifications",
  ACCESS_TOKEN: "talxbird_access_token",
}

const normalizeResume = (resume: any): ResumeData => ({
  fileName: resume?.file_name ?? resume?.fileName ?? "",
  content: resume?.content ?? "",
  uploadedAt: resume?.uploaded_at ?? resume?.uploadedAt ?? new Date().toISOString(),
  fileUrl: resume?.file_url ?? resume?.fileUrl,
})

const normalizeUser = (user: any): User => {
  const profile = user.profile || {}
  const normalizedProfile = {
    ...profile,
    resume: profile.resume ? normalizeResume(profile.resume) : undefined,
  }

  return {
    id: user.id,
    email: user.email,
    password: user.password,
    name: user.name,
    role: user.role,
    createdAt: user.created_at || user.createdAt,
    profile: normalizedProfile,
    companyId: user.company_id ?? user.companyId ?? user.organization_id,
  }
}

const normalizeJob = (job: any): Job => ({
  id: job.id,
  recruiterId: job.recruiter_id ?? job.recruiterId,
  title: job.title,
  company: job.company,
  location: job.location,
  type: job.type,
  salary: job.salary,
  department: job.department,
  description: job.description,
  requirements: job.requirements,
  mustHaveSkills: job.must_have_skills ?? job.mustHaveSkills ?? job.intelligence?.required_skills ?? [],
  niceToHaveSkills: job.nice_to_have_skills ?? job.niceToHaveSkills ?? job.intelligence?.preferred_skills ?? [],
  minimumYearsExperience: job.minimum_years_experience ?? job.minimumYearsExperience ?? job.intelligence?.minimum_years_experience ?? null,
  responsibilities: job.responsibilities,
  benefits: job.benefits,
  deadline: job.deadline,
  maxApplicants: job.max_applicants ?? job.maxApplicants ?? null,
  postedAt: job.posted_at ?? job.postedAt,
  status: job.status,
  intelligence: job.intelligence,
  applicants_count: job.applicants_count ?? 0,
})


const normalizeMatch = (m: any): Match => ({
  id: m.id,
  jobId: m.job_id ?? m.jobId,
  applicantId: m.applicant_id ?? m.applicantId,
  score: m.score,
  reason: m.reason,
  recommendation: m.recommendation,
  decisionStatus: m.decision_status ?? m.decisionStatus
})

const normalizeApplication = (application: any): Application => ({
  id: application.id,
  jobId: application.job_id ?? application.jobId,
  applicantId: application.applicant_id ?? application.applicantId,
  status: normalizePipelineStatus(application.status),
  appliedAt: application.applied_at ?? application.appliedAt,
  coverLetter: application.cover_letter ?? application.coverLetter ?? "",
  resume: application.resume ? normalizeResume(application.resume) : undefined,
  recruiterNotes: application.recruiter_notes ?? application.recruiterNotes ?? "",
  hiringManagerNotes: application.hiring_manager_notes ?? application.hiringManagerNotes ?? "",
  hiredAt: application.hired_at ?? application.hiredAt ?? null,
})

export function UserProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [users, setUsers] = useState<User[]>([])
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [token, setToken] = useState<string | null>(null)

  // Global Fetch Interceptor — routes backend URLs (including localhost:8000) to port 4001 & injects Auth/Org headers
  useEffect(() => {
    if (typeof window === "undefined") return;
    const originalFetch = window.fetch;
    window.fetch = async function(...args) {
      const activeOrgId = localStorage.getItem('talxbird_active_org');
      const storedToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      let [resource, config] = args;
      
      let url = typeof resource === 'string' ? resource : (resource instanceof Request ? resource.url : '');
      const originApiPrefix = window.location.origin + '/api';
      const isApiRequest = url.includes(API_URL) || 
                           url.startsWith('/api') || 
                           url.startsWith(originApiPrefix) || 
                           url.includes('localhost:8000') || 
                           url.includes('localhost:4001');

      if (isApiRequest) {
        // Dynamic port redirection to port 4001
        if (url.startsWith("http://localhost:8000/api")) {
          url = url.replace("http://localhost:8000/api", API_URL);
        } else if (url.startsWith("http://localhost:8000")) {
          url = url.replace("http://localhost:8000", API_URL.replace('/api', ''));
        } else if (url.startsWith("http://localhost:4001/api") && API_URL !== "http://localhost:4001/api") {
          url = url.replace("http://localhost:4001/api", API_URL);
        }

        if (typeof resource === 'string') {
          resource = url;
        } else if (resource instanceof Request) {
          // Re-create request with updated URL
          resource = new Request(url, resource);
        }

        config = config || {};
        config.credentials = 'include';
        
        // Merge headers correctly without losing original Request headers
        const headers = new Headers();
        if (resource instanceof Request) {
          resource.headers.forEach((value, key) => {
            headers.set(key, value);
          });
        }
        if (config.headers) {
          const configHeaders = new Headers(config.headers);
          configHeaders.forEach((value, key) => {
            headers.set(key, value);
          });
        }

        if (storedToken && !headers.has('Authorization')) {
          headers.set('Authorization', `Bearer ${storedToken}`);
        }
        if (activeOrgId && !headers.has('X-Organization-ID')) {
          headers.set('X-Organization-ID', activeOrgId);
        }
        config.headers = headers;

        // Inject 15s timeout if no abort signal is provided
        if (!config.signal) {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000);
          config.signal = controller.signal;
          args = [resource, config];
          try {
            const res = await originalFetch.apply(this, args);
            clearTimeout(timeoutId);
            return res;
          } catch (err) {
            clearTimeout(timeoutId);
            throw err;
          }
        }
        
        args = [resource, config];
      }
      return originalFetch.apply(this, args);
    };
    
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  // Load data from localStorage on mount, then conditionally verify with API
  useEffect(() => {
    const storedUsers = localStorage.getItem(STORAGE_KEYS.USERS)
    const storedCurrentUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER)
    const storedJobs = localStorage.getItem(STORAGE_KEYS.JOBS)
    const storedApplications = localStorage.getItem(STORAGE_KEYS.APPLICATIONS)
    const storedNotifications = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)

    if (storedUsers) setUsers(JSON.parse(storedUsers))
    if (storedJobs) setJobs(JSON.parse(storedJobs))
    if (storedApplications) setApplications(JSON.parse(storedApplications))
    if (storedNotifications) setNotifications(JSON.parse(storedNotifications))

    // Listen to changes in authManager
    const unsubscribe = authManager.subscribe((user) => {
      if (user) {
        setCurrentUser(normalizeUser(user));
        setIsAuthenticated(true);
        setToken(authManager.getToken());
      } else {
        setCurrentUser(null);
        setIsAuthenticated(false);
        setToken(null);
      }
    });

    const loadCurrentUser = async () => {
      try {
        const userData = await authManager.validateSession();
        if (!userData) {
          setIsAuthenticated(false)
          setCurrentUser(null)
          setIsLoaded(true)
          return
        }

        const normalized = normalizeUser(userData)
        setCurrentUser(normalized)
        setIsAuthenticated(true)
        setToken(authManager.getToken())

        const jobsResponse = await fetch(`${API_URL}/jobs`);
        if (jobsResponse.ok) {
          const jobsData = await jobsResponse.json();
          setJobs(jobsData.map(normalizeJob));
        }

        const notifResponse = await fetch(`${API_URL}/notifications/user/${userData.id}`);
        if (notifResponse.ok) {
          const notifs = await notifResponse.json();
          setNotifications(notifs.map((n: any) => ({
            id: n.id,
            userId: n.user_id ?? n.userId,
            title: n.title,
            message: n.message,
            read: n.read,
            createdAt: n.created_at ?? n.createdAt,
            type: n.type,
          })));
        }
      } catch {
        setIsAuthenticated(false);
        setCurrentUser(null);
      } finally {
        setIsLoaded(true)
      }
    };

    loadCurrentUser();
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !currentUser) return

    // Register Service Worker
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(err => {
        console.error("SW registration failed:", err)
      })
    }

    // Request native desktop notification permission
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission()
      }
    }

    const wsBase = API_URL.replace("http://", "ws://").replace("https://", "wss://")
    const wsUrl = `${wsBase}/notifications/ws`
    
    let socket: WebSocket | null = new WebSocket(wsUrl)

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === "new_notification") {
          const newNotif: Notification = data.notification
          setNotifications(prev => {
            if (prev.some(n => n.id === newNotif.id)) return prev
            return [newNotif, ...prev]
          })

          // Native desktop notification push
          if (typeof window !== "undefined" && document.visibilityState === "hidden" && "Notification" in window) {
            if (Notification.permission === "granted") {
              const nativeNotif = new Notification(newNotif.title, {
                body: newNotif.message,
              })
              nativeNotif.onclick = () => {
                window.focus()
                window.location.href = currentUser.role === "recruiter" ? "/recruiter/notifications" : "/applicant/notifications"
              }
            }
          }
        } else if (data.type === "mark_read") {
          const notificationId = data.notification_id
          setNotifications(prev => prev.map(n => 
            n.id === notificationId ? { ...n, read: true } : n
          ))
        }
      } catch (err) {
        console.error("Error parsing WebSocket notification:", err)
      }
    }

    socket.onerror = (err) => {
      // console.error("Notification WebSocket error:", err)
    }

    socket.onclose = () => {
      console.log("Notification WebSocket disconnected")
    }

    return () => {
      if (socket) {
        socket.close()
      }
    }
  }, [isAuthenticated, currentUser])

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users))
    }
  }, [users, isLoaded])

  useEffect(() => {
    if (isLoaded) {
      if (currentUser) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser))
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
      }
    }
  }, [currentUser, isLoaded])



  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(jobs))
    }
  }, [jobs, isLoaded])

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(applications))
    }
  }, [applications, isLoaded])

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications))
    }
  }, [notifications, isLoaded])

  const refreshUser = async () => {
    if (!isAuthenticated) return
    try {
      const response = await fetch(`${API_URL}/auth/me`)
      if (response.ok) {
        const userData = await response.json()
        setCurrentUser(normalizeUser(userData))
      }
    } catch (err) {
      console.error("Failed to refresh user data:", err)
    }
  }

  const login = async (email: string, password: string) => {
    const res = await authManager.login(email, password);
    const normalizedUser = res.user ? normalizeUser(res.user) : undefined;
    if (res.success && normalizedUser) {
      setCurrentUser(normalizedUser);
      setIsAuthenticated(true);
    }
    return {
      success: res.success,
      message: res.message,
      user: normalizedUser,
      token: authManager.getToken() || undefined
    };
  }

  const register = async (email: string, password: string, name: string, role: "applicant" | "recruiter") => {
    const res = await authManager.register(email, password, name, role);
    const normalizedUser = res.user ? normalizeUser(res.user) : undefined;
    if (res.success && normalizedUser) {
      setCurrentUser(normalizedUser);
      setIsAuthenticated(true);
    }
    return {
      success: res.success,
      message: res.message,
      user: normalizedUser
    };
  }

  const registerAdvertiser = async (data: AdvertiserSignupData) => {
    const res = await authManager.registerAdvertiser(data);
    const normalizedUser = res.user ? normalizeUser(res.user) : undefined;
    if (res.success && normalizedUser) {
      setCurrentUser(normalizedUser);
      setIsAuthenticated(true);
    }
    return {
      success: res.success,
      message: res.message,
      user: normalizedUser
    };
  }

  const registerRecruiter = async (data: RecruiterSignupData) => {
    const res = await authManager.registerRecruiter(data);
    const normalizedUser = res.user ? normalizeUser(res.user) : undefined;
    if (res.success && normalizedUser) {
      setCurrentUser(normalizedUser);
      setIsAuthenticated(true);
    }
    return {
      success: res.success,
      message: res.message,
      user: normalizedUser
    };
  }

  const logout = async (redirectTo: string = "/") => {
    await authManager.logout();
    setCurrentUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
    localStorage.removeItem(STORAGE_KEYS.USERS)
    localStorage.removeItem(STORAGE_KEYS.JOBS)
    localStorage.removeItem(STORAGE_KEYS.APPLICATIONS)
    localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS)
    localStorage.removeItem("talxbird_active_org")
    sessionStorage.clear()
    window.location.href = redirectTo
  }

  const updateProfile = async (profile: Record<string, any>) => {
    if (!currentUser) return { success: false, message: "Not logged in" }
    
    if (isAuthenticated) {
      try {
        const response = await fetch(`${API_URL}/auth/profile`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ profile }),
        })
        if (response.ok) {
          const userData = await response.json()
          setCurrentUser(normalizeUser(userData))
          return { success: true, message: "Profile updated" }
        } else {
          const err = await response.json().catch(() => null)
          return { success: false, message: err?.detail || "Failed to update profile" }
        }
      } catch (err) {
        console.error("Failed to update profile on backend:", err)
        return { success: false, message: "Unable to connect to the server" }
      }
    }
    
    const updatedUser = { ...currentUser, profile: profile as any }
    setCurrentUser(updatedUser)
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u))
    return { success: true, message: "Profile updated locally" }
  }

  const addJob = async (jobData: Omit<Job, "id" | "recruiterId" | "postedAt" | "status">) => {
    if (!currentUser || currentUser.role !== "recruiter") return null

    if (isAuthenticated) {
      try {
        const apiJobData = {
          ...jobData,
          must_have_skills: jobData.mustHaveSkills || [],
          nice_to_have_skills: jobData.niceToHaveSkills || [],
          minimum_years_experience: jobData.minimumYearsExperience ?? null,
        }
        const response = await fetch(`${API_URL}/jobs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(apiJobData),
        })

        if (!response.ok) {
          const errData = await response.json().catch(() => null)
          let errMsg = "Failed to create job posting"
          if (errData && errData.detail) {
            if (Array.isArray(errData.detail)) {
              errMsg = errData.detail.map((d: any) => `${d.loc.join('.')}: ${d.msg}`).join("; ")
            } else {
              errMsg = String(errData.detail)
            }
          }
          throw new Error(errMsg)
        }

        const createdJob = await response.json()
        const normalizedJob = normalizeJob(createdJob)
        setJobs(prev => [...prev, normalizedJob])
        return normalizedJob
      } catch (err) {
        if (err instanceof Error) {
          throw err
        }
        // Fall through to local fallback if API not available/network failure
      }
    }

    const newJob: Job = {
      ...jobData,
      id: crypto.randomUUID(),
      recruiterId: currentUser.id,
      postedAt: new Date().toISOString(),
      status: "active",
    }

    setJobs(prev => [...prev, newJob])
    return newJob
  }

  const deleteJob = (jobId: string) => {
    setJobs(prev => prev.filter(j => j.id !== jobId))
    setApplications(prev => prev.filter(a => a.jobId !== jobId))
  }

  const applyToJob = async (jobId: string, coverLetter: string) => {
    if (!currentUser || currentUser.role !== "applicant") {
      return { success: false, message: "Only applicants can apply to jobs" }
    }
    
    if (applications.some(a => a.jobId === jobId && a.applicantId === currentUser.id)) {
      return { success: false, message: "You have already applied to this job" }
    }
    
    const profile = currentUser.profile as ApplicantProfile | undefined

    if (isAuthenticated) {
      try {
        const source = sessionStorage.getItem("tb_job_source")
        const campaign = sessionStorage.getItem("tb_job_campaign")

        const response = await fetch(`${API_URL}/applications`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            job_id: jobId,
            cover_letter: coverLetter,
            resume: profile?.resume ? {
              file_name: profile.resume.fileName,
              content: profile.resume.content,
              uploaded_at: profile.resume.uploadedAt,
              file_url: profile.resume.fileUrl || null,
            } : null,
            source: source || null,
            campaign: campaign || null
          }),
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => null)
          return { success: false, message: errorData?.detail || "Unable to submit application" }
        }

        const applicationData = await response.json()
        const normalizedApplication = normalizeApplication(applicationData)
        setApplications(prev => [...prev, normalizedApplication])
        return { success: true, message: "Application submitted successfully" }
      } catch {
        return { success: false, message: "Unable to connect to the server" }
      }
    }

    const newApplication: Application = {
      id: crypto.randomUUID(),
      jobId,
      applicantId: currentUser.id,
      status: "applied",
      appliedAt: new Date().toISOString(),
      coverLetter,
      resume: profile?.resume,
    }
    
    setApplications(prev => [...prev, newApplication])
    
    const job = jobs.find(j => j.id === jobId)
    if (job) {
      addNotification({
        userId: job.recruiterId,
        title: "New Application",
        message: `${currentUser.name} applied for ${job.title}`,
        type: "application"
      })
    }
    
    return { success: true, message: "Application submitted successfully" }
  }

  const syncApplicationRecord = async (
    applicationId: string,
    updates: Partial<Pick<Application, "status" | "recruiterNotes" | "hiringManagerNotes">>
  ) => {
    const application = applications.find(a => a.id === applicationId)
    if (!application) return

    const nextStatus = updates.status ? normalizePipelineStatus(updates.status) : undefined
    const payload: Record<string, any> = {}
    if (nextStatus) payload.status = nextStatus
    if (updates.recruiterNotes !== undefined) payload.recruiter_notes = updates.recruiterNotes
    if (updates.hiringManagerNotes !== undefined) payload.hiring_manager_notes = updates.hiringManagerNotes

    if (isAuthenticated) {
      try {
        const response = await fetch(`${API_URL}/applications/${applicationId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })

        if (response.ok) {
          const updatedApp = await response.json()
          setApplications(prev => prev.map(a => a.id === applicationId ? normalizeApplication(updatedApp) : a))

          if (nextStatus) {
            const job = jobs.find(j => j.id === updatedApp.job_id)
            addNotification({
              userId: updatedApp.applicant_id,
              title: "Application Update",
              message: `Your application for ${job?.title || "a position"} has been ${nextStatus}`,
              type: "application"
            })
          }
          return
        }
      } catch (err) {
        console.error("Failed to update application record on backend:", err)
      }
    }

    setApplications(prev => prev.map(a => {
      if (a.id !== applicationId) return a

      const updated = {
        ...a,
        ...(nextStatus ? { status: nextStatus } : {}),
        ...(updates.recruiterNotes !== undefined ? { recruiterNotes: updates.recruiterNotes } : {}),
        ...(updates.hiringManagerNotes !== undefined ? { hiringManagerNotes: updates.hiringManagerNotes } : {}),
        ...(nextStatus === "hired" && !a.hiredAt ? { hiredAt: new Date().toISOString() } : {}),
      }

      if (nextStatus) {
        const job = jobs.find(j => j.id === a.jobId)
        addNotification({
          userId: a.applicantId,
          title: "Application Update",
          message: `Your application for ${job?.title || "a position"} has been ${nextStatus}`,
          type: "application"
        })
      }

      return updated
    }))
  }

  const updateApplicationStatus = async (applicationId: string, status: Application["status"]) => {
    await syncApplicationRecord(applicationId, { status })
  }

  const revokeApplication = async (applicationId: string) => {
    const useBackend = localStorage.getItem("use_backend") === "true"
    
    if (useBackend && currentUser) {
      try {
        const response = await fetch(`${API_URL}/applications/${applicationId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${currentUser.id}`
          }
        })
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => null)
          return { success: false, message: errorData?.detail || "Failed to revoke application" }
        }
      } catch (err) {
        console.error("Failed to revoke application on backend:", err)
        return { success: false, message: "Network error while revoking application" }
      }
    }
    
    setApplications(prev => prev.filter(a => a.id !== applicationId))
    return { success: true, message: "Application revoked successfully" }
  }

  const toggleSavedJob = (jobId: string) => {
    if (!currentUser || currentUser.role !== "applicant") return;
    
    const currentProfile = (currentUser.profile as ApplicantProfile) || {} as ApplicantProfile;
    const currentSaved = currentProfile.savedJobs || [];
    
    let newSaved;
    if (currentSaved.includes(jobId)) {
      newSaved = currentSaved.filter(id => id !== jobId);
    } else {
      newSaved = [...currentSaved, jobId];
    }
    
    updateProfile({ ...currentProfile, savedJobs: newSaved });
  }

  const addNotification = (notification: Omit<Notification, "id" | "createdAt" | "read">) => {
    const newNotification: Notification = {
      ...notification,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      read: false,
    }
    setNotifications(prev => [...prev, newNotification])
  }

  const markNotificationRead = async (notificationId: string) => {
    setNotifications(prev => prev.map(n => 
      n.id === notificationId ? { ...n, read: true } : n
    ))

    if (isAuthenticated) {
      try {
        await fetch(`${API_URL}/notifications/${notificationId}/read`, {
          method: 'PATCH',
          headers: {
          },
        })
      } catch (err) {
        console.error("Failed to mark notification read on backend:", err)
      }
    }
  }

  const updateResume = async (resume: ResumeData) => {
    if (!currentUser || currentUser.role !== "applicant") return

    const currentProfile = (currentUser.profile as ApplicantProfile) || {} as ApplicantProfile
    const updatedProfile: ApplicantProfile = {
      phone: currentProfile.phone || "",
      location: currentProfile.location || "",
      title: currentProfile.title || "",
      skills: currentProfile.skills || [],
      experience: currentProfile.experience || "",
      education: currentProfile.education || "",
      about: currentProfile.about || "",
      resume,
    }

    if (isAuthenticated) {
      try {
        const response = await fetch(`${API_URL}/ai/resume`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            file_name: resume.fileName,
            content: resume.content,
            uploaded_at: resume.uploadedAt,
            file_url: resume.fileUrl || null,
          }),
        })

        if (response.ok) {
          const userData = await response.json()
          setCurrentUser(normalizeUser(userData))
          return
        }
      } catch {
        // Fall back to local update if backend is unavailable
      }
    }

    updateProfile(updatedProfile)
  }


  return (
    <UserContext.Provider value={{
      isLoaded,
      currentUser,
      // Aliases used by RoleGuard and new NavigationService consumers
      user: currentUser,
      isAuthenticated: currentUser !== null,
      users,
      jobs,
      applications,
      matches,
      notifications,
      login,
      register,
      registerRecruiter,
      registerAdvertiser,
      logout,
      updateProfile,
      addJob,
      applyToJob,
      updateApplicationStatus,
      revokeApplication,
      toggleSavedJob,
      updateApplicationRecord: syncApplicationRecord,
      addNotification,
      markNotificationRead,
      updateResume,
      deleteJob,
      refreshUser,
      token,
      getToken: () => token || authManager.getToken(),
    }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider")
  }
  return context
}
