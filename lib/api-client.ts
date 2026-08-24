"use client"

import { authManager } from "./auth-manager";
import { workspaceManager } from "./workspace-manager";

export class ApiError extends Error {
  constructor(public status: number, message: string, public data?: any) {
    super(message);
    this.name = "ApiError";
  }
}

class ApiClient {
  private getBaseUrl(): string {
    return process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4001/api";
  }

  private getHeaders(customHeaders: Record<string, string> = {}): Record<string, string> {
    const headers: Record<string, string> = {};
    
    // Auto-detect JSON payload unless customized (like FormData)
    if (!(customHeaders["Content-Type"] === "none")) {
      headers["Content-Type"] = customHeaders["Content-Type"] || "application/json";
    }
    
    if (typeof window !== "undefined") {
      const token = authManager.getToken();
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      const activeOrgId = workspaceManager.getActiveOrgId();
      if (activeOrgId) {
        headers["X-Organization-ID"] = activeOrgId;
      }
    }

    // Merge in customized headers, removing placeholders
    for (const [key, value] of Object.entries(customHeaders)) {
      if (value === "none") continue;
      headers[key] = value;
    }

    return headers;
  }

  async request<T = any>(method: string, path: string, options: any = {}): Promise<T> {
    let url = path;
    const baseUrl = this.getBaseUrl();

    // Standardize localhost:8000 and localhost:4001 manual prefixes
    if (url.startsWith("http://localhost:8000/api")) {
      url = url.replace("http://localhost:8000/api", "");
    } else if (url.startsWith("http://localhost:4001/api")) {
      url = url.replace("http://localhost:4001/api", "");
    } else if (url.startsWith("http://localhost:8000")) {
      url = url.replace("http://localhost:8000", "");
    } else if (url.startsWith("http://localhost:4001")) {
      url = url.replace("http://localhost:4001", "");
    }

    // Append base prefix if not absolute
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      const cleanPath = url.startsWith("/") ? url : `/${url}`;
      url = `${baseUrl}${cleanPath}`;
    }

    const headers = this.getHeaders(options.headers || {});
    const fetchConfig: RequestInit = {
      method,
      headers,
      credentials: "include",
      ...options
    };

    // Auto stringify object body
    if (options.body && typeof options.body !== "string" && !(options.body instanceof FormData)) {
      fetchConfig.body = JSON.stringify(options.body);
    }

    const timeout = options.timeout || 15000; // 15s default
    const retries = options.retries !== undefined ? options.retries : 1;
    let attempt = 0;

    while (attempt <= retries) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      fetchConfig.signal = controller.signal;

      try {
        const response = await fetch(url, fetchConfig);
        clearTimeout(timeoutId);

        if (!response.ok) {
          let errorMessage = `HTTP error! status: ${response.status}`;
          let errorData = null;
          try {
            const errJson = await response.json();
            errorData = errJson;
            errorMessage = errJson.detail || errJson.message || errorMessage;
          } catch {}
          throw new ApiError(response.status, errorMessage, errorData);
        }

        try {
          const contentType = response.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            return await response.json() as T;
          }
          return (await response.text()) as unknown as T;
        } catch {
          return null as unknown as T;
        }
      } catch (err: any) {
        clearTimeout(timeoutId);
        
        // Don't retry client errors (4xx) except timeout 408
        if (err instanceof ApiError) {
          if (err.status >= 400 && err.status < 500 && err.status !== 408) {
            throw err;
          }
        }

        attempt++;
        if (attempt > retries) {
          throw err;
        }
        // Exponential backoff wait
        await new Promise(resolve => setTimeout(resolve, 500 * attempt));
      }
    }
    throw new Error("API request failed after retries");
  }

  get<T = any>(path: string, options: any = {}): Promise<T> {
    return this.request<T>("GET", path, options);
  }

  post<T = any>(path: string, body?: any, options: any = {}): Promise<T> {
    return this.request<T>("POST", path, { ...options, body });
  }

  put<T = any>(path: string, body?: any, options: any = {}): Promise<T> {
    return this.request<T>("PUT", path, { ...options, body });
  }

  patch<T = any>(path: string, body?: any, options: any = {}): Promise<T> {
    return this.request<T>("PATCH", path, { ...options, body });
  }

  delete<T = any>(path: string, options: any = {}): Promise<T> {
    return this.request<T>("DELETE", path, options);
  }
}

export const apiClient = new ApiClient();
