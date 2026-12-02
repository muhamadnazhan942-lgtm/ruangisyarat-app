"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HandLandmarker } from "@mediapipe/tasks-vision";
import { loadMlp, predict, type MlpModel } from "@/lib/recognition/mlp";
import { getLandmarker } from "@/lib/recognition/landmarker";
import { getSymbolAsset } from "@/lib/data/symbol-assets";

type Status = "not_started" | "practicing" | "mastered";
type Item = { id: string; symbol: string; hint: string | null; status: Status };
type CameraState = "idle" | "requesting" | "live" | "denied" | "unsupported" | "insecure";
type Mode = "kamera" | "tanpa";

const HOLD_MS = 800;
const CONFIDENCE_FLOOR = 0.75;

export function PracticeTrainer() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const holdRef = useRef<{ label: string; since: number } | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const modelRef = useRef<MlpModel | null>(null);
  const lastTimeRef = useRef(-1);
  const targetRef = useRef<Item | null>(null);
  const savedRef = useRef(false);

  const [items, setItems] = useState<Item[]>([]);
  const [target, setTarget] = useState<Item | null>(null);
  const [mode, setMode] = useState<Mode>("kamera");
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [readout, setReadout] = useState<{ label: string; score: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [wrongPick, setWrongPick] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState<Item | null>(null);

  targetRef.current = target;

  const asset = target ? getSymbolAsset(target.symbol) : null;
  const mastered = items.filter((item) => item.status === "mastered").length;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/materials/alfabet-sibi")
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(payload?.error?.message ?? "Gagal memuat daftar huruf latihan.");
        }
        return payload;
      })
      .then((payload) => {
        if (cancelled) return;
        const list = (payload?.items ?? []) as Item[];
        setItems(list);
        if (list.length === 0) {
          setNote("Belum ada simbol huruf yang tersedia untuk dilatih.");
          setTarget(null);
        } else {
          setTarget(list.find((item) => item.status !== "mastered") ?? list[0] ?? null);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setNote(error instanceof Error ? error.message : "Gagal memuat daftar huruf latihan.");
        }
      });
    return () => { cancelled = true; };
  }, []);

  const stopCamera = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    holdRef.current = null;
    lastTimeRef.current = -1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setReadout(null);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  useEffect(() => {
    const onVisibilityChange = () => { if (document.hidden) stopCamera(); };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [stopCamera]);

  function chooseTarget(item: Item) {
    stopCamera();
    setCameraState("idle");
    setMode("kamera");
    setTarget(item);
    savedRef.current = false;
    setReadout(null);
    setWrongPick(null);
    setNote(null);
  }

  function startLoop() {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    const model = modelRef.current;
    if (!video || !landmarker || !model) return;

    const tick = () => {
      if (!streamRef.current) return;
      const current = targetRef.current;
      if (!current) return;

      if (video.readyState >= 2 && video.currentTime !== lastTimeRef.current) {
        lastTimeRef.current = video.currentTime;
        try {
          const result = landmarker.detectForVideo(video, performance.now());
          const hand = result.landmarks?.[0];
          if (!hand) {
            holdRef.current = null;
            setReadout(null);
          } else {
            const features: number[] = [];
            for (const point of hand) features.push(point.x, point.y, point.z);
            const prediction = predict(model, features);
            setReadout({ label: prediction.label, score: prediction.score });

            if (prediction.score >= CONFIDENCE_FLOOR && prediction.label === current.symbol) {
              const now = performance.now();
              const hold = holdRef.current;
              if (hold?.label !== prediction.label) holdRef.current = { label: prediction.label, since: now };
              else if (now - hold.since >= HOLD_MS && !savedRef.current) {
                savedRef.current = true;
                void save(current);
              }
            } else {
              holdRef.current = null;
            }
          }
        } catch {
          // frame transisi
        }
      }
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  }

  async function startCamera() {
    if (!window.isSecureContext) { setCameraState("insecure"); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setCameraState("unsupported"); return; }

    setCameraState("requesting");
    setNote(null);
    savedRef.current = false;
    try {
      const [loader, model] = await Promise.all([getLandmarker(), loadMlp()]);
      landmarkerRef.current = loader;
      modelRef.current = model;

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraState("live");
      startLoop();
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") setCameraState("denied");
      else if (name === "NotFoundError") setCameraState("unsupported");
      else {
        setCameraState("idle");
        setNote(error instanceof Error ? error.message : "Kamera atau model gagal dimuat.");
      }
    }
  }

  async function save(item: Item) {
    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, status: "mastered" }),
      });
      if (!response.ok) throw new Error("Gagal menyimpan progres.");
      setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, status: "mastered" } : row)));
      setNote(null);
      setWrongPick(null);
      stopCamera();
      setCameraState("idle");
      setCelebrate(item);
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Gagal menyimpan progres.");
      savedRef.current = false;
      holdRef.current = null;
    }
  }

  function pickLetter(symbol: string) {
    if (!target) return;
    if (symbol === target.symbol) void save(target);
    else {
      setWrongPick(symbol);
      setNote(`Belum tepat. Itu ${symbol}, targetmu ${target.symbol}.`);
    }
  }

  const remaining = items.filter((row) => row.status !== "mastered").length;

  function goToNext() {
    if (!celebrate) return;
    const next = items.find((row) => row.id !== celebrate.id && row.status !== "mastered");
    setCelebrate(null);
    if (next) chooseTarget(next);
  }

  useEffect(() => {
    if (!celebrate) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCelebrate(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [celebrate]);

  const letterChoices = useMemo(() => {
    if (!target) return [];
    const distractors = [...items.filter((item) => item.id !== target.id)];
    for (let i = distractors.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [distractors[i], distractors[j]] = [distractors[j], distractors[i]];
    }
    const choices = [target, ...distractors.slice(0, 3)];
    for (let i = choices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    return choices;
  }, [target, items]);

  return (
    <div className="practice">
      <div className="picker-group">
        <p className="picker-label">Huruf · {mastered}/{items.length} dikuasai</p>
        <div className="letter-picker" role="listbox" aria-label="Pilih huruf latihan">
          {items.map((item) => (
            <button
              key={item.id}
              role="option"
              aria-selected={item.id === target?.id}
              className="picker-letter"
              data-state={item.status}
              onClick={() => chooseTarget(item)}
            >
              {item.symbol}
              <span className="picker-dot" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <p className="picker-legend">
        Pilih huruf, peragakan, lalu tandai bila sudah cocok. Progres hanya tercatat untuk huruf yang dipilih.
      </p>

      <div className="practice-grid">
        <div className="camera-stage">
          <video ref={videoRef} className="camera-video" playsInline muted aria-label="Pratinjau kamera" />

          {mode === "kamera" && cameraState !== "live" && (
            <div className="camera-empty">
              <p className="camera-empty-title">{target ? `Latih huruf ${target.symbol}` : "Pilih huruf dulu"}</p>
              <p>
                {cameraState === "denied"
                  ? "Izin kamera ditolak. Izinkan kamera di pengaturan situs, atau pakai mode tanpa kamera."
                  : cameraState === "insecure"
                    ? "Kamera hanya bisa dibuka lewat HTTPS atau localhost."
                    : cameraState === "unsupported"
                      ? "Kamera tidak tersedia di perangkat ini. Pakai mode tanpa kamera."
                      : "Kamera hanya menyala setelah kamu menekan tombol."}
              </p>
              <div className="row g12">
                <button className="btn" type="button" onClick={startCamera} disabled={cameraState === "requesting" || !target}>
                  {cameraState === "requesting" ? "Menyiapkan…" : "Aktifkan kamera"}
                </button>
                <button className="btn ghost" type="button" onClick={() => { setMode("tanpa"); stopCamera(); setCameraState("idle"); }}>
                  Tanpa kamera
                </button>
              </div>
            </div>
          )}

          {mode === "kamera" && cameraState === "live" && (
            <div className="camera-topline">
              <div className="camera-target">
                <span className="camera-target-letter">{target?.symbol ?? "–"}</span>
                <span className="camera-target-meta">
                  <span className="camera-target-caption">terbaca</span>
                  <span className="camera-target-value">
                    <b>{readout?.label ?? "–"}</b>
                    <span className="camera-target-score">{readout ? `${Math.round(readout.score * 100)}%` : "menunggu"}</span>
                  </span>
                </span>
              </div>
              <button className="camera-stop" type="button" onClick={() => { stopCamera(); setCameraState("idle"); }}>
                <span className="camera-stop-icon" aria-hidden="true" />
                Hentikan
              </button>
            </div>
          )}

          {mode === "tanpa" && (
            <div className="camera-empty" style={{ position: "relative", background: "transparent" }}>
              <p className="camera-empty-title">Tanpa kamera · tebak dari petunjuk</p>
              <p>{target?.hint ?? "Pilih huruf dulu."}</p>
              <div className="choice-grid">
                {letterChoices.map((choice) => (
                  <button
                    key={choice.id}
                    className="choice"
                    type="button"
                    data-wrong={wrongPick === choice.symbol}
                    onClick={() => pickLetter(choice.symbol)}
                  >
                    {choice.symbol}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="camera-panel">
          <p className="eyebrow" style={{ color: "#5e6f5c" }}>
            {target ? `Huruf · ${target.status === "mastered" ? "dikuasai" : "belajar"}` : "Tahap"}
          </p>
          <h3>{target ? `Huruf ${target.symbol}` : "Pilih huruf"}</h3>

          {asset && (
            <img className="symbol-figure" src={asset.image} alt={`Ilustrasi tangan huruf ${target?.symbol}`} width={240} height={240} />
          )}

          {asset && (
            <ol className="steps">
              {asset.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          )}

          {note && <p className="detail-status">{note}</p>}

          <div className="detail-actions">
            <button className="btn ghost-dark" type="button" onClick={() => setMode(mode === "kamera" ? "tanpa" : "kamera")}>
              {mode === "kamera" ? "Mode tanpa kamera" : "Kembali ke kamera"}
            </button>
            <p className="detail-progress">
              {mode === "kamera"
                ? "Huruf tersimpan otomatis setelah target terbaca stabil 0,8 detik."
                : "Mode tanpa kamera menilai jawaban pilihan, bukan gerakan tangan."}
            </p>
          </div>
        </aside>
      </div>

      {celebrate && (
        <div
          className="practice-modal"
          onClick={(event) => {
            if (event.target === event.currentTarget) setCelebrate(null);
          }}
        >
          <div className="practice-modal-card" role="dialog" aria-modal="true" aria-labelledby="practice-done-title">
            <span className="practice-modal-badge" aria-hidden="true">✓</span>
            <h2 id="practice-done-title">
              Hebat, kamu berhasil menerapkan huruf <b>{celebrate.symbol}</b>!
            </h2>
            <p>
              {remaining > 0
                ? `${mastered} dari ${items.length} huruf dikuasai. Lanjut ke huruf berikutnya?`
                : "Semua huruf sudah dikuasai."}
            </p>
            <div className="practice-modal-actions">
              {remaining > 0 ? (
                <button className="btn" type="button" autoFocus onClick={goToNext}>
                  Huruf berikutnya
                </button>
              ) : (
                <button className="btn" type="button" autoFocus onClick={() => setCelebrate(null)}>
                  Tutup
                </button>
              )}
              {remaining > 0 && (
                <button className="btn ghost-dark" type="button" onClick={() => setCelebrate(null)}>
                  Tetap di huruf ini
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
