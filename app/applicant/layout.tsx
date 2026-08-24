import { RoleGuard } from "@/components/role-guard"

export default function ApplicantLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allowedRoles={["applicant"]}>{children}</RoleGuard>
}
