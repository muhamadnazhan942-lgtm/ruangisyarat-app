import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Beranda — RuangIsyarat",
  description: "Ringkasan akun dan jalan masuk ke materi SIBI.",
};

export default async function BerandaPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const params = await searchParams;
  const session = await requireUser("/beranda");
  const name = session.profile?.full_name || session.email?.split("@")[0] || "Tamu";
  const role = session.profile?.role ?? "user";
  const status = session.profile?.status ?? "active";

  return (
    <div className="shell">
      <AppHeader email={session.email} name={session.profile?.full_name ?? null} isAdmin={role === "admin"} />

      <main className="app-main">
        {params.denied === "admin" && (
          <p className="banner" role="status">
            Akses ke panel admin ditolak: halaman itu hanya untuk akun berperan administrator dengan status aktif.
          </p>
        )}

        <section className="hero">
          <div>
            <p className="eyebrow">Satu isyarat, seribu makna</p>
            <h1>Selamat datang, {name}!</h1>
            <p>
              Materi abjad SIBI, latihan kamera, kuis, dan progres sudah bisa dipakai. Masuk dengan email hanya
              diperlukan bila kamu ingin akun permanen.
            </p>
            <div className="hero-actions">
              <a className="btn" href="/latihan">Latihan kamera</a>
              <a className="btn ghost-dark" href="/kuis">Kuis 10 soal</a>
              <a className="link" href="/progres" style={{ marginLeft: 4 }}>Lihat progres</a>
            </div>
            <p className="hero-meta" style={{ marginTop: 12 }}>
              Peran {role} · status {status}
            </p>
          </div>
          <div className="hero-art">
            <img
              src="/brand/login-illustration.webp"
              alt="Ilustrasi tangan memperagakan isyarat di depan papan huruf"
              width={640}
              height={640}
            />
          </div>
        </section>

        <div className="section-head">
          <div>
            <h2>Status akunmu</h2>
            <p>Yang sudah siap dipakai hari ini.</p>
          </div>
          <span className="aside-note">Materi · latihan · kuis · progres</span>
        </div>

        <div className="card-grid">
          <article className="tile">
            <div className="tile-top">
              <span className="tile-icon" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
              <span className="tag">Identitas</span>
            </div>
            <h3>Akun kamu</h3>
            <div className="meta-list">
              <div className="meta-row"><span>Email</span><b>{session.email || "Tamu · tanpa email"}</b></div>
              <div className="meta-row"><span>Peran</span><b>{role}</b></div>
              <div className="meta-row">
                <span>Status</span>
                <b>
                  <span className="status-line">
                    <span className="dot" aria-hidden="true" />
                    {status}
                  </span>
                </b>
              </div>
            </div>
          </article>

          <article className="tile">
            <div className="tile-top">
              <span className="tile-icon" aria-hidden="true">A</span>
              <span className="tag">Tersedia</span>
            </div>
            <h3>Abjad SIBI</h3>
            <p>26 huruf dengan ilustrasi bentuk tangan dan langkah peragaan.</p>
            <div className="spacer" />
            <div className="meta-row"><span>Simbol siap dipelajari</span><b>26</b></div>
            <a className="btn block" href="/abjad">Buka materi</a>
            <p className="tile-note">Latihan kamera dan kuis tersedia dari menu atas.</p>
          </article>

          <article className="tile">
            <div className="tile-top">
              <span className="tile-icon" aria-hidden="true">⌂</span>
              <span className="tag">Sesi</span>
            </div>
            <h3>Keamanan</h3>
            <p>Keluar dari perangkat ini kapan pun. Sesi disimpan lewat cookie httpOnly dari Supabase.</p>
            <div className="spacer" />
            <form action="/auth/signout" method="post">
              <button className="btn block" type="submit">Keluar sekarang</button>
            </form>
          </article>
        </div>
      </main>

      <footer className="app-footer">
        <span>© 2026 RuangIsyarat</span>
        <span>Bahasa isyarat mendekatkan kita.</span>
      </footer>
    </div>
  );
}
