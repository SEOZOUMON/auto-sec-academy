import Link from "next/link";
import styles from "./labs/CanCaptureWorkspace.module.css";

export default function IdsMetricsLesson() {
  return (
    <section className="labInstructions" aria-labelledby="ids-metrics-example">
      <h3 id="ids-metrics-example">Exemple guidé · Lire une matrice de confusion</h3>
      <table className={styles.frames}>
        <caption>Vingt fenêtres avec une référence indépendante</caption>
        <thead>
          <tr><th scope="col">Référence</th><th scope="col">Alerte</th><th scope="col">Sans alerte</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Anomalie</th><td>3 vrais positifs</td><td>2 faux négatifs</td></tr>
          <tr><th scope="row">Normale</th><td>1 faux positif</td><td>14 vrais négatifs</td></tr>
        </tbody>
      </table>
      <p>Sur les cinq anomalies de référence, combien sont détectées ? Parmi les quatre alertes, combien sont correctes ?</p>
      <details>
        <summary>Voir le calcul</summary>
        <p>Le rappel est de 3/5, soit 60 %. La précision est de 3/4, soit 75 %. Le taux de faux positifs est de 1/15, soit environ 6,7 % des fenêtres normales.</p>
      </details>
      <p><Link href="/labs/29">Comparer les deux configurations du TP</Link></p>
    </section>
  );
}
