import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { requireUser } from "@/lib/auth";
import { getProgressForUser, listPublishedMaterials } from "@/lib/data/materials";

export const metadata: Metadata = {
  title: "Materi — RuangIsyarat",
  description: "Katalog materi huruf SIBI.",
};

export default async function AbjadPage() {
  const session = await requireUser("/abjad");
  const [materials, progress] = await Promise.all([
    listPublishedMaterials(),
    getProgressForUser(session.userId),
  ]);

  return (
    <div className="shell">
      <AppHeader email={session.email} name={session.profile?.full_name ?? null} isAdmin={session.profile?.role === "admin"} current="abjad" />

      <main className="app-main">
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Materi</p>
            <h1>Abjad SIBI</h1>
            <p>
              Pilih satu materi, buka simbolnya, lalu tandai huruf yang sudah kamu kuasai. Tanda tersimpan di akunmu.
            </p>
          </div>
        </section>

        <div className="section-head">
          <div>
            <h2>Materi tersedia</h2>
            <p>{materials.length} materi terbit.</p>
          </div>
          <span className="aside-note">{progress.size} simbol sudah disentuh</span>
        </div>

        <div className="card-grid">
          {materials.map((material) => {
            return (
              <article className="tile" key={material.id}>
                <div className="tile-top">
                  <span className="tile-icon" aria-hidden="true">{material.category === "number" ? "0–9" : "A"}</span>
                  <span className="tag">{material.level}</span>
                </div>
                <h3>{material.title}</h3>
                <p>{material.description ?? "Deskripsi belum diisi."}</p>
                <div className="spacer" />
                <div className="meta-row"><span>Jumlah simbol</span><b>{material.itemCount}</b></div>
                <a className="btn block" href={`/abjad/${material.slug}`}>Buka materi</a>
              </article>
            );
          })}
        </div>

        {materials.length === 0 && (
          <p className="tile-note">
            Belum ada materi berstatus terbit. Pengelola dapat menerbitkannya dari panel admin.
          </p>
        )}
      </main>

      <footer className="app-footer">
        <span>© 2026 RuangIsyarat</span>
        <span>Petunjuk bentuk pada prototype ini ringkas.</span>
      </footer>
    </div>
  );
}
