import Link from "next/link";
import styles from "./labs/CanCaptureWorkspace.module.css";

export default function SilValidationLesson() {
  return (
    <section className="labInstructions" aria-labelledby="sil-validation-example">
      <h3 id="sil-validation-example">Exemple guidé · Borner un verdict</h3>
      <p>Un plan fictif exige un délai maximal de 60 ms sur la cible physique. Que permettent d’établir les deux relevés ci-dessous ?</p>
      <table className={styles.frames}>
        <caption>Mesures réalisées à deux points d’observation différents</caption>
        <thead>
          <tr><th scope="col">Banc</th><th scope="col">Mesure disponible</th><th scope="col">Résultat</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">SIL</th><td>Délai entre deux événements simulés</td><td>42 ms</td></tr>
          <tr><th scope="row">Desk-HIL</th><td>Délai entre l’entrée physique et la sortie de la cible</td><td>58 ms ± 4 ms</td></tr>
        </tbody>
      </table>
      <details>
        <summary>Voir le raisonnement</summary>
        <p>Le SIL documente le délai simulé. Sur le banc matériel, la plage de mesure va de 54 à 62 ms. Si le plan exige que la borne haute soit au plus égale à 60 ms, le résultat reste indéterminé. Une mesure plus précise peut permettre de trancher.</p>
      </details>
      <p><Link href="/labs/11">Réaliser et documenter le TP SIL</Link> · <Link href="/commands#dossier-validation-sil">Télécharger la fiche de validation</Link></p>
    </section>
  );
}
