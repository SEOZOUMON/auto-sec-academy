"use client";

import Link from "next/link";
import { useState } from "react";
import { hex } from "../data/diagnosticTrace";
import { doipHeaders, doipSamples, inspectDoip } from "../data/doipTrace";
import styles from "./CanFrameExplorer.module.css";

const reply = doipSamples[1];
const inspected = inspectDoip(reply.bytes);

export default function DoipLesson() {
  const [index, setIndex] = useState(0);
  const field = doipHeaders[index];
  return (
    <section className={styles.explorer} aria-labelledby="doip-header">
      <h3 id="doip-header">Découper un message DoIP</h3>
      <p>Les octets ci-dessous sont extraits d’un flux TCP synthétique. Le message reprend la même réponse UDS que dans l’exercice ISO-TP.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(105px, 1fr))" }} role="group" aria-label="Champs de l’en-tête DoIP">
        {doipHeaders.map(({ name, count }, position) => (
          <button key={name} type="button" aria-pressed={position === index} onClick={() => setIndex(position)}>
            <strong>{name}</strong><span>{count} octet(s)</span>
          </button>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        <h4>{field.name}</h4><p><code>{reply.bytes.slice(field.offset, field.offset + field.count).map(hex).join(" ")}</code></p>
        <p>{field.detail}</p>
      </div>
      <h3>Lire les adresses logiques, puis le message UDS</h3>
      {inspected.status === "uds_response" && <>
        <p>Les quatre premiers octets de charge portent deux adresses logiques DoIP. Source <code>{inspected.payload.slice(0, 2).map(hex).join(" ")}</code>, cible <code>{inspected.payload.slice(2, 4).map(hex).join(" ")}</code>. Elles se distinguent des adresses IP.</p>
        <p>Message UDS · <code>{inspected.payload.slice(4).map(hex).join(" ")}</code>. Le SID <code>62</code> indique une réponse positive à <code>ReadDataByIdentifier</code>.</p>
      </>}
      <h3>Faire la différence entre deux réponses</h3>
      <p>Le type DoIP <code>0x8002</code> signale un acquittement positif de prise en charge du message de diagnostic. Pour obtenir le résultat UDS, cherche le message applicatif porté par un type <code>0x8001</code> dans la direction de réponse.</p>
      <div className={styles.exercise}>
        <h4>Explique ton verdict</h4>
        <p>Tu observes un acquittement DoIP, puis la capture s’arrête. Peux-tu conclure que la lecture a réussi ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>L’acquittement observable confirme la prise en charge au niveau DoIP. Le résultat de la lecture demeure indéterminé tant qu’une réponse UDS complète n’a pas été observée.</p></details>
      </div>
      <p><Link href="/labs/16">Classer les relevés dans le TP</Link> · <Link href="/commands#trace-doip">Télécharger le relevé dans Commandes</Link></p>
    </section>
  );
}
