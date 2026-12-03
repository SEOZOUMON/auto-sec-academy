"use client";

import Link from "next/link";
import { useState } from "react";
import { flexRayCycles, flexRayRows, formatFlexRayChannels } from "../data/flexRayTrace";
import styles from "./CanFrameExplorer.module.css";

const phases = [
  { name: "Statique", status: "Obligatoire", detail: "Les créneaux ont une durée fixe. La configuration précise le numéro de créneau, le canal et les cycles où une trame est attendue. Un créneau réservé permet de prévoir son instant dans le cycle." },
  { name: "Dynamique", status: "Facultatif", detail: "Sans transmission, une occasion occupe un minislot. Une trame peut occuper plusieurs minislots, ce qui décale les occasions suivantes dans ce segment. La durée totale du segment reste configurée." },
  { name: "Fenêtre de symboles", status: "Facultative", detail: "Cette fenêtre peut accueillir des symboles du protocole. Les symboles se distinguent des trames de données des segments statique et dynamique." },
  { name: "NIT", status: "Obligatoire", detail: "Le Network Idle Time termine le cycle. Aucune trame de données n’y est transmise. Cet intervalle permet notamment la correction d’horloge." },
] as const;

export default function FlexRayCycleLesson() {
  const [phase, setPhase] = useState(0);
  const [cycle, setCycle] = useState<number>(0);
  const selected = phases[phase];

  return (
    <section className={styles.explorer} aria-labelledby="flexray-cycle">
      <h3 id="flexray-cycle">Suivre un cycle de communication</h3>
      <p>Dans l’ordre ci-dessous, sélectionne une partie du cycle. La disposition illustre l’ordre des segments, sans représenter leur durée.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }} role="group" aria-label="Parties du cycle FlexRay">
        {phases.map(({ name, status }, index) => (
          <button key={name} type="button" aria-pressed={phase === index} onClick={() => setPhase(index)}>
            <strong>{name}</strong><span>{status}</span>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite"><h4>{selected.name}</h4><p>{selected.detail}</p></div>

      <h3>Lire le plan des créneaux statiques</h3>
      <p>Ce plan synthétique montre deux créneaux. Change le numéro du cycle pour comparer les transmissions attendues sur les canaux A et B.</p>
      <label>Cycle observé{" "}<select value={cycle} onChange={({ target }) => setCycle(Number(target.value))}>
        {flexRayCycles.map((item) => <option value={item} key={item}>Cycle {item}</option>)}
      </select></label>
      <ul aria-live="polite">
        {flexRayRows.filter((row) => row.cycle === cycle).map((row) => (
          <li key={row.key}><strong>Créneau {row.slot} · {row.label}</strong>{" "}
            {row.expected.length ? `Attendue sur ${formatFlexRayChannels(row.expected)}.` : "Aucune trame attendue pour ce cycle."}{" "}
            Cycle de base {row.baseCycle}, répétition tous les {row.repetition} cycle(s).
          </li>
        ))}
      </ul>
      <div className={styles.exercise}>
        <h4>Explique ce que tu regarderais dans la capture</h4>
        <p>Pourquoi une trame vue uniquement sur A peut-elle être conforme dans un créneau et signaler un écart dans un autre ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Vérifie d’abord le numéro de cycle et le créneau, puis les canaux définis pour cette trame. A suffit quand seul A est prévu. Si A et B sont prévus et que seul A est visible, il faut constater l’écart sur B et vérifier le périmètre de mesure avant de chercher la cause.</p></details>
      </div>
      <p><Link href="/labs/14">Vérifier une capture dans le TP</Link> · <Link href="/commands#trace-flexray">Télécharger le relevé dans Commandes</Link></p>
    </section>
  );
}
