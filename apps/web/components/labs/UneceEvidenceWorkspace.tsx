"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { uneceRecords } from "../../data/uneceEvidence";
import styles from "./CanCaptureWorkspace.module.css";

const verdicts = {
  scoped: "Étayée dans le périmètre indiqué",
  missing: "Preuve de mise en œuvre manquante",
  mismatch: "Preuve rattachée à une autre version",
};

export default function UneceEvidenceWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = uneceRecords.map(({ id, verdict }) => answers[id] === verdict);
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Lire le dossier de revue</h2>
        <p>Le dossier est fictif. Pour chaque pièce, compare l’affirmation à la preuve disponible et précise le périmètre qu’elle couvre.</p>
        <div style={{ overflowX: "auto" }}>
          <table className={styles.frames}>
            <caption>Pièces du cas de passerelle</caption>
            <thead><tr><th scope="col">Pièce et périmètre</th><th scope="col">Affirmation</th><th scope="col">Preuve fournie</th></tr></thead>
            <tbody>{uneceRecords.map(({ id, scope, claim, proof }) => (
              <tr key={id}><th scope="row">{id} · {scope}</th><td>{claim}</td><td>{proof}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <Link href="/labs/18">Revoir l’exigence et les preuves de la TARA</Link>
        <Link href="/modules/n2-unece#n2-unece-4">Revoir la méthode de revue</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Qualifier chaque affirmation</h2>
        <form className={styles.form} onSubmit={validate}>
          {uneceRecords.map(({ id }, index) => (
            <label className={styles.field} key={id}>Pièce {id}
              <select required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
                <option value="">Choisir un constat</option>
                {Object.entries(verdicts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier la revue</button>}
          <div role="status">{grades && (passed ? "La revue des quatre pièces est validée." : `${grades.filter(Boolean).length} sur ${grades.length} constats corrects.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Rédiger les constats de revue</h3>
          <ul>{uneceRecords.map(({ id, reason }) => <li key={id}><strong>{id}</strong> · {reason}</li>)}</ul>
          <p>Ce résultat porte sur les quatre pièces du scénario. Une décision d’homologation relève de l’autorité compétente et du dossier complet.</p>
        </div>}
      </section>
    </div>
  );
}
