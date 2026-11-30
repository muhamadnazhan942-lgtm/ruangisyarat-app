import { NextResponse } from "next/server";
import { getApiClient } from "@/lib/supabase/server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const { supabase, errorResponse } = await getApiClient();
  if (!supabase) return errorResponse;
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Butuh sesi aktif." } }, { status: 401 });
  }

  let body: { itemId?: unknown; expectedSymbol?: unknown; predictedSymbol?: unknown; confidence?: unknown; passed?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "BAD_JSON", message: "Body harus JSON." } }, { status: 400 });
  }

  const itemId = typeof body.itemId === "string" ? body.itemId : "";
  const expected = typeof body.expectedSymbol === "string" ? body.expectedSymbol.slice(0, 4) : "";
  const predicted = typeof body.predictedSymbol === "string" ? body.predictedSymbol.slice(0, 4) : null;
  const confidence = typeof body.confidence === "number" ? Math.min(Math.max(body.confidence, 0), 1) : null;
  const passed = Boolean(body.passed);

  if (!uuid.test(itemId) || expected.length === 0) {
    return NextResponse.json({ error: { code: "INVALID_PAYLOAD", message: "itemId dan expectedSymbol wajib valid." } }, { status: 400 });
  }

  const { error } = await supabase.from("quiz_attempts").insert({
    user_id: auth.user.id,
    item_id: itemId,
    expected_symbol: expected,
    predicted_symbol: predicted,
    confidence,
    passed,
  });

  if (error) {
    return NextResponse.json({ error: { code: "SAVE_FAILED", message: error.message } }, { status: 400 });
  }

  return NextResponse.json({ saved: true, passed }, { status: 201 });
}

export async function GET() {
  const { supabase, errorResponse } = await getApiClient();
  if (!supabase) return errorResponse;
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Butuh sesi aktif." } }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("id, expected_symbol, predicted_symbol, confidence, passed, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: { code: "QUERY_FAILED", message: error.message } }, { status: 400 });
  }

  return NextResponse.json({ attempts: data ?? [] });
}
