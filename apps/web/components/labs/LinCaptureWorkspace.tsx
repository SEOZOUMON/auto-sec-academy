"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { linHex, linPractice, linSchedule } from "../../data/linSchedule";
import styles from "./CanCaptureWorkspace.module.css";

const verdicts = {
  complete: "En-tête et réponse observés",
  header_only: "En-tête observé, réponse absente",
  not_observed: "Aucun en-tête observé",
} as const;

export default function LinCaptureWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [publisher, setPublisher] = useState("");
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;
  const missing = linPractice.find(({ observed }) => observed === "header_only");

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed || !missing) return;
    const results = [
      ...linPractice.map(({ ms, observed }) => answers[ms] === observed),
      publisher === missing.slot.publisher,
    ];
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Comparer le plan et la capture</h2>
        <p>Le calendrier et les valeurs viennent du scénario synthétique. Pour chaque créneau, sépare ce qui était prévu de ce qui est visible dans la fenêtre de capture.</p>
        <table className={styles.frames}>
          <caption>Créneaux planifiés et éditeurs attendus</caption>
          <thead><tr><th scope="col">Temps</th><th scope="col">ID LIN</th><th scope="col">Éditeur</th></tr></thead>
          <tbody>{linPractice.map(({ ms, slot }) => (
            <tr key={ms}><td>{ms} ms</td><td><code>0x{linHex(slot.id)}</code></td><td>{slot.publisher}</td></tr>
          ))}</tbody>
        </table>
        <table className={styles.frames}>
          <caption>En-têtes et réponses effectivement observés</caption>
          <thead><tr><th scope="col">Temps</th><th scope="col">PID</th><th scope="col">Octets de réponse, checksum inclus</th></tr></thead>
          <tbody>{linPractice.filter(({ observed }) => observed !== "not_observed").map(({ ms, slot, observed }) => (
            <tr key={ms}><td>{ms} ms</td><td><code>0x{linHex(slot.pid)}</code></td><td>{observed === "complete" ? <code>{slot.data} {slot.checksum}</code> : "—"}</td></tr>
          ))}</tbody>
        </table>
        <Link href="/modules/n1-lin-flexray-ethernet#n1-bus-1">Revoir le calendrier interactif</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Justifier les observations</h2>
        <form className={styles.form} onSubmit={check}>
          {linPractice.map(({ ms }, index) => (
            <label key={ms} className={styles.field}>Créneau de {ms} ms
              <select required disabled={passed} value={answers[ms] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={(event) => { setAnswers({ ...answers, [ms]: event.target.value }); setGrades(null); }}>
                <option value="">Sélectionner un constat</option>
                {Object.entries(verdicts).map(([id, text]) => <option value={id} key={id}>{text}</option>)}
              </select>
            </label>
          ))}
          <label className={styles.field}>Éditeur attendu pour l’en-tête sans réponse
            <select required disabled={passed} value={publisher} aria-invalid={grades?.[linPractice.length] === false}
              onChange={(event) => { setPublisher(event.target.value); setGrades(null); }}>
              <option value="">Sélectionner un éditeur</option>
              {linSchedule.map((slot) => <option value={slot.publisher} key={slot.id}>{slot.publisher}</option>)}
            </select>
          </label>
          {!passed && <button type="submit" className="primaryButton">Vérifier mes constats</button>}
          <div role="status">{grades && (passed ? "Les quatre constats sont validés." : `${grades.filter(Boolean).length} sur ${grades.length} constats corrects.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Rédiger le compte rendu</h3>
          <p>À 30 ms, l’en-tête et la réponse sont visibles. À 38 ms, l’en-tête est visible et la réponse attendue du capteur ne l’est pas. À 50 ms, aucun en-tête n’est visible. Pour rechercher la cause du dernier écart, commence par vérifier la couverture et l’horodatage de la capture.</p>
        </div>}
      </section>
    </div>
  );
}
