"use client";

import { useMemo, useState } from "react";
import type { LabDefinition } from "../../data/labs";

const assets = ["Bus CAN critique", "TCU télématique", "Firmware Steer-by-Wire"];
const threats = ["Usurpation", "Rejeu", "Déni de service", "Accès firmware"];
const impacts = ["Safety", "Financial", "Operational", "Privacy"];
const controls = [
  "AUTOSAR SecOC (MAC)",
  "Pare-feu passerelle (Gateway Firewall)",
  "IDS/IPS temporel sur bus CAN",
  "Secure Boot & Signature OTA UNECE R156",
  "Obfuscation des IDs CAN dans le code",
  "Chiffrement XOR statique sans gestion de clés",
  "Désactivation complète du port OBD-II en usine",
];
const correctControls = controls.slice(0, 4);

export default function TARAWorkspace({ onValidated }: { lab: LabDefinition; onValidated: () => void }) {
  const [asset, setAsset] = useState(assets[0]);
  const [threat, setThreat] = useState(threats[0]);
  const [impact, setImpact] = useState(impacts[0]);
  const [feasibility, setFeasibility] = useState(3);
  const [selectedControls, setSelectedControls] = useState<string[]>([]);
  const risk = useMemo(() => Math.min(5, Math.max(1, Math.round((feasibility + (impact === "Safety" ? 2 : 1)) / 1.3))), [feasibility, impact]);
  const complete = selectedControls.length === 4
    && selectedControls.every((control) => correctControls.includes(control))
    && risk >= 3;

  function toggleControl(control: string) {
    setSelectedControls((current) => current.includes(control) ? current.filter((item) => item !== control) : [...current, control]);
  }

  return (
    <section className="specializedWorkspace taraWorkspace">
      <div className="workspaceIntro"><p className="level">ISO/SAE 21434 · TARA</p><h2>Atelier de risque cyber</h2><p>Sélectionne un actif, une menace STRIDE, les impacts et les contre-mesures. Le niveau de risque est recalculé immédiatement.</p></div>
      <div className="taraArchitecture">
        <button className="architectureNode" onClick={() => setAsset(assets[0])} type="button">CAN critique<small>0x0B0 · direction</small></button>
        <span className="architectureLink" />
        <button className="architectureNode" onClick={() => setAsset(assets[1])} type="button">TCU télématique<small>LTE · DoIP</small></button>
        <span className="architectureLink" />
        <button className="architectureNode" onClick={() => setAsset(assets[2])} type="button">ECU Steer-by-Wire<small>RTOS · HSM</small></button>
      </div>
      <div className="taraFormGrid">
        <label>Actif<select value={asset} onChange={(event) => setAsset(event.target.value)}>{assets.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Menace STRIDE<select value={threat} onChange={(event) => setThreat(event.target.value)}>{threats.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Impact<select value={impact} onChange={(event) => setImpact(event.target.value)}>{impacts.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Faisabilité : {feasibility}/5<input type="range" min="1" max="5" value={feasibility} onChange={(event) => setFeasibility(Number(event.target.value))} /></label>
      </div>
      <div className={`riskScore risk-${risk}`}><span>Risque calculé</span><strong>{risk}/5</strong><small>{risk >= 4 ? "Critique" : risk >= 3 ? "Important" : "Modéré"}</small></div>
      <div className="controlsCard"><p className="level">CONTRE-MESURES · 4 BONNES RÉPONSES</p>{controls.map((control) => <label className="controlChoice" key={control}><input checked={selectedControls.includes(control)} onChange={() => toggleControl(control)} type="checkbox" />{control}</label>)}</div>
      <button className="primaryButton" disabled={!complete} onClick={onValidated} type="button">{complete ? "Valider l’analyse TARA" : "Sélectionne exactement les 4 contrôles pertinents"}</button>
      <p className="feedback">Scénario : {asset} · menace {threat} · impact {impact} · faisabilité {feasibility}/5.</p>
    </section>
  );
}
