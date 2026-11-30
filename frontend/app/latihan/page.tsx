import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { PracticeTrainer } from "@/components/practice-trainer";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Latihan — RuangIsyarat",
  description: "Latihan kamera per huruf SIBI.",
};

export default async function LatihanPage() {
  const session = await requireUser("/latihan");

  return (
    <div className="shell">
      <AppHeader
        email={session.email}
        name={session.profile?.full_name ?? null}
        isAdmin={session.profile?.role === "admin"}
        current="latihan"
      />

      <main className="app-main">
        <section className="hero hero-compact">
          <div>
            <p className="eyebrow">Latihan kamera</p>
            <h1>Peragakan, lalu cocokkan</h1>
            <p>
              Pilih huruf yang ingin dilatih, peragakan, dan progres hanya tercatat untuk huruf itu. Model berjalan di
              perangkat; frame kamera tidak dikirim ke server.
            </p>
          </div>
        </section>

        <div className="section-head">
          <div>
            <h2>Ruang latihan</h2>
            <p>Izin kamera diminta hanya setelah kamu menekan tombol.</p>
          </div>
          <a className="btn" href="/kuis">Coba kuis 10 soal</a>
          <span className="aside-note">Tahap M3 · latihan per huruf</span>
        </div>

        <PracticeTrainer />
      </main>

      <footer className="app-footer">
        <span>© 2026 RuangIsyarat</span>
        <span>Model tidak dikirim, gambar tidak diunggah.</span>
      </footer>
    </div>
  );
}
