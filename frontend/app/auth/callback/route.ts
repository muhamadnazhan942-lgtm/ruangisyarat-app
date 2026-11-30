import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

const otpTypes = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = url.searchParams.get("next") ?? "/beranda";
  const target = url.clone();
  target.search = "";

  if (!isSupabaseConfigured) {
    target.pathname = "/masuk";
    target.searchParams.set("error", "konfigurasi");
    return NextResponse.redirect(target);
  }

  target.pathname = next.startsWith("/") && !next.startsWith("//") ? next : "/beranda";

  if (!code && !(tokenHash && type && otpTypes.has(type))) {
    target.pathname = "/masuk";
    target.searchParams.set("error", "tautan");
    return NextResponse.redirect(target);
  }

  const response = NextResponse.redirect(target);
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (entries) => {
        for (const { name, value, options } of entries) response.cookies.set(name, value, options);
      },
    },
  });

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: type as EmailOtpType });

  if (error) {
    const fallback = url.clone();
    fallback.pathname = "/masuk";
    fallback.search = "";
    fallback.searchParams.set("error", "tautan");
    return NextResponse.redirect(fallback);
  }

  return response;
}
