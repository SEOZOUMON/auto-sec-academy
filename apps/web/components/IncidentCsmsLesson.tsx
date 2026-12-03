"use client";

import Link from "next/link";
import { useState } from "react";
import { alignedIncidentTime, incidentEvents, incidentStages } from "../data/incidentCsms";
import styles from "./CanFrameExplorer.module.css";

export default function IncidentCsmsLesson() {
  const [index, setIndex] = useState(0);
  const [aligned, setAligned] = useState(false);
  const stage = incidentStages[index];
  return (
    <section className={styles.explorer} aria-labelledby="incident-flow">
      <h3 id="incident-flow">Suivre un écart du triage à la reprise</h3>
      <p>Ce scénario de banc reprend le cas D du TP Passerelles. Choisis une étape pour préciser le constat et définir les preuves de suivi.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(105px, 1fr))" }} role="group" aria-label="Étapes de la réponse">
        {incidentStages.map(({ name }, position) => (
          <button type="button" key={name} aria-pressed={index === position} onClick={() => setIndex(position)}><strong>{name}</strong></button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite"><h4>{stage.question}</h4><p>{stage.content}</p></div>

      <h3>Aligner les horloges du banc</h3>
      <p>Les temps sont relatifs au scénario. Pour comparer les deux sources, retranche le décalage mesuré de chaque temps brut.</p>
      <label><input type="checkbox" checked={aligned} onChange={({ target }) => setAligned(target.checked)} /> Afficher les temps alignés</label>
      <ul aria-live="polite">
        {incidentEvents.map((event) => (
          <li key={event.id}><strong>{event.id} · {aligned ? alignedIncidentTime(event) : event.rawMs} ms</strong>{" "}· {event.source}. {event.detail}</li>
        ))}
      </ul>
      <div className={styles.exercise}>
        <h4>Rédige le premier constat</h4>
        <p>Que peux-tu affirmer après avoir rapproché le journal et la mesure de sortie ? Quelle information te manque pour attribuer une cause ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Une décision de refus et une observation de sortie sont alignées dans le relevé. Vérifie encore le sens du flux, le lien entre les événements et les limites de mesure avant de conclure sur la cause.</p></details>
      </div>
      <p><Link href="/labs/20">Préparer la réponse dans le TP</Link> · <Link href="/commands#compte-rendu-incident">Télécharger le compte rendu à compléter</Link></p>
    </section>
  );
}
