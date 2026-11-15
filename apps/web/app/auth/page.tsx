"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch(
        `${apiUrl}/api/v1/auth/${mode === "login" ? "login" : "register"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login"
              ? { email, password }
              : { email, password, display_name: displayName },
          ),
        },
      );
      if (!response.ok) {
        const body = (await response.json()) as { detail?: string };
        throw new Error(body.detail ?? "Une erreur est survenue.");
      }
      const data = (await response.json()) as {
        access_token: string;
        user: { id: number; display_name: string };
      };
      window.localStorage.setItem("auto-sec-token", data.access_token);
      window.localStorage.setItem("auto-sec-user-id", String(data.user.id));
      window.localStorage.setItem("auto-sec-user-name", data.user.display_name);
      router.push("/");
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="authPage">
      <div className="authCard">
        <Link className="backLink" href="/">← Retour à l’accueil</Link>
        <p className="eyebrow">ESPACE ÉTUDIANT</p>
        <h1>{mode === "login" ? "Bon retour." : "Créer ton compte."}</h1>
        <p className="authIntro">
          Retrouve tes cours, tes quiz et ta progression sur tous tes appareils.
        </p>
        <div className="authTabs">
          <button className={mode === "login" ? "activeTab" : ""} onClick={() => setMode("login")}>Connexion</button>
          <button className={mode === "register" ? "activeTab" : ""} onClick={() => setMode("register")}>Inscription</button>
        </div>
        <form className="authForm" onSubmit={submit}>
          {mode === "register" && (
            <input
              aria-label="Nom affiché"
              placeholder="Nom affiché"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
          )}
          <input
            aria-label="Adresse email"
            type="email"
            placeholder="Adresse email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <input
            aria-label="Mot de passe"
            type="password"
            placeholder="Mot de passe (8 caractères minimum)"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
          {error && <p className="feedback error">{error}</p>}
          <button className="primaryButton" disabled={submitting}>
            {submitting ? "Patiente..." : mode === "login" ? "Se connecter" : "Créer mon compte"}
          </button>
        </form>
      </div>
    </main>
  );
}
