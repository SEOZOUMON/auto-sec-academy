"use client";

import Link from "next/link";
import { useState } from "react";
import { interfaceRequirement, interfaceResponsibilities } from "../data/interfaceAgreement";
import styles from "./CanFrameExplorer.module.css";

export default function InterfaceAgreementLesson() {
  const [index, setIndex] = useState(0);
  const responsibility = interfaceResponsibilities[index];
  return (
    <section className={styles.explorer} aria-labelledby="interface-agreement">
      <h3 id="interface-agreement">Tracer une exigence jusqu’à son acceptation</h3>
      <p>Ce scénario reprend la règle de passerelle de la TARA. Sélectionne un rôle pour suivre son activité, le livrable attendu et le destinataire de la preuve.</p>
      <p><strong>Exigence</strong> · {interfaceRequirement}</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))" }} role="group" aria-label="Rôles dans l’accord">
        {interfaceResponsibilities.map(({ label }, position) => (
          <button type="button" key={label} aria-pressed={index === position} onClick={() => setIndex(position)}>
            <strong>{label}</strong>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{responsibility.label}</h4>
        <p><strong>Activité</strong> · {responsibility.activity}</p>
        <p><strong>Livrable</strong> · {responsibility.deliverable}</p>
        <p><strong>Destinataire</strong> · {responsibility.receiver}.</p>
      </div>
      <div className={styles.exercise}>
        <h4>Prépare une revue de livraison</h4>
        <p>Le fournisseur remet un rapport conforme à son banc. Quel élément faut-il encore vérifier pour accepter le comportement sur le véhicule ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Rattache la preuve à la bonne version de la passerelle et vérifie les hypothèses d’intégration. Sur le véhicule, observe le refus en mode Normal et le passage prévu en Maintenance.</p></details>
      </div>
      <p><Link href="/labs/21">Préparer l’acceptation dans le TP</Link> · <Link href="/commands#accord-interface">Télécharger la matrice à compléter</Link></p>
    </section>
  );
}
