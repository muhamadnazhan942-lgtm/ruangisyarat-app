"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HandLandmarker } from "@mediapipe/tasks-vision";
import { loadMlp, predict, type MlpModel } from "@/lib/recognition/mlp";
import { getLandmarker } from "@/lib/recognition/landmarker";
import { scoreAttempts, type Score } from "@/lib/quiz/scoring";

type Question = { id: string; symbol: string; hint: string | null };
type CameraState = "idle" | "requesting" | "live" | "denied" | "unsupported" | "insecure";
type Result = { passed: boolean; expected: string; predicted: string | null };

const HOLD_MS = 800;
const WRONG_HOLD_MS = 1200;
const CONFIDENCE_FLOOR = 0.75;
const TOTAL = 10;

export function QuizTrainer() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const modelRef = useRef<MlpModel | null>(null);
  const lastTimeRef = useRef(-1);
  const holdRef = useRef<{ label: string; since: number } | null>(null);
  const answeredRef = useRef(false);
  const questionRef = useRef<Question | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [score, setScore] = useState<Score | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [readout, setReadout] = useState<{ label: string; score: number } | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "wrong"; text: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingQuestions, setLoadingQuestions] = useState(true);

  const totalQuestions = questions.length;
  const current = questions[index] ?? null;
  questionRef.current = current;
  const finished = score !== null;

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const loadSession = useCallback(async () => {
    clearPendingTimer();
    setLoadingQuestions(true);
    setLoadError(null);
    try {
      const response = await fetch(`/api/quiz?count=${TOTAL}`);
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Gagal memuat soal kuis.");
      }
      const loaded = (payload?.questions ?? []) as Question[];
      if (loaded.length === 0) {
        throw new Error("Belum ada soal huruf yang tersedia.");
      }
      setQuestions(loaded);
      setIndex(0);
      setResults([]);
      setScore(null);
      setFeedback(null);
      answeredRef.current = false;
      holdRef.current = null;
    } catch (error) {
      setQuestions([]);
      setLoadError(error instanceof Error ? error.message : "Gagal memuat soal kuis.");
    } finally {
      setLoadingQuestions(false);
    }
  }, [clearPendingTimer]);

  useEffect(() => { void loadSession(); }, [loadSession]);

  const stopCamera = useCallback(() => {
    clearPendingTimer();
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    holdRef.current = null;
    lastTimeRef.current = -1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setReadout(null);
  }, [clearPendingTimer]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  useEffect(() => {
    const onVisibilityChange = () => { if (document.hidden) stopCamera(); };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [stopCamera]);

  const record = useCallback(async (question: Question, predicted: string | null, passed: boolean, confidence: number | null) => {
    setResults((prev) => {
      const next = [...prev, { passed, expected: question.symbol, predicted }];
      if (totalQuestions > 0 && next.length >= totalQuestions) setScore(scoreAttempts(next));
      return next;
    });
    await fetch("/api/quiz-attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: question.id,
        expectedSymbol: question.symbol,
        predictedSymbol: predicted,
        confidence,
        passed,
      }),
    }).catch(() => {});
  }, [totalQuestions]);

  const advance = useCallback(() => {
    setIndex((prev) => Math.min(prev + 1, totalQuestions));
    answeredRef.current = false;
    holdRef.current = null;
    setFeedback(null);
  }, [totalQuestions]);

  function startLoop() {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    const model = modelRef.current;
    if (!video || !landmarker || !model) return;

    const tick = () => {
      if (!streamRef.current) return;
      const question = questionRef.current;
      if (!answeredRef.current && question && video.readyState >= 2 && video.currentTime !== lastTimeRef.current) {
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

            if (prediction.score >= CONFIDENCE_FLOOR) {
              const now = performance.now();
              const hold = holdRef.current;
              const threshold = prediction.label === question.symbol ? HOLD_MS : WRONG_HOLD_MS;

              if (hold?.label !== prediction.label) {
                holdRef.current = { label: prediction.label, since: now };
              } else if (now - hold.since >= threshold) {
                answeredRef.current = true;
                holdRef.current = null;
                const passed = prediction.label === question.symbol;

                if (passed) {
                  setFeedback({ kind: "ok", text: `${question.symbol} benar.` });
                  void record(question, prediction.label, true, prediction.score);
                  timerRef.current = setTimeout(advance, 900);
                } else {
                  setFeedback({
                    kind: "wrong",
                    text: `Terbaca ${prediction.label}, seharusnya ${question.symbol}. ${question.hint ?? ""}`.trim(),
                  });
                  void record(question, prediction.label, false, prediction.score);
                  timerRef.current = setTimeout(advance, 1800);
                }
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
    setFeedback(null);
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
        setFeedback({ kind: "wrong", text: error instanceof Error ? error.message : "Kamera atau model gagal dimuat." });
      }
    }
  }

  useEffect(() => {
    if (finished) stopCamera();
  }, [finished, stopCamera]);

  if (loadError) {
    return (
      <article className="tile quiz-result">
        <p className="eyebrow" style={{ color: "#5e6f5c" }}>Kuis belum siap</p>
        <h3>Soal gagal dimuat</h3>
        <p>{loadError}</p>
        <div className="spacer" />
        <button className="btn" type="button" onClick={() => void loadSession()}>
          Coba muat ulang
        </button>
      </article>
    );
  }

  if (finished) {
    return (
      <article className="tile quiz-result">
        <p className="eyebrow" style={{ color: "#5e6f5c" }}>Selesai</p>
        <h3>Skor sesi</h3>
        <p className="quiz-score">{score.correct} / {score.answered}</p>
        <p>Akurasi {score.accuracy}%. Setiap percobaan tersimpan di riwayat akunmu.</p>
        <div className="spacer" />
        <button className="btn" type="button" onClick={() => { stopCamera(); void loadSession(); }}>
          Ulangi kuis
        </button>
      </article>
    );
  }

  return (
    <div className="quiz-layout">
      <div className="camera-stage">
        <video ref={videoRef} className="camera-video" playsInline muted aria-label="Pratinjau kamera" />
        {cameraState !== "live" && (
          <div className="camera-empty">
            <p className="camera-empty-title">Kuis {totalQuestions || TOTAL} huruf</p>
            <p>
              {cameraState === "denied"
                ? "Izin kamera ditolak. Izinkan kamera di pengaturan situs lalu muat ulang."
                : cameraState === "insecure"
                  ? "Kamera hanya bisa dibuka lewat HTTPS atau localhost."
                  : cameraState === "unsupported"
                    ? "Kamera tidak tersedia di perangkat ini."
                    : "Kamera menyala hanya setelah kamu menekan tombol. Jawaban dinilai dari bentuk tangan, bukan tombol."}
            </p>
            <button className="btn" type="button" onClick={startCamera} disabled={cameraState === "requesting" || loadingQuestions || totalQuestions === 0}>
              {cameraState === "requesting" ? "Menyiapkan…" : loadingQuestions ? "Memuat soal…" : "Mulai kuis"}
            </button>
          </div>
        )}

        {cameraState === "live" && (
          <div className="camera-topline">
            <span className="chip-inline" data-kind="xp">Soal {index + 1} / {totalQuestions}</span>
            <button className="btn ghost" type="button" onClick={() => { stopCamera(); setCameraState("idle"); }}>
              Hentikan
            </button>
          </div>
        )}
      </div>

      <aside className="camera-panel">
        <p className="eyebrow" style={{ color: "#5e6f5c" }}>Soal {index + 1} dari {totalQuestions || TOTAL}</p>
        <h3>Peragakan huruf {current?.symbol ?? "…"}</h3>

        <div className="readout">
          <span className="readout-label">Terbaca</span>
          <span className="readout-value">{readout?.label ?? "–"}</span>
          <span className="readout-score">{readout ? `${Math.round(readout.score * 100)}% keyakinan` : "belum ada"}</span>
        </div>

        {feedback && (
          <p className={feedback.kind === "ok" ? "detail-status" : "detail-statuswarn"}>{feedback.text}</p>
        )}

        <p className="detail-progress">
          Benar {results.filter((r) => r.passed).length} dari {results.length} percobaan.
        </p>
      </aside>
    </div>
  );
}
