"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Crown, LayoutDashboard, LogIn, Menu, Mountain, UserRound, Users, X, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { updateLanguageAction } from "@/lib/actions/profile";
import { translate, type Language, type MessageKey } from "@/lib/messages";

type ShellProfile = {
  username: string;
  avatarUrl: string | null;
  role: "member" | "admin";
};

const links: { href: string; label: MessageKey; icon: LucideIcon }[] = [
  { href: "/", label: "dashboard", icon: LayoutDashboard },
  { href: "/players", label: "playerList", icon: Users },
  { href: "/towers", label: "towerList", icon: Mountain },
  { href: "/profile", label: "profile", icon: UserRound },
];

export function AppShellClient({
  children,
  language,
  profile,
}: {
  children: ReactNode;
  language: Language;
  profile: ShellProfile | null;
}) {
  const pathname = usePathname();
  const t = (key: MessageKey) => translate(language, key);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenuOpen]);

  return (
    <div className="app-frame">
      <aside
        className={`sidebar${mobileMenuOpen ? " mobile-open" : ""}`}
        id="mobile-sidebar"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) setMobileMenuOpen(false);
        }}
      >
        <Link className="brand" href="/">
          <span className="brand-mark"><Image src="/eio-logo.png" alt="" width={37} height={37} priority /></span>
          <span className="brand-name">eio-website</span>
        </Link>

        <div className="nav-caption">{t("community")}</div>
        <nav className="main-nav" aria-label={t("community")}>
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link className={`nav-link${active ? " active" : ""}`} href={href} key={href}>
                <Icon size={18} />
                <span>{t(label)}</span>
                {active && <span className="nav-indicator" />}
              </Link>
            );
          })}
          {profile?.role === "admin" && (
            <Link className={`nav-link${pathname.startsWith("/admin") ? " active" : ""}`} href="/admin">
              <Crown size={18} />
              <span>{t("adminConsole")}</span>
              {pathname.startsWith("/admin") && <span className="nav-indicator" />}
            </Link>
          )}
        </nav>

        <div className="sidebar-bottom">
          {profile ? (
            <div className="community-card account-card">
              <Link href="/profile" className="sidebar-account">
                <span className="avatar sidebar-account-avatar">
                  {profile.avatarUrl ? <Image src={profile.avatarUrl} alt="" width={34} height={34} unoptimized /> : profile.username.charAt(0).toUpperCase()}
                </span>
                <span><strong>{profile.username}</strong><small>{profile.role === "admin" ? t("admin") : t("community")}</small></span>
              </Link>
              {profile.role === "admin" && <Link href="/admin" className="admin-shortcut"><span>{t("adminConsole")}</span><ArrowUpRight size={14} /></Link>}
            </div>
          ) : (
            <div className="community-card">
              <div className="community-card-icon"><Image src="/eio-logo.png" alt="" width={22} height={22} /></div>
              <strong>eio-website</strong>
              <Link href="/signup">{t("signUp")} <ArrowUpRight size={14} /></Link>
            </div>
          )}
          <div className="sidebar-status"><span className="status-dot" /> EIO <span>v0.1</span></div>
        </div>
      </aside>
      {mobileMenuOpen && (
        <button
          type="button"
          className="mobile-sidebar-backdrop"
          aria-label={t("closeMenu")}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <main className="main-area">
        <header className={`topbar${profile ? " signed-in" : ""}`}>
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={t(mobileMenuOpen ? "closeMenu" : "openMenu")}
            aria-controls="mobile-sidebar"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <div className="mobile-brand"><span className="brand-mark"><Image src="/eio-logo.png" alt="" width={29} height={29} /></span> eio-website</div>
          <div className="breadcrumb"><span>{t("community")}</span><span className="breadcrumb-slash">/</span><strong>{pageTitle(pathname, language)}</strong></div>
          <div className="topbar-actions">
            <span className="online-indicator"><i /> {t("communityTracker")}</span>
            <form action={updateLanguageAction} className="language-toggle">
              <input type="hidden" name="language" value={language === "id" ? "en" : "id"} />
              <input type="hidden" name="returnTo" value={pathname} />
              <button type="submit" aria-label={t("changeLanguage")} title={t("changeLanguage")}>
                {language === "id" ? "EN" : "ID"}
              </button>
            </form>
            {profile ? (
              <div className="top-authenticated">
                <Link href="/" className="topbar-brand" aria-label="eio-website">
                  <span className="brand-mark"><Image src="/eio-logo.png" alt="" width={25} height={25} /></span>
                  <span>eio-website</span>
                </Link>
                <Link href="/profile" className="top-account" aria-label={`${profile.username} profile`}>
                  <span className="avatar top-account-avatar">
                    {profile.avatarUrl ? <Image src={profile.avatarUrl} alt="" width={28} height={28} unoptimized /> : profile.username.charAt(0).toUpperCase()}
                  </span>
                  <span>{profile.username}</span>
                </Link>
              </div>
            ) : (
              <>
                <Link href="/login" className="top-login"><LogIn size={15} /> {t("login")}</Link>
                <Link href="/signup" className="top-signup">{t("join")} <ArrowUpRight size={14} /></Link>
              </>
            )}
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}

function pageTitle(pathname: string, language: Language) {
  if (pathname.startsWith("/players")) return translate(language, "playerList");
  if (pathname.startsWith("/towers")) return translate(language, "towerList");
  if (pathname.startsWith("/profile")) return translate(language, "profile");
  if (pathname.startsWith("/admin")) return translate(language, "adminConsole");
  if (pathname.startsWith("/login")) return translate(language, "login");
  if (pathname.startsWith("/signup")) return translate(language, "signUp");
  return translate(language, "dashboard");
}
