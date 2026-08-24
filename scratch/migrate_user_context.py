import os

fpath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\lib\user-context.tsx"

with open(fpath, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add import
if 'import { authManager }' not in content:
    content = content.replace(
        'import { createContext, useContext, useState, useEffect, ReactNode } from "react"',
        'import { createContext, useContext, useState, useEffect, ReactNode } from "react"\nimport { authManager } from "./auth-manager"'
    )

# 2. Modify UserContextType
target_context_type = """  isLoaded: boolean
  getToken: () => string | null
  applications: Application[]"""

replacement_context_type = """  isLoaded: boolean
  applications: Application[]"""

content = content.replace(target_context_type, replacement_context_type)

# 3. Replace loadCurrentUser useEffect
target_mount = """  // Load data from localStorage on mount, then conditionally verify with API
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

    // If user is cached in localStorage, trust it and skip the API call
    if (storedCurrentUser) {
      const parsedUser = JSON.parse(storedCurrentUser)
      setCurrentUser(parsedUser)
      setIsAuthenticated(true)
      setIsLoaded(true)
      return
    }

    // No cached user — attempt to restore session from cookie via API
    const loadCurrentUser = async () => {
      try {
        let response = await fetch(`${API_URL}/auth/me`);
        
        if (response.status === 401) {
          // Attempt silent refresh once
          const refreshRes = await fetch(`${API_URL}/auth/refresh`, { method: \'POST\' });
          if (refreshRes.ok) {
            response = await fetch(`${API_URL}/auth/me`);
          }
        }

        if (!response.ok) {
          setIsAuthenticated(false)
          setCurrentUser(null)
          setIsLoaded(true)
          return
        }

        const userData = await response.json();
        const normalized = normalizeUser(userData)
        setCurrentUser(normalized)
        setIsAuthenticated(true)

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
  }, []);"""

replacement_mount = """  // Load data from localStorage on mount, then conditionally verify with API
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
      } else {
        setCurrentUser(null);
        setIsAuthenticated(false);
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
  }, []);"""

content = content.replace(target_mount, replacement_mount)

# 4. Replace login/register/logout methods
target_auth_methods = """  const login = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        return { success: false, message: errorData?.detail || "Invalid email or password" }
      }

      const data = await response.json()
      // Store the access token so the fetch interceptor can inject it as Bearer header
      if (data.access_token) {
        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.access_token)
      }
      setIsAuthenticated(true)

      const userResponse = await fetch(`${API_URL}/auth/me`, {
        headers: { "Authorization": `Bearer ${data.access_token}` }
      })

      if (!userResponse.ok) {
        throw new Error("Unable to fetch current user")
      }

      const userData = await userResponse.json()
      const normalized = normalizeUser(userData)
      setCurrentUser(normalized)

      return { success: true, message: "Login successful", user: normalized }
    } catch (error) {
      return { success: false, message: "Unable to connect to the server" }
    }
  }

  const register = async (email: string, password: string, name: string, role: "applicant" | "recruiter") => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, role }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        return { success: false, message: errorData?.detail || "Unable to register" }
      }

      const data = await response.json()
      if (data.access_token) {
        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.access_token)
      }
      setIsAuthenticated(true)

      const userResponse = await fetch(`${API_URL}/auth/me`, {
        headers: { "Authorization": `Bearer ${data.access_token}` }
      })

      if (!userResponse.ok) {
        throw new Error("Unable to fetch current user")
      }

      const userData = await userResponse.json()
      const normalized = normalizeUser(userData)
      setCurrentUser(normalized)

      return { success: true, message: "Registration successful", user: normalized }
    } catch (error) {
      return { success: false, message: "Unable to connect to the server" }
    }
  }


  const registerAdvertiser = async (data: AdvertiserSignupData) => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          role: "advertiser",
          profile: {
            companyName: data.companyName,
            businessEmail: data.email,
            businessCategory: data.businessCategory,
            country: data.country,
            website: data.website,
            phoneNumber: data.phoneNumber,
          },
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        return { success: false, message: errorData?.detail || "Unable to register advertiser" }
      }

      const regData = await response.json()
      if (regData.access_token) {
        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, regData.access_token)
      }
      setIsAuthenticated(true)

      const userResponse = await fetch(`${API_URL}/auth/me`, {
        headers: { "Authorization": `Bearer ${regData.access_token}` }
      })
      if (!userResponse.ok) {
        throw new Error("Unable to fetch current user")
      }

      const userData = await userResponse.json()
      setCurrentUser(normalizeUser(userData))

      return { success: true, message: "Registration successful", user: userData }
    } catch (error) {
      return { success: false, message: "Unable to connect to the server" }
    }
  }

  const registerRecruiter = async (data: RecruiterSignupData) => {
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
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        return { success: false, message: errorData?.detail || "Unable to register recruiter" }
      }

      const dataResponse = await response.json()
      if (dataResponse.access_token) {
        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, dataResponse.access_token)
      }
      setIsAuthenticated(true)

      const userResponse = await fetch(`${API_URL}/auth/me`, {
        headers: { "Authorization": `Bearer ${dataResponse.access_token}` }
      })

      if (!userResponse.ok) {
        throw new Error("Unable to fetch current user")
      }

      const userData = await userResponse.json()
      setCurrentUser(normalizeUser(userData))

      return { success: true, message: "Registration successful", user: userData }
    } catch (error) {
      return { success: false, message: "Unable to connect to the server" }
    }
  }

  const logout = async () => {
    try {
      await fetch(`${API_URL}/auth/logout`, { method: \'POST\' });
    } catch (e) {
      console.error(e);
    }
    setCurrentUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
    localStorage.removeItem(STORAGE_KEYS.USERS)
    localStorage.removeItem(STORAGE_KEYS.JOBS)
    localStorage.removeItem(STORAGE_KEYS.APPLICATIONS)
    localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS)
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN)
  }"""

replacement_auth_methods = """  const login = async (email: string, password: string) => {
    const res = await authManager.login(email, password);
    if (res.success && res.user) {
      setCurrentUser(normalizeUser(res.user));
      setIsAuthenticated(true);
    }
    return res;
  }

  const register = async (email: string, password: string, name: string, role: "applicant" | "recruiter") => {
    const res = await authManager.register(email, password, name, role);
    if (res.success && res.user) {
      setCurrentUser(normalizeUser(res.user));
      setIsAuthenticated(true);
    }
    return res;
  }

  const registerAdvertiser = async (data: AdvertiserSignupData) => {
    const res = await authManager.registerAdvertiser(data);
    if (res.success && res.user) {
      setCurrentUser(normalizeUser(res.user));
      setIsAuthenticated(true);
    }
    return res;
  }

  const registerRecruiter = async (data: RecruiterSignupData) => {
    const res = await authManager.registerRecruiter(data);
    if (res.success && res.user) {
      setCurrentUser(normalizeUser(res.user));
      setIsAuthenticated(true);
    }
    return res;
  }

  const logout = async () => {
    await authManager.logout();
    setCurrentUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
    localStorage.removeItem(STORAGE_KEYS.USERS)
    localStorage.removeItem(STORAGE_KEYS.JOBS)
    localStorage.removeItem(STORAGE_KEYS.APPLICATIONS)
    localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS)
  }"""

content = content.replace(target_auth_methods, replacement_auth_methods)

# 5. Remove getToken in Context provider value
target_provider_value = """    <UserContext.Provider value={{
      isLoaded,
      getToken: () => (typeof window !== \'undefined\' ? localStorage.getItem(\'talxbird_access_token\') : null),
      currentUser,"""

replacement_provider_value = """    <UserContext.Provider value={{
      isLoaded,
      currentUser,"""

content = content.replace(target_provider_value, replacement_provider_value)

with open(fpath, "w", encoding="utf-8") as f:
    f.write(content)

print("Successfully updated user-context.tsx!")
