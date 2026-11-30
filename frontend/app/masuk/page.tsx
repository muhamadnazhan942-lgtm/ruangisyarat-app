import { signInAsGuest } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { AuthForm } from "@/components/auth-form";
import { SetupNotice } from "@/components/setup-notice";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  let isAnonymous = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    isAnonymous = auth.user?.is_anonymous === true;
  }
  const messages: Record<string, string> = {
    tautan: "Tautan tidak valid atau sudah kedaluwarsa. Coba masuk ulang.",
    tamu: "Mode tamu belum aktif. Nyalakan “Allow anonymous sign-ins” di Supabase → Authentication → Sign In / Providers.",
    konfigurasi: "Supabase belum dikonfigurasi di server ini.",
  };

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <img src="/brand/logo.png" alt="RuangIsyarat" width="184" height="52" />
      </div>
      <section className="auth-card">
        {isSupabaseConfigured ? (
          <>
            {isAnonymous && (
              <p className="detail-status" style={{ marginBottom: 16 }}>
                Kamu sedang memakai akun tamu. Keluar dulu bila ingin masuk dengan email.
              </p>
            )}
            <AuthForm mode="masuk" next={params.next} initialError={params.error ? messages[params.error] : undefined} />
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid rgba(255,247,223,.18)" }}>
              <form action={signInAsGuest}>
                <button className="btn ghost" type="submit" style={{ width: "100%" }}>
                  Coba tanpa akun
                </button>
              </form>
              <p className="tiny" style={{ marginTop: 10, textAlign: "center", color: "rgba(255,247,223,.75)" }}>
                Progres latihan tetap tersimpan, tapi akun tamu tidak bisa dipakai di perangkat lain.
              </p>
            </div>
          </>
        ) : (
          <SetupNotice />
        )}
      </section>
    </main>
  );
}
