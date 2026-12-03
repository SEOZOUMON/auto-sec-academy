"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { idsCriteria, idsThresholds, idsWindows, measureIdsThreshold } from "../../data/idsReview";
import styles from "./CanCaptureWorkspace.module.css";

const fields = [
  { key: "recall", label: "Rappel (%)" },
  { key: "falseAlarms", label: "Nombre de fausses alertes" },
  { key: "maxDelayMs", label: "Plus grand délai parmi les anomalies détectées (ms)" },
] as const;

export default function IdsReviewWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<Record<string, boolean> | null>(null);
  const passed = grades !== null && Object.values(grades).every(Boolean);

  function updateAnswer(key: string, value: string) {
    setAnswers({ ...answers, [key]: value });
    setGrades(null);
  }

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results: Record<string, boolean> = {};
    for (const threshold of idsThresholds) {
      const expected = measureIdsThreshold(threshold);
      for (const { key } of fields) {
        const field = `${threshold}-${key}`;
        const answer = answers[field]?.trim();
        results[field] = Boolean(answer) && Number(answer) === expected[key];
      }
    }
    const accepted = idsThresholds.filter((threshold) => measureIdsThreshold(threshold).passes);
    results.decision = answers.decision === (accepted.join("") || "none");
    setGrades(results);
    if (Object.values(results).every(Boolean)) onValidated();
  }

  return (
    <section className={`labInstructions ${styles.panel}`}>
      <h2>Comparer deux seuils sur les mêmes fenêtres</h2>
      <p>Le banc fournit une référence indépendante et la première alerte de chaque configuration. Les fenêtres durent 100 ms. Elles commencent au début de l’anomalie pour les cas positifs. Les délais sont mesurés depuis le début de la fenêtre. Un tiret indique une fenêtre sans alerte.</p>
      <p>Critères du scénario · rappel d’au moins {idsCriteria.minRecall} %, au plus {idsCriteria.maxFalseAlarms} fausse alerte et aucune anomalie détectée avec un délai supérieur à {idsCriteria.maxDelayMs} ms.</p>
      <p><Link href="/commands#mesures-ids">Télécharger les observations au format CSV</Link></p>
      <table className={styles.frames}>
        <caption>Douze fenêtres synthétiques, avec un seul résultat par configuration et par fenêtre</caption>
        <thead>
          <tr><th scope="col">Fenêtre</th><th scope="col">Référence</th><th scope="col">A (ms)</th><th scope="col">B (ms)</th></tr>
        </thead>
        <tbody>
          {idsWindows.map(({ id, anomaly, A, B }) => (
            <tr key={id}><th scope="row">{id}</th><td>{anomaly ? "Anomalie" : "Normale"}</td><td>{A ?? "—"}</td><td>{B ?? "—"}</td></tr>
          ))}
        </tbody>
      </table>
      <form className={styles.form} onSubmit={validate}>
        {idsThresholds.map((threshold) => (
          <fieldset className={styles.field} key={threshold}>
            <legend>Configuration {threshold}</legend>
            {fields.map(({ key, label }) => {
              const field = `${threshold}-${key}`;
              return (
                <label className={styles.field} key={key}>{label}
                  <input type="number" min="0" step="1" required disabled={passed} value={answers[field] ?? ""}
                    aria-invalid={grades?.[field] === false} onChange={({ target }) => updateAnswer(field, target.value)} />
                </label>
              );
            })}
          </fieldset>
        ))}
        <label className={styles.field}>Quelles configurations satisfont les trois critères sur ce jeu ?
          <select required disabled={passed} value={answers.decision ?? ""} aria-invalid={grades?.decision === false}
            onChange={({ target }) => updateAnswer("decision", target.value)}>
            <option value="">Choisir une décision</option>
            <option value="A">A seulement</option>
            <option value="B">B seulement</option>
            <option value="AB">A et B</option>
            <option value="none">Aucune</option>
          </select>
        </label>
        {!passed && <button type="submit" className="primaryButton">Vérifier les calculs et la décision</button>}
        <div role="status">
          {grades && (passed ? "Calculs et décision validés." : `${Object.values(grades).filter(Boolean).length} réponses correctes sur ${Object.keys(grades).length}.`)}
        </div>
      </form>
      {passed && <div className={styles.verdict}>
        <h3>Justifier le choix</h3>
        <ul>
          {idsThresholds.map((threshold) => {
            const result = measureIdsThreshold(threshold);
            return <li key={threshold}><strong>{threshold}.</strong> {result.detected} détectée(s), {result.missed} manquée(s), {result.falseAlarms} fausse(s) alerte(s), délai maximal {result.maxDelayMs} ms.</li>;
          })}
        </ul>
        <p>B satisfait les critères de l’exercice. La fenêtre W10 reste manquée. Pour valider ce choix au-delà de ce relevé, vérifie son comportement sur un jeu indépendant couvrant les modes prévus.</p>
      </div>}
    </section>
  );
}
