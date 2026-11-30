type Section = "beranda" | "abjad" | "latihan" | "kuis" | "progres" | "profil" | "admin";

type AppHeaderProps = {
  email: string | null;
  name: string | null;
  isAdmin: boolean;
  current?: Section;
};

function initials(name: string | null, email: string | null) {
  const source = (name || email || "Tamu").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function AppHeader({ email, name, isAdmin, current = "beranda" }: AppHeaderProps) {
  const mark = (section: Section) => (current === section ? { "aria-current": "page" as const } : {});

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <a className="logo" href="/beranda" aria-label="RuangIsyarat">
          <img className="logo-img" src="/brand/logo.png" alt="RuangIsyarat" width="184" height="52" />
        </a>

        <nav className="nav-pill" aria-label="Navigasi utama">
          <a href="/beranda" {...mark("beranda")}>Beranda</a>
          <a href="/abjad" {...mark("abjad")}>Abjad</a>
          <a href="/latihan" {...mark("latihan")}>Latihan</a>
          <a href="/kuis" {...mark("kuis")}>Kuis</a>
          <a href="/progres" {...mark("progres")}>Progres</a>
        </nav>

        <div className="header-right">
          {isAdmin && (
            <a className="chip" href="/admin" {...mark("admin")}>Panel admin</a>
          )}
          <details className="avatar-menu">
            <summary className="avatar" aria-label="Menu akun">{initials(name, email)}</summary>
            <div className="menu">
              <span className="menu-mail">{email || "Tamu · tanpa email"}</span>
              <a className="menu-item" href="/profil">Profil</a>
              {!email && <a className="menu-item" href="/masuk">Masuk dengan email</a>}
              <form action="/auth/signout" method="post">
                <button className="menu-item" type="submit">Keluar</button>
              </form>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
