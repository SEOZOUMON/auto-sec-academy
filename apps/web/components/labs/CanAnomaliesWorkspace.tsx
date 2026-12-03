"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { canAnomalies } from "../../data/canAnomalies";
import styles from "./CanCaptureWorkspace.module.css";

export default function CanAnomaliesWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = canAnomalies.map(({ id, correct }) => answers[id] === String(correct));
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <section className={`labInstructions ${styles.panel}`}>
      <h2>Analyser trois relevés CAN</h2>
      <p>Pour chaque dossier fictif, choisis le constat soutenu par les données. Prépare ensuite une explication orale en citant le critère, le calcul ou la limite de mesure, puis la preuve à recueillir.</p>
      <p><Link href="/commands#analyse-anomalies-can">Télécharger la fiche de triage</Link></p>
      <form className={styles.form} onSubmit={validate}>
        {canAnomalies.map(({ id, title, reference, observation, options }, index) => (
          <fieldset key={id} className={styles.field}>
            <legend>{id} · {title}</legend>
            <p>{reference}</p>
            <p>{observation}</p>
            <label htmlFor={`can-anomaly-${id}`}>Constat</label>
            <select id={`can-anomaly-${id}`} required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
              onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
              <option value="">Choisir un constat</option>
              {options.map((option, optionIndex) => <option key={option} value={optionIndex}>{option}</option>)}
            </select>
          </fieldset>
        ))}
        {!passed && <button className="primaryButton" type="submit">Vérifier les constats</button>}
        <div role="status">{grades && (passed ? "Les trois constats sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} constats corrects.`)}</div>
      </form>
      {passed && <div className={styles.verdict}>
        <h3>Préparer le compte rendu</h3>
        <ul>
          {canAnomalies.map(({ id, title, explanation, nextEvidence }) => (
            <li key={id}><strong>{title}.</strong> {explanation} <strong>Vérification suivante.</strong> {nextEvidence}</li>
          ))}
        </ul>
      </div>}
    </section>
  );
}
