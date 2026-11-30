import { AdminShell } from "@/components/admin-shell";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return (
    <AdminShell name={session.profile?.full_name ?? ""} email={session.email}>
      {children}
    </AdminShell>
  );
}
