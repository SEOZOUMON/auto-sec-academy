"use client";

import React from "react";

type VisualVariant =
  | "ee-arch"
  | "can-wave"
  | "can-frame"
  | "uds-seq"
  | "bus-compare"
  | "gw-filter"
  | "iso-vmodel"
  | "tara-matrix"
  | "vsoc-flow"
  | "socketcan-stack"
  | "hw-interfaces"
  | "entropy-curve"
  | "arm-memmap"
  | "secoc-ids-hil";

function resolveVariant(lessonId: string): VisualVariant {
  if (lessonId.startsWith("n1-ee")) return "ee-arch";
  if (lessonId === "n1-can-1" || lessonId === "n1-can-2") return "can-wave";
  if (lessonId.startsWith("n1-can")) return "can-frame";
  if (lessonId.startsWith("n1-diag")) return "uds-seq";
  if (lessonId.startsWith("n1-bus")) return "bus-compare";
  if (lessonId.startsWith("n1-gw")) return "gw-filter";

  if (lessonId.startsWith("n2-normes") || lessonId.startsWith("n2-unece")) return "iso-vmodel";
  if (lessonId.startsWith("n2-tara")) return "tara-matrix";
  if (lessonId.startsWith("n2-csms")) return "vsoc-flow";

  if (lessonId.startsWith("n3-linux") || lessonId.startsWith("n3-socketcan")) return "socketcan-stack";
  if (lessonId.startsWith("n3-attacks")) return "uds-seq";

  if (lessonId.startsWith("n4-if")) return "hw-interfaces";
  if (lessonId === "n4-fw-1") return "entropy-curve";
  if (lessonId.startsWith("n4-fw") || lessonId.startsWith("n4-sb")) return "arm-memmap";

  return "secoc-ids-hil";
}

const captions: Record<VisualVariant, string> = {
  "ee-arch": "Exemple de lecture d’une topologie E/E par domaines avec passerelle. Les liaisons et contrôles dépendent de l’architecture du véhicule.",
  "can-wave": "Figure — Chronogramme différentiel physique CAN_H / CAN_L (bit dominant 0 vs récessif 1) et terminaisons 120 Ω",
  "can-frame": "Figure — Anatomie bit-à-bit d’une trame CAN 2.0A Standard (ID 11 bits, arbitrage CSMA/CR, CRC-15 et bit ACK)",
  "uds-seq": "Figure — Diagramme de séquence diagnostique ISO 14229 (UDS) : Session étendue 0x10 et Challenge-Response 0x27 Seed & Key",
  "bus-compare": "Graphique — Comparaison débit, déterminisme et surface d’attaque des bus embarqués (LIN, CAN, CAN-FD, FlexRay, Ethernet)",
  "gw-filter": "Figure — Mécanisme de filtrage et d’inspection d’une passerelle centrale (CGW) entre la prise OBD-II et le bus Powertrain",
  "iso-vmodel": "Figure — Cycle en V de co-ingénierie Cybersécurité (ISO/SAE 21434 · CAL 1–4) et Sûreté Fonctionnelle (ISO 26262 · ASIL)",
  "tara-matrix": "Matrice — Évaluation des risques TARA (ISO/SAE 21434 Clause 15) : croisement Impact (S/F/O/P) × Attack Feasibility",
  "vsoc-flow": "Figure — Pipeline de surveillance flotte (IDPS embarqué → TCU mTLS → VSOC SIEM) et correctif OTA signé (UNECE R156)",
  "socketcan-stack": "Figure — Architecture noyau Linux SocketCAN (vcan0 / can0) et outillage d’analyse (candump, cansend, isotp, python-can)",
  "hw-interfaces": "Figure — Cartographie des interfaces matérielles sur PCB d’ECU : console UART 3.3V, debug ARM SWD/JTAG et Flash SPI SOIC-8",
  "entropy-curve": "Courbe — Analyse d’entropie Binwalk d’un binaire firmware (0.0 à 1.0) : identification des sections en clair vs chiffrées",
  "arm-memmap": "Figure — Cartographie mémoire ARM Cortex-M (Flash 0x08000000 / SRAM 0x20000000) et chaîne de confiance Secure Boot",
  "secoc-ids-hil": "Graphe & Architecture — Trame authentifiée AUTOSAR SecOC, courbe de détection IDS (Δt) et banc Desk-HIL Renode/Zephyr",
};

export default function LessonVisual({ lessonId }: { lessonId: string }) {
  const variant = resolveVariant(lessonId);

  return (
    <figure
      style={{
        margin: "1.1rem 0",
        padding: "0.95rem",
        borderRadius: "10px",
        background: "#07111a",
        border: "1px solid rgba(34, 211, 238, 0.25)",
      }}
    >
      <div style={{ width: "100%", overflowX: "auto" }}>
        <svg
          viewBox="0 0 760 250"
          role="img"
          aria-label={captions[variant]}
          style={{ width: "100%", minWidth: "560px", height: "auto", display: "block" }}
        >
          <defs>
            <pattern id="grid-bg" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.07)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="760" height="250" rx="8" fill="#091522" />
          <rect width="760" height="250" rx="8" fill="url(#grid-bg)" />

          {variant === "ee-arch" && (
            <g fontFamily="system-ui, sans-serif">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700">TOPOLOGIE E/E MULTI-DOMAINES &amp; PASSERELLE CENTRALE (CGW)</text>

              {/* Central Gateway */}
              <rect x="295" y="88" width="170" height="74" rx="8" fill="#0f2942" stroke="#22d3ee" strokeWidth="2" />
              <text x="380" y="116" fill="#f8fafc" fontSize="13" fontWeight="700" textAnchor="middle">Passerelle CGW</text>
              <text x="380" y="135" fill="#38bdf8" fontSize="10" textAnchor="middle">Routage des flux</text>
              <text x="380" y="150" fill="#94a3b8" fontSize="9.5" textAnchor="middle">Contrôles selon configuration</text>

              {/* Left: Powertrain & Chassis */}
              <rect x="24" y="42" width="190" height="58" rx="6" fill="#132318" stroke="#84cc16" strokeWidth="1.5" />
              <text x="119" y="65" fill="#bef264" fontSize="11.5" fontWeight="700" textAnchor="middle">Groupe motopropulseur</text>
              <text x="119" y="83" fill="#cbd5e1" fontSize="10" textAnchor="middle">Gestion moteur ou batterie</text>
              <line x1="214" y1="71" x2="295" y2="110" stroke="#84cc16" strokeWidth="2" />
              <text x="252" y="82" fill="#84cc16" fontSize="9" textAnchor="middle">CAN-FD</text>

              {/* Bottom Left: Body */}
              <rect x="24" y="154" width="190" height="58" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
              <text x="119" y="177" fill="#e2e8f0" fontSize="11.5" fontWeight="700" textAnchor="middle">Domaine Carrosserie (BCM)</text>
              <text x="119" y="195" fill="#94a3b8" fontSize="10" textAnchor="middle">Portes · Éclairage · LIN</text>
              <line x1="214" y1="183" x2="295" y2="142" stroke="#94a3b8" strokeWidth="2" />
              <text x="252" y="173" fill="#94a3b8" fontSize="9" textAnchor="middle">CAN-LS</text>

              {/* Right: ADAS */}
              <rect x="546" y="42" width="190" height="58" rx="6" fill="#172554" stroke="#60a5fa" strokeWidth="1.5" />
              <text x="641" y="65" fill="#93c5fd" fontSize="11.5" fontWeight="700" textAnchor="middle">Domaine ADAS / Autonomie</text>
              <text x="641" y="83" fill="#cbd5e1" fontSize="10" textAnchor="middle">Radar · Caméra · LiDAR</text>
              <line x1="465" y1="110" x2="546" y2="71" stroke="#60a5fa" strokeWidth="2" />
              <text x="506" y="82" fill="#60a5fa" fontSize="9" textAnchor="middle">100BASE-T1</text>

              {/* Bottom Right: Untrusted External */}
              <rect x="546" y="154" width="190" height="58" rx="6" fill="#3f151d" stroke="#f87171" strokeWidth="1.5" />
              <text x="641" y="177" fill="#fca5a5" fontSize="11.5" fontWeight="700" textAnchor="middle">Surface Externe (Non Fiable)</text>
              <text x="641" y="195" fill="#fecaca" fontSize="10" textAnchor="middle">Prise OBD-II · TCU 5G · IVI</text>
              <line x1="465" y1="142" x2="546" y2="183" stroke="#f87171" strokeWidth="2" strokeDasharray="5 3" />
              <text x="506" y="173" fill="#f87171" fontSize="9" textAnchor="middle">Filtré</text>
            </g>
          )}

          {variant === "can-wave" && (
            <g fontFamily="monospace">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">SIGNAUX DIFFÉRENTIELS CAN HIGH-SPEED (ISO 11898-2)</text>
              {/* Voltage axis */}
              <line x1="70" y1="45" x2="70" y2="210" stroke="#64748b" strokeWidth="1.5" />
              <line x1="70" y1="210" x2="720" y2="210" stroke="#64748b" strokeWidth="1.5" />
              <text x="62" y="65" fill="#94a3b8" fontSize="10" textAnchor="end">3.5 V</text>
              <text x="62" y="128" fill="#cbd5e1" fontSize="10" textAnchor="end">2.5 V</text>
              <text x="62" y="190" fill="#94a3b8" fontSize="10" textAnchor="end">1.5 V</text>
              <line x1="70" y1="125" x2="720" y2="125" stroke="rgba(148,163,184,0.3)" strokeDasharray="4 4" />

              {/* Bit columns */}
              {[0, 1, 2, 3, 4].map((i) => (
                <g key={i}>
                  <line x1={180 + i * 110} y1="45" x2={180 + i * 110} y2="210" stroke="rgba(148,163,184,0.18)" />
                  <text x={125 + i * 110} y="42" fill={i % 2 === 1 ? "#84cc16" : "#94a3b8"} fontSize="11" fontWeight="700" textAnchor="middle">
                    {i % 2 === 1 ? "Bit 0 (Dominant)" : "Bit 1 (Récessif)"}
                  </text>
                </g>
              ))}

              {/* CAN_H waveform */}
              <polyline
                fill="none"
                stroke="#22d3ee"
                strokeWidth="3"
                points="70,125 180,125 185,62 290,62 295,125 400,125 405,62 510,62 515,125 650,125"
              />
              {/* CAN_L waveform */}
              <polyline
                fill="none"
                stroke="#f59e0b"
                strokeWidth="3"
                points="70,125 180,125 185,188 290,188 295,125 400,125 405,188 510,188 515,125 650,125"
              />

              <text x="660" y="118" fill="#22d3ee" fontSize="11" fontWeight="700">CAN_H</text>
              <text x="660" y="140" fill="#f59e0b" fontSize="11" fontWeight="700">CAN_L</text>
              <text x="237" y="128" fill="#84cc16" fontSize="10" fontWeight="700" textAnchor="middle">Vdiff = 2.0 V</text>
              <text x="395" y="232" fill="#cbd5e1" fontSize="10.5" textAnchor="middle" fontFamily="system-ui, sans-serif">
                Terminaisons 120 Ω aux 2 extrémités → Résistance équivalente mesurée = 60 Ω
              </text>
            </g>
          )}

          {variant === "can-frame" && (
            <g fontFamily="monospace">
              <text x="20" y="26" fill="#22d3ee" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">STRUCTURE BIT-À-BIT D’UNE TRAME CAN 2.0A STANDARD (11 BITS)</text>
              {[
                { label: "SOF", bits: "1b", x: 20, w: 42, color: "#64748b" },
                { label: "ID (Arbitrage)", bits: "11b", x: 65, w: 120, color: "#84cc16" },
                { label: "RTR", bits: "1b", x: 188, w: 42, color: "#38bdf8" },
                { label: "IDE", bits: "1b", x: 233, w: 42, color: "#38bdf8" },
                { label: "DLC", bits: "4b", x: 278, w: 52, color: "#f59e0b" },
                { label: "DATA (0..8 Octets)", bits: "0..64b", x: 333, w: 220, color: "#22d3ee" },
                { label: "CRC", bits: "15b", x: 556, w: 78, color: "#a78bfa" },
                { label: "ACK", bits: "2b", x: 637, w: 46, color: "#34d399" },
                { label: "EOF", bits: "7b", x: 686, w: 54, color: "#64748b" },
              ].map((f) => (
                <g key={f.label}>
                  <rect x={f.x} y="65" width={f.w} height="68" rx="5" fill="#0f2133" stroke={f.color} strokeWidth="2" />
                  <text x={f.x + f.w / 2} y="95" fill="#f8fafc" fontSize="10.5" fontWeight="700" textAnchor="middle">{f.label}</text>
                  <text x={f.x + f.w / 2} y="116" fill={f.color} fontSize="10" textAnchor="middle">{f.bits}</text>
                </g>
              ))}
              <rect x="20" y="155" width="720" height="68" rx="6" fill="rgba(248,113,113,0.1)" stroke="rgba(248,113,113,0.4)" />
              <text x="35" y="178" fill="#fca5a5" fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
                Vulnérabilité native du protocole CAN :
              </text>
              <text x="35" y="198" fill="#e2e8f0" fontSize="10.5" fontFamily="system-ui, sans-serif">
                • Aucun champ d’adresse source ni de signature cryptographique (MAC) • L’ID le plus faible (ex: 0x000) gagne toujours l’arbitrage (risque DoS).
              </text>
            </g>
          )}

          {variant === "uds-seq" && (
            <g fontFamily="monospace">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">SÉQUENCE DIAGNOSTIQUE UDS (ISO 14229) — AUTHENTIFICATION 0x27</text>
              <rect x="75" y="42" width="150" height="30" rx="5" fill="#0f2942" stroke="#38bdf8" />
              <text x="150" y="61" fill="#f8fafc" fontSize="11" fontWeight="700" textAnchor="middle">Testeur (0x7E0)</text>
              <rect x="535" y="42" width="150" height="30" rx="5" fill="#132318" stroke="#84cc16" />
              <text x="610" y="61" fill="#f8fafc" fontSize="11" fontWeight="700" textAnchor="middle">Calculateur ECU (0x7E8)</text>
              <line x1="150" y1="72" x2="150" y2="232" stroke="#38bdf8" strokeDasharray="4 4" />
              <line x1="610" y1="72" x2="610" y2="232" stroke="#84cc16" strokeDasharray="4 4" />

              {/* Step 1 */}
              <line x1="155" y1="98" x2="605" y2="98" stroke="#38bdf8" strokeWidth="2" />
              <polygon points="605,98 595,93 595,103" fill="#38bdf8" />
              <text x="380" y="92" fill="#e2e8f0" fontSize="10.5" textAnchor="middle">1. [02 10 03] DiagnosticSessionControl (Extended)</text>

              {/* Step 2 */}
              <line x1="155" y1="132" x2="605" y2="132" stroke="#38bdf8" strokeWidth="2" />
              <polygon points="605,132 595,127 595,137" fill="#38bdf8" />
              <text x="380" y="126" fill="#e2e8f0" fontSize="10.5" textAnchor="middle">2. [02 27 01] SecurityAccess RequestSeed</text>

              {/* Step 3 */}
              <line x1="605" y1="166" x2="155" y2="166" stroke="#f59e0b" strokeWidth="2" />
              <polygon points="155,166 165,161 165,171" fill="#f59e0b" />
              <text x="380" y="160" fill="#fcd34d" fontSize="10.5" textAnchor="middle">3. [06 67 01 A4 9F 12 0C] Réponse Positive + Seed (4 octets)</text>

              {/* Step 4 */}
              <line x1="155" y1="202" x2="605" y2="202" stroke="#84cc16" strokeWidth="2" />
              <polygon points="605,202 595,197 595,207" fill="#84cc16" />
              <text x="380" y="196" fill="#bef264" fontSize="10.5" textAnchor="middle">4. [06 27 02 5B 60 ED F3] SendKey → [02 67 02] ECU Déverrouillé</text>
            </g>
          )}

          {variant === "bus-compare" && (
            <g fontFamily="system-ui, sans-serif">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700">DÉBIT NOMINAL &amp; ARCHITECTURE DES BUS EMBARQUÉS (ÉCHELLE LOG)</text>
              {[
                { name: "LIN (ISO 17987)", rate: "20 kbit/s · Maître/Esclave · Coût minimal", w: 65, color: "#94a3b8" },
                { name: "CAN 2.0 High-Speed", rate: "500 kbit/s – 1 Mbit/s · Événementiel (CSMA/CR)", w: 190, color: "#38bdf8" },
                { name: "CAN-FD (ISO 11898-1)", rate: "Jusqu’à 5–8 Mbit/s · Payload 64 octets", w: 320, color: "#84cc16" },
                { name: "FlexRay (Time-Triggered)", rate: "10 Mbit/s · Déterminisme TDMA temps réel", w: 410, color: "#f59e0b" },
                { name: "Automotive Ethernet", rate: "100BASE-T1 / 1000BASE-T1 · DoIP & SOME/IP", w: 560, color: "#22d3ee" },
              ].map((b, idx) => (
                <g key={b.name} transform={`translate(24, ${46 + idx * 38})`}>
                  <text x="0" y="13" fill="#f8fafc" fontSize="11" fontWeight="700">{b.name}</text>
                  <rect x="165" y="2" width={b.w} height="16" rx="4" fill={b.color} opacity="0.85" />
                  <text x={172 + b.w} y="14" fill="#cbd5e1" fontSize="10">{b.rate}</text>
                </g>
              ))}
            </g>
          )}

          {variant === "gw-filter" && (
            <g fontFamily="system-ui, sans-serif">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700">RÈGLES DE FILTRAGE ET D’INSPECTION DE LA PASSERELLE CENTRALE (CGW)</text>
              <rect x="24" y="55" width="175" height="140" rx="8" fill="#1e293b" stroke="#f87171" strokeWidth="1.5" />
              <text x="111" y="80" fill="#fca5a5" fontSize="11.5" fontWeight="700" textAnchor="middle">Port OBD-II / IVI</text>
              <text x="111" y="106" fill="#34d399" fontSize="10" textAnchor="middle">✓ Requête UDS 0x7DF</text>
              <text x="111" y="132" fill="#f87171" fontSize="10" textAnchor="middle">✗ Injection ID 0x110 (Frein)</text>
              <text x="111" y="158" fill="#f87171" fontSize="10" textAnchor="middle">✗ Flood &gt; 2000 trames/s</text>

              <rect x="265" y="48" width="230" height="154" rx="8" fill="#0f2942" stroke="#22d3ee" strokeWidth="2" />
              <text x="380" y="74" fill="#22d3ee" fontSize="12" fontWeight="700" textAnchor="middle">Moteur de Politique CGW</text>
              <text x="380" y="98" fill="#e2e8f0" fontSize="10" textAnchor="middle">1. Liste blanche d’IDs autorisés (ACL)</text>
              <text x="380" y="120" fill="#e2e8f0" fontSize="10" textAnchor="middle">2. Limitation de débit (Rate Limiting)</text>
              <text x="380" y="142" fill="#e2e8f0" fontSize="10" textAnchor="middle">3. Vérification état véhicule (V = 0 km/h)</text>
              <text x="380" y="164" fill="#e2e8f0" fontSize="10" textAnchor="middle">4. Journalisation alerte vers VSOC</text>

              <rect x="560" y="55" width="175" height="140" rx="8" fill="#132318" stroke="#84cc16" strokeWidth="1.5" />
              <text x="647" y="80" fill="#bef264" fontSize="11.5" fontWeight="700" textAnchor="middle">Bus Critique Châssis</text>
              <text x="647" y="114" fill="#cbd5e1" fontSize="10" textAnchor="middle">Seul le trafic diagnostique</text>
              <text x="647" y="132" fill="#cbd5e1" fontSize="10" textAnchor="middle">authentifié atteint l’ECU</text>
              <text x="647" y="162" fill="#84cc16" fontSize="10.5" fontWeight="700" textAnchor="middle">Surface isolée ✓</text>

              <line x1="199" y1="125" x2="265" y2="125" stroke="#38bdf8" strokeWidth="2" />
              <line x1="495" y1="125" x2="560" y2="125" stroke="#84cc16" strokeWidth="2" />
            </g>
          )}

          {variant === "iso-vmodel" && (
            <g fontFamily="system-ui, sans-serif">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700">CYCLE EN V : ISO/SAE 21434 (CYBERSÉCURITÉ) &amp; HOMOLOGATION UNECE R155/R156</text>
              <polyline fill="none" stroke="#22d3ee" strokeWidth="3" points="95,55 245,195 515,195 665,55" />
              {[
                { x: 95, y: 55, title: "Concept & TARA", sub: "Clause 15 · CAL 1–4" },
                { x: 170, y: 125, title: "Spécifications Sec.", sub: "Cybersecurity Goals" },
                { x: 245, y: 195, title: "Implémentation", sub: "HSM · SecOC · Safe Code" },
                { x: 515, y: 195, title: "Tests Unitaires & SAST", sub: "Analyse statique MISRA" },
                { x: 590, y: 125, title: "Fuzzing & Pentest", sub: "Validation SIL / HIL" },
                { x: 665, y: 55, title: "Cybersecurity Case", sub: "Audit Clause 14 · R155" },
              ].map((n) => (
                <g key={n.title}>
                  <circle cx={n.x} cy={n.y} r="7" fill="#84cc16" />
                  <rect x={n.x - 68} y={n.y + 10} width="136" height="36" rx="5" fill="#0f2133" stroke="rgba(56,189,248,0.4)" />
                  <text x={n.x} y={n.y + 25} fill="#f8fafc" fontSize="10" fontWeight="700" textAnchor="middle">{n.title}</text>
                  <text x={n.x} y={n.y + 39} fill="#94a3b8" fontSize="9" textAnchor="middle">{n.sub}</text>
                </g>
              ))}
            </g>
          )}

          {variant === "tara-matrix" && (
            <g fontFamily="system-ui, sans-serif">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700">MATRICE DE RISQUE TARA (CLAUSE 15) : IMPACT (S/F/O/P) × FEASIBILITY</text>
              <text x="55" y="135" fill="#cbd5e1" fontSize="11" fontWeight="700" transform="rotate(-90 55 135)" textAnchor="middle">IMPACT (S/F/O/P)</text>
              {["Severe", "Major", "Moderate", "Negligible"].map((imp, r) => (
                <g key={imp}>
                  <text x="145" y={68 + r * 38} fill="#e2e8f0" fontSize="10.5" textAnchor="end">{imp}</text>
                  {[
                    [2, 3, 4, 5],
                    [1, 2, 3, 4],
                    [1, 2, 2, 3],
                    [1, 1, 1, 2],
                  ][r].map((val, c) => {
                    const bg = val >= 4 ? "#7f1d1d" : val === 3 ? "#78350f" : "#14532d";
                    const fg = val >= 4 ? "#fca5a5" : val === 3 ? "#fcd34d" : "#86efac";
                    return (
                      <g key={c}>
                        <rect x={160 + c * 135} y={48 + r * 38} width="128" height="32" rx="4" fill={bg} stroke="rgba(255,255,255,0.15)" />
                        <text x={224 + c * 135} y={68 + r * 38} fill={fg} fontSize="11" fontWeight="700" textAnchor="middle">
                          Risque {val} {val >= 4 ? "(Critique)" : val === 3 ? "(Moyen)" : "(Faible)"}
                        </text>
                      </g>
                    );
                  })}
                </g>
              ))}
              {["Very Low", "Low", "Medium", "High"].map((f, c) => (
                <text key={f} x={224 + c * 135} y="218" fill="#38bdf8" fontSize="10.5" fontWeight="700" textAnchor="middle">{f}</text>
              ))}
              <text x="430" y="238" fill="#94a3b8" fontSize="10" textAnchor="middle">ATTACK FEASIBILITY RATING (Temps · Expertise · Connaissance · Fenêtre · Équipement)</text>
            </g>
          )}

          {variant === "vsoc-flow" && (
            <g fontFamily="system-ui, sans-serif">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700">BOUCLE DE SURVEILLANCE FLOTTE VSOC (R155) &amp; CORRECTIF OTA (R156)</text>
              {[
                { x: 24, title: "Sondes IDPS", l1: "Détection sur CGW", l2: "Flood / UDS 0x27", color: "#38bdf8" },
                { x: 208, title: "TCU 5G Sécurisé", l1: "Tunnel mTLS + HSM", l2: "Télémétrie signée", color: "#84cc16" },
                { x: 392, title: "VSOC & PSIRT", l1: "Corrélation SIEM flotte", l2: "Analyse & Patch signé", color: "#f59e0b" },
                { x: 576, title: "Serveur OTA R156", l1: "Vérif. signature PKI", l2: "MàJ RXSWIN véhicule", color: "#22d3ee" },
              ].map((b, i) => (
                <g key={b.title}>
                  <rect x={b.x} y="65" width="160" height="115" rx="8" fill="#0f2133" stroke={b.color} strokeWidth="2" />
                  <text x={b.x + 80} y="92" fill={b.color} fontSize="12" fontWeight="700" textAnchor="middle">{b.title}</text>
                  <text x={b.x + 80} y="122" fill="#f8fafc" fontSize="10.5" textAnchor="middle">{b.l1}</text>
                  <text x={b.x + 80} y="144" fill="#94a3b8" fontSize="10" textAnchor="middle">{b.l2}</text>
                  {i < 3 && <line x1={b.x + 160} y1="122" x2={b.x + 184} y2="122" stroke="#cbd5e1" strokeWidth="2" />}
                </g>
              ))}
            </g>
          )}

          {variant === "socketcan-stack" && (
            <g fontFamily="monospace">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">ARCHITECTURE LINUX SOCKETCAN &amp; OUTILS D’AUDIT</text>
              <rect x="40" y="48" width="680" height="54" rx="6" fill="#132318" stroke="#84cc16" strokeWidth="1.5" />
              <text x="380" y="70" fill="#bef264" fontSize="11.5" fontWeight="700" textAnchor="middle">Espace Utilisateur (User Space — Kali / Ubuntu)</text>
              <text x="380" y="90" fill="#e2e8f0" fontSize="10.5" textAnchor="middle">candump · cansend · cangen · canplayer · isotpsend/recv · python-can · CaringCaribou</text>

              <rect x="40" y="116" width="680" height="54" rx="6" fill="#0f2942" stroke="#22d3ee" strokeWidth="1.5" />
              <text x="380" y="138" fill="#38bdf8" fontSize="11.5" fontWeight="700" textAnchor="middle">Noyau Linux (Kernel Space — Pile Réseau PF_CAN)</text>
              <text x="380" y="158" fill="#e2e8f0" fontSize="10.5" textAnchor="middle">Modules : can.ko · can-raw.ko · can-bcm.ko · can-isotp.ko · vcan.ko</text>

              <rect x="40" y="184" width="680" height="46" rx="6" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
              <text x="380" y="206" fill="#fcd34d" fontSize="11" fontWeight="700" textAnchor="middle">Interfaces Réseau : vcan0 (Virtuel / ICSim / Renode)  |  can0 (Adaptateur USB-CAN / SocketCAN)</text>
            </g>
          )}

          {variant === "hw-interfaces" && (
            <g fontFamily="monospace">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">INTERFACES MATÉRIELLES DE DÉBOGAGE &amp; EXTRACTION SUR PCB D’ECU</text>
              {[
                { x: 24, title: "Console UART", pins: ["VCC (3.3V - Ne pas relier)", "TX (Données ECU → PC)", "RX (PC → ECU U-Boot)", "GND (Masse commune)"], color: "#84cc16" },
                { x: 272, title: "ARM SWD / JTAG", pins: ["SWDIO (Data Bidir.)", "SWCLK (Horloge)", "NRST (Reset matériel)", "GND / VTref (3.3V)"], color: "#22d3ee" },
                { x: 520, title: "Flash SPI (SOIC-8)", pins: ["Pin 1: /CS   Pin 8: VCC", "Pin 2: MISO  Pin 7: /HOLD", "Pin 3: /WP   Pin 6: CLK", "Pin 4: GND   Pin 5: MOSI"], color: "#f59e0b" },
              ].map((card) => (
                <g key={card.title}>
                  <rect x={card.x} y="48" width="216" height="175" rx="8" fill="#0f2133" stroke={card.color} strokeWidth="2" />
                  <text x={card.x + 108} y="74" fill={card.color} fontSize="12" fontWeight="700" textAnchor="middle">{card.title}</text>
                  {card.pins.map((p, idx) => (
                    <text key={p} x={card.x + 16} y={106 + idx * 26} fill="#e2e8f0" fontSize="10.2">{p}</text>
                  ))}
                </g>
              ))}
            </g>
          )}

          {variant === "entropy-curve" && (
            <g fontFamily="system-ui, sans-serif">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700">COURBE D’ENTROPIE BINWALK (0.0 → 1.0) D’UN FIRMWARE EMBARQUÉ</text>
              <line x1="70" y1="45" x2="70" y2="205" stroke="#64748b" strokeWidth="1.5" />
              <line x1="70" y1="205" x2="720" y2="205" stroke="#64748b" strokeWidth="1.5" />
              <text x="62" y="55" fill="#f87171" fontSize="10" textAnchor="end">1.0</text>
              <text x="62" y="128" fill="#84cc16" fontSize="10" textAnchor="end">0.5</text>
              <text x="62" y="205" fill="#94a3b8" fontSize="10" textAnchor="end">0.0</text>

              <rect x="460" y="45" width="240" height="160" fill="rgba(248,113,113,0.1)" />
              <polyline
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2.8"
                points="70,185 110,130 145,112 185,138 230,108 275,125 320,115 370,132 420,118 455,126 465,52 540,50 620,51 700,50"
              />
              <text x="260" y="88" fill="#84cc16" fontSize="11" fontWeight="700" textAnchor="middle">Code ARM en clair (Entropie ~0.55)</text>
              <text x="260" y="103" fill="#cbd5e1" fontSize="9.5" textAnchor="middle">Désassemblable dans Ghidra</text>
              <text x="580" y="88" fill="#fca5a5" fontSize="11" fontWeight="700" textAnchor="middle">Partition Chiffrée / LZMA (~0.99)</text>
              <text x="580" y="103" fill="#fecaca" fontSize="9.5" textAnchor="middle">Entropie maximale plate</text>
            </g>
          )}

          {variant === "arm-memmap" && (
            <g fontFamily="monospace">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">CARTOGRAPHIE MÉMOIRE ARM CORTEX-M &amp; CHAÎNE DE CONFIANCE SECURE BOOT</text>
              {[
                { x: 24, addr: "0x00000000", title: "ROM Bootloader (RoT)", desc: "Immuable · Hash Clé Publique eFuses", color: "#84cc16" },
                { x: 208, addr: "0x08000000", title: "Flash Interne (Code)", desc: "[0x00] SP  [0x04] Reset_Handler", color: "#22d3ee" },
                { x: 392, addr: "0x20000000", title: "SRAM (Variables/Pile)", desc: "Stack · Heap · Buffers CAN/UDS", color: "#38bdf8" },
                { x: 576, addr: "0x40000000", title: "Périphériques & HSM", desc: "Registres bxCAN · Crypto · UART", color: "#f59e0b" },
              ].map((m) => (
                <g key={m.addr}>
                  <rect x={m.x} y="55" width="160" height="150" rx="8" fill="#0f2133" stroke={m.color} strokeWidth="2" />
                  <text x={m.x + 80} y="80" fill={m.color} fontSize="11" fontWeight="700" textAnchor="middle">{m.addr}</text>
                  <text x={m.x + 80} y="108" fill="#f8fafc" fontSize="10.5" fontWeight="700" textAnchor="middle">{m.title}</text>
                  <text x={m.x + 80} y="138" fill="#cbd5e1" fontSize="9.2" textAnchor="middle">{m.desc}</text>
                </g>
              ))}
            </g>
          )}

          {variant === "secoc-ids-hil" && (
            <g fontFamily="monospace">
              <text x="20" y="24" fill="#22d3ee" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">AUTOSAR SecOC &amp; COURBE DE DÉTECTION TEMPORELLE IDS (Δt INTER-TRAMES)</text>
              {/* SecOC frame */}
              <rect x="24" y="42" width="350" height="52" rx="6" fill="#0f2942" stroke="#84cc16" strokeWidth="1.5" />
              <text x="199" y="63" fill="#bef264" fontSize="10.5" fontWeight="700" textAnchor="middle">Trame SecOC : [Authentic I-PDU | Freshness | MAC]</text>
              <text x="199" y="81" fill="#cbd5e1" fontSize="9.5" textAnchor="middle">AES-128-CMAC tronqué + Compteur anti-rejeu</text>

              {/* Timing curve */}
              <line x1="60" y1="115" x2="60" y2="215" stroke="#64748b" strokeWidth="1.5" />
              <line x1="60" y1="215" x2="720" y2="215" stroke="#64748b" strokeWidth="1.5" />
              <text x="52" y="135" fill="#94a3b8" fontSize="9.5" textAnchor="end">10ms</text>
              <text x="52" y="210" fill="#f87171" fontSize="9.5" textAnchor="end">0.5ms</text>
              <line x1="60" y1="175" x2="720" y2="175" stroke="#f59e0b" strokeDasharray="4 4" />
              <text x="715" y="170" fill="#f59e0b" fontSize="9.5" textAnchor="end">Seuil alerte IDS</text>
              <polyline
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2.5"
                points="60,135 160,134 260,136 360,135 420,206 460,208 500,205 540,207 600,135 710,135"
              />
              <text x="480" y="232" fill="#fca5a5" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="system-ui, sans-serif">
                Anomalie détectée (Δt &lt; 1 ms : Flood / Spoofing CAN) → Isolation Desk-HIL
              </text>
            </g>
          )}
        </svg>
      </div>
      <figcaption
        style={{
          marginTop: "0.65rem",
          fontSize: "0.84rem",
          color: "#94a3b8",
          fontStyle: "italic",
        }}
      >
        {captions[variant]}
      </figcaption>
    </figure>
  );
}
