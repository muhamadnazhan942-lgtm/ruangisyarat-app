import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { setMaterialStatus } from "@/app/actions/admin";

type Material = {
  id: string;
  slug: string;
  title: string;
  category: "alphabet" | "number" | "greeting";
  level: string;
  status: "draft" | "review" | "published" | "archived";
  material_items: { count: number }[];
};

const statusChip = (status: string) =>
  status === "published" ? "chip" : status === "archived" ? "chip neutral" : "chip warn";

export default async function AdminMaterialsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const session = await requireAdmin();
  const { ok, error: message } = await searchParams;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("materials")
    .select("id, slug, title, category, level, status, material_items(count)")
    .order("position", { ascending: true });

  const rows = (data ?? []) as unknown as Material[];

  return (
    <>
      <div className="admin-page-head">
        <h1>Materi</h1>
        <p className="admin-sub">Terbitkan atau arsipkan materi. Materi berstatus terbit langsung muncul di katalog pengguna.</p>
      </div>

      {message && <p className="banner">{message}</p>}
      {ok && <p className="banner">{ok}</p>}
      {error && <p className="banner">Gagal memuat materi: {error.message}</p>}

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>{rows.length} materi</h2>
          <a className="btn" href="/admin/materi/baru">Materi baru</a>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Judul</th>
                <th>Kategori</th>
                <th>Level</th>
                <th>Simbol</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const items = row.material_items?.[0]?.count ?? 0;
                const next = row.status === "published" ? "archived" : "published";
                return (
                  <tr key={row.id}>
                    <td>
                      <b>{row.title}</b>
                      <div className="tiny muted">/{row.slug}</div>
                    </td>
                    <td>{row.category}</td>
                    <td>{row.level}</td>
                    <td>{items}</td>
                    <td><span className={statusChip(row.status)}>{row.status}</span></td>
                    <td>
                      <a className="link" href={`/admin/materi/${row.id}`} style={{ marginRight: 10 }}>Sunting</a>
                      <form action={setMaterialStatus} className="inline-form">
                        <input type="hidden" name="materialId" value={row.id} />
                        <input type="hidden" name="status" value={next} />
                        <button className="link" type="submit">
                          {next === "published" ? "Terbitkan" : "Arsipkan"}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && <p className="admin-note">Belum ada materi.</p>}
      </section>
    </>
  );
}
