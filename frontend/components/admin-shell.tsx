"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  name: string;
  email: string | null;
  children: React.ReactNode;
};

const nav = [
  { href: "/admin", label: "Beranda", exact: true },
  { href: "/admin/materi", label: "Materi" },
  { href: "/admin/pengguna", label: "Informasi User" },
  { href: "/admin/laporan", label: "Laporan" },
  { href: "/admin/audit", label: "Jejak Audit" },
];

export function AdminShell({ name, email, children }: Props) {
  const pathname = usePathname();
  const initial = (name || email || "A").trim().charAt(0).toUpperCase();

  return (
    <div className="admin">
      <header className="admin-header">
        <Link className="admin-brand" href="/admin" aria-label="Panel admin RuangIsyarat">
          <img src="/brand/logo.png" alt="RuangIsyarat" width="196" height="55" />
        </Link>
        <span className="admin-divider" aria-hidden="true" />
        <span className="admin-title">Admin Panel</span>
        <span className="grow" />
        <Link className="admin-site-link" href="/beranda">Situs utama</Link>
        <form action="/auth/signout" method="post">
          <button className="admin-signout" type="submit">Keluar</button>
        </form>
      </header>

      <div className="admin-body">
        <aside className="admin-sidebar">
          <p className="admin-sidebar-label">Panel Admin</p>
          <nav className="admin-nav" aria-label="Navigasi panel admin">
            {nav.map((item) => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="admin-user">
            <span className="admin-avatar" aria-hidden="true">{initial}</span>
            <div>
              <b>{name || "Admin"}</b>
              <span>{email || "Administrator"}</span>
            </div>
          </div>
        </aside>

        <main className="admin-main">{children}</main>
      </div>
    </div>
  );
}
