import { NextResponse } from "next/server";
import { getApiClient } from "@/lib/supabase/server";
import { listPublishedMaterials } from "@/lib/data/materials";

export async function GET() {
  const { supabase, errorResponse } = await getApiClient();
  if (!supabase) return errorResponse;
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Butuh sesi aktif." } }, { status: 401 });
  }

  const materials = await listPublishedMaterials();
  return NextResponse.json({ materials });
}
