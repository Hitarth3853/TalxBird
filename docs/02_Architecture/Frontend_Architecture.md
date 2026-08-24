# Frontend Architecture Documentation: TalxBird Platform
**Date:** July 17, 2026  
**Authors:** Senior Product Manager & Software Architect  

This document details the **Frontend Architecture** of the TalxBird platform. It covers folder structures, Next.js page layouts, global context providers, Tailwind configuration styling, form management, API client setups, loading states, and client error controls.

---

## 1. Directory & Folder Structure

The client application is built using Next.js (App Router) and TypeScript:

```
app/
├── admin/                    # Admin dashboards and moderation views
├── advertiser/               # Advertiser registration, onboarding, and portals
├── applicant/                # Candidate dashboards, settings, and agent pages
├── company/                  # Slug-based public company branding profiles
├── jobs/                     # Public job searches and detail views
├── login/                    # User authentication access controls
├── payment/                  # Payment success and cancellation layouts
├── recruiter/                # Recruiter dashboards, ATS boards, and settings
├── layout.tsx                # Main application layout wrapper
└── page.tsx                  # Landing page (with Three.js GPU cosmic background)
components/                   # Reusable React UI widgets
├── ui/                       # Radix UI primitives (Button, Card, Dialog)
├── cosmic-background.tsx     # Three.js GPU canvas rendering
├── workspace-switcher.tsx    # Recruiter organization switches
└── dashboard-header.tsx      # Authenticated global navigation headers
lib/                          # Context providers and client wrappers
├── api-client.ts             # Fetch client with interceptor headers
├── user-context.tsx          # Authentication context state
├── workspace-context.tsx     # Active company and workspace mode contexts
└── routes.ts                 # Centralized path routing constants
hooks/                        # React helper hooks
styles/                       # CSS files (Vanilla CSS / Tailwind)
```

---

## 2. Core Functional Mappings

### Routing & Layouts
* **App Router**: Uses file-system routing. Dynamic paths are defined in folders using brackets (e.g. `app/company/[slug]/page.tsx` or `app/jobs/[id]/page.tsx`).
* **Nested Layouts**: Compartmentalizes pages (e.g., `app/recruiter/layout.tsx` enforces recruiter auth checks and renders the sidebar, while `app/recruiter/settings/layout.tsx` groups sub-tabs).

### State Management & Contexts
* **User Context (`user-context.tsx`)**: The root provider managing authentication state, token storage, and candidate profiles.
* **Workspace Context (`workspace-context.tsx`)**: Manages the recruiter's active company membership, available workspace directories, and resolves the current role mode (`"independent"` vs `"owner"` vs `"member"`).

### Styling & Theme Design
* **Curated Palette**: Replaces generic colors with modern HSL tailwind colors (slate, zinc, and primary emerald/rose gradients).
* **Cosmic Aesthetics**: Implements Three.js canvas backgrounds (`CosmicBackground`) on login and landing pages to create a sleek dark theme.
* **Radix Primitives**: Reuses headless Radix structures (via shadcn/ui) to ensure standard keyboard navigation and ARIA accessibility.

---

## 3. Forms & Client-Server Communications

### Reusable UI Components
The application imports components from the `components/ui` folder:
* **Buttons & Inputs**: Support loading states (disabling inputs and rendering spinner icons during form submission).
* **Cards & Dialogs**: Frame modals like review builders, gig applications, and ad campaign forms.

### Form Handling & API Calls
* **Validation**: Forms use basic HTML5 validations paired with custom TypeScript check conditions to prevent malformed submissions.
* **API Client (`api-client.ts`)**: Wraps standard fetch calls. Interceptors automatically inject the bearer authorization token and active organization headers:

```typescript
// Example snippet showing header interception logic
const headers = new Headers(config.headers);
if (storedToken && !headers.has('Authorization')) {
  headers.set('Authorization', `Bearer ${storedToken}`);
}
if (activeOrgId && !headers.has('X-Organization-ID')) {
  headers.set('X-Organization-ID', activeOrgId);
}
```

---

## 4. UI States & Error Handling

* **Loading Spinners**: Pages display full-screen loading overlays or skeletons (`Loading company branding page...`) while waiting for API calls to complete.
* **Error Banners & Alert Dialogs**: Displays modal alerts or input validations when operations fail.
* **Graceful Fallbacks**: The public directory displays placeholder alerts and instructions if the backend database is offline.
