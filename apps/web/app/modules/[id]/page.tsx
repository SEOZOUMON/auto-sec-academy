"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { getCurriculumModule, type CurriculumModule } from "../../../data/curriculum";
import {
  getLocalProgress,
  getLocalQuizScores,
  saveLocalProgress,
  saveLocalQuizScore,
  syncProgress,
  type LocalProgress,
} from "../../../lib/storage";

type QuizResult = {
  score: number;
  passed: boolean;
  explanations: string[];
};

export default function ModulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [module, setModule] = useState<CurriculumModule | null>(null);
  const [progress, setProgress] = useState<LocalProgress | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [readLessons, setReadLessons] = useState<string[]>([]);

  useEffect(() => {
    setModule(getCurriculumModule(id) ?? null);
    setProgress(getLocalProgress().find((item) => item.moduleId === id) ?? null);
    const previousScore = getLocalQuizScores().find((item) => item.moduleId === id);
    if (previousScore) {
      setQuizResult({
        score: previousScore.score,
        passed: previousScore.passed,
        explanations: [],
      });
    }
  }, [id]);

  if (!module) {
    return (
      <main className="container">
        <p className="feedback error">Module introuvable dans le curriculum local.</p>
        <Link className="secondaryButton" href="/">Retour au parcours</Link>
      </main>
    );
  }

  const currentModule = module;

  function markLessonRead(lessonId: string) {
    setReadLessons((current) => current.includes(lessonId) ? current : [...current, lessonId]);
    const next = saveLocalProgress({
      moduleId: currentModule.id,
      status: "in_progress",
      progressPercent: Math.max(progress?.progressPercent ?? 0, 25),
    });
    setProgress(next);
    void syncProgress(currentModule, next);
  }

  function submitQuiz() {
    if (Object.keys(answers).length !== currentModule.quiz.questions.length) {
      setQuizResult({ score: 0, passed: false, explanations: ["Réponds aux trois questions avant de corriger."] });
      return;
    }
    const correct = currentModule.quiz.questions.filter(
      (question) => answers[question.id] === question.correctOption,
    );
    const score = Math.round((correct.length / currentModule.quiz.questions.length) * 100);
    const passed = score >= currentModule.quiz.passingScore;
    const result = {
      score,
      passed,
      explanations: currentModule.quiz.questions.map((question) => question.explanation),
    };
    setQuizResult(result);
    saveLocalQuizScore({ moduleId: currentModule.id, score, passed });
    if (passed) {
      const next = saveLocalProgress({
        moduleId: currentModule.id,
        status: "completed",
        progressPercent: 100,
      });
      setProgress(next);
      void syncProgress(currentModule, next);
    }
  }

  return (
    <main className="container">
      <Link className="backLink" href="/">← Retour au parcours</Link>
      <header className="moduleHero">
        <p className="eyebrow">NIVEAU {module.level} · {module.levelLabel.toUpperCase()}</p>
        <h1>{module.title}</h1>
        <p className="heroText">{module.description}</p>
        <div className="moduleMeta">
          <span className="available">{module.estimatedMinutes} minutes</span>
          <span className={progress?.status === "completed" ? "available" : "locked"}>
            {progress?.status === "completed" ? "Module terminé" : "Accès libre"}
          </span>
        </div>
      </header>

      <section className="lessonList">
        {module.lessons.map((lesson, index) => {
          const read = readLessons.includes(lesson.id);
          return (
            <article className={`lesson ${read ? "lessonRead" : ""}`} key={lesson.id}>
              <p className="level">LEÇON {index + 1} · {read ? "LUE" : "À LIRE"}</p>
              <h2>{lesson.title}</h2>
              <p>{lesson.content}</p>
              <ul className="keyPoints">
                {lesson.keyPoints.map((point) => <li key={point}>{point}</li>)}
              </ul>
              <button className="secondaryButton" onClick={() => markLessonRead(lesson.id)}>
                {read ? "Leçon validée" : "Marquer comme lue"}
              </button>
            </article>
          );
        })}
      </section>

      <section className="quiz">
        <p className="eyebrow">VALIDATION · QUIZ</p>
        <h2>Vérifie tes connaissances</h2>
        <p className="quizHint">
          Trois questions techniques · seuil de réussite : {module.quiz.passingScore}%.
        </p>
        {module.quiz.questions.map((question, index) => (
          <fieldset className="quizQuestion" key={question.id}>
            <legend>{index + 1}. {question.question}</legend>
            {question.options.map((option, optionIndex) => (
              <label className="quizOption" key={option}>
                <input
                  type="radio"
                  name={question.id}
                  checked={answers[question.id] === optionIndex}
                  onChange={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                />
                {option}
              </label>
            ))}
          </fieldset>
        ))}
        <button className="primaryButton" onClick={submitQuiz}>Corriger le quiz</button>
        {quizResult && (
          <div className={quizResult.passed ? "quizResult passed" : "quizResult"}>
            <strong>Score : {quizResult.score}%</strong>
            <p>{quizResult.passed ? "Module validé et progression enregistrée localement." : "Relis les leçons et réessaie."}</p>
            {quizResult.explanations.map((explanation, index) => <p key={index}>{explanation}</p>)}
          </div>
        )}
      </section>
    </main>
  );
}
