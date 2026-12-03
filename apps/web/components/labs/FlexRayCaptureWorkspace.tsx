"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { flexRayRows, formatFlexRayChannels, summarizeFlexRayRow } from "../../data/flexRayTrace";
import styles from "./CanCaptureWorkspace.module.css";

const verdicts = {
  matches: "Les canaux observés correspondent au plan",
  not_scheduled: "Aucune trame planifiée pour ce cycle",
  missing_channel: "Un canal attendu est absent de la capture",
  unexpected_channel: "Un canal non prévu apparaît dans la capture",
};

export default function FlexRayCaptureWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = flexRayRows.map((row) => answers[row.key] === summarizeFlexRayRow(row));
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Comparer le plan et la capture statique</h2>
        <p>La configuration et la capture sont synthétiques. Le cycle de base est 0 pour les deux créneaux. Une répétition de 1 prévoit une trame à chaque cycle, une répétition de 2 tous les deux cycles.</p>
        <div style={{ overflowX: "auto" }}>
          <table className={styles.frames}>
            <caption>Plan et observations par cycle et créneau</caption>
            <thead><tr><th scope="col">Cycle</th><th scope="col">Créneau</th><th scope="col">Canaux configurés</th><th scope="col">Répétition</th><th scope="col">Canaux observés</th></tr></thead>
            <tbody>{flexRayRows.map(({ key, cycle, slot, channels, repetition, seen }) => (
              <tr key={key}><td>{cycle}</td><td>{slot}</td><td>{formatFlexRayChannels(channels)}</td><td>{repetition}</td><td>{formatFlexRayChannels(seen)}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <Link href="/modules/n1-lin-flexray-ethernet#n1-bus-2">Revoir les règles dans le cours</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Qualifier chaque observation</h2>
        <form className={styles.form} onSubmit={validate}>
          {flexRayRows.map(({ key, cycle, slot }, index) => (
            <label className={styles.field} key={key}>Cycle {cycle} · créneau {slot}
              <select required value={answers[key] ?? ""} disabled={passed} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [key]: target.value }); setGrades(null); }}>
                <option value="">Sélectionner un constat</option>
                {Object.entries(verdicts).map(([id, text]) => <option value={id} key={id}>{text}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button type="submit" className="primaryButton">Vérifier mes constats</button>}
          <div role="status">{grades && (passed ? "Les quatre constats sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} constats corrects.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Expliquer le résultat</h3>
          <p>Au cycle 0, les deux créneaux correspondent au plan, même si le créneau 2 est visible uniquement sur A. Au cycle 1, il manque une observation sur B au créneau 1. Le créneau 2 est hors de son cycle de répétition. Vérifie la couverture du canal B avant d’attribuer l’écart à un équipement.</p>
        </div>}
      </section>
    </div>
  );
}
