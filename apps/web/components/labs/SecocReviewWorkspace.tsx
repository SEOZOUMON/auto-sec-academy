"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { secocCases, secocVerdicts } from "../../data/secocReview";
import styles from "./CanCaptureWorkspace.module.css";

export default function SecocReviewWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = secocCases.map(({ id, verdict }) => answers[id] === verdict);
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <section className={`labInstructions ${styles.panel}`}>
      <h2>Interpréter les résultats de réception</h2>
      <p>Pour chaque journal fictif, suis la même référence de trace entre couches. Indique le résultat établi et la pièce à demander si l’issue ou la cause reste inconnue.</p>
      <p><Link href="/commands#journaux-secoc">Télécharger les journaux et la fiche de revue</Link></p>
      <form className={styles.form} onSubmit={validate}>
        {secocCases.map(({ id, log }, index) => (
          <fieldset key={id} className={styles.field}>
            <legend>Essai {id}</legend>
            <pre className={styles.dbc}><code>{log}</code></pre>
            <label htmlFor={`secoc-verdict-${id}`}>Verdict</label>
            <select id={`secoc-verdict-${id}`} required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
              onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
              <option value="">Choisir un verdict</option>
              {Object.entries(secocVerdicts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </fieldset>
        ))}
        {!passed && <button className="primaryButton" type="submit">Vérifier les verdicts</button>}
        <div role="status">{grades && (passed ? "Les quatre verdicts sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} verdicts corrects.`)}</div>
      </form>
      {passed && <div className={styles.verdict}>
        <h3>Expliquer les décisions</h3>
        <ul>
          {secocCases.map(({ id, title, explanation }) => <li key={id}><strong>{title}.</strong> {explanation}</li>)}
        </ul>
      </div>}
    </section>
  );
}
