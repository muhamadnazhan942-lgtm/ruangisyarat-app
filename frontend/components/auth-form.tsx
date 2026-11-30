"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  requestPasswordReset,
  signIn,
  signUp,
  updatePassword,
  type AuthState,
} from "@/app/actions/auth";

type Mode = "masuk" | "daftar" | "lupa" | "reset";

const copy: Record<Mode, { title: string; lede: string; submit: string }> = {
  masuk: { title: "Masuk ke RuangIsyarat", lede: "Lanjutkan latihan SIBI dari tempat terakhir kamu berhenti.", submit: "Masuk" },
  daftar: { title: "Buat akun", lede: "Satu akun untuk menyimpan progres latihan dan hasil kuis.", submit: "Daftar" },
  lupa: { title: "Pulihkan kata sandi", lede: "Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru.", submit: "Kirim tautan" },
  reset: { title: "Kata sandi baru", lede: "Pilih kata sandi baru minimal 8 karakter.", submit: "Simpan kata sandi" },
};

const actions = {
  masuk: signIn,
  daftar: signUp,
  lupa: requestPasswordReset,
  reset: updatePassword,
};

export function AuthForm({ mode, next = "/beranda", initialError }: { mode: Mode; next?: string; initialError?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(actions[mode], {});
  const text = copy[mode];
  const error = state.error ?? initialError;

  return (
    <form action={formAction} noValidate>
      <h1>{text.title}</h1>
      <p className="lede">{text.lede}</p>

      {mode === "daftar" && (
        <div className="field">
          <label htmlFor="full_name">Nama lengkap</label>
          <div className="control">
            <input id="full_name" name="full_name" autoComplete="name" required />
          </div>
        </div>
      )}

      {mode !== "reset" && (
        <div className="field">
          <label htmlFor="email">Email</label>
          <div className="control">
            <input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="nama@email.com" required />
          </div>
        </div>
      )}

      {mode !== "lupa" && (
        <div className="field">
          <label htmlFor="password">Kata sandi</label>
          <div className="control">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === "masuk" ? "current-password" : "new-password"}
              placeholder="Minimal 8 karakter"
              minLength={8}
              required
            />
          </div>
        </div>
      )}

      {mode === "masuk" && (
        <p className="hint" style={{ marginTop: 0, marginBottom: 20, textAlign: "right" }}>
          <Link className="link" href="/lupa-sandi">Lupa kata sandi?</Link>
        </p>
      )}

      {mode !== "reset" && mode !== "lupa" && (
        <input type="hidden" name="next" value={next} />
      )}

      {error && <p className="status error" role="alert" aria-live="polite">{error}</p>}
      {state.notice && <p className="status ok" role="status" aria-live="polite">{state.notice}</p>}

      <button className="auth-submit" type="submit" disabled={pending}>
        {pending ? "Memproses…" : text.submit}
      </button>

      <p className="hint">
        {mode === "masuk" && <>Belum punya akun? <Link className="link" href="/daftar">Daftar sekarang</Link></>}
        {mode === "daftar" && <>Sudah punya akun? <Link className="link" href="/masuk">Masuk</Link></>}
        {(mode === "lupa" || mode === "reset") && <Link className="link" href="/masuk">Kembali ke halaman masuk</Link>}
      </p>
    </form>
  );
}
