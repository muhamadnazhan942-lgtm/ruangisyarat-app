"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";

const categories = new Set(["alphabet", "number", "greeting"]);
const levels = new Set(["dasar", "menengah", "lanjut"]);
const statuses = new Set(["draft", "review", "published", "archived"]);

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function createMaterial(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const title = String(formData.get("title") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const level = String(formData.get("level") ?? "");
  const status = String(formData.get("status") ?? "draft");
  const description = String(formData.get("description") ?? "").trim();

  if (title.length < 3) redirect("/admin/materi/baru?error=Judul+minimal+3+karakter");
  if (!categories.has(category) || !levels.has(level) || !statuses.has(status)) {
    redirect("/admin/materi/baru?error=Pilihan+tidak+valid");
  }

  const slug = slugify(slugInput || title);
  if (!slug) redirect("/admin/materi/baru?error=Slug+tidak+valid");

  const { data, error } = await supabase
    .from("materials")
    .insert({ title, slug, category, level, status, description: description || null, position: 99 })
    .select("id")
    .single();

  if (error) {
    const message = error.code === "23505" ? "Slug sudah dipakai" : error.message;
    redirect(`/admin/materi/baru?error=${encodeURIComponent(message)}`);
  }

  await logAudit({ action: "create_material", entity: "materials", entityId: data.id, detail: { title, slug, status } });
  revalidatePath("/admin/materi");
  revalidatePath("/abjad");
  redirect(`/admin/materi/${data.id}?ok=Materi+dibuat`);
}

export async function updateMaterial(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const level = String(formData.get("level") ?? "");
  const status = String(formData.get("status") ?? "");
  const description = String(formData.get("description") ?? "").trim();

  if (!id) redirect("/admin/materi?error=ID+materi+tidak+ada");
  if (title.length < 3) redirect(`/admin/materi/${id}?error=Judul+minimal+3+karakter`);
  if (!categories.has(category) || !levels.has(level) || !statuses.has(status)) {
    redirect(`/admin/materi/${id}?error=Pilihan+tidak+valid`);
  }

  const { error } = await supabase
    .from("materials")
    .update({ title, category, level, status, description: description || null, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) redirect(`/admin/materi/${id}?error=${encodeURIComponent(error.message)}`);

  await logAudit({ action: "update_material", entity: "materials", entityId: id, detail: { title, status } });
  revalidatePath("/admin/materi");
  revalidatePath(`/admin/materi/${id}`);
  revalidatePath("/abjad");
  redirect(`/admin/materi/${id}?ok=Materi+disimpan`);
}

export async function addItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const materialId = String(formData.get("materialId") ?? "");
  const symbol = String(formData.get("symbol") ?? "").trim().slice(0, 4);
  const hint = String(formData.get("hint") ?? "").trim();

  if (!materialId || symbol.length === 0) redirect(`/admin/materi/${materialId}?error=Simbol+wajib+diisi`);

  const { data: last } = await supabase
    .from("material_items")
    .select("position")
    .eq("material_id", materialId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle<{ position: number }>();

  const { error } = await supabase
    .from("material_items")
    .insert({ material_id: materialId, symbol, hint: hint || null, position: (last?.position ?? 0) + 1 });

  if (error) {
    const message = error.code === "23505" ? "Simbol itu sudah ada di materi ini" : error.message;
    redirect(`/admin/materi/${materialId}?error=${encodeURIComponent(message)}`);
  }

  await logAudit({ action: "add_item", entity: "material_items", entityId: materialId, detail: { symbol } });
  revalidatePath(`/admin/materi/${materialId}`);
  revalidatePath("/abjad");
  redirect(`/admin/materi/${materialId}?ok=Simbol+ditambahkan`);
}

export async function updateItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const materialId = String(formData.get("materialId") ?? "");
  const itemId = String(formData.get("itemId") ?? "");
  const hint = String(formData.get("hint") ?? "").trim();

  if (!materialId || !itemId) redirect("/admin/materi?error=Data+tidak+lengkap");

  const { error } = await supabase.from("material_items").update({ hint: hint || null }).eq("id", itemId);
  if (error) redirect(`/admin/materi/${materialId}?error=${encodeURIComponent(error.message)}`);

  await logAudit({ action: "update_item_hint", entity: "material_items", entityId: itemId });
  revalidatePath(`/admin/materi/${materialId}`);
  redirect(`/admin/materi/${materialId}?ok=Petunjuk+disimpan`);
}

export async function deleteItem(formData: FormData): Promise<void> {
  await requireAdmin();
  const supabase = await createClient();

  const materialId = String(formData.get("materialId") ?? "");
  const itemId = String(formData.get("itemId") ?? "");
  if (!materialId || !itemId) redirect("/admin/materi?error=Data+tidak+lengkap");

  const { error } = await supabase.from("material_items").delete().eq("id", itemId);
  if (error) redirect(`/admin/materi/${materialId}?error=${encodeURIComponent(error.message)}`);

  await logAudit({ action: "delete_item", entity: "material_items", entityId: itemId, detail: { materialId } });
  revalidatePath(`/admin/materi/${materialId}`);
  revalidatePath("/abjad");
  redirect(`/admin/materi/${materialId}?ok=Simbol+dihapus`);
}
