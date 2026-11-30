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
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Panel admin</p>
            <h1>Jejak audit</h1>
            <p>Lima puluh aksi terakhir yang mengubah data, beserta pelakunya.</p>
          </div>
        </section>

        {error && <p className="banner">Gagal memuat audit: {error.message}</p>}

        <article className="tile" style={{ padding: 0, overflow: "auto" }}>
          <table className="table">
            <thead>
              <tr><th>Waktu</th><th>Pelaku</th><th>Aksi</th><th>Entitas</th><th>Detail</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="muted tiny">{new Date(row.created_at).toLocaleString("id-ID")}</td>
                  <td>{row.actor_id ? actorNames.get(row.actor_id) ?? row.actor_id.slice(0, 8) : "sistem"}</td>
                  <td><b>{row.action}</b></td>
                  <td className="muted tiny">{row.entity}{row.entity_id ? ` · ${row.entity_id.slice(0, 8)}` : ""}</td>
                  <td className="tiny">{row.detail ? JSON.stringify(row.detail) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>

        {rows.length === 0 && <p className="tile-note" style={{ marginTop: 12 }}>Belum ada aksi tercatat.</p>}
      </>
  );
}
