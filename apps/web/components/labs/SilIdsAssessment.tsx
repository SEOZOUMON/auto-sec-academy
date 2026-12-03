"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { gradeSilIds, matrixFields, silIdsScenario, type MatrixField, type SilIdsAnswer } from "../../data/silIdsScenario";
import { supabase } from "../../lib/supabase";
import styles from "./CanCaptureWorkspace.module.css";

const fields = Object.keys(matrixFields) as MatrixField[];
const emptyMatrix = { truePositive: "", falsePositive: "", trueNegative: "", falseNegative: "" };

function createReport(answer: SilIdsAnswer) {
  const { maxFalsePositives, maxFalseNegatives } = silIdsScenario.criteria;
  return [
    `# ${silIdsScenario.title}`,
    "",
    `Scénario ${silIdsScenario.id} · version ${silIdsScenario.version}.`,
    "",
    `- Points de fonctionnement testés : seuils ${silIdsScenario.thresholds.join(", ")}.`,
    `- Règle du détecteur : une observation déclenche une alerte si son score est supérieur ou égal au seuil.`,
    `- Seuil retenu : ${answer.threshold}.`,
    ...fields.map((field) => `- ${matrixFields[field]} : ${answer[field]}.`),
    `- Critères : au plus ${maxFalsePositives} faux positif et ${maxFalseNegatives} faux négatif.`,
    "- Verdict : conforme sur les dix observations de référence.",
    "",
    "Pour généraliser le résultat, évaluer le seuil sur des données indépendantes et plus variées.",
  ].join("\n");
}

export default function SilIdsAssessment({ onValidated }: { onValidated: () => void }) {
  const [threshold, setThreshold] = useState("");
  const [values, setValues] = useState(emptyMatrix);
  const [feedback, setFeedback] = useState<ReturnType<typeof gradeSilIds> | null>(null);
  const [passedAnswer, setPassedAnswer] = useState<SilIdsAnswer | null>(null);
  const [proof, setProof] = useState("");
  const [proofMessage, setProofMessage] = useState("");
  const [creatingProof, setCreatingProof] = useState(false);

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passedAnswer) return;

    const answer = {
      threshold: Number(threshold),
      truePositive: Number(values.truePositive),
      falsePositive: Number(values.falsePositive),
      trueNegative: Number(values.trueNegative),
      falseNegative: Number(values.falseNegative),
    };
    const verdict = gradeSilIds(answer);
    setFeedback(verdict);
    if (Object.values(verdict).every(Boolean)) {
      setPassedAnswer(answer);
      onValidated();
    }
  }

  async function publishProof() {
    if (!passedAnswer || creatingProof) return;
    setCreatingProof(true);
    setProofMessage("");
    try {
      const session = supabase && await supabase.auth.getSession();
      const token = session?.data.session?.access_token;
      if (!token) {
        setProofMessage("Connecte-toi pour créer un lien de vérification.");
        return;
      }
      const response = await fetch("/api/verified-labs/sil-ids", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ version: silIdsScenario.version, answer: passedAnswer }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.path !== "string") {
        setProofMessage(result.error ?? "La vérification est indisponible.");
        return;
      }
      setProof(result.path);
    } catch {
      setProofMessage("Le serveur n’a pas pu être joint. Tu peux réessayer.");
    } finally {
      setCreatingProof(false);
    }
  }

  return (
    <div className={styles.workspace}>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Observations de référence</h2>
        <p><Link href="/commands#dossier-validation-sil">Télécharger la fiche de dossier SIL et Desk-HIL</Link></p>
        <p>Le détecteur déclenche une alerte quand le score est supérieur ou égal au seuil. Choisis un seuil qui donne au plus {silIdsScenario.criteria.maxFalsePositives} faux positif et {silIdsScenario.criteria.maxFalseNegatives} faux négatif.</p>
        <table className={styles.frames}>
          <caption>Mesures synthétiques et état de référence · v{silIdsScenario.version}</caption>
          <thead><tr><th scope="col">Observation</th><th scope="col">Score</th><th scope="col">État réel</th></tr></thead>
          <tbody>
            {silIdsScenario.samples.map((sample) => (
              <tr key={sample.id}><th scope="row">{sample.id}</th><td>{sample.score}</td><td>{sample.anomaly ? "Anomalie" : "Nominal"}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className={`labInstructions ${styles.panel}`}>
        <h2>Matrice de confusion</h2>
        <form className={styles.form} onSubmit={validate}>
          <label className={styles.field}>
            Seuil retenu
            <select required disabled={Boolean(passedAnswer)} value={threshold} aria-invalid={feedback?.threshold === false}
              onChange={(event) => { setThreshold(event.target.value); setFeedback(null); }}>
              <option value="">Choisir un seuil</option>
              {silIdsScenario.thresholds.map((value) => <option value={value} key={value}>{value}</option>)}
            </select>
            {feedback?.threshold === false && <span>Ce seuil ne respecte pas les deux critères.</span>}
          </label>
          {fields.map((field) => (
            <label className={styles.field} key={field}>
              {matrixFields[field]}
              <input type="number" min={0} max={silIdsScenario.samples.length} required readOnly={Boolean(passedAnswer)}
                value={values[field]} aria-invalid={feedback?.[field] === false}
                onChange={(event) => { setValues({ ...values, [field]: event.target.value }); setFeedback(null); }} />
              {feedback?.[field] === false && <span>Recompte les observations pour ce seuil.</span>}
            </label>
          ))}
          {!passedAnswer && <button className="primaryButton" type="submit">Vérifier le seuil et les mesures</button>}
          <div role="status">
            {passedAnswer ? "Seuil et mesures validés." : feedback ? "Revois les champs signalés puis réessaie." : null}
          </div>
        </form>
        {passedAnswer && (
          <div className={styles.verdict}>
            <a className="secondaryButton" download="rapport-sil-ids.md"
              href={`data:text/markdown;charset=utf-8,${encodeURIComponent(createReport(passedAnswer))}`}>Télécharger le rapport</a>
            <h3>Partager un résultat vérifié</h3>
            <p>Le lien permet de vérifier la réussite, la date et la version du TP. Ton identité reste privée.</p>
            {proof ? <Link className="secondaryButton" href={proof}>Ouvrir le résultat à partager</Link> : (
              <button className="secondaryButton" type="button" disabled={creatingProof} onClick={publishProof}>
                {creatingProof ? "Vérification en cours…" : "Créer un lien de vérification"}
              </button>
            )}
            <div role="status">{proofMessage}</div>
          </div>
        )}
      </section>
    </div>
  );
}
