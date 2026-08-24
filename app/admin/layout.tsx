import { RoleGuard } from "@/components/role-guard"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allowedRoles={["admin", "super_admin", "ops_support", "moderator"]}>{children}</RoleGuard>
}
