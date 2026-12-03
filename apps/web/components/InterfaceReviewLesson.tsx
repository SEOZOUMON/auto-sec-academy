import Link from "next/link";
import styles from "./labs/CanCaptureWorkspace.module.css";

export default function InterfaceReviewLesson() {
  return (
    <section className="labInstructions" aria-labelledby="interface-review-example">
      <h3 id="interface-review-example">Exemple guidé · Vérifier une transition</h3>
      <p>Dans ce scénario fictif, le port SWD doit rester fermé en production et se refermer à la fin d’une session de maintenance. Quel résultat manque pour valider la règle ?</p>
      <table className={styles.frames}>
        <caption>Rapport établi sur la même version candidate</caption>
        <thead>
          <tr><th scope="col">État du calculateur</th><th scope="col">Accès attendu</th><th scope="col">Accès observé</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Production avant service</th><td>Refusé</td><td>Refusé</td></tr>
          <tr><th scope="row">Maintenance approuvée</th><td>Autorisé</td><td>Autorisé</td></tr>
          <tr><th scope="row">Retour en production</th><td>Refusé</td><td>Non vérifié</td></tr>
        </tbody>
      </table>
      <details>
        <summary>Voir le raisonnement</summary>
        <p>Le rapport couvre l’état initial et la session approuvée. Pour valider la fermeture, l’essai doit aussi constater le refus après le retour en production. La décision reste en attente sur ce point.</p>
      </details>
      <p><Link href="/labs/25">Appliquer la méthode aux quatre dossiers du TP</Link></p>
    </section>
  );
}
