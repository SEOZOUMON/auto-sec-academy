"use client";

import Link from "next/link";
import { useState } from "react";
import { uneceScopes } from "../data/uneceEvidence";
import styles from "./CanFrameExplorer.module.css";

export default function UneceEvidenceLesson() {
  const [index, setIndex] = useState(0);
  const scope = uneceScopes[index];
  return (
    <section className={styles.explorer} aria-labelledby="unece-evidence">
      <h3 id="unece-evidence">Relier une affirmation à la bonne preuve</h3>
      <p>Choisis le périmètre de la revue. Une procédure, un essai sur véhicule et un relevé de version apportent des réponses différentes.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(134px, 1fr))" }} role="group" aria-label="Périmètre de preuve">
        {uneceScopes.map(({ label }, position) => (
          <button type="button" key={label} aria-pressed={index === position} onClick={() => setIndex(position)}>
            <strong>{label}</strong>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{scope.question}</h4>
        <p>{scope.evidence}</p>
      </div>
      <div className={styles.exercise}>
        <h4>Reformule un constat de revue</h4>
        <p>Le dossier indique une version cible, mais le rapport de test porte sur la version précédente. Quelle question dois-tu poser ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Demande quelles preuves couvrent la version et la configuration prévues, ou sur quelle analyse repose la réutilisation du rapport précédent. Consigne l’écart jusqu’à ce que le lien soit établi.</p></details>
      </div>
      <p><Link href="/labs/19">Examiner les quatre pièces du dossier</Link> · <Link href="/commands#revue-unece">Télécharger le tableau de revue</Link></p>
    </section>
  );
}
