import Link from "next/link";

export default function NotFound() {
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <img src="/brand/logo.png" alt="RuangIsyarat" width="184" height="52" />
      </div>
      <section className="auth-card">
        <h1>Halaman tidak ditemukan</h1>
        <p className="lede">Alamat ini tidak ada atau materinya sudah diarsipkan pengelola.</p>
        <Link className="auth-submit" href="/beranda" style={{ textDecoration: "none" }}>
          Kembali ke beranda
        </Link>
      </section>
    </div>
  );
}
