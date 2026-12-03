"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  completePasswordReset,
  getActiveSession,
  loginAccount,
  loginWithOAuth,
  OAuthProviderType,
  registerAccount,
  sendPasswordResetEmail,
} from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { safeReturnPath } from "../../lib/returnPath";

type AuthMode = "login" | "signup" | "reset" | "reset-sent" | "reset-confirm" | "signup-sent";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
      />
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 8.9 0 11.1 0 13.5s.6 4.6 1.6 6.5l3.7-2.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.1 7.4 24 12 24z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="#0A66C2" aria-hidden="true">
      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
    </svg>
  );
}

function EyeToggleIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function getWebmailLink(email: string): { label: string; url: string } {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  if (domain.includes("gmail")) return { label: "Ouvrir ma boîte Gmail", url: "https://mail.google.com" };
  if (domain.includes("outlook") || domain.includes("hotmail") || domain.includes("uhp.ac.ma")) {
    return { label: "Ouvrir ma messagerie Outlook / UHP", url: "https://outlook.office.com" };
  }
  return { label: "Ouvrir ma messagerie", url: `mailto:${email}` };
}

function formatAuthError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("error sending recovery email") || lower.includes("error sending confirmation email")) {
    return "Échec de l'envoi par le serveur SMTP. Vérifiez les paramètres SMTP dans Supabase (Project Settings → Authentication → SMTP Settings) ou utilisez un mot de passe d'application Google à 16 caractères.";
  }
  if (lower.includes("rate limit")) {
    return "Limite temporaire d'envoi atteinte (2 e-mails/heure sur le serveur gratuit Supabase). Patientez quelques minutes ou activez votre SMTP Gmail.";
  }
  return raw;
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    try {
      window.localStorage.removeItem("auto-sec-mailbox");
      window.localStorage.removeItem("auto-sec-auth-tokens");
      window.localStorage.removeItem("auto-sec-accounts");
    } catch {
      // Ignorer
    }

    const params = new URLSearchParams(window.location.search);
    const requested = params.get("mode");
    if (requested === "signup" || requested === "reset" || requested === "reset-confirm") {
      setMode(requested);
    }

    getActiveSession().then((s) => {
      if (s && requested !== "reset-confirm") {
        router.replace(safeReturnPath(params.get("next")));
      }
    }).catch(() => setError("La connexion n’a pas pu être finalisée. Réessaie."));

    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset-confirm");
        setError("");
      }
    });
    return () => listener.subscription.unsubscribe();
  }, [router]);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError("");
    setInfo("");
    setPassword("");
    setConfirmPassword("");
    const params = new URLSearchParams(window.location.search);
    params.set("mode", next);
    window.history.replaceState({}, "", `/auth?${params}`);
  }

  async function handleOAuth(provider: OAuthProviderType) {
    setError("");
    setLoading(true);
    const res = await loginWithOAuth(provider);
    if (!res.ok) {
      setLoading(false);
      setError(formatAuthError(res.error));
    }
  }

  async function handleResendEmail() {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Saisissez d'abord votre adresse e-mail ci-dessus avant de renvoyer le lien.");
      return;
    }

    setError("");
    setInfo("");
    setResending(true);

    try {
      if (mode === "reset" || mode === "reset-sent") {
        const res = await sendPasswordResetEmail(cleanEmail);
        if (!res.ok) {
          setError(formatAuthError(res.error));
          return;
        }
        setMode("reset-sent");
        setInfo(`Nouveau lien de réinitialisation envoyé à ${cleanEmail}. Vérifiez aussi vos spams.`);
        return;
      }

      if ((mode === "signup" || mode === "signup-sent") && supabase) {
        const origin = window.location.origin;
        const { error: resendErr } = await supabase.auth.resend({
          type: "signup",
          email: cleanEmail,
          options: { emailRedirectTo: `${origin}/account` },
        });
        if (resendErr) {
          setError(formatAuthError(resendErr.message));
          return;
        }
        setMode("signup-sent");
        setInfo(`Nouvel e-mail de confirmation envoyé à ${cleanEmail}. Vérifiez aussi vos spams.`);
      }
    } finally {
      setResending(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      if (mode === "login") {
        const res = await loginAccount({ email, password });
        if (!res.ok) {
          setError(formatAuthError(res.error));
          return;
        }
        router.replace(safeReturnPath(new URLSearchParams(window.location.search).get("next")));
        return;
      }

      if (mode === "signup") {
        const res = await registerAccount({ fullName, email, password });
        if (!res.ok) {
          setError(formatAuthError(res.error));
          return;
        }
        if (res.needsEmailConfirmation) {
          setMode("signup-sent");
          return;
        }
        router.replace(safeReturnPath(new URLSearchParams(window.location.search).get("next")));
        return;
      }

      if (mode === "reset") {
        const res = await sendPasswordResetEmail(email);
        if (!res.ok) {
          setError(formatAuthError(res.error));
          return;
        }
        setMode("reset-sent");
        return;
      }

      if (mode === "reset-confirm") {
        if (password !== confirmPassword) {
          setError("Les deux mots de passe ne correspondent pas.");
          return;
        }
        const res = await completePasswordReset(password);
        if (!res.ok) {
          setError(formatAuthError(res.error));
          return;
        }
        setPassword("");
        setConfirmPassword("");
        setMode("login");
        window.history.replaceState({}, "", "/auth?mode=login");
        setInfo("Votre mot de passe a été modifié avec succès. Connectez-vous maintenant.");
      }
    } finally {
      setLoading(false);
    }
  }

  const webmail = getWebmailLink(email);

  return (
    <main
      style={{
        minHeight: "calc(100vh - 72px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "3.5rem 1rem 2rem",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "450px",
          background: "#0d1b2a",
          border: "1px solid rgba(148, 163, 184, 0.22)",
          borderRadius: "14px",
          padding: "2rem",
          boxShadow: "0 20px 45px rgba(0, 0, 0, 0.45)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <Link className="backLink" href="/" style={{ margin: 0 }}>
            ← Retour à l&apos;accueil
          </Link>
          <span
            style={{
              fontSize: "0.72rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#34d399",
              fontWeight: 700,
            }}
          >
            🔒 Supabase Auth
          </span>
        </div>

        {mode === "login" && (
          <>
            <h1 style={{ fontSize: "1.85rem", margin: "0 0 0.35rem 0", color: "#f8fafc" }}>
              Bon retour !
            </h1>
            <p style={{ margin: "0 0 1.4rem 0", color: "#94a3b8", fontSize: "0.95rem" }}>
              Connectez-vous à votre espace sécurisé
            </p>
          </>
        )}

        {mode === "signup" && (
          <>
            <h1 style={{ fontSize: "1.85rem", margin: "0 0 0.35rem 0", color: "#f8fafc" }}>
              Inscription gratuite
            </h1>
            <p style={{ margin: "0 0 1.4rem 0", color: "#94a3b8", fontSize: "0.95rem" }}>
              Créez votre compte protégé par chiffrement et isolation RLS.
            </p>

            <div style={{ display: "grid", gap: "0.6rem", marginBottom: "1.2rem" }}>
              <button type="button" disabled={loading} onClick={() => handleOAuth("google")} style={socialButtonStyle}>
                <GoogleIcon />
                <span>Continuer avec Google</span>
              </button>
              <button type="button" disabled={loading} onClick={() => handleOAuth("linkedin_oidc")} style={socialButtonStyle}>
                <LinkedInIcon />
                <span>Continuer avec LinkedIn</span>
              </button>
              
            </div>

            <div style={dividerContainerStyle}>
              <span style={dividerLineStyle} />
              <span style={{ color: "#94a3b8", fontSize: "0.82rem" }}>Ou</span>
              <span style={dividerLineStyle} />
            </div>
          </>
        )}

        {mode === "reset" && (
          <>
            <h1 style={{ fontSize: "1.65rem", margin: "0 0 0.35rem 0", color: "#f8fafc" }}>
              Mot de passe oublié ?
            </h1>
            <p style={{ margin: "0 0 1.3rem 0", color: "#94a3b8", fontSize: "0.92rem" }}>
              Saisissez votre adresse e-mail. Un lien réel de réinitialisation sera envoyé directement dans votre boîte de réception.
            </p>
          </>
        )}

        {(mode === "reset-sent" || mode === "signup-sent") && (
          <div style={{ display: "grid", gap: "0.9rem" }}>
            <div
              style={{
                padding: "1rem",
                borderRadius: "10px",
                background: "rgba(52, 211, 153, 0.1)",
                border: "1px solid rgba(52, 211, 153, 0.35)",
              }}
            >
              <h2 style={{ margin: "0 0 0.4rem 0", fontSize: "1.15rem", color: "#34d399" }}>
                ✉️ E-mail envoyé dans votre boîte mail !
              </h2>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "#e2e8f0", lineHeight: 1.5 }}>
                {mode === "reset-sent"
                  ? "Un lien sécurisé de réinitialisation de mot de passe a été expédié à :"
                  : "Un lien de confirmation de compte a été expédié à :"}{" "}
                <strong>{email}</strong>.
              </p>
            </div>

            {info && (
              <p className="feedback success" style={{ margin: 0 }}>
                {info}
              </p>
            )}

            {error && (
              <p className="feedback error" style={{ margin: 0 }}>
                {error}
              </p>
            )}

            <p style={{ margin: 0, fontSize: "0.85rem", color: "#94a3b8", lineHeight: 1.5 }}>
              Ouvrez votre vraie messagerie (vérifiez aussi le dossier <strong>Spam / Courriers indésirables</strong>) et cliquez sur le lien contenu dans le message.
            </p>

            <a
              href={webmail.url}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "0.78rem 1rem",
                borderRadius: "8px",
                background: "#84cc16",
                color: "#09131d",
                fontWeight: 700,
                fontSize: "0.95rem",
                textAlign: "center",
                textDecoration: "none",
              }}
            >
              ↗ {webmail.label}
            </a>

            <button
              type="button"
              disabled={resending}
              onClick={handleResendEmail}
              style={resendButtonStyle}
            >
              {resending ? "Renvoi en cours..." : "↻ Renvoyer l'e-mail maintenant"}
            </button>

            <div style={{ textAlign: "center", marginTop: "0.2rem" }}>
              <button type="button" onClick={() => switchMode("login")} style={linkButtonStyle}>
                ← Retour à la connexion
              </button>
            </div>
          </div>
        )}

        {mode === "reset-confirm" && (
          <>
            <h1 style={{ fontSize: "1.65rem", margin: "0 0 0.35rem 0", color: "#f8fafc" }}>
              Définir un nouveau mot de passe
            </h1>
            <p style={{ margin: "0 0 1.3rem 0", color: "#94a3b8", fontSize: "0.9rem" }}>
              Lien vérifié. Choisissez votre nouveau mot de passe (6 caractères minimum).
            </p>
          </>
        )}

        {info && mode !== "reset-sent" && mode !== "signup-sent" && (
          <p className="feedback success" style={{ marginBottom: "1rem" }}>
            {info}
          </p>
        )}

        {mode !== "reset-sent" && mode !== "signup-sent" && (
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: "0.95rem" }}>
            {mode === "signup" && (
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.88rem", color: "#cbd5e1" }}>
                <span>Nom complet</span>
                <input
                  type="text"
                  placeholder="Ex : SOME SEOZOUMON"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  style={inputStyle}
                />
              </label>
            )}

            {mode !== "reset-confirm" && (
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.88rem", color: "#cbd5e1" }}>
                <span>Adresse e-mail</span>
                <input
                  type="email"
                  placeholder="prenom.nom@domaine.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={inputStyle}
                />
              </label>
            )}

            {(mode === "login" || mode === "signup" || mode === "reset-confirm") && (
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.88rem", color: "#cbd5e1" }}>
                <span>{mode === "reset-confirm" ? "Nouveau mot de passe" : "Mot de passe"}</span>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    style={{ ...inputStyle, width: "100%", paddingRight: "2.6rem" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Afficher ou masquer le mot de passe"
                    style={{
                      position: "absolute",
                      right: "0.65rem",
                      background: "transparent",
                      border: "none",
                      color: "#94a3b8",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <EyeToggleIcon visible={showPassword} />
                  </button>
                </div>
              </label>
            )}

            {mode === "reset-confirm" && (
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.88rem", color: "#cbd5e1" }}>
                <span>Confirmer le nouveau mot de passe</span>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  style={inputStyle}
                />
              </label>
            )}

            {mode === "login" && (
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "-0.3rem" }}>
                <button
                  type="button"
                  onClick={() => switchMode("reset")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#38bdf8",
                    fontSize: "0.84rem",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Mot de passe oublié ?
                </button>
              </div>
            )}

            {error && (
              <p className="feedback error" style={{ margin: 0, lineHeight: 1.45 }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: "0.2rem",
                padding: "0.8rem 1rem",
                borderRadius: "8px",
                border: "none",
                background: "#84cc16",
                color: "#09131d",
                fontWeight: 700,
                fontSize: "0.98rem",
                cursor: loading ? "wait" : "pointer",
                opacity: loading ? 0.75 : 1,
              }}
            >
              {loading
                ? "Envoi sécurisé..."
                : mode === "login"
                ? "Se connecter"
                : mode === "signup"
                ? "Créer mon compte gratuit"
                : mode === "reset"
                ? "Envoyer le lien par e-mail"
                : "Enregistrer le nouveau mot de passe"}
            </button>

            {(mode === "reset" || (mode === "signup" && error)) && (
              <button
                type="button"
                disabled={resending || !email.includes("@")}
                onClick={handleResendEmail}
                style={{
                  ...resendButtonStyle,
                  opacity: resending || !email.includes("@") ? 0.55 : 1,
                }}
              >
                {resending ? "Renvoi en cours..." : "↻ Renvoyer l'e-mail"}
              </button>
            )}
          </form>
        )}

        {mode === "login" && (
          <>
            <div style={{ ...dividerContainerStyle, marginTop: "1.3rem" }}>
              <span style={dividerLineStyle} />
              <span style={{ color: "#94a3b8", fontSize: "0.82rem" }}>Ou</span>
              <span style={dividerLineStyle} />
            </div>

            <div style={{ display: "grid", gap: "0.6rem" }}>
              <button type="button" disabled={loading} onClick={() => handleOAuth("google")} style={socialButtonStyle}>
                <GoogleIcon />
                <span>Continuer avec Google</span>
              </button>
              <button type="button" disabled={loading} onClick={() => handleOAuth("linkedin_oidc")} style={socialButtonStyle}>
                <LinkedInIcon />
                <span>Continuer avec LinkedIn</span>
              </button>
              
            </div>
          </>
        )}

        {mode !== "reset-sent" && mode !== "signup-sent" && (
          <div style={{ marginTop: "1.4rem", textAlign: "center", fontSize: "0.88rem", color: "#94a3b8" }}>
            {mode === "login" ? (
              <>
                Pas encore de compte ?{" "}
                <button type="button" onClick={() => switchMode("signup")} style={linkButtonStyle}>
                  S&apos;inscrire gratuitement
                </button>
              </>
            ) : (
              <>
                Vous avez déjà un compte ?{" "}
                <button type="button" onClick={() => switchMode("login")} style={linkButtonStyle}>
                  Se connecter
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "0.72rem 0.85rem",
  borderRadius: "8px",
  border: "1px solid rgba(148, 163, 184, 0.28)",
  background: "#13263a",
  color: "#f8fafc",
  fontSize: "0.95rem",
};

const socialButtonStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.65rem",
  width: "100%",
  padding: "0.68rem 1rem",
  borderRadius: "8px",
  border: "1px solid rgba(132, 204, 22, 0.45)",
  background: "rgba(19, 38, 58, 0.75)",
  color: "#f1f5f9",
  fontWeight: 600,
  fontSize: "0.9rem",
  cursor: "pointer",
};

const resendButtonStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.68rem 1rem",
  borderRadius: "8px",
  border: "1px solid rgba(56, 189, 248, 0.45)",
  background: "rgba(19, 38, 58, 0.65)",
  color: "#38bdf8",
  fontWeight: 600,
  fontSize: "0.88rem",
  cursor: "pointer",
};

const dividerContainerStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "0.75rem",
  margin: "1rem 0",
};

const dividerLineStyle: React.CSSProperties = {
  flex: 1,
  height: "1px",
  background: "rgba(148, 163, 184, 0.2)",
};

const linkButtonStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "#84cc16",
  fontWeight: 700,
  cursor: "pointer",
  padding: 0,
  fontSize: "0.88rem",
};
