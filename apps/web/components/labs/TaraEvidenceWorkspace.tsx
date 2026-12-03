"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { gatewayDecisionLabel, gatewayRecords } from "../../data/gatewayPolicy";
import { taraAssessment, taraCase } from "../../data/taraEvidence";
import styles from "./CanCaptureWorkspace.module.css";

export default function TaraEvidenceWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = taraAssessment.map(({ id, correct }) => answers[id] === correct);
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Constituer la fiche de risque</h2>
        <p>{taraCase.scope} La lecture d’état est réservée à la Maintenance. Le projet retient une mesure de réduction du risque à la passerelle.</p>
        <div style={{ overflowX: "auto" }}>
          <table className={styles.frames}>
            <caption>Observations synthétiques reprises du TP Passerelles</caption>
            <thead><tr><th scope="col">Cas</th><th scope="col">Échange</th><th scope="col">Mode</th><th scope="col">Journal</th><th scope="col">Vu en sortie</th></tr></thead>
            <tbody>{gatewayRecords.map(({ id, source, destination, service, mode, logged, seenOnExit }) => (
              <tr key={id}><th scope="row">{id}</th><td>{source} → {destination}<br />{service}</td><td>{mode}</td>
                <td>{gatewayDecisionLabel(logged)}</td><td>{seenOnExit ? "Oui" : "Non"}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <Link href="/labs/17">Revoir la politique et la capture d’origine</Link>
        <Link href="/modules/n2-tara#n2-tara-4">Revoir le raisonnement guidé</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Relier l’analyse aux preuves</h2>
        <form className={styles.form} onSubmit={validate}>
          {taraAssessment.map(({ id, prompt, options }, index) => (
            <label className={styles.field} key={id}>{prompt}
              <select required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => {
                  const next = { ...answers };
                  if (target.value === "") delete next[id];
                  else next[id] = Number(target.value);
                  setAnswers(next);
                  setGrades(null);
                }}>
                <option value="">Choisir une réponse</option>
                {options.map((option, position) => <option value={position} key={option}>{option}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier la fiche</button>}
          <div role="status">{grades && (passed ? "La fiche est validée." : `${grades.filter(Boolean).length} sur ${grades.length} réponses correctes.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Préparer la restitution</h3>
          <ul>{taraAssessment.map(({ id, feedback }) => <li key={id}>{feedback}</li>)}</ul>
          <p>Sur ces deux cas, les observations soutiennent le comportement attendu. Il reste à documenter les conditions non couvertes et à examiner séparément le cas D.</p>
        </div>}
      </section>
    </div>
  );
}
