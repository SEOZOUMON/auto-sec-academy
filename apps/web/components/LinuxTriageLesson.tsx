"use client";

import Link from "next/link";
import { useState } from "react";
import { linuxBench, linuxObservations } from "../data/linuxTriage";
import styles from "./CanFrameExplorer.module.css";

export default function LinuxTriageLesson() {
  const [index, setIndex] = useState(0);
  const observation = linuxObservations[index];
  return (
    <section className={styles.explorer} aria-labelledby="linux-triage">
      <h3 id="linux-triage">Croiser l’état du système et les mesures</h3>
      <p>Le plan de ce banc fictif attend le flux <code>{linuxBench.expectedId}</code> sur <code>{linuxBench.expectedInterface}</code>. Compare les trois sources avant de formuler un diagnostic.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }} role="group" aria-label="Sources à examiner">
        {linuxObservations.map(({ id, label }, position) => (
          <button type="button" key={id} aria-pressed={index === position} onClick={() => setIndex(position)}>
            <strong>{label}</strong>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{observation.source}</h4>
        <pre style={{ overflowX: "auto" }}><code>{observation.text}</code></pre>
        <p>{observation.reading}</p>
      </div>
      <div className={styles.exercise}>
        <h4>Formule la prochaine mesure</h4>
        <p>Le fichier ne contient pas le message recherché. Avant d’examiner le logiciel émetteur, sur quelle interface et à quel moment faut-il mesurer ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Refais une observation sur vcan0 pendant une nouvelle exécution du scénario. Consigne la fenêtre, le point de capture, les filtres et le résultat. À ce stade, le premier relevé ne couvre que vcan1.</p></details>
      </div>
      <p><Link href="/labs/22">Qualifier les observations dans le TP</Link> · <Link href="/commands#diagnostic-linux">Télécharger le relevé</Link></p>
    </section>
  );
}
