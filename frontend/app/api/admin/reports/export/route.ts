import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const text = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET() {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, email, role, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return new Response(`Gagal membuat laporan: ${error.message}`, { status: 400 });
  }

  const header = ["nama", "email", "peran", "status", "terdaftar"];
  const lines = [header.join(",")];
  for (const row of data ?? []) {
    lines.push([
      csvCell(row.full_name),
      csvCell(row.email),
      csvCell(row.role),
      csvCell(row.status),
      csvCell(row.created_at),
    ].join(","));
  }

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ruangisyarat-pengguna-${stamp}.csv"`,
    },
  });
}
