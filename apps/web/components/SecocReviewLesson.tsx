import Link from "next/link";
import styles from "./labs/CanCaptureWorkspace.module.css";

export default function SecocReviewLesson() {
  return (
    <section className="labInstructions" aria-labelledby="secoc-trace-example">
      <h3 id="secoc-trace-example">Exemple guidé · Relier deux points d’observation</h3>
      <table className={styles.frames}>
        <caption>Extrait fictif avec un identifiant de corrélation par réception</caption>
        <thead>
          <tr><th scope="col">Réception</th><th scope="col">Observation SecOC</th><th scope="col">Observation applicative</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">41</th><td>Vérification réussie</td><td>Réception confirmée</td></tr>
          <tr><th scope="row">42</th><td>Vérification réussie</td><td>Absente de l’extrait</td></tr>
        </tbody>
      </table>
      <p>Pour quelle réception disposes-tu d’une preuve des deux étapes ?</p>
      <details>
        <summary>Voir le raisonnement</summary>
        <p>La réception 41 est observée aux deux points. Pour la réception 42, le résultat SecOC est établi et l’issue applicative reste inconnue. Cherche un événement portant la référence 42 dans un journal dont la fenêtre couvre cette réception.</p>
      </details>
      <p><Link href="/labs/28">Interpréter les quatre journaux du TP</Link></p>
    </section>
  );
}
