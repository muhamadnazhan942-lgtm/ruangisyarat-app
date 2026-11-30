import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { MaterialGrid } from "@/components/material-grid";
import { requireUser } from "@/lib/auth";
import { getMaterialBySlug, getProgressForUser, type ProgressStatus } from "@/lib/data/materials";

export default async function MaterialPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await requireUser(`/abjad/${slug}`);
  const data = await getMaterialBySlug(slug);

  if (!data) notFound();

  const progress = await getProgressForUser(session.userId);
  const initial: Record<string, ProgressStatus> = {};
  for (const item of data.items) {
    const state = progress.get(item.id);
    if (state) initial[item.id] = state;
  }

  return (
    <div className="shell">
      <AppHeader email={session.email} name={session.profile?.full_name ?? null} isAdmin={session.profile?.role === "admin"} current="abjad" />

      <main className="app-main">
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">{data.material.category === "number" ? "Angka" : "Abjad"} · {data.material.level}</p>
            <h1>{data.material.title}</h1>
            <p>{data.material.description ?? "Deskripsi materi belum diisi."}</p>
          </div>
        </section>

        <div className="section-head">
          <div>
            <h2>Simbol</h2>
            <p>Pilih simbol untuk melihat petunjuk bentuknya.</p>
          </div>
        </div>

        <MaterialGrid items={data.items} initialProgress={initial} noun={data.material.category === "number" ? "Angka" : "Huruf"} />
      </main>

      <footer className="app-footer">
        <span>© 2026 RuangIsyarat</span>
        <span>Tanda dikuasai dapat dilepas kapan saja.</span>
      </footer>
    </div>
  );
}
