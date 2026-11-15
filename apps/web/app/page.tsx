"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Module = {
  id: number;
  slug: string;
  title: string;
  description: string;
  level: string;
  estimated_minutes: number;
};

type LearningPath = {
  id: number;
  slug: string;
  title: string;
  description: string;
  level: string;
  order_index: number;
  modules: Module[];
};

type Progress = {
  module_id: number;
  status: "not_started" | "in_progress" | "completed";
  progress_percent: number;
};

type Badge = {
  id: number;
  name: string;
  description: string;
  icon: string;
  required_modules: number;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function Home() {
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [progress, setProgress] = useState<Record<number, Progress>>({});
  const [badges, setBadges] = useState<Badge[]>([]);
  const [userId, setUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingModule, setSavingModule] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const storedUserId = window.localStorage.getItem("auto-sec-user-id");
    if (storedUserId) {
      const currentUserId = Number(storedUserId);
      setUserId(currentUserId);
      fetch(`${apiUrl}/api/v1/users/${currentUserId}/progress`)
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Impossible de charger ta progression.");
          }
          return response.json() as Promise<Progress[]>;
        })
        .then((savedProgress) => {
          setProgress(
            Object.fromEntries(
              savedProgress.map((item) => [item.module_id, item]),
            ),
          );
        })
        .catch((requestError: Error) => setError(requestError.message));
      fetch(`${apiUrl}/api/v1/users/${currentUserId}/badges`)
        .then(async (response) => {
          if (!response.ok) throw new Error("Impossible de charger tes badges.");
          return response.json() as Promise<Badge[]>;
        })
        .then(setBadges)
        .catch((requestError: Error) => setError(requestError.message));
    }

    fetch(`${apiUrl}/api/v1/paths`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Impossible de charger le parcours.");
        }
        return response.json() as Promise<LearningPath[]>;
      })
      .then(setPaths)
      .catch((requestError: Error) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const modules = useMemo(() => paths.flatMap((path) => path.modules), [paths]);
  const completedModules = modules.filter(
    (module) => progress[module.id]?.status === "completed",
  ).length;
  const progressPercent = modules.length
    ? Math.round((completedModules / modules.length) * 100)
    : 0;
  const levelLabels: Record<string, string> = {
    beginner: "Débutant",
    intermediate: "Intermédiaire",
    advanced: "Avancé",
    expert: "Expert",
  };
  const currentPathIndex = paths.findIndex((path) =>
    path.modules.some((module) => !progress[module.id]),
  );

  function isModuleUnlocked(module: Module) {
    const moduleIndex = modules.findIndex((item) => item.id === module.id);
    return moduleIndex === 0 || progress[modules[moduleIndex - 1].id]?.status === "completed";
  }

  async function ensureUser() {
    if (userId) {
      return userId;
    }
    window.location.href = "/auth";
    throw new Error("Redirection vers la connexion.");
  }

  async function updateModuleProgress(moduleId: number, completed = false) {
    setError("");
    setSavingModule(moduleId);
    try {
      const currentUserId = await ensureUser();
      const response = await fetch(
        `${apiUrl}/api/v1/users/${currentUserId}/progress/${moduleId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: completed ? "completed" : "in_progress",
            progress_percent: completed ? 100 : 25,
          }),
        },
      );
      if (!response.ok) {
        throw new Error("La progression n’a pas pu être enregistrée.");
      }

      const savedProgress = (await response.json()) as Progress;
      setProgress((current) => ({
        ...current,
        [moduleId]: savedProgress,
      }));
      const storedUserId = window.localStorage.getItem("auto-sec-user-id");
      if (storedUserId) {
        const badgesResponse = await fetch(
          `${apiUrl}/api/v1/users/${storedUserId}/badges`,
        );
        if (badgesResponse.ok) {
          setBadges((await badgesResponse.json()) as Badge[]);
        }
      }
    } catch (requestError) {
      setError((requestError as Error).message);
    } finally {
      setSavingModule(null);
    }
  }

  return (
    <main className="container">
      <header className="hero">
        <p className="eyebrow">AUTOSEC ACADEMY</p>
        <h1>Apprendre la cybersécurité automobile, étape par étape.</h1>
        <p className="heroText">
          Une plateforme francophone pour progresser des fondamentaux aux
          systèmes embarqués avancés.
        </p>

        {!userId && (
          <div className="profileCallout">
            <strong>Commence ton parcours avec un compte étudiant.</strong>
            <span>Ta progression sera sauvegardée et accessible sur tous tes appareils.</span>
            <Link className="primaryButton" href="/auth">Se connecter ou créer un compte</Link>
          </div>
        )}
      </header>

      <section className="section">
        <div className="sectionHeading">
          <div>
            <p className="eyebrow">ROADMAP</p>
            <h2>Ton parcours d’apprentissage</h2>
          </div>
          <span className="progress">{progressPercent}% terminé</span>
        </div>
        <div className="statsGrid">
          <div className="statCard">
            <strong>{paths.length}</strong>
            <span>niveaux</span>
          </div>
          <div className="achievementPanel">
            <div>
              <p className="eyebrow">RÉCOMPENSES</p>
              <h3>Badges débloqués</h3>
            </div>
            {badges.length === 0 ? (
              <p className="emptyBadges">
                Valide ton premier module pour obtenir ton premier badge.
              </p>
            ) : (
              <div className="badgeList">
                {badges.map((badge) => (
                  <div className="badgeItem" key={badge.id}>
                    <span className="badgeIcon">{badge.icon}</span>
                    <div>
                      <strong>{badge.name}</strong>
                      <span>{badge.description}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="statCard">
            <strong>{modules.length}</strong>
            <span>modules</span>
          </div>
          <div className="statCard">
            <strong>{completedModules}</strong>
            <span>terminés</span>
          </div>
          <div className="statCard highlight">
            <strong>{currentPathIndex >= 0 ? levelLabels[paths[currentPathIndex].level] : "Expert"}</strong>
            <span>prochaine étape</span>
          </div>
        </div>

        {loading && <p className="feedback">Chargement du parcours...</p>}
        {error && <p className="feedback error">{error}</p>}
        {!loading && !error && paths.length === 0 && (
          <p className="feedback">Aucun parcours publié pour le moment.</p>
        )}

        <div className="path">
          {paths.map((path) => (
            <article className="pathBlock" key={path.id}>
              <div className="pathIntro">
                <div className="pathTitleRow">
                  <p className="level">NIVEAU {path.order_index}</p>
                  <span className={`levelBadge ${path.level}`}>{levelLabels[path.level]}</span>
                </div>
                <h3>{path.title}</h3>
                <p>{path.description}</p>
              </div>
              {path.modules.map((module, index) => {
                const moduleProgress = progress[module.id];
                const completed = moduleProgress?.status === "completed";
                const unlocked = isModuleUnlocked(module);
                return (
                  <div className={`card ${unlocked ? "" : "lockedCard"}`} key={module.id}>
                    <span className="number">{index + 1}</span>
                    <div className="cardContent">
                      <p className="level">MODULE</p>
                      <h3>{module.title}</h3>
                      <p>{module.description}</p>
                      <div className="cardFooter">
                        <span className={completed ? "available" : "locked"}>
                          {completed
                            ? "Terminé"
                            : !unlocked
                              ? "Verrouillé"
                            : `${module.estimated_minutes} min`}
                        </span>
                        <div className="cardActions">
                          {unlocked ? (
                            <Link
                              className="secondaryButton"
                              href={`/modules/${module.id}`}
                            >
                              Voir le cours
                            </Link>
                          ) : (
                            <span className="lockedHint">Prérequis requis</span>
                          )}
                          <button
                            className="secondaryButton"
                            disabled={!unlocked || savingModule === module.id}
                            onClick={() =>
                              updateModuleProgress(module.id, !completed)
                            }
                          >
                            {savingModule === module.id
                              ? "Enregistrement..."
                              : completed
                                ? "Reprendre"
                                : "Commencer"}
                          </button>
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
