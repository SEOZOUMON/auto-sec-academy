"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { captureDbc, captureFindings, captureFrames, captureRequirements } from "../../data/canCapture";
import styles from "./CanCaptureWorkspace.module.css";

const frameIds = [...new Set(captureFrames.map(({ id }) => id))];
const lastTimeMs = captureFrames[captureFrames.length - 1].timeMs;
const chartX = (timeMs: number) => 20 + (timeMs / lastTimeMs) * 460;
const frenchNumber = new Intl.NumberFormat("fr-FR");
const { referenceTimeMs, nominalPeriodMs, toleranceMs } = captureRequirements;
const { referenceAngle, longestInterval, outsideTolerance } = captureFindings;

const questions = [
  { label: `Valeur de DeltaAngle à ${referenceTimeMs} ms (°)`, expected: referenceAngle },
  { label: "Plus grand intervalle entre deux trames de SensorStatus (ms)", expected: longestInterval.durationMs },
  { label: "Horodatage de la trame qui clôt ce plus grand intervalle (ms)", expected: longestInterval.endMs },
];

const report = [
  "# Validation d’une capture CAN · scénario v1",
  "",
  `- Exigence de périodicité : ${nominalPeriodMs} ± ${toleranceMs} ms.`,
  `- DeltaAngle à ${referenceTimeMs} ms : ${referenceAngle === null ? "indisponible" : frenchNumber.format(referenceAngle) + "°"}.`,
  `- Plus grand intervalle : ${longestInterval.durationMs} ms, de ${longestInterval.startMs} à ${longestInterval.endMs} ms.`,
  `- Verdict : ${outsideTolerance.length ? "non conforme" : "conforme"} sur la capture (${outsideTolerance.length} intervalle(s) hors tolérance).`,
  "",
  "La capture synthétique permet de mesurer l’écart. La cause du retard demanderait des observations complémentaires.",
].join("\n");

function parseMeasurement(value: string) {
  const input = value.trim();
  return /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(input)
    ? Number(input.replace(",", "."))
    : null;
}

export default function CanCaptureWorkspace({ onValidated }: { onValidated: () => void }) {
  const [selectedId, setSelectedId] = useState<string>("all");
  const [selectedFrame, setSelectedFrame] = useState<number>(0);
  const [answers, setAnswers] = useState(() => questions.map(() => ""));
  const [results, setResults] = useState<boolean[] | null>(null);
  const passed = results?.every(Boolean) ?? false;
  const visibleFrames = captureFrames.filter(({ id }) => selectedId === "all" || selectedId === id);
  const currentFrame = visibleFrames[selectedFrame];

  function checkMeasurements(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passed) return;

    const checks = questions.map(({ expected }, index) =>
      expected !== null && parseMeasurement(answers[index]) === expected,
    );
    setResults(checks);
    if (checks.every(Boolean)) onValidated();
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`} aria-labelledby="capture-heading">
        <h2 id="capture-heading">Capture CAN et matrice DBC</h2>
        <p><Link className="backLink" href="/modules/n1-can-fondamentaux#decode-dbc">Revoir la méthode sur les trames d’entraînement</Link></p>
        <p>Vérifie si le message SensorStatus respecte une périodicité de {nominalPeriodMs} ± {toleranceMs} ms entre deux trames consécutives.</p>
        <details>
          <summary>Consulter la matrice DBC</summary>
          <pre className={styles.dbc}>{captureDbc}</pre>
          <a className="secondaryButton" download="autosec-capture-v1.dbc" href={`data:text/plain;charset=utf-8,${encodeURIComponent(captureDbc)}`}>Télécharger le DBC</a>
        </details>
        <label className={styles.field}>
          Identifiant CAN
          <select value={selectedId} onChange={(event) => {
            setSelectedId(event.target.value);
            setSelectedFrame(0);
          }}>
            <option value="all">Tous les identifiants</option>
            {frameIds.map((id) => <option value={id} key={id}>{id}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          Position du curseur dans la capture
          <input type="range" min={0} max={visibleFrames.length - 1} value={selectedFrame}
            aria-valuetext={`${currentFrame.timeMs} ms, ${currentFrame.id}`}
            onChange={(event) => setSelectedFrame(Number(event.target.value))} />
        </label>
        <p className={styles.cursor}>Trame sélectionnée à {currentFrame.timeMs} ms · {currentFrame.id}</p>
        <svg viewBox="0 0 500 60" role="img" aria-label="Chronologie des arrivées de trames, de 0 à 140 millisecondes" className={styles.timeline}>
          <line x1="20" x2="480" y1="22" y2="22" stroke="currentColor" opacity="0.4" />
          {visibleFrames.map(({ timeMs }) => (
            <circle key={timeMs} cx={chartX(timeMs)} cy="22" r={timeMs === currentFrame.timeMs ? 7 : 4} fill="currentColor" />
          ))}
          <text x="20" y="50" fill="currentColor">0 ms</text>
          <text x="480" y="50" fill="currentColor" textAnchor="end">{lastTimeMs} ms</text>
        </svg>
        <table className={styles.frames}>
          <caption>Trames de la capture synthétique</caption>
          <thead><tr><th scope="col">Temps (ms)</th><th scope="col">ID CAN</th><th scope="col">Données (hex)</th></tr></thead>
          <tbody>
            {visibleFrames.map(({ id, timeMs, bytes }) => (
              <tr key={timeMs} aria-current={timeMs === currentFrame.timeMs ? "true" : undefined}>
                <td>{timeMs}</td><td><code>{id}</code></td>
                <td><code>{bytes.map((byte) => byte.toString(16).toUpperCase().padStart(2, "0")).join(" ")}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className={`labInstructions ${styles.panel}`} aria-labelledby="measurements-heading">
        <h2 id="measurements-heading">Vérifier les mesures</h2>
        <form className={styles.form} onSubmit={checkMeasurements}>
          {questions.map(({ label }, index) => (
            <label className={styles.field} key={label}>
              {label}
              <input inputMode="decimal" required readOnly={passed} value={answers[index]}
                aria-invalid={results?.[index] === false}
                onChange={(event) => {
                  const value = event.target.value;
                  setAnswers((current) => current.map((answer, position) => position === index ? value : answer));
                  setResults(null);
                }} />
              {results && <span className={styles.fieldResult}>{results[index] ? "Mesure correcte" : "Mesure à revoir"}</span>}
            </label>
          ))}
          {!passed && <button className="primaryButton" type="submit">Vérifier les mesures</button>}
          <div role="status">
            {results && (passed ? "Les trois mesures sont correctes. Le TP est validé." : `${results.filter(Boolean).length} mesure(s) correcte(s) sur ${questions.length}.`)}
          </div>
        </form>
        {passed && (
          <div className={styles.verdict}>
            <h3>Verdict de validation</h3>
            <p>La périodicité est hors tolérance entre {longestInterval.startMs} et {longestInterval.endMs} ms. La capture établit l’écart observé.</p>
            <a className="secondaryButton" download="rapport-validation-can.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(report)}`}>
              Télécharger le rapport
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
