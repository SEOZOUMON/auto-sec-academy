import Link from "next/link";
import { studySources, type StudyGuide as Guide, type StudySource } from "../data/studyGuides";
import styles from "./StudyGuide.module.css";

export function StudyReferences({ sources }: { sources: readonly StudySource[] }) {
  return (
    <details className={styles.details}>
      <summary>Sources et lectures</summary>
      <ul>
        {sources.map((key) => {
          const [label, url] = studySources[key];
          return <li key={key}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>;
        })}
      </ul>
    </details>
  );
}

export default function StudyGuide({ guide }: { guide: Guide }) {
  return (
    <section className={styles.guide} aria-labelledby="study-guide-heading">
      <h2 id="study-guide-heading">Approfondissement documenté</h2>
      <p className={styles.objective}>{guide.objective}</p>
      {guide.sections.map(([title, text]) => (
        <div key={title}>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
      <div className={styles.exercise}>
        <h3>Exercice d’application</h3>
        <p>{guide.exercise}</p>
        <details className={styles.details}>
          <summary>Voir la correction commentée</summary>
          <p>{guide.answer}</p>
        </details>
      </div>
      <StudyReferences sources={guide.sources} />
      {guide.lab && <Link className="secondaryButton" href={`/labs/${guide.lab}`}>Ouvrir le TP associé</Link>}
    </section>
  );
}
