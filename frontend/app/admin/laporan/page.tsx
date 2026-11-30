import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminReportPage() {
  const session = await requireAdmin();
  const supabase = await createClient();

  const [{ count: userCount }, { count: guestCount }, { count: materialCount }, { data: attempts }] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).not("email", "is", null),
    supabase.from("profiles").select("id", { count: "exact", head: true }).is("email", null),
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
      <div className="admin-page-head">
        <h1>Laporan</h1>
        <p className="admin-sub">Angka dihitung langsung dari tabel pengguna, materi, dan percobaan kuis.</p>
      </div>

      <div className="admin-grid-3">
        <section className="admin-card">
          <span className="kpi-label">Pengguna</span>
          <b className="kpi-value">{userCount ?? 0}</b>
          <span className="kpi-note">Akun ber-email · {guestCount ?? 0} tamu anonim</span>
          <a className="btn block" href="/api/admin/reports/export">Unduh CSV pengguna</a>
        </section>

        <section className="admin-card">
          <span className="kpi-label">Materi</span>
          <b className="kpi-value">{materialCount ?? 0}</b>
          <span className="kpi-note">Berstatus terbit</span>
          <a className="btn block" href="/admin/materi">Kelola materi</a>
        </section>

        <section className="admin-card">
          <span className="kpi-label">Kuis</span>
          <b className="kpi-value">{accuracy}%</b>
          <span className="kpi-note">{passed} benar dari {total} percobaan</span>
          <p className="admin-note">Akurasi dihitung dari seluruh pengguna, bukan per sesi.</p>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Huruf tersulit</h2>
          <span className="admin-chip">6 terendah</span>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Huruf</th>
                <th>Percobaan</th>
                <th>Benar</th>
                <th>Akurasi</th>
              </tr>
            </thead>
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
        </div>

        {hardest.length === 0 && (
          <p className="admin-note">Belum ada percobaan kuis yang tercatat.</p>
        )}
      </section>
    </>
  );
}
