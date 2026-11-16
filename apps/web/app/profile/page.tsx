"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { labs } from "../../data/labs";

type CertificateConfig = {
  fullName: string;
  institution: string;
  specialty: string;
  issueDate: string;
  showLabsList: boolean;
  showDomainScores: boolean;
};

const todayFormatted = () =>
  new Date().toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

export default function ProfilePage() {
  const [config, setConfig] = useState<CertificateConfig>({
    fullName: "",
    institution: "",
    specialty: "Cybersécurité Automobile & Systèmes Embarqués",
    issueDate: todayFormatted(),
    showLabsList: true,
    showDomainScores: true,
  });

  const [showCertificateBuilder, setShowCertificateBuilder] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [validatedFlags, setValidatedFlags] = useState<string[]>([]);
  const [completedModuleIds, setCompletedModuleIds] = useState<number[]>([]);

  useEffect(() => {
    try {
      const rawCert = window.localStorage.getItem("auto-sec-certificate-config");
      if (rawCert) {
        const parsed = JSON.parse(rawCert) as Partial<CertificateConfig>;
        setConfig((prev) => ({
          ...prev,
          ...parsed,
          issueDate: parsed.issueDate || todayFormatted(),
        }));
      }

      // Récupération des flags validés
      const collectedFlags = new Set<string>();
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key) continue;
        const val = window.localStorage.getItem(key) ?? "";
        const matches = val.match(/FLAG\{[^}]+\}/g);
        if (matches) matches.forEach((f) => collectedFlags.add(f));
      }
      setValidatedFlags([...collectedFlags]);

      // Récupération des modules complétés
      const completed = new Set<number>();
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key || !key.toLowerCase().includes("progress")) continue;
        try {
          const parsed = JSON.parse(window.localStorage.getItem(key) ?? "{}");
          if (Array.isArray(parsed)) {
            parsed.forEach((item) => {
              if (item?.status === "completed" && typeof item.module_id === "number") {
                completed.add(item.module_id);
              }
            });
          } else if (parsed && typeof parsed === "object") {
            Object.entries(parsed).forEach(([k, v]) => {
              const entry = v as { status?: string };
              if (entry?.status === "completed" || v === "completed" || v === true) {
                const num = Number(k);
                if (!Number.isNaN(num)) completed.add(num);
              }
            });
          }
        } catch {
          // Ignorer les entrées non JSON
        }
      }
      setCompletedModuleIds([...completed]);
    } catch {
      // Fallback silencieux
    }
  }, []);

  const completedLabs = useMemo(
    () => labs.filter((lab) => validatedFlags.includes(lab.flag)),
    [validatedFlags]
  );

  const totalLabPoints = useMemo(
    () => completedLabs.reduce((sum, lab) => sum + lab.points, 0),
    [completedLabs]
  );

  const totalModulesCount = 15;
  const globalPercent = Math.min(
    100,
    Math.round(
      ((completedModuleIds.length + completedLabs.length) /
        (totalModulesCount + labs.length)) *
        100
    )
  );

  const radarAxes = useMemo(() => {
    const scoreByCategory = (categories: string[]) => {
      const catLabs = labs.filter((l) => categories.includes(l.category));
      if (catLabs.length === 0) return 0;
      const done = catLabs.filter((l) => validatedFlags.includes(l.flag)).length;
      return Math.min(100, Math.round((done / catLabs.length) * 100));
    };

    return [
      { label: "Réseaux & UDS", value: scoreByCategory(["Diagnostic UDS"]) },
      { label: "GRC & TARA", value: scoreByCategory(["GRC & TARA"]) },
      { label: "Pentest CAN", value: scoreByCategory(["Pentest CAN"]) },
      { label: "Reverse Firmware", value: scoreByCategory(["Reverse Engineering"]) },
      { label: "SIL/HIL & SecOC", value: scoreByCategory(["Validation SIL/HIL"]) },
    ];
  }, [validatedFlags]);

  const badges = useMemo(
    () => [
      {
        id: "recon",
        icon: "🛰️",
        name: "Analyste Bus CAN",
        description: "Valider un premier laboratoire ICSim / SocketCAN",
        unlocked: completedLabs.some((l) => l.category === "Pentest CAN"),
      },
      {
        id: "uds",
        icon: "🔐",
        name: "Spécialiste Diagnostic UDS",
        description: "Déverrouiller un ECU via ISO 14229 SecurityAccess",
        unlocked: completedLabs.some((l) => l.category === "Diagnostic UDS"),
      },
      {
        id: "tara",
        icon: "🛡️",
        name: "Architecte ISO/SAE 21434",
        description: "Compléter une analyse de risques TARA",
        unlocked: completedLabs.some((l) => l.category === "GRC & TARA"),
      },
      {
        id: "reverse",
        icon: "🔬",
        name: "Reverse Engineer Firmware",
        description: "Extraire une clé cryptographique d'un binaire ARM",
        unlocked: completedLabs.some((l) => l.category === "Reverse Engineering"),
      },
      {
        id: "silhil",
        icon: "⚡",
        name: "Ingénieur Validation SIL/HIL",
        description: "Neutraliser une attaque cyber-physique ou valider SecOC/OTA",
        unlocked: completedLabs.some((l) => l.category === "Validation SIL/HIL"),
      },
    ],
    [completedLabs]
  );

  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  const verificationCode = useMemo(() => {
    const base = `${config.fullName || "CANDIDAT"}-${completedLabs.length}-${totalLabPoints}`;
    let hash = 0;
    for (let i = 0; i < base.length; i++) {
      hash = (hash * 31 + base.charCodeAt(i)) >>> 0;
    }
    return `AUTOSEC-${new Date().getFullYear()}-${hash.toString(16).toUpperCase().padStart(6, "0")}`;
  }, [config.fullName, completedLabs.length, totalLabPoints]);

  function saveCertificateConfig(e?: React.FormEvent) {
    if (e) e.preventDefault();
    window.localStorage.setItem("auto-sec-certificate-config", JSON.stringify(config));
    setSavedNotice("Informations de l'attestation sauvegardées.");
    window.setTimeout(() => setSavedNotice(""), 3000);
  }

  function handlePrintCertificate() {
    saveCertificateConfig();
    window.setTimeout(() => window.print(), 100);
  }

  const radarPoints = radarAxes
    .map((axis, idx) => {
      const angle = (Math.PI * 2 * idx) / radarAxes.length - Math.PI / 2;
      const r = Math.max(10, (axis.value / 100) * 90);
      const x = 180 + r * Math.cos(angle);
      const y = 150 + r * Math.sin(angle);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const displayCandidateName = config.fullName.trim() || "Nom & Prénom à renseigner";

  return (
    <main className="container">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 12mm !important;
          }
          header, nav, .no-print, .profileHeader, .profileStats, .profileColumns, .profileSection > p, .profileSection > h2, .profileSection > form, .profileSection > div:not(#official-attestation-sheet) {
            display: none !important;
          }
          .container, .profileSection {
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            background: transparent !important;
            box-shadow: none !important;
          }
          #official-attestation-sheet {
            display: block !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 24px 30px !important;
            background: #ffffff !important;
            color: #0f172a !important;
            border: 3px double #0f172a !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
        }
      `}</style>

      <div
        className="no-print"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <Link className="backLink" href="/">
          ← Retour au parcours
        </Link>
        <button
          className="primaryButton"
          onClick={() => setShowCertificateBuilder((prev) => !prev)}
          type="button"
        >
          {showCertificateBuilder
            ? "Masquer l'éditeur d'attestation"
            : "Personnaliser & Télécharger l'Attestation (PDF)"}
        </button>
      </div>

      {savedNotice && <p className="feedback success">{savedNotice}</p>}

      {showCertificateBuilder && (
        <section
          className="profileSection"
          style={{
            marginTop: "1.2rem",
            marginBottom: "1.8rem",
            border: "1px solid rgba(34, 211, 238, 0.4)",
          }}
        >
          <p className="eyebrow">ÉDITEUR D&apos;ATTESTATION OFFICIELLE</p>
          <h2>Personnaliser les informations du document</h2>
          <p style={{ opacity: 0.85, marginBottom: "1rem" }}>
            Modifie librement les champs ci-dessous. Laisse un champ facultatif vide si tu ne souhaites pas qu&apos;il apparaisse sur le PDF.
          </p>

          <form
            onSubmit={saveCertificateConfig}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "0.9rem",
              marginBottom: "1.2rem",
            }}
          >
            <label style={{ display: "grid", gap: "0.3rem" }}>
              <span>Nom et Prénom (obligatoire)</span>
              <input
                placeholder="Ex : Sèozoumon Somé"
                value={config.fullName}
                onChange={(e) => setConfig({ ...config, fullName: e.target.value })}
                required
              />
            </label>

            <label style={{ display: "grid", gap: "0.3rem" }}>
              <span>Établissement / Organisme (facultatif)</span>
              <input
                placeholder="Laisser vide pour ne pas afficher"
                value={config.institution}
                onChange={(e) => setConfig({ ...config, institution: e.target.value })}
              />
            </label>

            <label style={{ display: "grid", gap: "0.3rem" }}>
              <span>Intitulé du parcours / Spécialité (facultatif)</span>
              <input
                placeholder="Laisser vide pour ne pas afficher"
                value={config.specialty}
                onChange={(e) => setConfig({ ...config, specialty: e.target.value })}
              />
            </label>

            <label style={{ display: "grid", gap: "0.3rem" }}>
              <span>Date de délivrance</span>
              <input
                value={config.issueDate}
                onChange={(e) => setConfig({ ...config, issueDate: e.target.value })}
              />
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                checked={config.showLabsList}
                onChange={(e) =>
                  setConfig({ ...config, showLabsList: e.target.checked })
                }
              />
              <span>Inclure la liste des laboratoires validés</span>
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                checked={config.showDomainScores}
                onChange={(e) =>
                  setConfig({ ...config, showDomainScores: e.target.checked })
                }
              />
              <span>Inclure le relevé de compétences par domaine</span>
            </label>
          </form>

          <div
            style={{
              display: "flex",
              gap: "0.8rem",
              flexWrap: "wrap",
              alignItems: "center",
              marginBottom: "1.4rem",
            }}
          >
            <button
              className="secondaryButton"
              onClick={() => saveCertificateConfig()}
              type="button"
            >
              Enregistrer mes informations
            </button>
            <button
              className="primaryButton"
              onClick={handlePrintCertificate}
              type="button"
            >
              Imprimer / Exporter uniquement l&apos;Attestation (PDF)
            </button>
            <small style={{ opacity: 0.75 }}>
              Astuce PDF : dans la fenêtre d&apos;impression, décoche « En-têtes et pieds de page » pour un rendu vierge sans URL.
            </small>
          </div>

          {/* FEUILLE D'ATTESTATION OFFICIELLE (SEUL ÉLÉMENT IMPRIMÉ) */}
          <div
            id="official-attestation-sheet"
            style={{
              background: "#ffffff",
              color: "#0f172a",
              padding: "2rem 2.4rem",
              borderRadius: "6px",
              border: "3px double #0f172a",
              maxWidth: "820px",
              margin: "0 auto",
              fontFamily: "Georgia, 'Times New Roman', serif",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                borderBottom: "2px solid #0f172a",
                paddingBottom: "0.9rem",
                marginBottom: "1.4rem",
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: "system-ui, sans-serif",
                    fontWeight: 800,
                    letterSpacing: "0.12em",
                    fontSize: "0.95rem",
                    color: "#0e7490",
                  }}
                >
                  AUTOSEC ACADEMY
                </div>
                <div
                  style={{
                    fontFamily: "system-ui, sans-serif",
                    fontSize: "0.75rem",
                    color: "#475569",
                  }}
                >
                  Plateforme de Formation Pratique en Cybersécurité Automobile & Embarquée
                </div>
              </div>
              <div
                style={{
                  textAlign: "right",
                  fontFamily: "monospace",
                  fontSize: "0.75rem",
                  color: "#334155",
                }}
              >
                <div>Réf : {verificationCode}</div>
                <div>Délivrée le : {config.issueDate}</div>
              </div>
            </div>

            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <h2
                style={{
                  fontSize: "1.55rem",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  margin: "0 0 0.4rem 0",
                  color: "#0f172a",
                }}
              >
                Attestation de Compétences Pratiques
              </h2>
              {config.specialty.trim() && (
                <p
                  style={{
                    fontFamily: "system-ui, sans-serif",
                    fontSize: "0.95rem",
                    fontWeight: 600,
                    color: "#0e7490",
                    margin: 0,
                  }}
                >
                  {config.specialty.trim()}
                </p>
              )}
            </div>

            <div
              style={{
                textAlign: "center",
                marginBottom: "1.5rem",
                lineHeight: 1.6,
              }}
            >
              <p style={{ margin: "0 0 0.4rem 0", fontSize: "1rem" }}>
                Il est attesté que
              </p>
              <div
                style={{
                  fontSize: "1.7rem",
                  fontWeight: 700,
                  color: "#0f172a",
                  borderBottom: "1px solid #cbd5e1",
                  display: "inline-block",
                  padding: "0.15rem 1.8rem",
                  marginBottom: "0.4rem",
                }}
              >
                {displayCandidateName}
              </div>
              {config.institution.trim() && (
                <p
                  style={{
                    margin: "0.2rem 0 0 0",
                    fontFamily: "system-ui, sans-serif",
                    fontSize: "0.9rem",
                    color: "#334155",
                  }}
                >
                  {config.institution.trim()}
                </p>
              )}
              <p
                style={{
                  margin: "0.8rem auto 0 auto",
                  maxWidth: "650px",
                  fontSize: "0.95rem",
                  color: "#1e293b",
                }}
              >
                a validé avec succès les épreuves pratiques sur environnement simulé
                conformément aux référentiels{" "}
                <strong>ISO/SAE 21434</strong>, <strong>ISO 14229 (UDS)</strong> et{" "}
                <strong>ISO 26262</strong>, totalisant{" "}
                <strong>{totalLabPoints} points d&apos;audit</strong> ({completedLabs.length}/{labs.length} laboratoires validés).
              </p>
            </div>

            {config.showDomainScores && (
              <div style={{ marginBottom: "1.3rem" }}>
                <h3
                  style={{
                    fontFamily: "system-ui, sans-serif",
                    fontSize: "0.82rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#334155",
                    borderBottom: "1px solid #cbd5e1",
                    paddingBottom: "0.25rem",
                    marginBottom: "0.6rem",
                  }}
                >
                  Évaluation par domaine technique
                </h3>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(5, 1fr)",
                    gap: "0.5rem",
                    fontFamily: "system-ui, sans-serif",
                    fontSize: "0.78rem",
                    textAlign: "center",
                  }}
                >
                  {radarAxes.map((axis) => (
                    <div
                      key={axis.label}
                      style={{
                        border: "1px solid #cbd5e1",
                        padding: "0.45rem 0.3rem",
                        borderRadius: "4px",
                        background: "#f8fafc",
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#0e7490" }}>
                        {axis.value}%
                      </div>
                      <div style={{ color: "#334155", marginTop: "0.15rem" }}>
                        {axis.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {config.showLabsList && (
              <div style={{ marginBottom: "1.4rem" }}>
                <h3
                  style={{
                    fontFamily: "system-ui, sans-serif",
                    fontSize: "0.82rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#334155",
                    borderBottom: "1px solid #cbd5e1",
                    paddingBottom: "0.25rem",
                    marginBottom: "0.6rem",
                  }}
                >
                  Travaux pratiques et audits validés
                </h3>
                {completedLabs.length === 0 ? (
                  <p
                    style={{
                      fontFamily: "system-ui, sans-serif",
                      fontSize: "0.85rem",
                      color: "#64748b",
                      fontStyle: "italic",
                    }}
                  >
                    Aucun laboratoire validé à ce jour.
                  </p>
                ) : (
                  <ul
                    style={{
                      listStyle: "none",
                      padding: 0,
                      margin: 0,
                      fontFamily: "system-ui, sans-serif",
                      fontSize: "0.83rem",
                      display: "grid",
                      gap: "0.35rem",
                    }}
                  >
                    {completedLabs.map((lab) => (
                      <li
                        key={lab.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          borderBottom: "1px dashed #e2e8f0",
                          paddingBottom: "0.25rem",
                        }}
                      >
                        <span>
                          ✓ <strong>{lab.title}</strong> ({lab.category})
                        </span>
                        <span style={{ fontWeight: 600, color: "#0e7490" }}>
                          +{lab.points} pts
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                marginTop: "1.6rem",
                paddingTop: "0.8rem",
                borderTop: "1px solid #cbd5e1",
                fontFamily: "system-ui, sans-serif",
                fontSize: "0.75rem",
                color: "#475569",
              }}
            >
              <div>
                <div>Document généré par AutoSec Academy</div>
                <div>Vérification d&apos;authenticité : {verificationCode}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 700, color: "#0f172a" }}>
                  Validation Technique & CTF
                </div>
                <div>Score cumulé : {totalLabPoints} points</div>
              </div>
            </div>
          </div>
        </section>
      )}

      <header className="profileHeader">
        <div className="avatar">
          {(config.fullName.trim() || "A").slice(0, 1).toUpperCase()}
        </div>
        <div>
          <p className="eyebrow">ESPACE ÉTUDIANT · TABLEAU DE BORD</p>
          <h1>{config.fullName.trim() || "Mon Espace Compétences"}</h1>
          <p>
            {[config.specialty.trim(), config.institution.trim()]
              .filter(Boolean)
              .join(" — ") || "Suivi de progression et preuves d'audit"}
          </p>
        </div>
      </header>

      <section className="profileStats">
        <div className="profileStat">
          <strong>{globalPercent}%</strong>
          <span>progression globale</span>
        </div>
        <div className="profileStat">
          <strong>
            {completedLabs.length}/{labs.length}
          </strong>
          <span>laboratoires validés</span>
        </div>
        <div className="profileStat">
          <strong>
            {unlockedBadgesCount}/{badges.length}
          </strong>
          <span>badges débloqués</span>
        </div>
        <div className="profileStat">
          <strong>{totalLabPoints}</strong>
          <span>points d&apos;audit</span>
        </div>
      </section>

      <div className="profileColumns">
        <section className="profileSection">
          <p className="eyebrow">MATRICE DE COMPÉTENCES</p>
          <h2>Radar Cybersécurité Automobile</h2>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              padding: "1rem 0",
            }}
          >
            <svg
              viewBox="0 0 360 300"
              style={{ width: "100%", maxWidth: "370px", height: "auto" }}
            >
              {[25, 50, 75, 100].map((level) => {
                const pts = radarAxes
                  .map((_, idx) => {
                    const angle =
                      (Math.PI * 2 * idx) / radarAxes.length - Math.PI / 2;
                    const r = (level / 100) * 90;
                    return `${(180 + r * Math.cos(angle)).toFixed(1)},${(
                      150 +
                      r * Math.sin(angle)
                    ).toFixed(1)}`;
                  })
                  .join(" ");
                return (
                  <polygon
                    key={level}
                    points={pts}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.2)"
                    strokeWidth="1"
                  />
                );
              })}
              {radarAxes.map((axis, idx) => {
                const angle =
                  (Math.PI * 2 * idx) / radarAxes.length - Math.PI / 2;
                const x2 = 180 + 90 * Math.cos(angle);
                const y2 = 150 + 90 * Math.sin(angle);
                const lx = 180 + 122 * Math.cos(angle);
                const ly = 150 + 114 * Math.sin(angle);
                return (
                  <g key={axis.label}>
                    <line
                      x1="180"
                      y1="150"
                      x2={x2}
                      y2={y2}
                      stroke="rgba(148, 163, 184, 0.25)"
                    />
                    <text
                      x={lx}
                      y={ly}
                      fill="#cbd5e1"
                      fontSize="9.5"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {axis.label} ({axis.value}%)
                    </text>
                  </g>
                );
              })}
              <polygon
                points={radarPoints}
                fill="rgba(34, 211, 238, 0.25)"
                stroke="#22d3ee"
                strokeWidth="2"
              />
            </svg>
          </div>
        </section>

        <section className="profileSection">
          <p className="eyebrow">CERTIFICATIONS & RÉCOMPENSES</p>
          <h2>Collection de badges</h2>
          <div className="profileBadges">
            {badges.map((badge) => (
              <div
                className="profileBadge"
                key={badge.id}
                style={{ opacity: badge.unlocked ? 1 : 0.45 }}
              >
                <span>{badge.unlocked ? badge.icon : "🔒"}</span>
                <div>
                  <strong>{badge.name}</strong>
                  <small>{badge.description}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="profileSection" style={{ marginTop: "1.5rem" }}>
        <p className="eyebrow">PREUVES D&apos;AUDIT VALIDÉES</p>
        <h2>Laboratoires complétés</h2>
        {completedLabs.length === 0 ? (
          <p className="feedback">
            Aucun flag validé pour le moment. Rends-toi dans{" "}
            <Link href="/labs">Laboratoires</Link> pour démarrer ton premier audit.
          </p>
        ) : (
          <div className="activityList">
            {completedLabs.map((lab) => (
              <Link className="activityItem" href={`/labs/${lab.id}`} key={lab.id}>
                <div>
                  <strong>{lab.title}</strong>
                  <span>
                    {lab.category} · {lab.difficulty} · +{lab.points} pts
                  </span>
                </div>
                <span className="available">✓ Validé</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
