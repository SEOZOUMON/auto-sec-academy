"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { interfaceAssessment, interfaceRequirement, interfaceResponsibilities } from "../../data/interfaceAgreement";
import styles from "./CanCaptureWorkspace.module.css";

export default function InterfaceAgreementWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const result = interfaceAssessment.map(({ id, correct }) => answers[id] === String(correct));
    setGrades(result);
    if (result.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Lire le dossier de livraison</h2>
        <p>{interfaceRequirement}</p>
        <p>La passerelle candidate est la <strong>GW-3.5</strong>. Le fournisseur a joint un rapport concernant <strong>GW-3.4</strong>. Le dossier d’intégration conserve un écart ouvert et la revue d’acceptation doit encore avoir lieu.</p>
        <table className={styles.frames}>
          <caption>Activités prévues dans l’accord fictif</caption>
          <thead><tr><th scope="col">Rôle</th><th scope="col">Livrable attendu</th></tr></thead>
          <tbody>{interfaceResponsibilities.map(({ label, deliverable }) => (
            <tr key={label}><th scope="row">{label}</th><td>{deliverable}</td></tr>
          ))}</tbody>
        </table>
        <Link href="/labs/18">Retrouver la fiche TARA de référence</Link>
        <Link href="/modules/n2-normes#n2-normes-4">Revoir la répartition des responsabilités</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Préparer la décision d’acceptation</h2>
        <form className={styles.form} onSubmit={validate}>
          {interfaceAssessment.map(({ id, prompt, options }, index) => (
            <label className={styles.field} key={id}>{prompt}
              <select required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
                <option value="">Choisir une réponse</option>
                {options.map((option, position) => <option value={position} key={option}>{option}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier la revue</button>}
          <div role="status">{grades && (passed ? "La revue du scénario est validée." : `${grades.filter(Boolean).length} sur ${grades.length} réponses correctes.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Rédiger la décision de revue</h3>
          <ul>{interfaceAssessment.map(({ id, reason }) => <li key={id}>{reason}</li>)}</ul>
          <p>Dans ce scénario, l’écart reste ouvert jusqu’à la revue des preuves de GW-3.5 et des résultats d’intégration.</p>
          <Link href="/commands#accord-interface">Télécharger la matrice d’accord</Link>
        </div>}
      </section>
    </div>
  );
}
