import { createClient } from "@/lib/supabase/server";

export type CategoryKey = "alphabet" | "number";

export type Summary = {
  totals: Record<CategoryKey, { mastered: number; total: number }>;
  week: { date: string; label: string; count: number }[];
  streak: number;
  mastered: number;
};

const dayLabel = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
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
  const short = jakartaWeekdayFormatter.format(date);
  return weekdayMap[short] ?? dayLabel[date.getDay()];
}

export async function getUserSummary(userId: string): Promise<Summary> {
  const supabase = await createClient();

  const { data: items, error: itemsError } = await supabase
    .from("material_items")
    .select("id, material_id, materials!inner(category, status)")
    .eq("materials.status", "published");

  if (itemsError) throw new Error(itemsError.message);

  const categoryByItem = new Map<string, CategoryKey>();
  const totals: Record<CategoryKey, { mastered: number; total: number }> = {
    alphabet: { mastered: 0, total: 0 },
    number: { mastered: 0, total: 0 },
  };

  for (const row of items ?? []) {
    const record = row as unknown as { id: string; materials: { category: CategoryKey } };
    const category = record.materials?.category;
    if (category !== "alphabet" && category !== "number") continue;
    categoryByItem.set(record.id, category);
    totals[category].total += 1;
  }

  const { data: progress, error: progressError } = await supabase
    .from("progress")
    .select("item_id, status, updated_at")
    .eq("user_id", userId);

  if (progressError) throw new Error(progressError.message);

  const days = new Map<string, number>();
  const activeDates = new Set<string>();
  let mastered = 0;

  for (const row of progress ?? []) {
    const category = categoryByItem.get(row.item_id as string);
    const stamp = new Date(row.updated_at as string);
    const key = toJakartaDateKey(stamp);
    activeDates.add(key);
    days.set(key, (days.get(key) ?? 0) + 1);

    if (row.status === "mastered") {
      mastered += 1;
      if (category) totals[category].mastered += 1;
    }
  }

  const week: Summary["week"] = [];
  const now = Date.now();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const stamp = new Date(now - offset * 86_400_000);
    const key = toJakartaDateKey(stamp);
    week.push({ date: key, label: toJakartaDayLabel(stamp), count: days.get(key) ?? 0 });
  }

  let streak = 0;
  let cursorMs = now;
  while (activeDates.has(toJakartaDateKey(new Date(cursorMs)))) {
    streak += 1;
    cursorMs -= 86_400_000;
  }

  return { totals, week, streak, mastered };
}
