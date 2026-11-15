"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Navbar() {
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    setName(window.localStorage.getItem("auto-sec-user-name"));
  }, []);

  function logout() {
    window.localStorage.removeItem("auto-sec-token");
    window.localStorage.removeItem("auto-sec-user-id");
    window.localStorage.removeItem("auto-sec-user-name");
    setName(null);
  }

  return (
    <nav className="navbar">
      <div className="navInner">
        <Link className="brand" href="/">AUTOSEC<span>ACADEMY</span></Link>
        <div className="navLinks">
          <Link href="/">Parcours</Link>
          <Link href="/commands">Commandes</Link>
          <Link href="/labs">Labs</Link>
          <Link href="/profile">Profil</Link>
          <Link href="/#about">À propos</Link>
          {name ? (
            <>
              <span className="userName">{name}</span>
              <button className="navButton" onClick={logout}>Se déconnecter</button>
            </>
          ) : (
            <Link className="navButton" href="/auth">Se connecter</Link>
          )}
        </div>
      </div>
    </nav>
  );
}
