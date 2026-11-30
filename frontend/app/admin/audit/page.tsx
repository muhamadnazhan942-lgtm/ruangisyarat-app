import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Entry = {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  detail: Record<string, unknown> | null;
  created_at: string;
};

const actionLabel: Record<string, string> = {
  update_role: "Ubah peran",
  update_status: "Ubah status",
  update_material_status: "Ubah status materi",
  create_material: "Buat materi",
  update_material: "Ubah materi",
};

function formatDetail(detail: Record<string, unknown> | null) {
  if (!detail) return "—";
  return Object.entries(detail)
    .map(([key, value]) => `${key}: ${typeof value === "string" ? value : JSON.stringify(value)}`)
    .join(" · ");
}

export default async function AuditPage() {
  const session = await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("audit_log")
    .select("id, actor_id, action, entity, entity_id, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const rows = (data ?? []) as Entry[];
  const actorIds = [...new Set(rows.map((row) => row.actor_id).filter(Boolean))] as string[];

  const actorNames = new Map<string, string>();
  if (actorIds.length > 0) {
    const { data: actors } = await supabase.from("profiles").select("id, full_name, email").in("id", actorIds);
    for (const actor of actors ?? []) {
      actorNames.set(actor.id as string, (actor.full_name as string) ?? (actor.email as string) ?? actor.id);
    }
  }

  return (
    <>
      <div className="admin-page-head">
        <h1>Jejak audit</h1>
        <p className="admin-sub">Lima puluh aksi terakhir yang mengubah data, beserta pelakunya.</p>
      </div>

      {error && <p className="banner">Gagal memuat audit: {error.message}</p>}

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Aksi terbaru</h2>
          <span className="admin-chip">{rows.length} catatan</span>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Pelaku</th>
                <th>Aksi</th>
                <th>Entitas</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="muted">
                    {new Date(row.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                  <td>{row.actor_id ? actorNames.get(row.actor_id) ?? row.actor_id.slice(0, 8) : "sistem"}</td>
                  <td><b>{actionLabel[row.action] ?? row.action}</b></td>
                  <td className="muted">
                    {row.entity}
                    {row.entity_id ? ` · ${row.entity_id.slice(0, 8)}` : ""}
                  </td>
                  <td>{formatDetail(row.detail)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && <p className="admin-note">Belum ada aksi tercatat.</p>}
      </section>
    </>
  );
}
