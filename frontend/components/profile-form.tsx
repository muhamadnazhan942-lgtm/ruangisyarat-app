"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileState } from "@/app/actions/profile";

export function ProfileForm({ initialName }: { initialName: string }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});

  return (
    <form action={action}>
      <label className="field" style={{ marginBottom: 14 }}>
        <span className="small" style={{ fontWeight: 600 }}>Nama lengkap</span>
        <span className="control" style={{ background: "#fcfbf7", borderColor: "#dcd8cc" }}>
          <input
            name="full_name"
            defaultValue={initialName}
            minLength={2}
            maxLength={80}
            autoComplete="name"
            required
          />
        </span>
      </label>

      {state.error && <p className="detail-statuswarn" role="alert">{state.error}</p>}
      {state.ok && <p className="detail-status" role="status">{state.ok}</p>}

      <button className="btn" type="submit" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Menyimpan…" : "Simpan perubahan"}
      </button>
    </form>
  );
}
