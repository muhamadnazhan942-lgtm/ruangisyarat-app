import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { setUserRole, setUserStatus } from "@/app/actions/admin";

export default async function AdminUserDetail({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, status, created_at")
    .eq("id", id)
    .maybeSingle();

  if (!profile) notFound();

  const { data: progress } = await supabase
    .from("progress")
    .select("status")
    .eq("user_id", id)
    .limit(500);

  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select("passed")
    .eq("user_id", id)
    .limit(500);

  const mastered = (progress ?? []).filter((row) => row.status === "mastered").length;
  const attemptTotal = attempts?.length ?? 0;
  const attemptPassed = (attempts ?? []).filter((row) => row.passed).length;
  const accuracy = attemptTotal ? Math.round((attemptPassed / attemptTotal) * 100) : 0;

  return (

      <>
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Panel admin · pengguna</p>
            <h1>{profile.full_name ?? "Tanpa nama"}</h1>
            <p>{profile.email ?? "Email tidak tersedia"}</p>
          </div>
        </section>

        <div className="admin-grid">
          <article className="tile">
            <h3>Aktivitas</h3>
            <div className="meta-list" style={{ marginTop: 8 }}>
              <div className="meta-row"><span>Simbol dikuasai</span><b>{mastered}</b></div>
              <div className="meta-row"><span>Percobaan kuis</span><b>{attemptTotal}</b></div>
              <div className="meta-row"><span>Kuis benar</span><b>{attemptPassed}</b></div>
              <div className="meta-row"><span>Akurasi kuis</span><b>{accuracy}%</b></div>
              <div className="meta-row"><span>Terdaftar</span><b>{new Date(profile.created_at as string).toLocaleDateString("id-ID")}</b></div>
            </div>
          </article>

          <article className="tile">
            <h3>Peran dan status</h3>
            <form action={setUserRole} className="row g12" style={{ marginTop: 12 }}>
              <input type="hidden" name="userId" value={profile.id} />
              <select name="role" defaultValue={profile.role} aria-label="Peran" className="inline-select">
                <option value="user">user</option>
                <option value="admin">admin</option>
              </select>
              <button className="btn" type="submit">Simpan peran</button>
            </form>

            <form action={setUserStatus} className="row g12" style={{ marginTop: 12 }}>
              <input type="hidden" name="userId" value={profile.id} />
              <select name="status" defaultValue={profile.status} aria-label="Status" className="inline-select">
                <option value="active">active</option>
                <option value="pending">pending</option>
                <option value="inactive">inactive</option>
              </select>
              <button className="btn ghost-dark" type="submit">Simpan status</button>
            </form>

            <p className="tile-note" style={{ marginTop: 16 }}>
              Menonaktifkan akun membuat halaman admin menolak akses mereka, tetapi riwayat belajar tetap tersimpan.
            </p>
          </article>
        </div>
      </>
  );
}
