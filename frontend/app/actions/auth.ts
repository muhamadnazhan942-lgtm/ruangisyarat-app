"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, SupabaseNotConfigured } from "@/lib/supabase/server";
import { resolveSiteUrl } from "@/lib/supabase/env";

export type AuthState = { error?: string; notice?: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    next: String(formData.get("next") ?? "/beranda"),
  };
}

function safeRedirectPath(next: string): string {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/beranda";
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password, next } = readCredentials(formData);

  if (!emailPattern.test(email)) return { error: "Masukkan alamat email yang valid." };
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };

  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseNotConfigured) return { error: error.message };
    throw error;
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { error: "Email atau kata sandi salah." };

  redirect(safeRedirectPath(next));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (fullName.length < 2) return { error: "Nama lengkap minimal 2 karakter." };
  if (!emailPattern.test(email)) return { error: "Masukkan alamat email yang valid." };
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };

  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseNotConfigured) return { error: error.message };
    throw error;
  }

  const origin = resolveSiteUrl(await headers());
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/auth/callback?next=/beranda`,
    },
  });

  if (error) return { error: error.message };
  if (data.session) redirect("/beranda");
  return { notice: "Akun dibuat. Cek email untuk tautan verifikasi sebelum masuk." };
}

export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!emailPattern.test(email)) return { error: "Masukkan alamat email yang valid." };

  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseNotConfigured) return { error: error.message };
    throw error;
  }

  const origin = resolveSiteUrl(await headers());
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-kata-sandi`,
  });

  return { notice: "Jika email terdaftar, tautan pemulihan sudah dikirim." };
}

export async function signInAsGuest(): Promise<void> {
  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseNotConfigured) redirect("/masuk?error=konfigurasi");
    throw error;
  }

  const { error } = await supabase.auth.signInAnonymously();
  if (error) redirect("/masuk?error=tamu");
  redirect("/beranda");
}

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };

  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseNotConfigured) return { error: error.message };
    throw error;
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) return { error: "Tautan pemulihan tidak valid atau kedaluwarsa." };
  redirect("/beranda");
}
