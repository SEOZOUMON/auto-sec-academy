"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { firmwareCases, firmwareVerdicts } from "../../data/firmwareReview";
import styles from "./CanCaptureWorkspace.module.css";

export default function FirmwareReviewWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = firmwareCases.map(({ id, verdict }) => answers[id] === verdict);
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <section className={`labInstructions ${styles.panel}`}>
      <h2>Rendre un verdict pour chaque contrôle</h2>
      <p>Tu examines une livraison fictive pour un calculateur R3. Pour chaque contrôle, cite le critère, la pièce disponible et l’action nécessaire avant la livraison.</p>
      <p><Link href="/commands#revue-firmware-ecu">Télécharger la fiche de revue</Link></p>
      <form className={styles.form} onSubmit={validate}>
        {firmwareCases.map(({ id, title, requirement, evidence }, index) => (
          <fieldset key={id} className={styles.field}>
            <legend>{id} · {title}</legend>
            <p><strong>Critère.</strong> {requirement}</p>
            <p><strong>Preuve.</strong> {evidence}</p>
            <label htmlFor={`firmware-verdict-${id}`}>Verdict</label>
            <select id={`firmware-verdict-${id}`} required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
              onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
              <option value="">Choisir un verdict</option>
              {Object.entries(firmwareVerdicts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </fieldset>
        ))}
        {!passed && <button className="primaryButton" type="submit">Vérifier les verdicts</button>}
        <div role="status">{grades && (passed ? "Les quatre verdicts sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} verdicts corrects.`)}</div>
      </form>
      {passed && <div className={styles.verdict}>
        <h3>Décision de livraison</h3>
        <p>La livraison reste en attente. L’image ne cible pas la bonne révision et il manque des preuves sur la signature et l’inventaire logiciel.</p>
        <ul>
          {firmwareCases.map(({ id, title, explanation }) => <li key={id}><strong>{title}.</strong> {explanation}</li>)}
        </ul>
      </div>}
    </section>
  );
}
