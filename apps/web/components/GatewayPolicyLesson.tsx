"use client";

import Link from "next/link";
import { useState } from "react";
import { gatewayDecision, gatewayDecisionLabel, gatewayRules, type GatewayMode } from "../data/gatewayPolicy";
import styles from "./CanFrameExplorer.module.css";

export default function GatewayPolicyLesson() {
  const [mode, setMode] = useState<GatewayMode>("Normal");
  const flow = { ...gatewayRules[0], mode };
  const decision = gatewayDecision(flow);
  return (
    <section className={styles.explorer} aria-labelledby="gateway-policy-heading">
      <h3 id="gateway-policy-heading">Lire une politique de passerelle</h3>
      <p>Ce scénario fictif compare une lecture d’état entre deux segments. Change le mode et suis la décision étape par étape.</p>
      <div className={styles.fields} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }} role="group" aria-label="Mode de fonctionnement">
        {(["Normal", "Maintenance"] as const).map((option) => (
          <button type="button" key={option} aria-pressed={option === mode} onClick={() => setMode(option)}>{option}</button>
        ))}
      </div>
      <ol className={styles.explanation} aria-live="polite">
        <li><strong>Entrée</strong> · {flow.source} demande « {flow.service} » vers {flow.destination}.</li>
        <li><strong>Passerelle</strong> · elle compare le sens du flux, le service et le mode {mode.toLowerCase()} à la liste des autorisations.</li>
        <li><strong>Décision attendue</strong> · {gatewayDecisionLabel(decision)}. {decision === "allow"
          ? "Le flux correspond à la règle de maintenance."
          : "Le mode normal ne correspond à aucune règle pour ce flux."}</li>
      </ol>
      <h3>Vérifier la décision et son effet</h3>
      <p>La règle indique ce qui devrait arriver. Le journal indique la décision enregistrée. La capture de sortie indique uniquement ce qui était visible au point de mesure. Le TP conserve ces trois informations séparément.</p>
      <div className={styles.exercise}>
        <h4>Rédige une conclusion courte</h4>
        <p>Le journal affiche « Autoriser ». La capture de sortie ne contient aucun événement corrélé. Que peux-tu écrire dans un rapport ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>La décision consignée est conforme à la règle. L’acheminement reste non confirmé. Vérifie la couverture du segment de sortie, les horloges et le lien entre les événements avant d’attribuer une cause.</p></details>
      </div>
      <p><Link href="/labs/17">Analyser le journal dans le TP</Link> · <Link href="/commands#journal-passerelle">Télécharger le relevé dans Commandes</Link></p>
    </section>
  );
}
