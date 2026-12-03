import Link from "next/link";

export default function CanAnomaliesLesson() {
  return (
    <section className="labInstructions" aria-labelledby="can-interval-example">
      <h3 id="can-interval-example">Exemple guidé · Mesurer avant de conclure</h3>
      <p>Sur un banc fictif, le message doit revenir toutes les 10 ± 1 ms. Sur un seul collecteur, il est enregistré à 0, 10, 21 et 33 ms. Repère l’intervalle hors tolérance et prépare une phrase qui précise où il a été observé.</p>
      <details>
        <summary>Voir le calcul et l’explication</summary>
        <p>Les écarts successifs sont de 10, 11 et 12 ms. La plage admise va de 9 à 11 ms, bornes incluses. Entre 21 et 33 ms, l’intervalle enregistré dépasse la borne haute de 1 ms. La vérification suivante consiste à consulter le compteur de pertes sur cette fenêtre et à comparer la séquence avec un deuxième relevé.</p>
      </details>
      <p><Link href="/labs/24">Appliquer la méthode aux trois dossiers du TP</Link></p>
    </section>
  );
}
