import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { memberCookie, memberFromCookie } from "../lib/memberSession";
import styles from "./Accueil.module.css";

export default async function Home() {
  if (memberFromCookie((await cookies()).get(memberCookie)?.value)) redirect("/parcours");

  return (
    <main className={styles.home}>
      <section className={styles.hero} aria-labelledby="accueil-titre">
        <p className={styles.category}>Cybersécurité automobile</p>
        <h1 id="accueil-titre">Apprends à sécuriser les véhicules connectés</h1>
        <p className={styles.intro}>
          Comprends comment les systèmes embarqués communiquent, apprends à repérer les anomalies
          et entraîne-toi à justifier tes conclusions sur des cas concrets.
        </p>
        <div className={styles.actions}>
          <Link className="primaryButton" href="/auth?mode=signup">Créer mon compte gratuit</Link>
          <Link className="secondaryButton" href="/auth?mode=login">Me connecter</Link>
        </div>
        <p className={styles.access}>Connecte-toi pour découvrir les cours et accéder aux laboratoires.</p>
      </section>
      <div className={styles.benefits}>
        <section>
          <h2>Apprends à ton rythme</h2>
          <p>Avance dans un parcours progressif, des fondamentaux à l’analyse de systèmes embarqués.</p>
        </section>
        <section>
          <h2>Entraîne-toi dans ton navigateur</h2>
          <p>Travaille sur des traces, des mesures et des dossiers d’enquête dans des ateliers pratiques.</p>
        </section>
        <section>
          <h2>Mesure tes progrès</h2>
          <p>Valide tes acquis, retrouve tes résultats et reprends ton parcours à tout moment.</p>
        </section>
      </div>
    </main>
  );
}
