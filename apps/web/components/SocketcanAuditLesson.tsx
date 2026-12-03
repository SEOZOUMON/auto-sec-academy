"use client";

import Link from "next/link";
import { useState } from "react";
import SocketcanAuditTable from "./SocketcanAuditTable";
import { socketcanFrames, socketcanMasks, socketcanScope, socketcanVerdict } from "../data/socketcanAudit";
import styles from "./CanFrameExplorer.module.css";

export default function SocketcanAuditLesson() {
  const [strict, setStrict] = useState(false);
  const mask = strict ? socketcanMasks.standardData : socketcanMasks.idOnly;
  const matches = socketcanFrames.filter((frame) => socketcanVerdict(frame, mask) === "keep");
  return (
    <section className={styles.explorer} aria-labelledby="socketcan-filter">
      <h3 id="socketcan-filter">Comparer deux périmètres de réception</h3>
      <p>Le scénario reprend l’interface attendue du TP Linux. Les deux filtres sont appliqués à la même trace sur <code>{socketcanScope.interface}</code>, du début {socketcanScope.startMs} ms inclus à la fin {socketcanScope.stopMs} ms exclue.</p>
      <p>SocketCAN compare les bits sélectionnés par le masque. Le masque <code>7FF</code> sélectionne les onze bits de poids faible. Le masque <code>C00007FF</code> y ajoute les bits EFF et RTR, qui permettent ici de retenir uniquement les trames de données au format standard.</p>
      <label><input type="checkbox" checked={strict} onChange={({ target }) => setStrict(target.checked)} /> Vérifier aussi le format standard et le type données</label>
      <div aria-live="polite">
        <p>Filtre · <code>{socketcanScope.idLabel.slice(2)}:{mask.toString(16).toUpperCase()}</code>. Trames retenues · {matches.length}.</p>
        <SocketcanAuditTable frames={matches} />
      </div>
      <div className={styles.exercise}>
        <h4>Explique l’écart entre les résultats</h4>
        <p>Pourquoi le filtre portant uniquement sur les onze bits conserve-t-il une trame étendue et une trame distante ?</p>
        <details><summary>Comparer avec la réponse de référence</summary><p>Les onze bits sélectionnés correspondent dans les deux cas. Avec le masque strict, le bit EFF écarte la trame au format étendu et le bit RTR écarte la trame distante.</p></details>
      </div>
      <p><Link href="/labs/23">Auditer le relevé complet dans le TP</Link> · <Link href="/commands#lecture-socketcan">Télécharger la trace</Link></p>
    </section>
  );
}
