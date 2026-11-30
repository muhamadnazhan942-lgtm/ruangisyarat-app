"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";

const roles = new Set(["user", "admin"]);
const statuses = new Set(["active", "pending", "inactive"]);
const materialStatuses = new Set(["draft", "review", "published", "archived"]);

async function adminClient() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { supabase, ok: false as const };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", auth.user.id)
    .maybeSingle<{ role: string; status: string }>();

  return { supabase, ok: profile?.role === "admin" && profile.status === "active" };
}

export async function setUserRole(formData: FormData): Promise<void> {
  const id = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");

  if (!id || !roles.has(role)) redirect("/admin/pengguna?error=Peran+tidak+valid");

  const { supabase, ok } = await adminClient();
  if (!ok) redirect("/admin/pengguna?error=Butuh+peran+admin+aktif");

  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  if (error) redirect(`/admin/pengguna?error=${encodeURIComponent(error.message)}`);

  await logAudit({ action: "update_role", entity: "profiles", entityId: id, detail: { role } });
  revalidatePath("/admin/pengguna");
  redirect("/admin/pengguna?ok=Peran+diperbarui");
}

export async function setUserStatus(formData: FormData): Promise<void> {
  const id = String(formData.get("userId") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!id || !statuses.has(status)) redirect("/admin/pengguna?error=Status+tidak+valid");

  const { supabase, ok } = await adminClient();
  if (!ok) redirect("/admin/pengguna?error=Butuh+peran+admin+aktif");

  const { error } = await supabase.from("profiles").update({ status }).eq("id", id);
  if (error) redirect(`/admin/pengguna?error=${encodeURIComponent(error.message)}`);

  await logAudit({ action: "update_status", entity: "profiles", entityId: id, detail: { status } });
  revalidatePath("/admin/pengguna");
  redirect("/admin/pengguna?ok=Status+akun+diperbarui");
}

export async function setMaterialStatus(formData: FormData): Promise<void> {
  const id = String(formData.get("materialId") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!id || !materialStatuses.has(status)) redirect("/admin/materi?error=Status+materi+tidak+valid");

  const { supabase, ok } = await adminClient();
  if (!ok) redirect("/admin/materi?error=Butuh+peran+admin+aktif");

  const { error } = await supabase
    .from("materials")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) redirect(`/admin/materi?error=${encodeURIComponent(error.message)}`);

  await logAudit({ action: "update_material_status", entity: "materials", entityId: id, detail: { status } });
  revalidatePath("/admin/materi");
  revalidatePath("/abjad");
  redirect("/admin/materi?ok=Status+materi+diperbarui");
}
