"use client";

import Link from "next/link";
import { useState } from "react";
import DiagnosticTraceTable from "./DiagnosticTraceTable";
import { diagnosticTraces, hex, reassembleDiagnosticResponse } from "../data/diagnosticTrace";
import styles from "./CanFrameExplorer.module.css";

const steps = [
  { title: "Single Frame", detail: "Le préfixe 03 annonce trois octets de données de transport. Le message UDS est 22 01 23. Le SID 22 désigne ReadDataByIdentifier et 01 23 est le DID utilisé par ce scénario synthétique." },
  { title: "First Frame", detail: "Le type 1 indique le début d’un message segmenté. Les 12 bits de longueur donnent 0x00A, soit dix octets de charge utile ISO-TP. Les six premiers suivent les deux octets de contrôle." },
  { title: "Flow Control", detail: "Le destinataire règle la suite du transfert. Dans cette trace, 30 signifie que l’envoi peut continuer. Les valeurs BS et STmin de 00 n’imposent ici ni nouvelle pause par bloc ni délai minimal supplémentaire demandé entre trames consécutives. Aucun octet UDS n’est ajouté." },
  { title: "Consecutive Frame", detail: "Le type 2 indique une suite et le compteur de séquence vaut 1. Les quatre octets restants complètent le message de dix octets. Le préfixe 21 est une information ISO-TP, écartée du message UDS réassemblé." },
] as const;

const { frames } = diagnosticTraces[0];
const complete = reassembleDiagnosticResponse(frames);

export default function DiagnosticLesson() {
  const [step, setStep] = useState(0);
  return (
    <section className={styles.explorer} aria-labelledby="iso-tp-walkthrough">
      <h3 id="iso-tp-walkthrough">Suivre un échange du CAN jusqu’à UDS</h3>
      <p>Les identifiants et les valeurs de cette trace sont pédagogiques. Sélectionne une étape pour voir quels octets appartiennent au transport et lesquels constituent le message applicatif.</p>
      <DiagnosticTraceTable frames={frames} />
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }} role="group" aria-label="Étapes du transport ISO-TP">
        {steps.map(({ title }, index) => (
          <button type="button" key={title} aria-pressed={index === step} onClick={() => setStep(index)}>
            <strong>{title}</strong><span>{frames[index].ms} ms</span>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{steps[step].title}</h4>
        <p>{steps[step].detail}</p>
      </div>
      <details className={styles.exercise}>
        <summary>Voir l’interprétation UDS après réassemblage</summary>
        {complete.status === "complete" && <p>Message UDS · <code>{complete.payload.map(hex).join(" ")}</code></p>}
        <p><code>62</code> est le SID de réponse positive à <code>22</code>. <code>01 23</code> reprend le DID demandé. Le reste représente la valeur du DID. Dans cette trace, le scénario définit ces octets comme une version encodée en ASCII.</p>
        {complete.status === "complete" && <p>Version lue · <code>{String.fromCharCode(...complete.payload.slice(3))}</code></p>}
      </details>
      <div className={styles.exercise}>
        <h4>Explique la différence</h4>
        <p>Si le dernier segment manque, peux-tu conclure que le service UDS a répondu par un code négatif ? Justifie ta réponse en nommant la couche qui dispose des preuves.</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>La capture permet seulement de constater un message ISO-TP incomplet. Une réponse négative UDS elle-même est un message reçu et interprétable au niveau applicatif.</p></details>
      </div>
      <p><Link href="/labs/12">Analyser trois autres captures dans le TP</Link> · <Link href="/commands#trace-diagnostic">Ouvrir la fiche de lecture hors ligne</Link></p>
    </section>
  );
}
