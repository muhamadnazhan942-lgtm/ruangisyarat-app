import { NextResponse } from "next/server";
import { getApiClient } from "@/lib/supabase/server";

const allowed = new Set(["not_started", "practicing", "mastered"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const { supabase, errorResponse } = await getApiClient();
  if (!supabase) return errorResponse;
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Butuh sesi aktif." } }, { status: 401 });
  }

  let payload: { itemId?: string; status?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "BAD_JSON", message: "Body harus JSON." } }, { status: 400 });
  }

  const itemId = payload.itemId;
  const status = payload.status;

  if (typeof itemId !== "string" || !uuid.test(itemId)) {
    return NextResponse.json({ error: { code: "INVALID_ITEM", message: "itemId wajib UUID valid." } }, { status: 400 });
  }
  if (typeof status !== "string" || !allowed.has(status)) {
    return NextResponse.json({ error: { code: "INVALID_STATUS", message: "status harus not_started, practicing, atau mastered." } }, { status: 400 });
  }

  const { error } = await supabase
    .from("progress")
    .upsert(
      { user_id: auth.user.id, item_id: itemId, status, updated_at: new Date().toISOString() },
      { onConflict: "user_id,item_id" },
    );

  if (error) {
    return NextResponse.json({ error: { code: "SAVE_FAILED", message: error.message } }, { status: 400 });
  }

  return NextResponse.json({ itemId, status }, { status: 200 });
}
