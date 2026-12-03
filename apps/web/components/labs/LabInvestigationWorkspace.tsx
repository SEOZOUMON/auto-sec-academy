"use client";

import { useEffect, useState } from "react";
import type {
  EvidenceFile,
  InvestigationResult,
  PublicInvestigation,
  SubmittedCheck,
} from "../../data/labInvestigations/types";
import styles from "./LabInvestigationWorkspace.module.css";

type Answer = Omit<SubmittedCheck, "id">;
type Answers = Record<string, Answer>;

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv(file: EvidenceFile) {
  const csv = [file.columns, ...file.rows]
    .map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  download(file.name, `\ufeff${csv}\r\n`, "text/csv;charset=utf-8");
}

type Props = { labId: number; accountId: string | null; onValidated: () => void };

export default function LabInvestigationWorkspace({ labId, accountId, onValidated }: Props) {
  const [mission, setMission] = useState<PublicInvestigation>();
  const [fileIndex, setFileIndex] = useState(0);
  const [filter, setFilter] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [notes, setNotes] = useState("");
  const [result, setResult] = useState<InvestigationResult>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const endpoint = `/api/labs/${labId}/investigation`;
  const draftKey = `autosec-investigation-${labId}:${accountId ?? "guest"}`;

  useEffect(() => {
    const cancel = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: cancel.signal });
        if (!response.ok) throw new Error("Impossible de charger la mission.");
        const loaded: PublicInvestigation = await response.json();
        if (cancel.signal.aborted) return;
        setMission(loaded);
        try {
          const stored = window.sessionStorage.getItem(draftKey);
          if (stored) {
            const draft = JSON.parse(stored);
            setAnswers(draft.answers ?? {});
            setNotes(draft.notes ?? "");
          }
        } catch {
          // A browser can make session storage unavailable.
        }
      } catch {
        if (!cancel.signal.aborted) setMessage("Impossible de charger la mission. Actualise la page pour réessayer.");
      }
    }
    void load();
    return () => cancel.abort();
  }, [endpoint, draftKey]);

  function saveDraft(next: Answers, nextNotes: string) {
    try {
      window.sessionStorage.setItem(draftKey, JSON.stringify({ answers: next, notes: nextNotes }));
    } catch {
      // Retain the draft in the page if storage is unavailable.
    }
  }

  function editAnswer(id: string, edit: Partial<Answer>) {
    const next = { ...answers, [id]: { ...(answers[id] ?? { value: "" }), ...edit } };
    setAnswers(next);
    setResult(undefined);
    setMessage("");
    saveDraft(next, notes);
  }

  async function grade() {
    if (!mission || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const entries = mission.checks.map(({ id }) => ({ id, ...(answers[id] ?? { value: "" }) }));
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entries),
      });
      if (!response.ok) throw new Error("La correction est indisponible.");
      const graded: InvestigationResult = await response.json();
      setResult(graded);
      if (graded.passed) onValidated();
    } catch {
      setMessage("La correction est indisponible. Réessaie dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  function exportReport() {
    if (!mission || !result?.passed) return;
    const findings = mission.checks.flatMap((check) => {
      const entry = answers[check.id];
      const proof = check.proofFile && entry.proof ? ` — ${check.proofFile}, ligne ${entry.proof}` : "";
      return [`- ${check.prompt}`, `  ${entry.value}${check.unit ? ` ${check.unit}` : ""}${proof}`];
    });
    const document = [
      `# Lab ${String(labId).padStart(2, "0")} · ${mission.title}`,
      "", "## Résultats vérifiés", "", ...findings,
      "", "## Note de restitution", "", notes.trim(), "",
    ].join("\n");
    download(`lab-${String(labId).padStart(2, "0")}-rapport.md`, document, "text/markdown;charset=utf-8");
  }

  if (!mission) {
    return <p className={message ? "feedback error" : "labWorkspace"} role="status">{message || "Chargement de la mission…"}</p>;
  }

  const file = mission.evidence[fileIndex];
  const search = filter.trim().toLowerCase();
  const rows = search ? file.rows.filter((row) => row.some((cell) => cell.toLowerCase().includes(search))) : file.rows;
  const score = result?.checks.filter((check) => check.correct).length ?? 0;

  return (
    <section className={styles.workspace} aria-labelledby="investigation-title">
      <header className={styles.brief}>
        <div>
          <h2 id="investigation-title">{mission.title}</h2>
          <p>{mission.brief}</p>
        </div>
        <aside>
          <h3>Plan de travail</h3>
          <ol>{mission.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        </aside>
      </header>

      <section className={styles.panel} aria-labelledby="investigation-evidence">
        <h3 id="investigation-evidence">Pièces de preuve</h3>
        <div className={styles.toolbar}>
          {mission.evidence.length > 1 && <label>Fichier
            <select value={fileIndex} onChange={(event) => { setFileIndex(Number(event.target.value)); setFilter(""); }}>
              {mission.evidence.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}
            </select>
          </label>}
          <label>Filtrer les lignes <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} /></label>
          <button className="secondaryButton" type="button" onClick={() => exportCsv(file)}>Télécharger {file.name}</button>
        </div>
        <p>{file.description}</p>
        <div className={styles.tableRegion} tabIndex={0} role="region" aria-label={`Données de ${file.name}`}>
          <table>
            <thead><tr>{file.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>{rows.map(([row, ...cells]) => (
              <tr key={row}><th scope="row">{row}</th>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>
            ))}</tbody>
          </table>
          {!rows.length && <p>Aucune ligne ne correspond au filtre.</p>}
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="investigation-checks">
        <h3 id="investigation-checks">Vérifier tes résultats</h3>
        <form onSubmit={(event) => { event.preventDefault(); void grade(); }}>
          <ol className={styles.checks}>
            {mission.checks.map((check) => {
              const proofFile = mission.evidence.find((item) => item.name === check.proofFile);
              const feedback = result?.checks.find(({ id }) => id === check.id);
              const field = `investigation-${labId}-${check.id}`;
              return (
                <li key={check.id}>
                  <label htmlFor={field}>{check.prompt}</label>
                  <div className={styles.fields}>
                    <input id={field} required maxLength={160} disabled={busy} inputMode={check.numeric ? "decimal" : "text"}
                      value={answers[check.id]?.value ?? ""} onChange={(event) => editAnswer(check.id, { value: event.target.value })} />
                    {check.unit && <span>{check.unit}</span>}
                    {proofFile && <label>Ligne de preuve
                      <select required disabled={busy} value={answers[check.id]?.proof ?? ""} onChange={(event) => editAnswer(check.id, { proof: event.target.value })}>
                        <option value="">Choisir dans {proofFile.name}</option>
                        {proofFile.rows.map(([row]) => <option key={row} value={row}>{row}</option>)}
                      </select>
                    </label>}
                  </div>
                  <details><summary>Voir l’indice</summary><p>{check.hint}</p></details>
                  {feedback && <p className={feedback.correct ? styles.correct : styles.review}>
                    {feedback.correct ? "✓ " : "À revoir · "}{feedback.feedback}
                  </p>}
                </li>
              );
            })}
          </ol>
          <button className="primaryButton" type="submit" disabled={busy}>{busy ? "Correction…" : "Vérifier la mission"}</button>
          {message && <p className="feedback error" role="alert">{message}</p>}
          {result && <p role="status" className={result.passed ? styles.correct : styles.review}>
            {result.passed ? "Mission validée" : "Résultats à compléter"} · {score}/{mission.checks.length} vérifications
          </p>}
        </form>
      </section>

      <section className={styles.panel} aria-labelledby="investigation-report">
        <h3 id="investigation-report">Restitution</h3>
        <p>{mission.deliverable}</p>
        <label className={styles.report}>Ta note d’analyse
          <textarea value={notes} maxLength={4000} rows={4} onChange={(event) => {
            setNotes(event.target.value);
            saveDraft(answers, event.target.value);
          }} />
        </label>
        <button className="secondaryButton" type="button" disabled={!result?.passed} onClick={exportReport}>Télécharger le rapport vérifié</button>
      </section>
    </section>
  );
}
