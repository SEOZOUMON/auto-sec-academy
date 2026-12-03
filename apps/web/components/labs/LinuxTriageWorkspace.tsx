"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { linuxBench, linuxObservations, linuxTriageQuestions } from "../../data/linuxTriage";
import styles from "./CanCaptureWorkspace.module.css";

export default function LinuxTriageWorkspace({ onValidated }: { onValidated: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grades, setGrades] = useState<boolean[] | null>(null);
  const passed = grades?.every(Boolean) ?? false;

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const result = linuxTriageQuestions.map(({ id, correct }) => answers[id] === String(correct));
    setGrades(result);
    if (result.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Examiner les pièces du banc</h2>
        <p>Le plan attend le flux <code>{linuxBench.expectedId}</code> sur <code>{linuxBench.expectedInterface}</code>. Les trois relevés sont synthétiques et les temps sont relatifs au démarrage du scénario.</p>
        {linuxObservations.map(({ id, label, source, text }) => (
          <details key={id}>
            <summary>{label}</summary>
            <p>{source}</p>
            <pre style={{ overflowX: "auto" }}><code>{text}</code></pre>
          </details>
        ))}
        <Link href="/modules/n3-linux#n3-linux-l1">Revoir la lecture guidée</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Justifier le diagnostic</h2>
        <form className={styles.form} onSubmit={validate}>
          {linuxTriageQuestions.map(({ id, prompt, options }, index) => (
            <label className={styles.field} key={id}>{prompt}
              <select required disabled={passed} value={answers[id] ?? ""} aria-invalid={grades?.[index] === false}
                onChange={({ target }) => { setAnswers({ ...answers, [id]: target.value }); setGrades(null); }}>
                <option value="">Choisir un constat</option>
                {options.map((option, position) => <option value={position} key={option}>{option}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button type="submit" className="primaryButton">Vérifier mon diagnostic</button>}
          <div role="status">{grades && (passed ? "Le diagnostic initial est validé." : `${grades.filter(Boolean).length} sur ${grades.length} réponses correctes.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Rédiger le constat</h3>
          <ul>{linuxTriageQuestions.map(({ id, feedback }) => <li key={id}>{feedback}</li>)}</ul>
          <p>Le flux recherché reste à mesurer sur vcan0. Ce premier relevé oriente la prochaine observation.</p>
          <Link href="/commands#diagnostic-linux">Télécharger les relevés et rédiger le compte rendu</Link>
        </div>}
      </section>
    </div>
  );
}
