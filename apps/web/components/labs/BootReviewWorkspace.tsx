"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { bootCases, bootVerdicts } from "../../data/bootReview";
import styles from "./CanCaptureWorkspace.module.css";

export default function BootReviewWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = bootCases.map(({ id, verdict }) => answers[id] === verdict);
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <section className={`labInstructions ${styles.panel}`}>
      <h2>Justifier le résultat de chaque démarrage</h2>
      <p>Compare les quatre journaux fictifs aux critères. Cite la ligne qui établit chaque décision. Une ligne DEMARRAGE indique que l’exécution a été transférée à l’image nommée.</p>
      <p><Link href="/commands#journaux-demarrage">Télécharger les journaux et la fiche de revue</Link></p>
      <form className={styles.form} onSubmit={validate}>
        {bootCases.map(({ id, title, requirement, log }, index) => (
          <fieldset key={id} className={styles.field}>
            <legend>{id} · {title}</legend>
            <p><strong>Critère.</strong> {requirement}</p>
            <pre className={styles.dbc}><code>{log}</code></pre>
            <label htmlFor={`boot-verdict-${id}`}>Verdict</label>
            <select id={`boot-verdict-${id}`} required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
              onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
              <option value="">Choisir un verdict</option>
              {Object.entries(bootVerdicts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </fieldset>
        ))}
        {!passed && <button className="primaryButton" type="submit">Vérifier les verdicts</button>}
        <div role="status">{grades && (passed ? "Les quatre verdicts sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} verdicts corrects.`)}</div>
      </form>
      {passed && <div className={styles.verdict}>
        <h3>Expliquer les décisions</h3>
        <ul>
          {bootCases.map(({ id, title, explanation }) => <li key={id}><strong>{title}.</strong> {explanation}</li>)}
        </ul>
      </div>}
    </section>
  );
}
