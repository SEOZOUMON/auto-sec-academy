"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { incidentAssessment, incidentEvents } from "../../data/incidentCsms";
import styles from "./CanCaptureWorkspace.module.css";

export default function IncidentCsmsWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = incidentAssessment.map(({ id, correct }) => answers[id] === String(correct));
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Préparer le triage</h2>
        <p>Le relevé du banc est synthétique. Calcule le temps aligné en soustrayant le décalage au temps brut, puis consigne les faits observés.</p>
        <div style={{ overflowX: "auto" }}>
          <table className={styles.frames}>
            <caption>Sources et horodatages bruts du banc</caption>
            <thead><tr><th scope="col">Événement</th><th scope="col">Temps brut</th><th scope="col">Décalage</th><th scope="col">Observation</th></tr></thead>
            <tbody>{incidentEvents.map(({ id, source, rawMs, offsetMs, detail }) => (
              <tr key={id}><th scope="row">{id} · {source}</th><td>{rawMs} ms</td><td>{offsetMs} ms</td><td>{detail}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <Link href="/labs/17">Retrouver le cas D dans le TP Passerelles</Link>
        <Link href="/modules/n2-incident-csms#n2-csms-2">Revoir la démarche de réponse</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Choisir les constats et les critères de reprise</h2>
        <form className={styles.form} onSubmit={validate}>
          {incidentAssessment.map(({ id, prompt, options }, index) => (
            <label className={styles.field} key={id}>{prompt}
              <select required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
                <option value="">Choisir une réponse</option>
                {options.map((option, position) => <option value={position} key={option}>{option}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier mes décisions</button>}
          <div role="status">{grades && (passed ? "La réponse à l’incident est validée pour ce scénario." : `${grades.filter(Boolean).length} sur ${grades.length} réponses correctes.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Consigner les preuves dans le compte rendu</h3>
          <ul>{incidentAssessment.map(({ id, feedback }) => <li key={id}>{feedback}</li>)}</ul>
          <Link href="/commands#compte-rendu-incident">Télécharger le modèle à compléter</Link>
        </div>}
      </section>
    </div>
  );
}
