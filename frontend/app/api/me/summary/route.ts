import { NextResponse } from "next/server";
import { getApiClient } from "@/lib/supabase/server";
import { getUserSummary } from "@/lib/data/progress";

export async function GET() {
  const { supabase, errorResponse } = await getApiClient();
  if (!supabase) return errorResponse;
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Butuh sesi aktif." } }, { status: 401 });
  }

  const summary = await getUserSummary(data.user.id);
  return NextResponse.json(summary);
}
