import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { requireUser } from "@/lib/auth";
import { getUserSummary } from "@/lib/data/progress";

export const metadata: Metadata = {
  title: "Progres — RuangIsyarat",
  description: "Rekap latihan dan huruf dikuasai.",
};

export default async function ProgresPage() {
  const session = await requireUser("/progres");
  const summary = await getUserSummary(session.userId);

  const peak = Math.max(1, ...summary.week.map((day) => day.count));
  const alphabetPct = summary.totals.alphabet.total
    ? Math.round((summary.totals.alphabet.mastered / summary.totals.alphabet.total) * 100)
    : 0;
  const numberPct = summary.totals.number.total
    ? Math.round((summary.totals.number.mastered / summary.totals.number.total) * 100)
    : 0;

  return (
    <div className="shell">
      <AppHeader email={session.email} name={session.profile?.full_name ?? null} isAdmin={session.profile?.role === "admin"} current="progres" />

      <main className="app-main">
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Rekap belajar</p>
            <h1>Progres</h1>
            <p>Semua angka di halaman ini dihitung dari tabel progres milikmu, bukan contoh.</p>
          </div>
        </section>

        <div className="section-head">
          <div>
            <h2>Ringkasan</h2>
            <p>{summary.mastered} simbol ditandai dikuasai.</p>
          </div>
          <span className="aside-note">Diperbarui mengikuti aktivitas terakhir</span>
        </div>

        <div className="card-grid">
          <article className="tile">
            <div className="tile-top">
              <span className="tile-icon" aria-hidden="true">A</span>
              <span className="tag">Alfabet</span>
            </div>
            <h3>{summary.totals.alphabet.mastered} / {summary.totals.alphabet.total}</h3>
            <p>Huruf dikuasai</p>
            <div className="mini-bar" style={{ marginTop: "auto" }}><i style={{ width: `${alphabetPct}%` }} /></div>
            <p className="tile-note">{alphabetPct}% dari seluruh huruf.</p>
          </article>

          {summary.totals.number.total > 0 && (
            <article className="tile">
              <div className="tile-top">
                <span className="tile-icon" aria-hidden="true">0–9</span>
                <span className="tag">Angka</span>
              </div>
              <h3>{summary.totals.number.mastered} / {summary.totals.number.total}</h3>
              <p>Angka dikuasai</p>
              <div className="mini-bar" style={{ marginTop: "auto" }}><i style={{ width: `${numberPct}%` }} /></div>
              <p className="tile-note">{numberPct}% dari seluruh angka.</p>
            </article>
          )}

          <article className="tile">
            <div className="tile-top">
              <span className="tile-icon" aria-hidden="true">⚡</span>
              <span className="tag">Rentetan</span>
            </div>
            <h3>{summary.streak} hari</h3>
            <p>Berturut-turut ada simbol yang ditandai.</p>
            <div className="spacer" />
            <p className="tile-note">Rentetan putus bila satu hari terlewat.</p>
          </article>
        </div>

        <div className="section-head">
          <div>
            <h2>Simbol ditandai per hari</h2>
            <p>Tujuh hari terakhir.</p>
          </div>
        </div>

        <article className="tile">
          <div className="bars" role="img" aria-label={`Simbol ditandai per hari: ${summary.week.map((d) => `${d.label} ${d.count}`).join(", ")}`}>
            {summary.week.map((day) => (
              <div className="col" key={day.date}>
                <div className="v">
                  <i style={{ height: `${Math.round((day.count / peak) * 100)}%` }} />
                </div>
                <span className="tiny muted">{day.label}</span>
              </div>
            ))}
          </div>
          <p className="tile-note">
            Total minggu ini: {summary.week.reduce((sum, day) => sum + day.count, 0)} penandaan.
          </p>
        </article>
      </main>

      <footer className="app-footer">
        <span>© 2026 RuangIsyarat</span>
        <span>Dihitung dari aktivitasmu sendiri.</span>
      </footer>
    </div>
  );
}
