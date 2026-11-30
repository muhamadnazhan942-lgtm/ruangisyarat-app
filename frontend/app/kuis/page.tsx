import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { QuizTrainer } from "@/components/quiz-trainer";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Kuis — RuangIsyarat",
  description: "Sepuluh soal huruf, dinilai kamera.",
};

export default async function KuisPage() {
  const session = await requireUser("/kuis");

  return (
    <div className="shell">
      <AppHeader
        email={session.email}
        name={session.profile?.full_name ?? null}
        isAdmin={session.profile?.role === "admin"}
        current="kuis"
      />

      <main className="app-main">
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Kuis</p>
            <h1>Sepuluh huruf, dinilai kamera</h1>
            <p>
              Setiap soal menampilkan satu huruf; bentuk tanganmu yang menentukan benar atau salah. Hasil tiap percobaan
              dicatat, termasuk huruf yang terbaca dan tingkat keyakinannya.
            </p>
          </div>
        </section>

        <div className="section-head">
          <div>
            <h2>Sesi kuis</h2>
            <p>Huruf dipilih acak dari materi terbit.</p>
          </div>
          <div className="row g12">
            <a className="btn ghost" href="/latihan">Kembali ke latihan</a>
            <span className="aside-note">Tahap M4 · penilaian otomatis</span>
          </div>
        </div>

        <QuizTrainer />
      </main>

      <footer className="app-footer">
        <span>© 2026 RuangIsyarat</span>
        <span>Percobaan disimpan untuk rekap di halaman progres.</span>
      </footer>
    </div>
  );
}
