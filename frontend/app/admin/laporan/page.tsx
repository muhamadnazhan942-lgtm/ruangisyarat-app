import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminReportPage() {
  const session = await requireAdmin();
  const supabase = await createClient();

  const [{ count: userCount }, { count: materialCount }, { data: attempts }] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("materials").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("quiz_attempts").select("expected_symbol, passed").limit(2000),
  ]);

  const total = attempts?.length ?? 0;
  const passed = (attempts ?? []).filter((row) => row.passed).length;
  const accuracy = total ? Math.round((passed / total) * 100) : 0;

  const bySymbol = new Map<string, { total: number; passed: number }>();
  for (const row of attempts ?? []) {
    const key = row.expected_symbol as string;
    const entry = bySymbol.get(key) ?? { total: 0, passed: 0 };
    entry.total += 1;
    if (row.passed) entry.passed += 1;
    bySymbol.set(key, entry);
  }
  const hardest = [...bySymbol.entries()]
    .map(([symbol, value]) => ({ symbol, ...value, rate: Math.round((value.passed / value.total) * 100) }))
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 6);

  return (

      <>
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Panel admin</p>
            <h1>Laporan</h1>
            <p>Angka di bawah dihitung langsung dari tabel pengguna, materi, dan percobaan kuis.</p>
          </div>
        </section>

        <div className="card-grid">
          <article className="tile">
            <div className="tile-top"><span className="tile-icon" aria-hidden="true">◎</span><span className="tag">Pengguna</span></div>
            <h3>{userCount ?? 0}</h3>
            <p>Akun terdaftar.</p>
            <div className="spacer" />
            <a className="btn block" href="/api/admin/reports/export">Unduh CSV pengguna</a>
          </article>

          <article className="tile">
            <div className="tile-top"><span className="tile-icon" aria-hidden="true">▤</span><span className="tag">Materi</span></div>
            <h3>{materialCount ?? 0}</h3>
            <p>Materi berstatus terbit.</p>
            <div className="spacer" />
            <a className="btn block" href="/admin/materi">Kelola materi</a>
          </article>

          <article className="tile">
            <div className="tile-top"><span className="tile-icon" aria-hidden="true">✓</span><span className="tag">Kuis</span></div>
            <h3>{accuracy}%</h3>
            <p>{passed} benar dari {total} percobaan tercatat.</p>
            <div className="spacer" />
            <p className="tile-note">Akurasi dihitung dari seluruh pengguna, bukan per sesi.</p>
          </article>
        </div>

        <div className="section-head">
          <div>
            <h2>Huruf tersulit</h2>
            <p>Enam huruf dengan tingkat kebenaran terendah.</p>
          </div>
        </div>

        <article className="tile" style={{ padding: 0, overflow: "auto" }}>
          <table className="table">
            <thead><tr><th>Huruf</th><th>Percobaan</th><th>Benar</th><th>Akurasi</th></tr></thead>
            <tbody>
              {hardest.map((row) => (
                <tr key={row.symbol}>
                  <td><b>{row.symbol}</b></td>
                  <td>{row.total}</td>
                  <td>{row.passed}</td>
                  <td>{row.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>

        {hardest.length === 0 && <p className="tile-note" style={{ marginTop: 12 }}>Belum ada percobaan kuis yang tercatat.</p>}
      </>
  );
}
