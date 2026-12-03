"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { gatewayDecisionLabel, gatewayEvidence, gatewayRecords, gatewayRules } from "../../data/gatewayPolicy";
import styles from "./CanCaptureWorkspace.module.css";

const verdicts = {
  consistent: "Politique et relevés cohérents",
  unconfirmed: "Acheminement non confirmé en sortie",
  inconsistent: "Incohérence à examiner",
};

export default function GatewayPolicyWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = gatewayRecords.map((record) => answers[record.id] === gatewayEvidence(record));
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Comparer la politique et les relevés</h2>
        <p>Le scénario utilise deux autorisations explicites. La politique refuse les autres flux.</p>
        <ul>
          {gatewayRules.map(({ source, destination, service, mode }) => (
            <li key={service}><strong>{source} → {destination}</strong> · {service} en mode {mode.toLowerCase()}.</li>
          ))}
        </ul>
        <div style={{ overflowX: "auto" }}>
          <table className={styles.frames}>
            <caption>Journal et mesure de sortie synthétiques, corrélés par identifiant</caption>
            <thead><tr><th scope="col">Cas</th><th scope="col">Flux</th><th scope="col">Mode</th><th scope="col">Journal</th><th scope="col">Vu en sortie</th></tr></thead>
            <tbody>{gatewayRecords.map(({ id, ms, source, destination, service, mode, logged, seenOnExit }) => (
              <tr key={id}>
                <th scope="row">{id} · {ms} ms</th><td>{source} → {destination}<br />{service}</td>
                <td>{mode}</td><td>{gatewayDecisionLabel(logged)}</td><td>{seenOnExit ? "Oui" : "Non"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <Link href="/modules/n1-gateway-segmentation#n1-gw-1">Revoir la politique interactive</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Qualifier les quatre cas</h2>
        <form className={styles.form} onSubmit={validate}>
          {gatewayRecords.map(({ id }, index) => (
            <label className={styles.field} key={id}>Cas {id}
              <select required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
                <option value="">Choisir un constat</option>
                {Object.entries(verdicts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier mes constats</button>}
          <div role="status">{grades && (passed ? "Les quatre constats sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} constats corrects.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Justifier les constats</h3>
          <ul>
            <li>A · La règle autorise le flux. Le journal et la capture de sortie concordent.</li>
            <li>B · Le mode normal ne correspond pas à la règle. Le refus et l’absence d’observation sont cohérents avec le plan.</li>
            <li>C · La télémétrie est autorisée. La mesure de sortie ne confirme pas son acheminement.</li>
            <li>D · Le journal consigne un refus et le relevé de sortie montre un événement corrélé. Vérifie la corrélation et le périmètre de mesure avant de conclure sur la cause.</li>
          </ul>
        </div>}
      </section>
    </div>
  );
}
