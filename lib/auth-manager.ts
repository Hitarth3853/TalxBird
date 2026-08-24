"use client"

export interface User {
  id: string
  name: string
  email: string
  role: "applicant" | "recruiter" | "advertiser" | "admin" | "super_admin" | "ops_support" | "moderator" | "independent_recruiter" | "org_owner" | "org_admin" | "recruiter_member"
  profile?: any
}

type AuthCallback = (user: User | null) => void;

async function fetchWithTimeout(url: string, options: RequestInit & { timeout?: number } = {}): Promise<Response> {
  const { timeout = 15000, ...fetchOptions } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error: any) {
    clearTimeout(id);
    if (error.name === 'AbortError') {
      throw new Error(`Request timed out after ${timeout}ms`);
    }
    throw error;
  }
}

class AuthManager {
  private token: string | null = null;
  private refreshTimer: any = null;
  private listeners: Set<AuthCallback> = new Set();
  private isRefreshing = false;
  private refreshPromise: Promise<string | null> | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("talxbird_access_token");
      this.setupAutoRefresh();
    }
  }

  private getApiUrl(): string {
    return process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4001/api";
  }

  getToken(): string | null {
    if (this.token) return this.token;
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("talxbird_access_token");
      return this.token;
    }
    return null;
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== "undefined") {
      localStorage.setItem("talxbird_access_token", token);
    }
    this.setupAutoRefresh();
  }

  clearToken() {
    this.token = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("talxbird_access_token");
    }
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  subscribe(callback: AuthCallback): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notify(user: User | null) {
    for (const listener of this.listeners) {
      try {
        listener(user);
      } catch (err) {
        console.error("Auth listener error:", err);
      }
    }
  }

  decodeToken(token: string): any {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        window.atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  }

  setupAutoRefresh() {
    if (typeof window === "undefined") return;
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }

    const token = this.getToken();
    if (!token) return;

    try {
      const payload = this.decodeToken(token);
      if (!payload || !payload.exp) return;

      const expiryMs = payload.exp * 1000;
      // Refresh 2 minutes before expiry
      const refreshDelay = expiryMs - Date.now() - 120000;

      if (refreshDelay > 0) {
        this.refreshTimer = setTimeout(() => this.refreshToken(), refreshDelay);
      } else {
        // Token is close to expiry or already expired, refresh immediately
        this.refreshToken().catch(() => {});
      }
    } catch {}
  }

  async refreshToken(): Promise<string | null> {
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    this.isRefreshing = true;
    this.refreshPromise = (async () => {
      try {
        const API_URL = this.getApiUrl();
        const res = await fetchWithTimeout(`${API_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include"
        });

        if (!res.ok) {
          this.clearToken();
          this.notify(null);
          return null;
        }

        const data = await res.json();
        if (data.access_token) {
          this.setToken(data.access_token);
          return data.access_token;
        }
        return null;
      } catch (err) {
        console.error("Token refresh exception:", err);
        return null;
      } finally {
        this.isRefreshing = false;
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  async validateSession(): Promise<User | null> {
    const token = this.getToken();
    if (!token) return null;

    try {
      const API_URL = this.getApiUrl();
      const res = await fetchWithTimeout(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        return await res.json();
      }

      // If invalid, try refreshing token
      const newToken = await this.refreshToken();
      if (newToken) {
        const retryRes = await fetchWithTimeout(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${newToken}` }
        });
        if (retryRes.ok) {
          return await retryRes.json();
        }
      }
      return null;
    } catch (err) {
      console.error("Session validation error:", err);
      return null;
    }
  }

  async login(email: string, password: string): Promise<{ success: boolean; message: string; user?: User }> {
    try {
      const API_URL = this.getApiUrl();
      const res = await fetchWithTimeout(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        return { success: false, message: errorData?.detail || "Invalid email or password" };
      }

      const data = await res.json();
      if (data.access_token) {
        this.setToken(data.access_token);
      }

      const user = await this.validateSession();
      if (user) {
        this.notify(user);
        return { success: true, message: "Login successful", user };
      }
      return { success: false, message: "Failed to validate logged in session" };
    } catch (error) {
      return { success: false, message: "Unable to connect to the server" };
    }
  }

  async register(email: string, password: string, name: string, role: "applicant" | "recruiter"): Promise<{ success: boolean; message: string; user?: User }> {
    try {
      const API_URL = this.getApiUrl();
      const res = await fetchWithTimeout(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, role })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        return { success: false, message: errorData?.detail || "Unable to register" };
      }

      const data = await res.json();
      if (data.access_token) {
        this.setToken(data.access_token);
      }

      const user = await this.validateSession();
      if (user) {
        this.notify(user);
        return { success: true, message: "Registration successful", user };
      }
      return { success: false, message: "Failed to retrieve registered user info" };
    } catch (error) {
      return { success: false, message: "Unable to connect to the server" };
    }
  }

  async registerAdvertiser(signupData: any): Promise<{ success: boolean; message: string; user?: User }> {
    try {
      const API_URL = this.getApiUrl();
      const res = await fetchWithTimeout(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: signupData.name,
          email: signupData.email,
          password: signupData.password,
          role: "advertiser",
          profile: {
            companyName: signupData.companyName,
            businessEmail: signupData.email,
            businessCategory: signupData.businessCategory,
            country: signupData.country,
            website: signupData.website,
            phoneNumber: signupData.phoneNumber,
            onboardingCompleted: true,
          }
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        return { success: false, message: errorData?.detail || "Unable to register advertiser" };
      }

      const data = await res.json();
      if (data.access_token) {
        this.setToken(data.access_token);
      }

      const user = await this.validateSession();
      if (user) {
        this.notify(user);
        return { success: true, message: "Registration successful", user };
      }
      return { success: false, message: "Failed to retrieve registered advertiser info" };
    } catch (error) {
      return { success: false, message: "Unable to connect to the server" };
    }
  }

  async registerRecruiter(signupData: any): Promise<{ success: boolean; message: string; user?: User }> {
    try {
      const API_URL = this.getApiUrl();
      const res = await fetchWithTimeout(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: signupData.name,
          email: signupData.email,
          password: signupData.password,
          role: "recruiter",
          profile: {
            intent: signupData.intent,
            companyName: signupData.companyName,
            companyEmail: signupData.companyEmail,
            companyPhone: signupData.companyPhone,
            companySize: signupData.companySize,
            industry: signupData.industry,
            location: signupData.location,
            website: signupData.website,
            about: signupData.about,
            registrationNumber: signupData.registrationNumber,
            foundedYear: signupData.foundedYear,
            linkedIn: signupData.linkedIn,
            organization_id: signupData.organization_id,
            branch_id: signupData.branch_id,
            department_id: signupData.department_id,
            requested_role: signupData.requested_role,
            verified: false,
            verificationStatus: "pending",
          }
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        return { success: false, message: errorData?.detail || "Unable to register recruiter" };
      }

      const data = await res.json();
      if (data.access_token) {
        this.setToken(data.access_token);
      }

      const user = await this.validateSession();
      if (user) {
        this.notify(user);
        return { success: true, message: "Registration successful", user };
      }
      return { success: false, message: "Failed to retrieve registered recruiter info" };
    } catch (error) {
      return { success: false, message: "Unable to connect to the server" };
    }
  }

  async logout() {
    try {
      const API_URL = this.getApiUrl();
      const token = this.getToken();
      await fetchWithTimeout(`${API_URL}/auth/logout`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include"
      });
    } catch (e) {
      console.error("Logout request failed:", e);
    } finally {
      this.clearToken();
      this.notify(null);
    }
  }

  async logoutFromAllDevices(): Promise<{ success: boolean; message: string }> {
    try {
      const API_URL = this.getApiUrl();
      const token = this.getToken();
      const res = await fetchWithTimeout(`${API_URL}/auth/logout-all`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include"
      });

      if (res.ok) {
        this.clearToken();
        this.notify(null);
        return { success: true, message: "Logged out from all devices" };
      }
      return { success: false, message: "Failed to revoke all sessions from backend" };
    } catch (err: any) {
      return { success: false, message: err.message || "Network error" };
    }
  }
}

export const authManager = new AuthManager();
