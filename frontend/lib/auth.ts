import { redirect } from "next/navigation";
import { createClient, SupabaseNotConfigured } from "./supabase/server";

export type Profile = {
  full_name: string | null;
  role: "user" | "admin";
  status: "active" | "pending" | "inactive";
};

export async function getSessionProfile(): Promise<{ userId: string; email: string | null; profile: Profile | null } | null> {
  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseNotConfigured) return null;
    throw error;
  }

  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, status")
    .eq("id", data.user.id)
    .maybeSingle<Profile>();

  return { userId: data.user.id, email: data.user.email || null, profile };
}

export async function requireUser(nextPath = "/beranda") {
  const session = await getSessionProfile();
  if (!session) redirect(`/masuk?next=${encodeURIComponent(nextPath)}`);
  return session;
}

export async function requireAdmin() {
  const session = await requireUser("/admin");
  if (session.profile?.role !== "admin") redirect("/beranda?denied=admin");
  if (session.profile.status !== "active") redirect("/beranda?denied=status");
  return session;
}
