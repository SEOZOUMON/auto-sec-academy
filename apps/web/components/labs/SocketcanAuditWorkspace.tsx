"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import SocketcanAuditTable from "../SocketcanAuditTable";
import { socketcanFrames, socketcanScope, socketcanVerdict } from "../../data/socketcanAudit";
import styles from "./CanCaptureWorkspace.module.css";

const verdicts = {
  keep: "Retenue dans le relevé",
  interface: "Exclue par le choix de l’interface",
  window: "Exclue par la fenêtre de mesure",
  filter: "Exclue par le filtre CAN",
};

export default function SocketcanAuditWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const results = socketcanFrames.map((frame) => answers[frame.label] === socketcanVerdict(frame));
    setGrades(results);
    if (results.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Délimiter le relevé</h2>
        <p>Le plan demande les trames de données standard <code>{socketcanScope.idLabel}</code> sur <code>{socketcanScope.interface}</code>, dans la fenêtre <strong>[{socketcanScope.startMs}, {socketcanScope.stopMs}) ms</strong>. La borne de début est incluse, celle de fin est exclue.</p>
        <SocketcanAuditTable frames={socketcanFrames} />
        <Link href="/modules/n3-socketcan#n3-socket-l2">Revoir la comparaison des filtres</Link>
        <Link href="/commands#lecture-socketcan">Télécharger la trace du TP</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Justifier la sélection</h2>
        <form className={styles.form} onSubmit={validate}>
          {socketcanFrames.map(({ label }, index) => (
            <label className={styles.field} key={label}>Trame {label}
              <select required disabled={passed} value={answers[label] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [label]: target.value }); setGrades(null); }}>
                <option value="">Choisir un constat</option>
                {Object.entries(verdicts).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier la sélection</button>}
          <div role="status">{grades && (passed ? "La sélection est validée." : `${grades.filter(Boolean).length} sur ${grades.length} constats corrects.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Expliquer le résultat</h3>
          <ul>
            <li>A précède la fenêtre. G tombe sur la borne de fin exclue.</li>
            <li>B répond aux critères, y compris la borne de début incluse.</li>
            <li>C est au format étendu, D est une trame distante et F porte un autre identifiant.</li>
            <li>E est observée sur vcan1, hors de l’interface demandée.</li>
          </ul>
        </div>}
      </section>
    </div>
  );
}
