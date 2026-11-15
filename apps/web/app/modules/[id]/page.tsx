"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";

type Lesson = {
  id: number;
  title: string;
  content: string;
  order_index: number;
};

type ModuleDetail = {
  id: number;
  title: string;
  description: string;
  level: string;
  estimated_minutes: number;
  lessons: Lesson[];
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function ModulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [module, setModule] = useState<ModuleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch(`${apiUrl}/api/v1/modules/${id}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Module introuvable.");
        }
        return response.json() as Promise<ModuleDetail>;
      })
      .then(setModule)
      .catch((error: Error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function completeModule() {
    const userId = window.localStorage.getItem("auto-sec-user-id");
    if (!userId || !module) {
      setMessage("Crée d’abord ton profil depuis la page principale.");
      return;
    }

    const response = await fetch(
      `${apiUrl}/api/v1/users/${userId}/progress/${module.id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          progress_percent: 100,
        }),
      },
    );
    if (!response.ok) {
      setMessage("La validation du module a échoué.");
      return;
    }
    setCompleted(true);
    setMessage("Module validé. Bravo pour cette étape !");
  }

  if (loading) {
    return <main className="container"><p className="feedback">Chargement du cours...</p></main>;
  }

  if (!module) {
    return (
      <main className="container">
        <p className="feedback error">{message || "Module introuvable."}</p>
        <Link className="secondaryButton" href="/">Retour au parcours</Link>
      </main>
    );
  }

  return (
    <main className="container">
      <Link className="backLink" href="/">← Retour au parcours</Link>
      <header className="moduleHero">
        <p className="eyebrow">MODULE · {module.level.toUpperCase()}</p>
        <h1>{module.title}</h1>
        <p className="heroText">{module.description}</p>
        <span className="available">{module.estimated_minutes} minutes</span>
      </header>

      <section className="lessonList">
        {module.lessons.map((lesson, index) => (
          <article className="lesson" key={lesson.id}>
            <p className="level">LEÇON {index + 1}</p>
            <h2>{lesson.title}</h2>
            <p>{lesson.content}</p>
          </article>
        ))}
      </section>

      <section className="completion">
        <h2>Valider ce module</h2>
        <p>Après avoir lu les leçons, valide cette étape pour mettre à jour ta progression.</p>
        <button className="primaryButton" onClick={completeModule} disabled={completed}>
          {completed ? "Module terminé" : "Marquer comme terminé"}
        </button>
        {message && <p className="feedback">{message}</p>}
      </section>
    </main>
  );
}
