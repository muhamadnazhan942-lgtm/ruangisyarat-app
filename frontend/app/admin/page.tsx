import type { Metadata } from "next";
import { getAdminOverview } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Panel admin — RuangIsyarat",
  description: "Pemantauan aktivitas website utama.",
};

export default async function AdminHome() {
  const data = await getAdminOverview();
  const peak = Math.max(1, ...data.week.map((day) => day.count));

  return (
    <>
      <div className="admin-page-head">
        <h1>Beranda</h1>
        <p className="admin-sub">Pemantauan aktivitas website utama.</p>
      </div>

      <section className="admin-kpis">
        <div>
          <span className="kpi-label">Akun terdaftar</span>
          <b className="kpi-value">{data.users}</b>
          <span className="kpi-note">{data.activeLast7} aktif 7 hari · {data.guests} tamu anonim</span>
        </div>
        <div>
          <span className="kpi-label">Materi terbit</span>
          <b className="kpi-value">{data.publishedMaterials}</b>
          <span className="kpi-note">tampil di katalog pengguna</span>
        </div>
        <div>
          <span className="kpi-label">Percobaan kuis</span>
          <b className="kpi-value">{data.attempts}</b>
          <span className="kpi-note">tercatat di quiz_attempts</span>
        </div>
        <div>
          <span className="kpi-label">Akurasi kuis</span>
          <b className="kpi-value">{data.accuracy}%</b>
          <span className="kpi-note">dari seluruh percobaan</span>
        </div>
      </section>

      <div className="admin-grid-2">
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Latihan per hari</h2>
            <span className="admin-chip">7 hari terakhir</span>
          </div>

          <div className="admin-chart" role="img" aria-label={`Percobaan kuis per hari: ${data.week.map((d) => `${d.label} ${d.count}`).join(", ")}`}>
            {data.week.map((day) => (
              <div className="admin-chart-col" key={day.label}>
                <div className="admin-chart-plot">
                  <i
                    className="admin-chart-bar"
                    data-zero={day.count === 0 || undefined}
                    style={{ height: day.count === 0 ? undefined : `max(6px, ${Math.round((day.count / peak) * 100)}%)` }}
                  >
                    {day.count > 0 && <b>{day.count}</b>}
                  </i>
                </div>
                <span className="admin-chart-day">{day.label}</span>
              </div>
            ))}
          </div>

          <p className="admin-note">
            {data.attempts === 0
              ? "Belum ada percobaan kuis tercatat. Buka /kuis di situs utama untuk menghasilkan data."
              : `Total minggu ini: ${data.week.reduce((sum, day) => sum + day.count, 0)} percobaan.`}
          </p>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Aktivitas terbaru</h2>
          </div>

          <ul className="admin-feed">
            {data.activity.map((item, idx) => (
              <li key={`${item.name}-${item.at}-${idx}`}>
                <span className="admin-feed-dot" aria-hidden="true" />
                <div>
                  <b>{item.name}</b>
                  <span>{item.detail}</span>
                  <em>{item.at}</em>
                </div>
              </li>
            ))}
          </ul>

          {data.activity.length === 0 && (
            <p className="admin-note">Belum ada aktivitas kuis. Data muncul setelah pengguna menyelesaikan soal.</p>
          )}
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Pengguna yang memakai website</h2>
          <span className="admin-chip">{data.activeUsers.length} pernah aktif</span>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Tipe akun</th>
                <th>Peran</th>
                <th>Percobaan kuis</th>
                <th>Simbol dikuasai</th>
                <th>Terakhir aktif</th>
              </tr>
            </thead>
            <tbody>
              {data.activeUsers.map((user) => (
                <tr key={user.id}>
                  <td><b>{user.name}</b></td>
                  <td>{user.kind === "email" ? "Email" : "Tamu"}</td>
                  <td>{user.role}</td>
                  <td>{user.attempts}</td>
                  <td>{user.mastered}</td>
                  <td className="muted">
                    {user.lastActive
                      ? new Date(user.lastActive).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })
                      : "belum ada aktivitas"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.activeUsers.length === 0 && (
          <p className="admin-note">Belum ada pengguna yang memakai website.</p>
        )}
        {data.inactiveCount > 0 && (
          <p className="admin-note">
            {data.inactiveCount} akun terdaftar belum pernah beraktivitas (kebanyakan akun tamu) — tidak ditampilkan.
          </p>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Materi paling sering dibuka</h2>
          <span className="admin-chip">berdasarkan progres</span>
        </div>

        <ul className="admin-list">
          {data.topMaterials.map((item) => (
            <li key={item.title}>
              <span>{item.title}</span>
              <b>{item.count} simbol ditandai</b>
            </li>
          ))}
        </ul>

        {data.topMaterials.length === 0 && (
          <p className="admin-note">Belum ada progres simbol yang tercatat.</p>
        )}
      </section>
    </>
  );
}
