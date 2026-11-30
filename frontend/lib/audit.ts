import { createClient } from "@/lib/supabase/server";

export type AuditEntry = {
  action: string;
  entity: string;
  entityId?: string | null;
  detail?: Record<string, unknown>;
};

export async function logAudit(entry: AuditEntry) {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    const { error } = await supabase.from("audit_log").insert({
      actor_id: data.user?.id ?? null,
      action: entry.action,
      entity: entry.entity,
      entity_id: entry.entityId ?? null,
      detail: entry.detail ?? null,
    });
    if (error) console.error("audit_log gagal:", error.message);
  } catch (error) {
    console.error("audit_log gagal:", error);
  }
}
