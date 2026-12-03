"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { interfaceCases, interfaceVerdicts } from "../../data/interfaceReview";
import styles from "./CanCaptureWorkspace.module.css";

export default function InterfaceReviewWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = interfaceCases.map(({ id, verdict }) => answers[id] === verdict);
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <section className={`labInstructions ${styles.panel}`}>
      <h2>Prononcer un verdict pour chaque dossier</h2>
      <p>Compare les quatre rapports fictifs à leurs critères. Pour chaque verdict, prépare une phrase qui nomme l’état du calculateur, le constat et l’action de suivi.</p>
      <p><Link href="/commands#revue-interfaces-ecu">Télécharger la fiche de revue</Link></p>
      <form className={styles.form} onSubmit={validate}>
        {interfaceCases.map(({ id, title, requirement, evidence }, index) => (
          <fieldset key={id} className={styles.field}>
            <legend>{id} · {title}</legend>
            <p><strong>Critère.</strong> {requirement}</p>
            <p><strong>Preuve.</strong> {evidence}</p>
            <label htmlFor={`interface-verdict-${id}`}>Verdict</label>
            <select id={`interface-verdict-${id}`} required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
              onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
              <option value="">Choisir un verdict</option>
              {Object.entries(interfaceVerdicts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </fieldset>
        ))}
        {!passed && <button className="primaryButton" type="submit">Vérifier les verdicts</button>}
        <div role="status">{grades && (passed ? "Les quatre verdicts sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} verdicts corrects.`)}</div>
      </form>
      {passed && <div className={styles.verdict}>
        <h3>Justifier la décision</h3>
        <ul>
          {interfaceCases.map(({ id, title, explanation }) => <li key={id}><strong>{title}.</strong> {explanation}</li>)}
        </ul>
      </div>}
    </section>
  );
}
