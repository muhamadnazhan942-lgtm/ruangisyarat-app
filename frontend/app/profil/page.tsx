import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { ProfileForm } from "@/components/profile-form";
import { requireUser } from "@/lib/auth";
import { getUserSummary } from "@/lib/data/progress";

export const metadata: Metadata = {
  title: "Profil — RuangIsyarat",
  description: "Kelola nama dan lihat status akun.",
};

export default async function ProfilPage() {
  const session = await requireUser("/profil");
  const summary = await getUserSummary(session.userId);
  const name = session.profile?.full_name || (session.email ? "" : "Tamu");
  const role = session.profile?.role ?? "user";
  const status = session.profile?.status ?? "active";

  return (
    <div className="shell">
      <AppHeader email={session.email} name={name || null} isAdmin={role === "admin"} current="profil" />

      <main className="app-main">
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Akun</p>
            <h1>Profil</h1>
            <p>Ubah nama tampilan, lihat peran, dan keluar dari perangkat ini.</p>
          </div>
        </section>

        <div className="profil-layout">
          <article className="tile">
            <div className="tile-top">
              <span className="tile-icon" aria-hidden="true">{name.slice(0, 1).toUpperCase() || "?"}</span>
              <span className="tag">{role}</span>
            </div>
            <h3>{name || "Tanpa nama"}</h3>
            <p>{session.email || "Tamu · tanpa email"}</p>

            <div className="meta-list" style={{ marginTop: 6 }}>
              <div className="meta-row"><span>Status akun</span><b>{status}</b></div>
              <div className="meta-row"><span>Simbol dikuasai</span><b>{summary.mastered}</b></div>
              <div className="meta-row"><span>Rentetan</span><b>{summary.streak} hari</b></div>
              <div className="meta-row"><span>Huruf</span><b>{summary.totals.alphabet.mastered}/{summary.totals.alphabet.total}</b></div>
              {summary.totals.number.total > 0 && (
                <div className="meta-row"><span>Angka</span><b>{summary.totals.number.mastered}/{summary.totals.number.total}</b></div>
              )}
            </div>
          </article>

          <article className="tile">
            <h3>Informasi pribadi</h3>
            <p style={{ marginBottom: 14 }}>Email dan peran hanya bisa diubah pengelola.</p>
            <ProfileForm initialName={name} />

            <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid #edf0e8" }}>
              <form action="/auth/signout" method="post">
                <button className="btn ghost-dark" type="submit" style={{ width: "100%" }}>
                  Keluar dari perangkat ini
                </button>
              </form>
            </div>
          </article>
        </div>
      </main>

      <footer className="app-footer">
        <span>© 2026 RuangIsyarat</span>
        <span>Preferensi belajar menyusul bersama panel admin.</span>
      </footer>
    </div>
  );
}
