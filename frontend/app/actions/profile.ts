"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { error?: string; ok?: string };

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (fullName.length < 2) return { error: "Nama minimal 2 karakter." };
  if (fullName.length > 80) return { error: "Nama maksimal 80 karakter." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Sesi berakhir. Masuk ulang." };

  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", data.user.id);
  if (error) return { error: error.message };

  revalidatePath("/profil");
  revalidatePath("/beranda");
  return { ok: "Nama tersimpan." };
}
