"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AuthSession,
  getActiveSession,
  logoutAccount,
  mapUserToSession,
  updateAccountCredentials,
} from "../lib/auth";
import { supabase } from "../lib/supabase";

type OnboardingData = {
  role: string;
  level: string;
  goal: string;
};

const ROLE_OPTIONS = [
  {
    id: "dev",
    label: "Informaticien",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4M9 9l-2 2 2 2M15 9l2 2-2 2" />
      </svg>
    ),
  },
  {
    id: "cyber",
    label: "Je travaille dans le domaine de la cybersécurité",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="#3b82f6">
        <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
      </svg>
    ),
  },
  {
    id: "student",
    label: "Étudiant / Stagiaire",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="#60a5fa">
        <path d="M9 2a3 3 0 0 0-3 3v1H5a2 2 0 0 0-2 2v11a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V8a2 2 0 0 0-2-2h-1V5a3 3 0 0 0-3-3H9zm0 2h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1zm-1 7h8v4H8v-4z" />
      </svg>
    ),
  },
  {
    id: "teacher",
    label: "Enseignant / Professeur",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="#60a5fa">
        <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
      </svg>
    ),
  },
  {
    id: "career",
    label: "Changeur de carrière",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2">
        <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
      </svg>
    ),
  },
];

const LEVEL_OPTIONS = [
  { id: "beginner", label: "Débutant — Découverte CAN & Linux" },
  { id: "intermediate", label: "Intermédiaire — Python, SocketCAN & Wireshark" },
  { id: "advanced", label: "Avancé — ECU STM32, RTOS & Pentest embarqué" },
  { id: "expert", label: "Expert R&D — ISO/SAE 21434, TARA & IDS" },
];

const GOAL_OPTIONS = [
  { id: "internship", label: "Décrocher un stage PFA / PFE / R&D" },
  { id: "can", label: "Maîtriser le diagnostic & l'attaque Bus CAN" },
  { id: "iso", label: "Appliquer la norme ISO/SAE 21434 (TARA)" },
  { id: "cert", label: "Valider mon attestation de compétences" },
];

const getStorageKey = (userId?: string) => userId ? `autosec-profile-onboarding-${userId}` : "autosec-profile-onboarding-guest";

function CyberMascot() {
  return (
    <svg width="58" height="58" viewBox="0 0 64 64" aria-hidden="true" style={{ flexShrink: 0 }}>
      <defs>
        <radialGradient id="mascotGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#a3e635" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#a3e635" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="34" r="28" fill="url(#mascotGlow)" />
      <path
        d="M14 26c4-8 14-12 24-10 8 2 14 8 14 17 0 10-8 17-19 17-9 0-16-5-18-13-2-3-5-4-7-3 2-4 4-6 6-8z"
        fill="#84cc16"
      />
      <ellipse cx="34" cy="34" rx="14" ry="10" fill="#09111e" />
      <circle cx="29" cy="34" r="3.2" fill="#f8fafc" />
      <circle cx="39" cy="34" r="3.2" fill="#f8fafc" />
      <circle cx="30" cy="33.5" r="1.2" fill="#09111e" />
      <circle cx="40" cy="33.5" r="1.2" fill="#09111e" />
    </svg>
  );
}

export default function AccountSecurityPanel() {
  const router = useRouter();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [checking, setChecking] = useState(true);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [wizardOpen, setWizardOpen] = useState(true);
  const [onboarding, setOnboarding] = useState<OnboardingData>({
    role: "",
    level: "",
    goal: "",
  });

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let active = true;

    try {
      const saved = window.localStorage.getItem(getStorageKey(undefined));
      if (saved) {
        const parsed = JSON.parse(saved) as OnboardingData;
        if (parsed.role) {
          setOnboarding(parsed);
        }
      }
    } catch {
      // Ignorer
    }

    getActiveSession().then((s) => {
      if (!active) return;
      setSession(s);
      if (s) {
        setFullName(s.fullName);
        setEmail(s.email);
        try {
          const userSaved = window.localStorage.getItem(getStorageKey(s.id));
          if (userSaved) setOnboarding(JSON.parse(userSaved));
          else setOnboarding({ role: "", level: "", goal: "" });
        } catch {}
      }
      setChecking(false);
    });

    if (supabase) {
      supabase.auth.getUser().then(({ data }) => {
        const meta = data.user?.user_metadata as Partial<OnboardingData> | undefined;
        if (meta?.role && active) {
          const synced: OnboardingData = {
            role: meta.role,
            level: meta.level || "",
            goal: meta.goal || "",
          };
          setOnboarding(synced);
          window.localStorage.setItem(getStorageKey(data.user?.id), JSON.stringify(synced));
        }
      });

      const { data: listener } = supabase.auth.onAuthStateChange((_event, authSession) => {
        if (!active) return;
        const updated = authSession ? mapUserToSession(authSession.user) : null;
        setSession(updated);
        if (updated) {
          setFullName(updated.fullName);
          setEmail(updated.email);
        }
      });

      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, []);

  async function persistOnboarding(next: OnboardingData) {
    setOnboarding(next);
    try {
      window.localStorage.setItem(getStorageKey(session?.id), JSON.stringify(next));
    } catch {
      // Ignorer
    }
    if (supabase && session) {
      await supabase.auth.updateUser({
        data: {
          role: next.role,
          level: next.level,
          goal: next.goal,
        },
      });
    }
  }

  function handleSelectRole(label: string) {
    const next = { ...onboarding, role: label };
    persistOnboarding(next);
    setStep(2);
  }

  function handleSelectLevel(label: string) {
    const next = { ...onboarding, level: label };
    persistOnboarding(next);
    setStep(3);
  }

  function handleSelectGoal(label: string) {
    const next = { ...onboarding, goal: label };
    persistOnboarding(next);
    setWizardOpen(false);
  }

  async function handleLogout() {
    await logoutAccount();
    try { window.localStorage.removeItem(getStorageKey(session?.id)); } catch {}
    setSession(null);
    router.push("/auth?mode=login");
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSaving(true);
    setFeedback(null);

    const res = await updateAccountCredentials({
      fullName: fullName !== session.fullName ? fullName : undefined,
      newEmail: email !== session.email ? email : undefined,
      newPassword: newPassword || undefined,
    });

    setSaving(false);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
      return;
    }

    setNewPassword("");
    const refreshed = await getActiveSession();
    if (refreshed) setSession(refreshed);
    setFeedback({ ok: true, text: res.message });
  }

  const progressPct = wizardOpen ? (step === 1 ? 33 : step === 2 ? 66 : 100) : 100;
  const displayName = session?.fullName || "Étudiant AutoSec";

  return (
    <div style={starryCanvasStyle}>
      {/* Barre supérieure façon TryHackMe */}
      <div
        style={{
          maxWidth: "1140px",
          margin: "0 auto",
          padding: "1.4rem 1.25rem 0.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
          <svg width="36" height="28" viewBox="0 0 48 36" fill="none" stroke="#f8fafc" strokeWidth="2.2">
            <path d="M13 28h23a8 8 0 0 0 1.4-15.88A11 11 0 0 0 16 10a9 9 0 0 0-3 18z" />
          </svg>
          <div style={{ lineHeight: 1.05, fontWeight: 800, color: "#f8fafc", fontSize: "0.95rem" }}>
            <div>AutoSec</div>
            <div style={{ color: "#a3e635" }}>Academy</div>
          </div>
        </div>

        {/* Barre de progression horizontale */}
        <div style={{ flex: "1 1 280px", maxWidth: "460px" }}>
          <div
            style={{
              height: "5px",
              borderRadius: "999px",
              background: "rgba(148, 163, 184, 0.22)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: "100%",
                background: "#a3e635",
                transition: "width 0.35s ease",
              }}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          {!wizardOpen && (
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setWizardOpen(true);
              }}
              style={ghostChipStyle}
            >
              ↻ Modifier mon profil
            </button>
          )}
          <Link href="/profile" style={ghostChipStyle}>
            Attestation →
          </Link>
        </div>
      </div>

      {/* VUE 1 : ONBOARDING INTERACTIF STYLE TRYHACKME */}
      {wizardOpen ? (
        <div
          style={{
            maxWidth: "1140px",
            margin: "0 auto",
            padding: "2rem 1.25rem 3.5rem",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))",
            gap: "2.5rem",
            alignItems: "center",
          }}
        >
          {/* Colonne gauche : Mascotte + Bulle + Cartes à icônes bleues */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.6rem" }}>
              <CyberMascot />
              <div
                style={{
                  background: "#162338",
                  border: "1px solid rgba(148, 163, 184, 0.18)",
                  borderRadius: "14px",
                  padding: "1.1rem 1.35rem",
                  color: "#f8fafc",
                  fontSize: "1.2rem",
                  fontWeight: 600,
                  lineHeight: 1.4,
                  boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
                }}
              >
                {step === 1 && "Quelle est la meilleure façon de vous décrire en ce moment ?"}
                {step === 2 && "Quel est votre niveau actuel en bus CAN & systèmes embarqués ?"}
                {step === 3 && "Quel est votre objectif principal sur AutoSec Academy ?"}
              </div>
            </div>

            {step === 1 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                  gap: "0.85rem",
                }}
              >
                {ROLE_OPTIONS.map((item) => {
                  const selected = onboarding.role === item.label;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectRole(item.label)}
                      style={thmOptionCardStyle(selected)}
                    >
                      <span style={blueIconBoxStyle}>{item.icon}</span>
                      <span style={{ textAlign: "left", lineHeight: 1.35 }}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 2 && (
              <div style={{ display: "grid", gap: "0.8rem" }}>
                {LEVEL_OPTIONS.map((item) => {
                  const selected = onboarding.level === item.label;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectLevel(item.label)}
                      style={thmOptionCardStyle(selected)}
                    >
                      <span style={blueIconBoxStyle}>
                        <span style={{ color: "#60a5fa", fontWeight: 800, fontSize: "0.85rem" }}>◈</span>
                      </span>
                      <span style={{ textAlign: "left" }}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 3 && (
              <div style={{ display: "grid", gap: "0.8rem" }}>
                {GOAL_OPTIONS.map((item) => {
                  const selected = onboarding.goal === item.label;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectGoal(item.label)}
                      style={thmOptionCardStyle(selected)}
                    >
                      <span style={blueIconBoxStyle}>
                        <span style={{ color: "#a3e635", fontWeight: 800, fontSize: "0.9rem" }}>✓</span>
                      </span>
                      <span style={{ textAlign: "left" }}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "1.25rem",
              }}
            >
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                  style={ghostChipStyle}
                >
                  ← Étape précédente
                </button>
              ) : (
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>Étape {step} sur 3</span>
              )}

              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#94a3b8",
                  fontSize: "0.84rem",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Passer au tableau de bord du profil →
              </button>
            </div>
          </div>

          {/* Colonne droite : Ordinateur portable réaliste avec aperçu live */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div
              style={{
                width: "100%",
                maxWidth: "490px",
                background: "#070b12",
                border: "2px solid #263244",
                borderRadius: "16px 16px 4px 4px",
                padding: "0.85rem",
                boxShadow: "0 25px 60px rgba(0, 0, 0, 0.65)",
              }}
            >
              {/* Caméra webcam */}
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "0.6rem" }}>
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "999px",
                    background: "#334155",
                  }}
                />
              </div>

              {/* Écran de l'ordinateur portable */}
              <div
                style={{
                  minHeight: "265px",
                  borderRadius: "10px",
                  background: "linear-gradient(145deg, #0c1626 0%, #09101b 100%)",
                  border: "1px solid rgba(148, 163, 184, 0.14)",
                  padding: "1.25rem",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "1rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        borderRadius: "10px",
                        background: "rgba(163, 230, 53, 0.16)",
                        border: "1px solid rgba(163, 230, 53, 0.45)",
                        color: "#a3e635",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 800,
                        fontSize: "1.1rem",
                      }}
                    >
                      {displayName.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ color: "#f8fafc", fontWeight: 700, fontSize: "0.98rem" }}>
                        {displayName}
                      </div>
                      <div style={{ color: "#64748b", fontSize: "0.78rem" }}>
                        {session?.email || "Mode aperçu • Connectez-vous pour synchroniser"}
                      </div>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: "0.7rem",
                      padding: "0.2rem 0.55rem",
                      borderRadius: "999px",
                      background: "rgba(96, 165, 250, 0.14)",
                      color: "#60a5fa",
                      fontWeight: 700,
                    }}
                  >
                    LIVE PREVIEW
                  </span>
                </div>

                <div style={{ display: "grid", gap: "0.55rem", fontSize: "0.84rem" }}>
                  <div style={laptopRowStyle}>
                    <span style={{ color: "#64748b" }}>Profil :</span>
                    <span style={{ color: "#e2e8f0", fontWeight: 600 }}>
                      {onboarding.role || "Sélectionnez votre profil à gauche..."}
                    </span>
                  </div>
                  <div style={laptopRowStyle}>
                    <span style={{ color: "#64748b" }}>Niveau :</span>
                    <span style={{ color: "#e2e8f0", fontWeight: 600 }}>
                      {onboarding.level || "En attente de sélection"}
                    </span>
                  </div>
                  <div style={laptopRowStyle}>
                    <span style={{ color: "#64748b" }}>Objectif :</span>
                    <span style={{ color: "#a3e635", fontWeight: 600 }}>
                      {onboarding.goal || "Parcours Cybersécurité Automobile"}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: "0.76rem",
                    color: "#94a3b8",
                    background: "rgba(2, 6, 23, 0.65)",
                    padding: "0.55rem 0.75rem",
                    borderRadius: "7px",
                    border: "1px solid rgba(148, 163, 184, 0.12)",
                  }}
                >
                  <span style={{ color: "#a3e635" }}>root@autosec:~#</span>{" "}
                  {onboarding.role
                    ? `profil configuré → prêt pour les labs SocketCAN & ISO 21434`
                    : `en attente de configuration utilisateur...`}
                </div>
              </div>
            </div>

            {/* Base aluminium du PC portable */}
            <div
              style={{
                width: "106%",
                maxWidth: "530px",
                height: "14px",
                background: "linear-gradient(180deg, #475569 0%, #1e293b 100%)",
                borderRadius: "0 0 14px 14px",
                display: "flex",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: "76px",
                  height: "4px",
                  background: "#0f172a",
                  borderRadius: "0 0 6px 6px",
                }}
              />
            </div>
          </div>
        </div>
      ) : (
        /* VUE 2 : PROFIL COMPLET & PARAMÈTRES DU COMPTE DANS LE MÊME THÈME */
        <div
          style={{
            maxWidth: "980px",
            margin: "0 auto",
            padding: "1.75rem 1.25rem 3.5rem",
            display: "grid",
            gap: "1.35rem",
          }}
        >
          {/* Carte d'identité Cyber */}
          <section
            style={{
              background: "rgba(19, 30, 49, 0.88)",
              border: "1px solid rgba(163, 230, 53, 0.3)",
              borderRadius: "16px",
              padding: "1.6rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1.2rem",
              boxShadow: "0 18px 40px rgba(0, 0, 0, 0.4)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "1.1rem", flexWrap: "wrap" }}>
              <div
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, #a3e635 0%, #34d399 100%)",
                  color: "#09111e",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 900,
                  fontSize: "1.55rem",
                }}
              >
                {displayName.slice(0, 1).toUpperCase()}
              </div>

              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                  <h1 style={{ margin: 0, fontSize: "1.45rem", color: "#f8fafc" }}>{displayName}</h1>
                  {session && (
                    <span
                      style={{
                        fontSize: "0.72rem",
                        padding: "0.2rem 0.6rem",
                        borderRadius: "999px",
                        background: "rgba(96, 165, 250, 0.16)",
                        color: "#60a5fa",
                        fontWeight: 700,
                        textTransform: "uppercase",
                      }}
                    >
                      Connecté via{" "}
                      {session.provider === "linkedin_oidc"
                        ? "LinkedIn"
                        : session.provider === "google"
                        ? "Google"
                        : session.provider}
                    </span>
                  )}
                </div>

                <p style={{ margin: "0.25rem 0 0.6rem 0", color: "#94a3b8", fontSize: "0.92rem" }}>
                  {session?.email || "Non connecté — connectez-vous pour sauvegarder en ligne"}
                </p>

                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {onboarding.role && <span style={tagPillStyle}>{onboarding.role}</span>}
                  {onboarding.level && <span style={tagPillStyle}>{onboarding.level}</span>}
                  {onboarding.goal && (
                    <span style={{ ...tagPillStyle, borderColor: "rgba(163, 230, 53, 0.4)", color: "#a3e635" }}>
                      🎯 {onboarding.goal}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {session ? (
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  padding: "0.68rem 1.15rem",
                  borderRadius: "10px",
                  border: "1px solid rgba(248, 113, 113, 0.5)",
                  background: "rgba(239, 68, 68, 0.14)",
                  color: "#fca5a5",
                  fontWeight: 700,
                  fontSize: "0.9rem",
                  cursor: "pointer",
                }}
              >
                Se déconnecter
              </button>
            ) : (
              <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
                <Link
                  href="/auth?mode=login"
                  style={{
                    padding: "0.68rem 1.15rem",
                    borderRadius: "10px",
                    background: "#a3e635",
                    color: "#09111e",
                    fontWeight: 800,
                    textDecoration: "none",
                    fontSize: "0.9rem",
                  }}
                >
                  Se connecter
                </Link>
                <Link
                  href="/auth?mode=signup"
                  style={{
                    padding: "0.68rem 1.15rem",
                    borderRadius: "10px",
                    border: "1px solid rgba(148, 163, 184, 0.3)",
                    color: "#f8fafc",
                    fontWeight: 600,
                    textDecoration: "none",
                    fontSize: "0.9rem",
                  }}
                >
                  Créer un compte
                </Link>
              </div>
            )}
          </section>

          {/* Formulaire de gestion des identifiants (affiché si connecté) */}
          {!checking && session && (
            <section
              style={{
                background: "rgba(19, 30, 49, 0.88)",
                border: "1px solid rgba(148, 163, 184, 0.18)",
                borderRadius: "16px",
                padding: "1.6rem",
              }}
            >
              <h2 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem", color: "#f8fafc" }}>
                Informations personnelles & Sécurité
              </h2>

              <form
                onSubmit={handleUpdate}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "1rem",
                }}
              >
                <label style={{ display: "grid", gap: "0.4rem", fontSize: "0.85rem", color: "#cbd5e1" }}>
                  <span>Nom complet</span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    style={darkInputStyle}
                  />
                </label>

                <label style={{ display: "grid", gap: "0.4rem", fontSize: "0.85rem", color: "#cbd5e1" }}>
                  <span>Adresse e-mail</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={darkInputStyle}
                  />
                </label>

                <label style={{ display: "grid", gap: "0.4rem", fontSize: "0.85rem", color: "#cbd5e1" }}>
                  <span>Nouveau mot de passe (facultatif)</span>
                  <input
                    type="password"
                    placeholder="6 caractères minimum"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    style={darkInputStyle}
                  />
                </label>

                <div style={{ display: "flex", alignItems: "flex-end" }}>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      width: "100%",
                      padding: "0.75rem 1rem",
                      borderRadius: "10px",
                      border: "none",
                      background: "#a3e635",
                      color: "#09111e",
                      fontWeight: 800,
                      cursor: saving ? "wait" : "pointer",
                    }}
                  >
                    {saving ? "Enregistrement..." : "Mettre à jour mes infos"}
                  </button>
                </div>
              </form>

              {feedback && (
                <p
                  className={feedback.ok ? "feedback success" : "feedback error"}
                  style={{ marginTop: "0.9rem", marginBottom: 0 }}
                >
                  {feedback.text}
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

const starryCanvasStyle: React.CSSProperties = {
  minHeight: "calc(100vh - 64px)",
  backgroundColor: "#08101c",
  backgroundImage: `
    radial-gradient(1px 1px at 12% 18%, rgba(255,255,255,0.45) 50%, transparent 100%),
    radial-gradient(1.5px 1.5px at 28% 72%, rgba(255,255,255,0.3) 50%, transparent 100%),
    radial-gradient(1px 1px at 46% 24%, rgba(255,255,255,0.4) 50%, transparent 100%),
    radial-gradient(1.5px 1.5px at 68% 15%, rgba(163,230,53,0.45) 50%, transparent 100%),
    radial-gradient(1px 1px at 84% 58%, rgba(255,255,255,0.35) 50%, transparent 100%),
    radial-gradient(1px 1px at 91% 22%, rgba(96,165,250,0.45) 50%, transparent 100%),
    radial-gradient(ellipse at top, #112138 0%, #08101c 68%)
  `,
};

function thmOptionCardStyle(selected: boolean): React.CSSProperties {
  return {
    display: "flex",
    alignItems: "center",
    gap: "0.85rem",
    padding: "0.95rem 1rem",
    borderRadius: "12px",
    border: selected
      ? "1.5px solid #a3e635"
      : "1px solid rgba(148, 163, 184, 0.16)",
    background: selected ? "rgba(163, 230, 53, 0.08)" : "#131e31",
    color: "#f8fafc",
    fontWeight: 600,
    fontSize: "0.94rem",
    cursor: "pointer",
    boxShadow: "0 8px 20px rgba(0, 0, 0, 0.25)",
  };
}

const blueIconBoxStyle: React.CSSProperties = {
  width: "36px",
  height: "36px",
  borderRadius: "9px",
  background: "rgba(59, 130, 246, 0.14)",
  border: "1px solid rgba(96, 165, 250, 0.28)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const laptopRowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: "0.75rem",
  padding: "0.45rem 0.65rem",
  borderRadius: "7px",
  background: "rgba(19, 30, 49, 0.7)",
};

const ghostChipStyle: React.CSSProperties = {
  padding: "0.45rem 0.85rem",
  borderRadius: "8px",
  border: "1px solid rgba(148, 163, 184, 0.24)",
  background: "rgba(19, 30, 49, 0.75)",
  color: "#e2e8f0",
  fontSize: "0.82rem",
  fontWeight: 600,
  textDecoration: "none",
  cursor: "pointer",
};

const tagPillStyle: React.CSSProperties = {
  fontSize: "0.78rem",
  padding: "0.28rem 0.68rem",
  borderRadius: "999px",
  border: "1px solid rgba(96, 165, 250, 0.35)",
  background: "rgba(15, 23, 42, 0.65)",
  color: "#cbd5e1",
  fontWeight: 600,
};

const darkInputStyle: React.CSSProperties = {
  padding: "0.72rem 0.88rem",
  borderRadius: "10px",
  border: "1px solid rgba(148, 163, 184, 0.22)",
  background: "#0d1726",
  color: "#f8fafc",
  fontSize: "0.92rem",
};
