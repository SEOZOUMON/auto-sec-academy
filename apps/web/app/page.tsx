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

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function Home() {
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [progress, setProgress] = useState<Record<number, Progress>>({});
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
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

  async function ensureUser() {
    if (userId) {
      return userId;
    }
    if (!displayName.trim() || !email.trim()) {
      throw new Error("Renseigne ton nom et ton adresse email pour commencer.");
    }

    const response = await fetch(`${apiUrl}/api/v1/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        display_name: displayName.trim(),
        email: email.trim(),
      }),
    });
    if (!response.ok) {
      throw new Error("La création du profil a échoué. Vérifie ton email.");
    }

    const user = (await response.json()) as { id: number };
    window.localStorage.setItem("auto-sec-user-id", String(user.id));
    setUserId(user.id);
    return user.id;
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
          <div className="profileForm">
            <p className="formTitle">Créer ton profil d’apprentissage</p>
            <div className="formFields">
              <input
                aria-label="Nom affiché"
                placeholder="Ton nom"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
              <input
                aria-label="Adresse email"
                placeholder="Ton email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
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

        {loading && <p className="feedback">Chargement du parcours...</p>}
        {error && <p className="feedback error">{error}</p>}
        {!loading && !error && paths.length === 0 && (
          <p className="feedback">Aucun parcours publié pour le moment.</p>
        )}

        <div className="path">
          {paths.map((path) => (
            <article className="pathBlock" key={path.id}>
              <div className="pathIntro">
                <p className="level">NIVEAU {path.level.toUpperCase()}</p>
                <h3>{path.title}</h3>
                <p>{path.description}</p>
              </div>
              {path.modules.map((module, index) => {
                const moduleProgress = progress[module.id];
                const completed = moduleProgress?.status === "completed";
                return (
                  <div className="card" key={module.id}>
                    <span className="number">{index + 1}</span>
                    <div className="cardContent">
                      <p className="level">MODULE</p>
                      <h3>{module.title}</h3>
                      <p>{module.description}</p>
                      <div className="cardFooter">
                        <span className={completed ? "available" : "locked"}>
                          {completed
                            ? "Terminé"
                            : `${module.estimated_minutes} min`}
                        </span>
                        <div className="cardActions">
                          <Link
                            className="secondaryButton"
                            href={`/modules/${module.id}`}
                          >
                            Voir le cours
                          </Link>
                          <button
                            className="secondaryButton"
                            disabled={savingModule === module.id}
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
