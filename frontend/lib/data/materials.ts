import { createClient } from "@/lib/supabase/server";

export type MaterialSummary = {
  id: string;
  slug: string;
  title: string;
  category: "alphabet" | "number" | "greeting";
  level: "dasar" | "menengah" | "lanjut";
  description: string | null;
  itemCount: number;
};

export type MaterialItem = {
  id: string;
  symbol: string;
  hint: string | null;
  position: number;
};

export type ProgressStatus = "not_started" | "practicing" | "mastered";

export async function listPublishedMaterials(): Promise<MaterialSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("materials")
    .select("id, slug, title, category, level, description, material_items(count)")
    .eq("status", "published")
    .order("position", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const record = row as Record<string, unknown> & { material_items?: { count: number }[] };
    return {
      id: record.id as string,
      slug: record.slug as string,
      title: record.title as string,
      category: record.category as MaterialSummary["category"],
      level: record.level as MaterialSummary["level"],
      description: (record.description as string | null) ?? null,
      itemCount: record.material_items?.[0]?.count ?? 0,
    };
  });
}

export async function getMaterialBySlug(slug: string) {
  const supabase = await createClient();
  const { data: material, error } = await supabase
    .from("materials")
    .select("id, slug, title, category, level, description, status")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!material) return null;

  const { data: items, error: itemsError } = await supabase
    .from("material_items")
    .select("id, symbol, hint, position")
    .eq("material_id", material.id)
    .order("position", { ascending: true });

  if (itemsError) throw new Error(itemsError.message);

  return { material, items: (items ?? []) as MaterialItem[] };
}

export async function getProgressForUser(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("progress")
    .select("item_id, status")
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
  return new Map<string, ProgressStatus>((data ?? []).map((row) => [row.item_id as string, row.status as ProgressStatus]));
}
