"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import DiagnosticTraceTable from "../DiagnosticTraceTable";
import { diagnosticTraces, reassembleDiagnosticResponse } from "../../data/diagnosticTrace";
import styles from "./CanCaptureWorkspace.module.css";

const cases = diagnosticTraces.slice(1);
const labels = {
  incomplete: "Transport incomplet",
  sequence_error: "Erreur de séquence ISO-TP",
  negative: "Réponse négative UDS complète",
} as const;

export default function DiagnosticCaptureWorkspace({ onValidated }: { onValidated: () => void }) {
  const [caseIndex, setCaseIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<boolean[] | null>(null);
  const passed = result?.every(Boolean) ?? false;

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;
    const grades = cases.map(({ id, frames }) => {
      const reassembled = reassembleDiagnosticResponse(frames);
      const status = reassembled.status === "complete" && reassembled.payload[0] === 0x7f
        ? "negative"
        : reassembled.status;
      return answers[id] === status;
    });
    setResult(grades);
    if (grades.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Comparer trois captures</h2>
        <p>L’outil de capture s’arrête après les lignes affichées. Les deux identifiants indiquent des directions distinctes dans ce scénario.</p>
        <label className={styles.field}>Capture affichée
          <select value={caseIndex} onChange={(event) => setCaseIndex(Number(event.target.value))}>
            {cases.map(({ id }, index) => <option key={id} value={index}>Capture {id}</option>)}
          </select>
        </label>
        <DiagnosticTraceTable frames={cases[caseIndex].frames} />
        <Link href="/modules/n1-diagnostic#n1-diag-2">Revoir l’échange guidé</Link>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Classer les observations</h2>
        <form className={styles.form} onSubmit={check}>
          {cases.map(({ id }, index) => (
            <label key={id} className={styles.field}>Verdict pour la capture {id}
              <select required value={answers[id] ?? ""} disabled={passed} aria-invalid={result?.[index] === false}
                onChange={(event) => { setAnswers({ ...answers, [id]: event.target.value }); setResult(null); }}>
                <option value="">Choisir le verdict</option>
                {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier les verdicts</button>}
          <div role="status">{result && (passed ? "Les trois verdicts sont corrects." : `${result.filter(Boolean).length} verdict(s) correct(s) sur ${cases.length}.`)}</div>
        </form>
        {passed && <div className={styles.verdict}>
          <h3>Justifier tes verdicts</h3>
          <ul>
            <li>B annonce dix octets et la capture s’arrête avant le dernier segment.</li>
            <li>C montre un premier segment consécutif numéroté 2 alors que 1 était attendu.</li>
            <li>D porte un message UDS complet. <code>7F</code> signale une réponse négative, <code>22</code> reprend le service et <code>31</code> est le code Request Out Of Range.</li>
          </ul>
        </div>}
      </section>
    </div>
  );
}
