import { NextResponse } from "next/server";
import { getApiClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { supabase, errorResponse } = await getApiClient();
  if (!supabase) return errorResponse;
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Butuh sesi aktif." } }, { status: 401 });
  }

  const countParam = Number(new URL(request.url).searchParams.get("count") ?? 10);
  const count = Number.isFinite(countParam) ? Math.min(Math.max(Math.trunc(countParam), 1), 26) : 10;

  const { data: material } = await supabase
    .from("materials")
    .select("id")
    .eq("slug", "alfabet-sibi")
    .eq("status", "published")
    .maybeSingle();

  if (!material) {
    return NextResponse.json({ error: { code: "NO_MATERIAL", message: "Materi alfabet belum terbit." } }, { status: 404 });
  }

  const { data: items, error } = await supabase
    .from("material_items")
    .select("id, symbol, hint")
    .eq("material_id", material.id);

  if (error) {
    return NextResponse.json({ error: { code: "QUERY_FAILED", message: error.message } }, { status: 400 });
  }

  const pool = [...(items ?? [])];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return NextResponse.json({ questions: pool.slice(0, count) });
}
