"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { curriculum, curriculumModules, type CurriculumModule } from "../data/curriculum";
import {
  getLocalProgress,
  saveLocalProgress,
  syncProgress,
  type LocalProgress,
} from "../lib/storage";

const levelClasses = ["", "beginner", "intermediate", "intermediate", "advanced", "expert"];

export default function Home() {
  const [progress, setProgress] = useState<Record<string, LocalProgress>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const values = getLocalProgress();
    setProgress(Object.fromEntries(values.map((item) => [item.moduleId, item])));
    setLoaded(true);
  }, []);

  const completedModules = curriculumModules.filter(
    (module) => progress[module.id]?.status === "completed",
  ).length;
  const progressPercent = Math.round((completedModules / curriculumModules.length) * 100);
  const currentLevel = curriculum.find((level) =>
    level.modules.some((module) => progress[module.id]?.status !== "completed"),
  );
  const modulesByLevel = useMemo(
    () => new Map(curriculum.map((level) => [level.id, level.modules])),
    [],
  );

  function markStarted(module: CurriculumModule) {
    const next = saveLocalProgress({
      moduleId: module.id,
      status: progress[module.id]?.status === "completed" ? "completed" : "in_progress",
      progressPercent: progress[module.id]?.status === "completed" ? 100 : 25,
    });
    setProgress((current) => ({ ...current, [module.id]: next }));
    void syncProgress(module, next);
  }

  return (
    <main className="container">
      <header className="hero">
        <p className="eyebrow">AUTOSEC ACADEMY · PARCOURS AUTONOME</p>
        <h1>De zéro à expert en cybersécurité automobile.</h1>
        <p className="heroText">
          Un parcours francophone complet sur les architectures E/E, CAN, UDS,
          Linux embarqué, firmware, normes et validation cyber-physique.
        </p>
        <div className="profileCallout">
          <strong>Commence immédiatement, sans créer de compte.</strong>
          <span>
            Ta progression, tes scores et tes flags sont enregistrés localement.
            Un compte permet ensuite de synchroniser tes données.
          </span>
          <div className="cardActions">
            <Link className="primaryButton" href="#roadmap">Commencer maintenant</Link>
            <Link className="secondaryButton" href="/auth">Créer un compte</Link>
          </div>
        </div>
      </header>

      <section className="section" id="roadmap">
        <div className="sectionHeading">
          <div>
            <p className="eyebrow">ROADMAP · 5 NIVEAUX</p>
            <h2>Ton parcours d’apprentissage</h2>
          </div>
          <span className="progress">{loaded ? `${progressPercent}% terminé` : "Chargement..."}</span>
        </div>

        <div className="statsGrid">
          <div className="statCard"><strong>5</strong><span>niveaux</span></div>
          <div className="statCard"><strong>{curriculumModules.length}</strong><span>modules</span></div>
          <div className="statCard"><strong>{completedModules}</strong><span>terminés</span></div>
          <div className="statCard highlight">
            <strong>{currentLevel?.label ?? "Parcours terminé"}</strong>
            <span>prochaine étape</span>
          </div>
        </div>

        <div className="path">
          {curriculum.map((level) => (
            <article className="pathBlock" key={level.id}>
              <div className="pathIntro">
                <div className="pathTitleRow">
                  <p className="level">NIVEAU {level.level}</p>
                  <span className={`levelBadge ${levelClasses[level.level]}`}>{level.label}</span>
                </div>
                <h3>{level.title}</h3>
                <p>{level.description}</p>
              </div>
              {level.modules.map((module, index) => {
                const moduleProgress = progress[module.id];
                const completed = moduleProgress?.status === "completed";
                return (
                  <div className="card" key={module.id}>
                    <span className="number">{index + 1}</span>
                    <div className="cardContent">
                      <p className="level">MODULE · {module.estimatedMinutes} MIN</p>
                      <h3>{module.title}</h3>
                      <p>{module.description}</p>
                      <p className="prerequisiteText">
                        Prérequis recommandés : {module.recommendedPrerequisites.length
                          ? module.recommendedPrerequisites.join(", ")
                          : "aucun"}
                      </p>
                      <div className="cardFooter">
                        <span className={completed ? "available" : "locked"}>
                          {completed ? "Terminé" : moduleProgress ? "En cours" : "Accès libre"}
                        </span>
                        <div className="cardActions">
                          <Link className="secondaryButton" href={`/modules/${module.id}`}>
                            Voir le cours
                          </Link>
                          {!completed && (
                            <button className="secondaryButton" onClick={() => markStarted(module)}>
                              Commencer
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
