import { createClient } from "@/lib/supabase/server";

export type AdminUser = {
  id: string;
  name: string;
  kind: "email" | "tamu";
  role: string;
  status: string;
  attempts: number;
  mastered: number;
  lastActive: string | null;
};

export type AdminOverview = {
  users: number;
  guests: number;
  publishedMaterials: number;
  attempts: number;
  accuracy: number;
  week: { label: string; count: number }[];
  topMaterials: { title: string; count: number }[];
  activity: { name: string; detail: string; at: string }[];
  activeUsers: AdminUser[];
  activeLast7: number;
  inactiveCount: number;
};

const jakartaDayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const jakartaWeekdayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Jakarta",
  weekday: "short",
});
const weekdayMap: Record<string, string> = {
  Sun: "Min",
  Mon: "Sen",
  Tue: "Sel",
  Wed: "Rab",
  Thu: "Kam",
  Fri: "Jum",
  Sat: "Sab",
};

function toJakartaDateKey(date: Date): string {
  return jakartaDayFormatter.format(date);
}

function toJakartaDayLabel(date: Date): string {
  return weekdayMap[jakartaWeekdayFormatter.format(date)] ?? "Sen";
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const supabase = await createClient();

  const [{ count: users }, { count: guests }, { count: publishedMaterials }, { count: exactAttemptCount, data: attempts }] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).not("email", "is", null),
    supabase.from("profiles").select("id", { count: "exact", head: true }).is("email", null),
    supabase.from("materials").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("quiz_attempts").select("expected_symbol, passed, created_at", { count: "exact" }).limit(2000),
  ]);

  const sampleCount = attempts?.length ?? 0;
  const totalAttempts = exactAttemptCount ?? sampleCount;
  const passed = (attempts ?? []).filter((row) => row.passed).length;

  const perDay = new Map<string, number>();
  for (const row of attempts ?? []) {
    const key = toJakartaDateKey(new Date(row.created_at as string));
    perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }
  const now = Date.now();
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now - (6 - index) * 86_400_000);
    const key = toJakartaDateKey(date);
    return { label: toJakartaDayLabel(date), count: perDay.get(key) ?? 0 };
  });

  const { data: items } = await supabase
    .from("material_items")
    .select("id, material_id, materials(title, status), progress(count)");

  const byMaterial = new Map<string, { title: string; count: number }>();
  for (const row of (items ?? []) as unknown as {
    materials: { title: string; status: string };
    progress: { count: number }[];
  }[]) {
    if (row.materials?.status !== "published") continue;
    const title = row.materials.title;
    const count = row.progress?.[0]?.count ?? 0;
    const entry = byMaterial.get(title) ?? { title, count: 0 };
    entry.count += count;
    byMaterial.set(title, entry);
  }
  const topMaterials = [...byMaterial.values()]
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const [{ data: profiles }, { data: allAttempts }, { data: allProgress }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role, status").limit(500),
    supabase.from("quiz_attempts").select("user_id, created_at").limit(3000),
    supabase.from("progress").select("user_id, status, updated_at").limit(3000),
  ]);

  type Agg = { attempts: number; mastered: number; last: number };
  const perUser = new Map<string, Agg>();
  const bump = (userId: string, patch: Partial<Agg>) => {
    const current = perUser.get(userId) ?? { attempts: 0, mastered: 0, last: 0 };
    perUser.set(userId, {
      attempts: current.attempts + (patch.attempts ?? 0),
      mastered: current.mastered + (patch.mastered ?? 0),
      last: Math.max(current.last, patch.last ?? 0),
    });
  };

  for (const row of allAttempts ?? []) {
    bump(row.user_id as string, { attempts: 1, last: new Date(row.created_at as string).getTime() });
  }
  for (const row of allProgress ?? []) {
    bump(row.user_id as string, {
      mastered: row.status === "mastered" ? 1 : 0,
      last: new Date(row.updated_at as string).getTime(),
    });
  }

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let activeLast7 = 0;
  for (const agg of perUser.values()) if (agg.last >= sevenDaysAgo) activeLast7 += 1;

  const activeUsersAll: AdminUser[] = (profiles ?? [])
    .map((profile) => {
      const agg = perUser.get(profile.id as string);
      return {
        id: profile.id as string,
        name: (profile.full_name as string) || (profile.email as string) || "Tamu",
        kind: profile.email ? "email" : "tamu",
        role: profile.role as string,
        status: profile.status as string,
        attempts: agg?.attempts ?? 0,
        mastered: agg?.mastered ?? 0,
        lastActive: agg?.last ? new Date(agg.last).toISOString() : null,
      } satisfies AdminUser;
    })
    .filter((user) => user.lastActive !== null)
    .sort((a, b) => (b.lastActive ?? "").localeCompare(a.lastActive ?? ""));

  const activeUsers = activeUsersAll.slice(0, 10);
  const inactiveCount = Math.max(0, (profiles ?? []).length - activeUsersAll.length);

  const { data: recent } = await supabase
    .from("quiz_attempts")
    .select("expected_symbol, predicted_symbol, passed, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  const activity = (recent ?? []).map((row) => ({
    name: `Huruf ${row.expected_symbol}`,
    detail: row.passed
      ? "dijawab benar lewat kamera"
      : `terbaca ${row.predicted_symbol ?? "?"}`,
    at: new Date(row.created_at as string).toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "short",
      timeStyle: "short",
    }),
  }));

  return {
    users: users ?? 0,
    guests: guests ?? 0,
    publishedMaterials: publishedMaterials ?? 0,
    attempts: totalAttempts,
    accuracy: sampleCount ? Math.round((passed / sampleCount) * 100) : 0,
    week,
    topMaterials,
    activity,
    activeUsers,
    activeLast7,
    inactiveCount,
  };
}
