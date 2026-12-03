import Link from "next/link";
import styles from "./labs/CanCaptureWorkspace.module.css";

export default function SecureBootLesson() {
  return (
    <section className="labInstructions" aria-labelledby="boot-example">
      <h3 id="boot-example">Exemple guidé · Lire la décision de démarrage</h3>
      <p>Dans ce scénario fictif, chaque image doit présenter une signature valide et un compteur au moins égal à 12. Quel contrôle a déterminé le sort de chaque image ?</p>
      <table className={styles.frames}>
        <caption>Contrôles avant le transfert d’exécution</caption>
        <thead>
          <tr><th scope="col">Image</th><th scope="col">Signature</th><th scope="col">Compteur</th><th scope="col">Issue</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Principale</th><td>Valide</td><td>11</td><td>Refus</td></tr>
          <tr><th scope="row">Récupération</th><td>Valide</td><td>12</td><td>Exécutée</td></tr>
        </tbody>
      </table>
      <details>
        <summary>Voir le raisonnement</summary>
        <p>L’image principale est authentifiée, puis refusée parce que 11 est inférieur à 12. L’image de récupération satisfait les deux contrôles. La trace indique que l’exécution a été transférée à cette image.</p>
      </details>
      <p><Link href="/labs/27">Examiner les quatre journaux du TP</Link></p>
    </section>
  );
}
