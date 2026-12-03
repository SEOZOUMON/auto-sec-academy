"use client";

import Link from "next/link";
import RoadmapTree from "../../components/RoadmapTree";
import { curriculum, curriculumModules } from "../../data/curriculum";
import { useLearningProgress } from "../../lib/learningSession";
import styles from "../Parcours.module.css";

export default function Home() {
  const { accountId, snapshot, refresh } = useLearningProgress();
  const progress = Object.fromEntries((snapshot?.progress ?? []).map((entry) => [entry.moduleId, entry]));
  const passedQuizzes = snapshot
    ? new Set(snapshot.quizScores.filter((quiz) => quiz.passed).map((quiz) => quiz.moduleId))
    : null;

  const inProgress = curriculumModules
    .filter((module) => progress[module.id]?.status === "in_progress" && !passedQuizzes?.has(module.id))
    .sort((first, second) => progress[second.id].updatedAt.localeCompare(progress[first.id].updatedAt));
  const nextModule = inProgress[0] ?? curriculumModules.find((module) =>
    !passedQuizzes?.has(module.id) && !["completed", "mastered"].includes(progress[module.id]?.status ?? ""),
  ) ?? curriculumModules.find((module) => !passedQuizzes?.has(module.id));
  const nextLevel = curriculum.find((level) => level.level === nextModule?.level);
  const passedCount = curriculumModules.filter((module) => passedQuizzes?.has(module.id)).length;
  const percentage = Math.round((passedCount / curriculumModules.length) * 100);

  return (
    <main className={`container ${styles.page}`}>
      <header className={styles.heading}>
        <h1>Parcours</h1>
        <p>Apprends à analyser, sécuriser et valider les systèmes embarqués automobiles.</p>
      </header>

      <section className={styles.overview} aria-label="Tableau de bord de progression" aria-busy={passedQuizzes === null}>
        <div className={styles.resume}>
          <p className={styles.context}>{nextLevel?.label ?? "Parcours de formation"}</p>
          <h2>{passedQuizzes === null ? "Chargement de ta progression" : nextModule?.title ?? "Tous les quiz sont réussis"}</h2>
          {passedQuizzes !== null && nextModule && (
            <>
              <p className={styles.courseInfo}>{nextModule.lessons.length} leçons · {nextModule.estimatedMinutes} min estimées</p>
              <Link className="primaryButton" href={`/modules/${nextModule.id}`}>
                {inProgress[0] ? "Reprendre le module" : passedCount ? "Ouvrir le prochain module" : "Commencer le parcours"}
              </Link>
            </>
          )}
          {passedQuizzes !== null && !nextModule && <a className="secondaryButton" href="#roadmap">Revoir la carte des modules</a>}
        </div>
        <div className={styles.summary}>
          <h2>Quiz réussis</h2>
          <p className={styles.stat}><strong>{passedQuizzes === null ? "—" : passedCount}</strong> / {curriculumModules.length}</p>
          {passedQuizzes !== null && <progress max={curriculumModules.length} value={passedCount} aria-label="Quiz réussis dans le parcours" />}
          <p>{passedQuizzes === null ? "Progression en cours de lecture" : `${percentage} % du parcours évalué`}</p>
        </div>
      </section>

      <section className={styles.levelSection} aria-labelledby="levels-heading">
        <h2 id="levels-heading">Progression par niveau</h2>
        <div className={styles.levels}>
          {curriculum.map((level) => {
            const passed = level.modules.filter((module) => passedQuizzes?.has(module.id)).length;
            return (
              <a key={level.id} className={styles.level} href={`#${level.id}`}>
                <span>Niveau {level.level}</span>
                <strong>{level.label}</strong>
                {passedQuizzes !== null && <progress max={level.modules.length} value={passed} aria-label={`Quiz réussis au niveau ${level.level}`} />}
                <span>{passedQuizzes === null ? "—" : `${passed} / ${level.modules.length} quiz`}</span>
              </a>
            );
          })}
        </div>
      </section>

      <section id="roadmap" className={styles.map} aria-labelledby="roadmap-heading">
        <h2 id="roadmap-heading">Carte des modules</h2>
        <RoadmapTree
          accountId={accountId}
          onProgressChange={refresh}
          progress={progress}
        />
      </section>
    </main>
  );
}
