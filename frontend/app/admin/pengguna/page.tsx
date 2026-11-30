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

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tamu?: string; ok?: string; error?: string }>;
}) {
  const session = await requireAdmin();
  const { q = "", tamu, ok, error: message } = await searchParams;
  const showGuests = tamu === "1";
  const supabase = await createClient();

  let query = supabase
    .from("profiles")
    .select("id, full_name, email, role, status")
    .order("created_at", { ascending: false })
    .limit(100);

  if (q.trim()) query = query.or(`full_name.ilike.%${q.trim()}%,email.ilike.%${q.trim()}%`);
  else if (!showGuests) query = query.not("email", "is", null);

  const [{ data, error }, { count: guestCount }] = await Promise.all([
    query,
    supabase.from("profiles").select("id", { count: "exact", head: true }).is("email", null),
  ]);

  const rows = (data ?? []) as Row[];
  const toggleHref = showGuests
    ? `/admin/pengguna${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`
    : `/admin/pengguna?tamu=1${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`;

  return (
    <>
      <div className="admin-page-head">
        <h1>Pengguna</h1>
        <p className="admin-sub">Ubah peran dan status akun. Perubahan berlaku langsung karena policy RLS memeriksa peran admin.</p>
      </div>

      {message && <p className="banner">{message}</p>}
      {ok && <p className="banner">{ok}</p>}
      {error && <p className="banner">Gagal memuat pengguna: {error.message}</p>}

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>{rows.length} akun</h2>
          <form className="u-search" action="/admin/pengguna">
            <span className="tiny">Cari</span>
            <input name="q" defaultValue={q} placeholder="nama atau email" aria-label="Cari pengguna" />
            {showGuests && <input type="hidden" name="tamu" value="1" />}
          </form>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Email</th>
                <th>Peran</th>
                <th>Status</th>
                <th></th>
              </tr>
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
                  <td><a className="link" href={`/admin/pengguna/${row.id}`}>Detail</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && <p className="admin-note">Tidak ada akun yang cocok.</p>}

        <p className="admin-note">
          {showGuests
            ? `Menampilkan ${guestCount ?? 0} akun tamu. `
            : `${guestCount ?? 0} akun tamu disembunyikan. `}
          <a className="link" href={toggleHref}>{showGuests ? "Sembunyikan tamu" : "Tampilkan tamu"}</a>
        </p>
      </section>
    </>
  );
}
