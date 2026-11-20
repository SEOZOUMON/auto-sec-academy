"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AuthSession, getActiveSession, logoutAccount } from "../lib/auth";
import { supabase } from "../lib/supabase";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;

    getActiveSession().then((s) => {
      if (active) setSession(s);
    });

    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange(async () => {
      const updated = await getActiveSession();
      if (active) setSession(updated);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function handleLogout() {
    await logoutAccount();
    setSession(null);
    setMenuOpen(false);
    router.push("/auth?mode=login");
  }

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        background: "rgba(9, 19, 29, 0.94)",
        backdropFilter: "blur(10px)",
        borderBottom: "1px solid rgba(148, 163, 184, 0.16)",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "0.8rem 1.25rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1.6rem", flexWrap: "wrap" }}>
          <Link
            href="/"
            style={{
              fontWeight: 900,
              letterSpacing: "0.08em",
              fontSize: "1.05rem",
              textDecoration: "none",
              color: "#f8fafc",
            }}
          >
            AUTOSEC<span style={{ color: "#34d399" }}>ACADEMY</span>
          </Link>

          <nav style={{ display: "flex", alignItems: "center", gap: "1.15rem", fontSize: "0.9rem" }}>
            <Link href="/" style={navLinkStyle(pathname === "/")}>
              Parcours
            </Link>
            <Link href="/labs" style={navLinkStyle(pathname.startsWith("/labs"))}>
              Laboratoires
            </Link>
            <Link href="/commands" style={navLinkStyle(pathname.startsWith("/commands"))}>
              Commandes
            </Link>
            <Link href="/profile" style={navLinkStyle(pathname.startsWith("/profile"))}>
              Attestation
            </Link>
            <Link href="/account" style={navLinkStyle(pathname.startsWith("/account"))}>
              Profil
            </Link>
          </nav>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          {!session ? (
            <>
              <Link
                href="/auth?mode=login"
                style={{
                  padding: "0.48rem 0.95rem",
                  borderRadius: "7px",
                  border: "1px solid rgba(148, 163, 184, 0.35)",
                  color: "#f1f5f9",
                  textDecoration: "none",
                  fontSize: "0.88rem",
                  fontWeight: 600,
                }}
              >
                Connexion
              </Link>
              <Link
                href="/auth?mode=signup"
                style={{
                  padding: "0.5rem 1rem",
                  borderRadius: "7px",
                  background: "#84cc16",
                  color: "#09131d",
                  textDecoration: "none",
                  fontSize: "0.88rem",
                  fontWeight: 700,
                }}
              >
                S&apos;inscrire gratuitement
              </Link>
            </>
          ) : (
            <div ref={dropdownRef} style={{ position: "relative" }}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.55rem",
                  padding: "0.42rem 0.85rem",
                  borderRadius: "8px",
                  border: "1px solid rgba(52, 211, 153, 0.4)",
                  background: "#112233",
                  color: "#f8fafc",
                  cursor: "pointer",
                  fontSize: "0.88rem",
                  fontWeight: 600,
                }}
              >
                <span
                  style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "999px",
                    background: "#34d399",
                    color: "#09131d",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "0.78rem",
                  }}
                >
                  {session.fullName.slice(0, 1).toUpperCase()}
                </span>
                <span>{session.fullName}</span>
                <span style={{ fontSize: "0.7rem", opacity: 0.75 }}>▼</span>
              </button>

              {menuOpen && (
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    marginTop: "0.45rem",
                    width: "240px",
                    background: "#0d1b2a",
                    border: "1px solid rgba(148, 163, 184, 0.25)",
                    borderRadius: "10px",
                    padding: "0.45rem",
                    boxShadow: "0 14px 30px rgba(0,0,0,0.45)",
                    display: "grid",
                    gap: "0.25rem",
                  }}
                >
                  <div
                    style={{
                      padding: "0.45rem 0.65rem",
                      borderBottom: "1px solid rgba(148, 163, 184, 0.15)",
                      marginBottom: "0.2rem",
                    }}
                  >
                    <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#f8fafc" }}>
                      {session.fullName}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#94a3b8", wordBreak: "break-all" }}>
                      {session.email}
                    </div>
                  </div>

                  <Link href="/account" onClick={() => setMenuOpen(false)} style={dropdownItemStyle}>
                    Mon Profil (E-mail & Mot de passe)
                  </Link>
                  <Link href="/profile" onClick={() => setMenuOpen(false)} style={dropdownItemStyle}>
                    Mon Attestation & Compétences
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      ...dropdownItemStyle,
                      width: "100%",
                      textAlign: "left",
                      background: "transparent",
                      border: "none",
                      color: "#f87171",
                      cursor: "pointer",
                    }}
                  >
                    Se déconnecter
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function navLinkStyle(active: boolean): React.CSSProperties {
  return {
    color: active ? "#34d399" : "#cbd5e1",
    textDecoration: "none",
    fontWeight: active ? 700 : 500,
  };
}

const dropdownItemStyle: React.CSSProperties = {
  display: "block",
  padding: "0.52rem 0.65rem",
  borderRadius: "6px",
  color: "#e2e8f0",
  textDecoration: "none",
  fontSize: "0.84rem",
};
