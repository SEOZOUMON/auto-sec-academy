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

type Quiz = {
  id: number;
  passing_score: number;
  questions: {
    id: number;
    text: string;
    options: { id: number; text: string }[];
  }[];
};

type QuizResult = {
  score: number;
  passed: boolean;
  results: { question_id: number; correct: boolean; explanation: string }[];
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function ModulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [module, setModule] = useState<ModuleDetail | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`${apiUrl}/api/v1/modules/${id}`),
      fetch(`${apiUrl}/api/v1/modules/${id}/quiz`),
    ])
      .then(async ([moduleResponse, quizResponse]) => {
        if (!moduleResponse.ok) {
          throw new Error("Module introuvable.");
        }
        const moduleData = (await moduleResponse.json()) as ModuleDetail;
        const quizData = quizResponse.ok
          ? ((await quizResponse.json()) as Quiz)
          : null;
        return { moduleData, quizData };
      })
      .then(({ moduleData, quizData }) => {
        setModule(moduleData);
        setQuiz(quizData);
      })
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

  async function submitQuiz() {
    const userId = window.localStorage.getItem("auto-sec-user-id");
    if (!userId || !quiz) {
      setMessage("Crée d’abord ton profil depuis la page principale.");
      return;
    }
    if (Object.keys(answers).length !== quiz.questions.length) {
      setMessage("Réponds à toutes les questions avant de valider.");
      return;
    }

    const response = await fetch(
      `${apiUrl}/api/v1/users/${userId}/modules/${module?.id}/quiz/submit`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      },
    );
    if (!response.ok) {
      setMessage("La correction du quiz a échoué.");
      return;
    }
    setQuizResult((await response.json()) as QuizResult);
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

      {quiz && (
        <section className="quiz">
          <p className="eyebrow">VALIDATION</p>
          <h2>Quiz du module</h2>
          <p className="quizHint">
            Il faut obtenir au moins {quiz.passing_score}% pour valider automatiquement le module.
          </p>
          {quiz.questions.map((question, index) => (
            <fieldset className="quizQuestion" key={question.id}>
              <legend>{index + 1}. {question.text}</legend>
              {question.options.map((option) => (
                <label className="quizOption" key={option.id}>
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    checked={answers[question.id] === option.id}
                    onChange={() =>
                      setAnswers((current) => ({
                        ...current,
                        [question.id]: option.id,
                      }))
                    }
                  />
                  {option.text}
                </label>
              ))}
            </fieldset>
          ))}
          <button className="primaryButton" onClick={submitQuiz}>
            Corriger le quiz
          </button>
          {quizResult && (
            <div className={quizResult.passed ? "quizResult passed" : "quizResult"}>
              <strong>Score : {quizResult.score}%</strong>
              <p>
                {quizResult.passed
                  ? "Quiz réussi, le module est validé."
                  : "Quiz non réussi. Relis les leçons et réessaie."}
              </p>
              {quizResult.results.map((result) => (
                <p key={result.question_id}>
                  {result.correct ? "✓" : "✗"} {result.explanation}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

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
