"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { hex } from "../../data/diagnosticTrace";
import { doipSamples, inspectDoip } from "../../data/doipTrace";
import styles from "./CanCaptureWorkspace.module.css";

const verdicts = {
  transport_ack: "Acquittement positif DoIP",
  uds_response: "Réponse UDS positive observée",
  incomplete: "Message incomplet dans le relevé",
};

export default function DoipCaptureWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = doipSamples.map(({ id, bytes }) => answers[id] === inspectDoip(bytes).status);
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Lire trois extraits du flux</h2>
        <p>Chaque extrait commence sur un en-tête DoIP. Compare le type et la longueur annoncée au nombre d’octets observés avant de lire le contenu.</p>
        <table className={styles.frames}>
          <caption>Octets hexadécimaux conservés dans les relevés</caption>
          <thead><tr><th scope="col">Relevé</th><th scope="col">En-tête · 8 octets</th><th scope="col">Charge observée</th></tr></thead>
          <tbody>{doipSamples.map(({ id, bytes }) => (
            <tr key={id}><td>{id}</td><td><code>{bytes.slice(0, 8).map(hex).join(" ")}</code></td><td><code>{bytes.slice(8).map(hex).join(" ")}</code></td></tr>
          ))}</tbody>
        </table>
        <Link href="/modules/n1-diagnostic#n1-diag-4">Revoir le décodage pas à pas</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Indiquer le niveau du constat</h2>
        <form className={styles.form} onSubmit={validate}>
          {doipSamples.map(({ id }, index) => (
            <label className={styles.field} key={id}>Relevé {id}
              <select required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
                <option value="">Choisir un verdict</option>
                {Object.entries(verdicts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier mes verdicts</button>}
          <div role="status">{grades && (passed ? "Les trois verdicts sont corrects." : `${grades.filter(Boolean).length} sur ${grades.length} verdicts corrects.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Justifier les observations</h3>
          <ul>
            <li>A · type <code>8002</code> et code <code>00</code>. Le constat porte sur l’acquittement DoIP.</li>
            <li>B · type <code>8001</code> et SID <code>62</code> après les adresses logiques. La réponse applicative est positive.</li>
            <li>C · longueur de charge annoncée de 14 octets, 10 observés. Le relevé ne suffit pas à conclure sur le résultat UDS.</li>
          </ul>
        </div>}
      </section>
    </div>
  );
}
