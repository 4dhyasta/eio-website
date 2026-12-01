"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Crown, LayoutDashboard, LogIn, Mountain, ShieldCheck, Users, UserRound } from "lucide-react";
import type { ReactNode } from "react";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/players", label: "Player list", icon: Users },
  { href: "/towers", label: "Tower list", icon: Mountain },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark"><Image src="/eio-logo.png" alt="" width={37} height={37} priority /></span>
          <span className="brand-name">eio-website</span>
        </Link>

        <div className="nav-caption">COMMUNITY</div>
        <nav className="main-nav" aria-label="Navigasi utama">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link className={`nav-link${active ? " active" : ""}`} href={href} key={href}>
                <Icon size={18} />
                <span>{label}</span>
                {active && <span className="nav-indicator" />}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="community-card">
            <div className="community-card-icon"><Image src="/eio-logo.png" alt="" width={22} height={22} /></div>
            <strong>eio-website</strong>
            <Link href="/signup">Sign up <ArrowUpRight size={14} /></Link>
          </div>
          <div className="sidebar-status"><span className="status-dot" /> COMMUNITY TRACKER <span>v0.1</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Image src="/eio-logo.png" alt="" width={29} height={29} /></span> eio-website</div>
          <div className="breadcrumb"><span>COMMUNITY</span><span className="breadcrumb-slash">/</span><strong>{pageTitle(pathname)}</strong></div>
          <div className="topbar-actions">
            <span className="online-indicator"><i /> Community tracker</span>
            <Link href="/login" className="top-login"><LogIn size={15} /> Login</Link>
            <Link href="/signup" className="top-signup">Join <ArrowUpRight size={14} /></Link>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}

function pageTitle(pathname: string) {
  if (pathname.startsWith("/players")) return "Player list";
  if (pathname.startsWith("/towers")) return "Tower list";
  if (pathname.startsWith("/profile")) return "Profile";
  if (pathname.startsWith("/admin")) return "Admin console";
  if (pathname.startsWith("/login")) return "Login";
  if (pathname.startsWith("/signup")) return "Sign up";
  return "Dashboard";
}

export function AdminBadge() {
  return <span className="admin-badge" title="Admin"><Crown size={13} fill="currentColor" /> Admin</span>;
}

export function AuthLink() {
  return <Link href="/login" className="nav-link"><ShieldCheck size={18} /><span>Sign in</span></Link>;
}
