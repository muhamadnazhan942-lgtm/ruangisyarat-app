"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { MaterialItem, ProgressStatus } from "@/lib/data/materials";
import { getSymbolAsset } from "@/lib/data/symbol-assets";

type Props = {
  items: MaterialItem[];
  initialProgress: Record<string, ProgressStatus>;
  noun: "Huruf" | "Angka";
};

const labels: Record<ProgressStatus, string> = {
  not_started: "Belum dimulai",
  practicing: "Sedang dilatih",
  mastered: "Dikuasai",
};

export function MaterialGrid({ items, initialProgress, noun }: Props) {
  const [progress, setProgress] = useState<Record<string, ProgressStatus>>(initialProgress);
  const [activeId, setActiveId] = useState(items[0]?.id ?? null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const active = useMemo(() => items.find((item) => item.id === activeId) ?? items[0], [items, activeId]);
  const asset = active ? getSymbolAsset(active.symbol) : null;
  const masteredCount = items.filter((item) => progress[item.id] === "mastered").length;

  async function mark(status: ProgressStatus) {
    if (!active) return;
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: active.id, status }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menyimpan progres.");
      setProgress((prev) => ({ ...prev, [active.id]: status }));
      setMessage(status === "mastered" ? `${noun} ${active.symbol} ditandai dikuasai.` : `${noun} ${active.symbol} dilepas dari daftar dikuasai.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal menyimpan progres.");
    } finally {
      setPending(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="tile-note">
        Materi ini belum memiliki simbol. Hubungi pengelola lewat panel admin.
      </div>
    );
  }

  return (
    <div className="material-layout">
      <div>
        <div className="material-toolbar">
          <span className="chip chip-inline">{items.length} simbol</span>
          <span className="chip chip-inline" data-kind="xp">{masteredCount} dikuasai</span>
          <Link className="link-inline" href="/abjad">Kembali ke daftar materi</Link>
        </div>

        <div className="symbol-grid" role="listbox" aria-label="Pilih simbol" aria-activedescendant={`symbol-${active?.id}`}>
          {items.map((item) => {
            const state = progress[item.id] ?? "not_started";
            return (
              <button
                key={item.id}
                id={`symbol-${item.id}`}
                role="option"
                className="symbol"
                aria-selected={item.id === active?.id}
                data-state={state}
                onClick={() => { setActiveId(item.id); setMessage(null); }}
              >
                {getSymbolAsset(item.symbol) ? (
                  <img className="symbol-thumb" src={getSymbolAsset(item.symbol)!.image} alt="" width={48} height={48} />
                ) : (
                  <span className="symbol-letter">{item.symbol}</span>
                )}
                <span className="symbol-state">{item.symbol} · {labels[state]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <aside className="symbol-detail" aria-live="polite">
        <p className="eyebrow" style={{ color: "#5e6f5c" }}>Panduan simbol</p>
        {asset ? (
          <img className="symbol-figure" src={asset.image} alt={`Diagram landmark tangan untuk ${noun} ${active?.symbol}`} width={240} height={240} />
        ) : (
          <p className="symbol-big" aria-hidden="true">{active?.symbol}</p>
        )}
        <h3>{noun} {active?.symbol}</h3>
        <p className="detail-hint">{active?.hint ?? "Petunjuk bentuk belum diisi pengelola."}</p>
        {asset && (
          <ol className="steps">
            {asset.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        )}

        {noun === "Angka" ? (
          <p className="detail-note">
            Angka belum punya contoh gambar maupun kelas model sendiri. Data latih publik yang tersedia hanya alfabet,
            jadi pengenalan angka lewat kamera belum aktif.
          </p>
        ) : (
          <p className="detail-note">
            Ilustrasi bentuk tangan, bukan foto pengguna. Langkah peragaan diturunkan dari data landmark latih.
          </p>
        )}

        {message && <p className="detail-status" role="status">{message}</p>}

        <div className="detail-actions">
          {progress[active?.id ?? ""] === "mastered" ? (
            <button className="btn ghost-dark" type="button" disabled={pending} onClick={() => mark("practicing")}>
              {pending ? "Menyimpan…" : "Lepas tanda dikuasai"}
            </button>
          ) : (
            <button className="btn" type="button" disabled={pending} onClick={() => mark("mastered")}>
              {pending ? "Menyimpan…" : "Tandai dikuasai"}
            </button>
          )}
          <p className="detail-progress">
            Progres materi ini: {masteredCount} dari {items.length} simbol dikuasai.
          </p>
        </div>
      </aside>
    </div>
  );
}
