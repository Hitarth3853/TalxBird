import { RoleGuard } from "@/components/role-guard"

export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allowedRoles={["recruiter", "independent_recruiter", "org_owner", "org_admin", "recruiter_member", "admin"]}>{children}</RoleGuard>
}
