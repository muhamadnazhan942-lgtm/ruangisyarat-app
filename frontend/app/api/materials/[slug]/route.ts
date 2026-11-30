import { NextResponse } from "next/server";
import { getApiClient } from "@/lib/supabase/server";
import { getMaterialBySlug, getProgressForUser } from "@/lib/data/materials";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase, errorResponse } = await getApiClient();
  if (!supabase) return errorResponse;
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Butuh sesi aktif." } }, { status: 401 });
  }

  const material = await getMaterialBySlug(slug);
  if (!material) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Materi tidak ditemukan atau belum terbit." } }, { status: 404 });
  }

  const progress = await getProgressForUser(data.user.id);
  const items = material.items.map((item) => ({ ...item, status: progress.get(item.id) ?? "not_started" }));

  return NextResponse.json({ material: material.material, items });
}
