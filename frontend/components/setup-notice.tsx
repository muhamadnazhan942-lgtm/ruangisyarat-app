export function SetupNotice() {
  return (
    <div className="notice">
      <strong>Supabase belum dikonfigurasi.</strong> Isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
      <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> di <code>.env.local</code>, lalu jalankan ulang server.
      Skema basis data ada di <code>supabase/migrations/0001_profiles.sql</code>.
    </div>
  );
}
