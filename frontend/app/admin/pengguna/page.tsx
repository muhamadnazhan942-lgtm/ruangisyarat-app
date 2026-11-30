import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { setUserRole, setUserStatus } from "@/app/actions/admin";

type Row = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: "user" | "admin";
  status: "active" | "pending" | "inactive";
};

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; error?: string }> }) {
  const session = await requireAdmin();
  const { q = "", ok, error: message } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("profiles")
    .select("id, full_name, email, role, status")
    .order("created_at", { ascending: false })
    .limit(100);

  if (q.trim()) query = query.or(`full_name.ilike.%${q.trim()}%,email.ilike.%${q.trim()}%`);

  const { data, error } = await query;
  const rows = (data ?? []) as Row[];

  return (

      <>
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Panel admin</p>
            <h1>Pengguna</h1>
            <p>Ubah peran dan status akun. Perubahan berlaku langsung karena policy RLS memeriksa peran admin.</p>
          </div>
        </section>

        <div className="section-head">
          <div>
            <h2>{rows.length} akun</h2>
            <p>Cari berdasarkan nama atau email.</p>
          </div>
          <form className="u-search" action="/admin/pengguna">
            <span className="tiny">Cari</span>
            <input name="q" defaultValue={q} placeholder="nama atau email" aria-label="Cari pengguna" />
          </form>
        </div>

        {message && <p className="banner">{message}</p>}
        {ok && <p className="detail-status" style={{ marginBottom: 14 }}>{ok}</p>}
        {error && <p className="banner">Gagal memuat pengguna: {error.message}</p>}

        <article className="tile" style={{ padding: 0, overflow: "auto" }}>
          <table className="table">
            <thead>
              <tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><b>{row.full_name ?? "Tanpa nama"}</b></td>
                  <td className="muted">{row.email ?? "—"}</td>
                  <td>
                    <form action={setUserRole} className="inline-form">
                      <input type="hidden" name="userId" value={row.id} />
                      <select name="role" defaultValue={row.role} aria-label={`Peran ${row.email ?? row.id}`}>
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                      <button className="link" type="submit">Simpan</button>
                    </form>
                  </td>
                  <td>
                    <form action={setUserStatus} className="inline-form">
                      <input type="hidden" name="userId" value={row.id} />
                      <select name="status" defaultValue={row.status} aria-label={`Status ${row.email ?? row.id}`}>
                        <option value="active">active</option>
                        <option value="pending">pending</option>
                        <option value="inactive">inactive</option>
                      </select>
                      <button className="link" type="submit">Simpan</button>
                    </form>
                  </td>
                  <td className="tiny"><a className="link" href={`/admin/pengguna/${row.id}`}>Detail</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>

        {rows.length === 0 && <p className="tile-note" style={{ marginTop: 12 }}>Tidak ada akun yang cocok.</p>}
      </>
  );
}
