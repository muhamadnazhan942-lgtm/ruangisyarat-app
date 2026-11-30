import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./env";

export class SupabaseNotConfigured extends Error {
  constructor() {
    super("Supabase belum dikonfigurasi: isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  }
}

export async function createClient() {
  if (!isSupabaseConfigured) throw new SupabaseNotConfigured();

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (entries) => {
        try {
          for (const { name, value, options } of entries) cookieStore.set(name, value, options);
        } catch {
          // Server Components tidak boleh menulis cookie; middleware yang memperbarui sesi.
        }
      },
    },
  });
}

type ApiClientResult =
  | { supabase: Awaited<ReturnType<typeof createClient>>; errorResponse: null }
  | { supabase: null; errorResponse: NextResponse };

export async function getApiClient(): Promise<ApiClientResult> {
  try {
    return { supabase: await createClient(), errorResponse: null };
  } catch (error) {
    if (error instanceof SupabaseNotConfigured) {
      return {
        supabase: null,
        errorResponse: NextResponse.json({ error: { code: "CONFIG_ERROR", message: error.message } }, { status: 503 }),
      };
    }
    throw error;
  }
}
