import { AuthForm } from "@/components/auth-form";
import { SetupNotice } from "@/components/setup-notice";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function ResetKataSandiPage() {
  return (
    <main className="auth-page">
      <div className="auth-brand">
        <img src="/brand/logo.png" alt="RuangIsyarat" width="184" height="52" />
      </div>
      <section className="auth-card">
        {isSupabaseConfigured ? <AuthForm mode="reset" /> : <SetupNotice />}
      </section>
    </main>
  );
}
