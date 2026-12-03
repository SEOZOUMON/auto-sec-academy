"use client";

import Link from "next/link";
import { useState } from "react";
import { taraCase, taraSteps } from "../data/taraEvidence";
import styles from "./CanFrameExplorer.module.css";

export default function TaraEvidenceLesson() {
  const [stepIndex, setStepIndex] = useState(0);
  const step = taraSteps[stepIndex];
  return (
    <section className={styles.explorer} aria-labelledby="tara-chain">
      <h3 id="tara-chain">Suivre le raisonnement d’une fiche TARA</h3>
      <p>Le cas fictif reprend la passerelle du laboratoire 17. Sélectionne les étapes pour suivre le raisonnement de la frontière réseau jusqu’à la preuve de validation.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(93px, 1fr))" }} role="group" aria-label="Étapes de la fiche">
        {taraSteps.map(({ key, label }, index) => (
          <button key={key} type="button" aria-pressed={index === stepIndex} onClick={() => setStepIndex(index)}>
            <strong>{label}</strong>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{step.question}</h4><p>{taraCase[step.key]}</p>
      </div>
      <h3>Justifier la décision de traitement</h3>
      <p>Évalue séparément la conséquence et la faisabilité du scénario. Consigne les hypothèses et appuie ton classement sur les critères applicables au projet. Dans cet exemple, on retient une réduction du risque comme décision de travail et on vérifie concrètement le comportement de la passerelle.</p>
      <div className={styles.exercise}>
        <h4>Explique les limites de ta conclusion</h4>
        <p>Un essai confirme le refus de la lecture en mode Normal. Quelle mesure manque pour vérifier complètement l’exigence de cette fiche ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Vérifie le passage attendu en Maintenance sur le même échange. Documente les cas couverts, le point de mesure et les conditions encore à vérifier.</p></details>
      </div>
      <p><Link href="/labs/18">Argumenter la fiche dans le TP</Link> · <Link href="/commands#fiche-tara">Télécharger le modèle à compléter</Link></p>
    </section>
  );
}
