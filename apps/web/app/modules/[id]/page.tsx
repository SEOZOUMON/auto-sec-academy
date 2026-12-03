"use client";

import Link from "next/link";
import LessonVisual from "../../../components/LessonVisuals";
import CanFrameExplorer from "../../../components/CanFrameExplorer";
import CanFdDbcLesson from "../../../components/CanFdDbcLesson";
import DiagnosticLesson from "../../../components/DiagnosticLesson";
import LinScheduleLesson from "../../../components/LinScheduleLesson";
import FlexRayCycleLesson from "../../../components/FlexRayCycleLesson";
import EthernetFrameLesson from "../../../components/EthernetFrameLesson";
import DoipLesson from "../../../components/DoipLesson";
import GatewayPolicyLesson from "../../../components/GatewayPolicyLesson";
import TaraEvidenceLesson from "../../../components/TaraEvidenceLesson";
import UneceEvidenceLesson from "../../../components/UneceEvidenceLesson";
import IncidentCsmsLesson from "../../../components/IncidentCsmsLesson";
import InterfaceAgreementLesson from "../../../components/InterfaceAgreementLesson";
import LinuxTriageLesson from "../../../components/LinuxTriageLesson";
import SocketcanAuditLesson from "../../../components/SocketcanAuditLesson";
import CanAnomaliesLesson from "../../../components/CanAnomaliesLesson";
import InterfaceReviewLesson from "../../../components/InterfaceReviewLesson";
import SecureBootLesson from "../../../components/SecureBootLesson";
import SecocReviewLesson from "../../../components/SecocReviewLesson";
import IdsMetricsLesson from "../../../components/IdsMetricsLesson";
import SilValidationLesson from "../../../components/SilValidationLesson";
import StudyGuide, { StudyReferences } from "../../../components/StudyGuide";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { curriculum, getCurriculumModule, type CurriculumModule } from "../../../data/curriculum";
import { lessonSources, studyGuides } from "../../../data/studyGuides";
import { useProgressAccount } from "../../../lib/learningSession";
import {
  getLocalLessonReads,
  getLocalProgress,
  getLocalQuizScores,
  isLocalProgressAccount,
  saveLocalLessonReads,
  saveLocalProgress,
  saveLocalQuizScore,
  syncProgress,
  type LocalProgress,
} from "../../../lib/storage";

type QuizResult = {
  score: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  questionStatuses: Record<string, boolean>;
  passedNumbers: number[];
  missedNumbers: number[];
  explanations: string[];
  warningMessage?: string;
};

const REQUIRED_SCORE = 90;

export default function ModulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const accountId = useProgressAccount();

  if (accountId === undefined) {
    return <main className="container" aria-busy="true"><p>Chargement de la progression…</p></main>;
  }
  return <ModuleContent key={JSON.stringify([id, accountId])} id={id} accountId={accountId} />;
}

function ModuleContent({ id, accountId }: { id: string; accountId: string | null }) {
  const [module, setModule] = useState<CurriculumModule | null>(null);
  const [progress, setProgress] = useState<LocalProgress | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [readLessons, setReadLessons] = useState<string[]>([]);
  const [justUnlockedQuiz, setJustUnlockedQuiz] = useState(false);
  const quizSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const found = getCurriculumModule(id) ?? null;
    setModule(found);
    setAnswers({});
    setJustUnlockedQuiz(false);

    const existingProgress = getLocalProgress(accountId).find((item) => item.moduleId === id) ?? null;
    setProgress(existingProgress);

    const previousScore = getLocalQuizScores(accountId).find((item) => item.moduleId === id);
    const passedPreviously = previousScore ? previousScore.score >= REQUIRED_SCORE : false;

    if (found) {
      if (passedPreviously) {
        setReadLessons(found.lessons.map((l) => l.id));
        const allValid: Record<string, boolean> = {};
        const allNums: number[] = [];
        found.quiz.questions.forEach((q, idx) => {
          allValid[q.id] = true;
          allNums.push(idx + 1);
        });
        setQuizResult({
          score: previousScore!.score,
          correctCount: Math.round((previousScore!.score / 100) * found.quiz.questions.length),
          totalCount: found.quiz.questions.length,
          passed: true,
          questionStatuses: allValid,
          passedNumbers: allNums,
          missedNumbers: [],
          explanations: found.quiz.questions.map((q) => q.explanation),
        });
      } else {
        setQuizResult(null);
        const savedReads = new Set(getLocalLessonReads(id, accountId));
        setReadLessons(found.lessons.map((lesson) => lesson.id).filter((lessonId) => savedReads.has(lessonId)));
      }
    }
  }, [id, accountId]);

  const nextModule = useMemo(() => {
    const allModules = curriculum.flatMap((lvl) => lvl.modules);
    const idx = allModules.findIndex((m) => m.id === id);
    return idx >= 0 && idx < allModules.length - 1 ? allModules[idx + 1] : null;
  }, [id]);

  if (!module) {
    return (
      <main className="container">
        <p className="feedback error">Module introuvable dans le curriculum local.</p>
        <Link className="secondaryButton" href="/">
          Retour au parcours
        </Link>
      </main>
    );
  }

  const currentModule = module;
  const totalLessons = currentModule.lessons.length;
  const completedLessonsCount = currentModule.lessons.filter((l) =>
    readLessons.includes(l.id),
  ).length;
  const allLessonsCompleted = totalLessons > 0 && completedLessonsCount === totalLessons;
  const lessonsPercent =
    totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0;

  const isReviewingFailure = Boolean(
    quizResult && !quizResult.warningMessage && !quizResult.passed,
  );

  function markLessonRead(lessonId: string) {
    if (!isLocalProgressAccount(accountId)) return;
    const updatedReads = readLessons.includes(lessonId)
      ? readLessons
      : [...readLessons, lessonId];
    setReadLessons(updatedReads);

    try {
      saveLocalLessonReads(currentModule.id, accountId, updatedReads);
    } catch {
      // Ignorer
    }

    const ratio = Math.min(
      85,
      Math.max(25, Math.round((updatedReads.length / totalLessons) * 85)),
    );
    const next = saveLocalProgress({
      moduleId: currentModule.id,
      status: progress?.status === "completed" ? "completed" : "in_progress",
      progressPercent: progress?.status === "completed" ? 100 : ratio,
    });
    setProgress(next);
    void syncProgress(currentModule, next);

    if (updatedReads.length === totalLessons && !allLessonsCompleted) {
      setJustUnlockedQuiz(true);
      setTimeout(() => {
        quizSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    }
  }

  function submitQuiz() {
    if (!isLocalProgressAccount(accountId)) return;
    const totalQuestions = currentModule.quiz.questions.length;
    if (Object.keys(answers).length !== totalQuestions) {
      setQuizResult({
        score: 0,
        correctCount: 0,
        totalCount: totalQuestions,
        passed: false,
        questionStatuses: {},
        passedNumbers: [],
        missedNumbers: [],
        explanations: [],
        warningMessage: "Réponds aux " + totalQuestions + " questions avant de soumettre le quiz.",
      });
      return;
    }

    const questionStatuses: Record<string, boolean> = {};
    const passedNumbers: number[] = [];
    const missedNumbers: number[] = [];
    let correctCount = 0;

    currentModule.quiz.questions.forEach((question, index) => {
      const isCorrect = answers[question.id] === question.correctOption;
      questionStatuses[question.id] = isCorrect;
      if (isCorrect) {
        correctCount += 1;
        passedNumbers.push(index + 1);
      } else {
        missedNumbers.push(index + 1);
      }
    });

    const score = Math.round((correctCount / totalQuestions) * 100);
    const passed = score >= REQUIRED_SCORE;

    if (!passed) {
      // Conserver l'affichage des croix rouges / coches vertes avant réinitialisation manuelle
      saveLocalQuizScore({ moduleId: currentModule.id, score, passed: false });
      setQuizResult({
        score,
        correctCount,
        totalCount: totalQuestions,
        passed: false,
        questionStatuses,
        passedNumbers,
        missedNumbers,
        explanations: [],
      });
      return;
    }

    const result: QuizResult = {
      score,
      correctCount,
      totalCount: totalQuestions,
      passed: true,
      questionStatuses,
      passedNumbers,
      missedNumbers,
      explanations: currentModule.quiz.questions.map((question) => question.explanation),
    };
    setQuizResult(result);
    saveLocalQuizScore({ moduleId: currentModule.id, score, passed: true });

    const next = saveLocalProgress({
      moduleId: currentModule.id,
      status: "completed",
      progressPercent: 100,
    });
    setProgress(next);
    void syncProgress(currentModule, next);
  }

  function resetQuizAttempt() {
    setAnswers({});
    setQuizResult(null);
    setTimeout(() => {
      quizSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  const guide = studyGuides[module.id];
  const levelTitle = `NIVEAU ${module.level}`;
  const levelLabel = module.levelLabel.trim().toUpperCase();

  return (
    <main className="container">
      <Link className="backLink" href="/">
        ← Retour au parcours
      </Link>

      <header className="moduleHero">
        <p className="eyebrow">
          {levelTitle}{levelLabel && levelLabel !== levelTitle && ` · ${levelLabel}`}
        </p>
        <h1>{module.title}</h1>
        <p className="heroText">{module.description}</p>
        <div className="moduleMeta">
          <span className="available">{module.estimatedMinutes} minutes</span>
          <span className={progress?.status === "completed" ? "available" : "locked"}>
            {progress?.status === "completed"
              ? "Module validé (≥ 90%)"
              : `Étapes : ${completedLessonsCount}/${totalLessons} leçons validées`}
          </span>
        </div>
      </header>

      <nav className="labInstructions" aria-label="Sommaire du module">
        <h2>Sommaire</h2>
        <ol>
          {module.lessons.map((lesson) => (
            <li key={lesson.id}>
              <a className="backLink" href={`#${lesson.id}`}>{lesson.title}</a>
              {readLessons.includes(lesson.id) && <span> · Validée</span>}
            </li>
          ))}
        </ol>
        {guide && <a className="backLink" href="#study-guide-heading">Accéder à l’approfondissement documenté</a>}
      </nav>

      {/* Liste séquentielle des leçons */}
      <section className="lessonList">
        {module.lessons.map((lesson, index) => {
          const read = readLessons.includes(lesson.id);
          const sources = lessonSources[lesson.id];
          return (
            <article className={`lesson ${read ? "lessonRead" : ""}`} id={lesson.id} key={lesson.id} style={{ scrollMarginTop: 88 }}>
              <p className="level">
                ÉTAPE {index + 1}/{totalLessons} · {read ? "VALIDÉE ✓" : "À LIRE"}
              </p>
              <h2>{lesson.title}</h2>
              <p style={{ whiteSpace: "pre-line" }}>{lesson.content}</p>
              {lesson.id === "n1-can-2" && <CanFrameExplorer />}
              {lesson.id === "n1-can-4" && <CanFdDbcLesson />}
              {lesson.id === "n1-diag-2" && <DiagnosticLesson />}
              {lesson.id === "n1-diag-4" && <DoipLesson />}
              {lesson.id === "n1-gw-1" && <GatewayPolicyLesson />}
              {lesson.id === "n2-tara-4" && <TaraEvidenceLesson />}
              {lesson.id === "n2-unece-4" && <UneceEvidenceLesson />}
              {lesson.id === "n2-csms-2" && <IncidentCsmsLesson />}
              {lesson.id === "n2-normes-4" && <InterfaceAgreementLesson />}
              {lesson.id === "n3-linux-l1" && <LinuxTriageLesson />}
              {lesson.id === "n3-socket-l2" && <SocketcanAuditLesson />}
              {lesson.id === "n3-attacks-l1" && <CanAnomaliesLesson />}
              {lesson.id === "n4-if-3" && <InterfaceReviewLesson />}
              {lesson.id === "n4-sb-3" && <SecureBootLesson />}
              {lesson.id === "n5-secoc-l3" && <SecocReviewLesson />}
              {lesson.id === "n5-ids-l3" && <IdsMetricsLesson />}
              {lesson.id === "n5-val-l3" && <SilValidationLesson />}
              {lesson.id === "n1-bus-1" && <LinScheduleLesson />}
              {lesson.id === "n1-bus-2" && <FlexRayCycleLesson />}
              {lesson.id === "n1-bus-3" && <EthernetFrameLesson />}
              {module.id !== "n1-diagnostic" && module.id !== "n1-gateway-segmentation" && module.id !== "n2-tara" && module.id !== "n2-unece" && module.id !== "n2-incident-csms" && module.id !== "n2-normes" && module.id !== "n3-linux" && module.id !== "n3-socketcan" && module.id !== "n3-attacks" && module.id !== "n4-interfaces" && module.id !== "n4-firmware" && module.id !== "n4-secureboot" && module.id !== "n5-secoc" && module.id !== "n5-ids" && module.id !== "n5-validation" && lesson.id !== "n1-bus-1" && (!sources || index === 0) && <LessonVisual lessonId={lesson.id} />}
              <ul className="keyPoints">
                {lesson.keyPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              {sources && <StudyReferences sources={sources} />}
              <button
                className={read ? "secondaryButton" : "primaryButton"}
                onClick={() => markLessonRead(lesson.id)}
              >
                {read ? "Étape validée ✓" : "Valider cette étape"}
              </button>
            </article>
          );
        })}
      </section>

      {guide && <StudyGuide guide={guide} />}

      {/* Évaluation finale façon Coursera */}
      {!allLessonsCompleted ? (
        <section
          className="quiz"
          style={{
            border: "1px dashed rgba(148, 163, 184, 0.35)",
            background: "rgba(13, 27, 42, 0.72)",
          }}
        >
          <p className="eyebrow">ÉVALUATION FINALE · VERROUILLÉE</p>
          <h2>Termine toutes les étapes du cours pour débloquer le quiz</h2>
          <p className="quizHint">
            Comme sur Coursera, le quiz de validation (seuil de réussite : <strong>90 %</strong>) s&apos;affiche uniquement lorsque toutes les leçons ci-dessus ont été validées.
          </p>

          <div
            style={{
              marginTop: "0.9rem",
              background: "rgba(15, 23, 42, 0.85)",
              borderRadius: "999px",
              height: "10px",
              overflow: "hidden",
              border: "1px solid rgba(148, 163, 184, 0.2)",
            }}
          >
            <div
              style={{
                width: `${lessonsPercent}%`,
                height: "100%",
                background: "#84cc16",
                transition: "width 0.3s ease",
              }}
            />
          </div>

          <p style={{ marginTop: "0.65rem", fontSize: "0.88rem", color: "#94a3b8" }}>
            Progression actuelle : <strong>{completedLessonsCount} / {totalLessons}</strong> étapes validées ({lessonsPercent} %).
          </p>
        </section>
      ) : (
        <section className="quiz" ref={quizSectionRef}>
          <p className="eyebrow">
            {justUnlockedQuiz ? "🎉 ÉVALUATION DÉBLOQUÉE · QUIZ FINAL" : "ÉVALUATION FINALE · QUIZ"}
          </p>
          <h2>Vérifie tes connaissances pour valider le module</h2>
          <p className="quizHint">
            {module.quiz.questions.length} questions techniques · score minimum exigé :{" "}
            <strong>{REQUIRED_SCORE} %</strong>. En cas d&apos;échec, les questions réussies (✓) et ratées (✗) sont signalées sans dévoiler la réponse avant réinitialisation.
          </p>

          {module.quiz.questions.map((question, index) => {
            const hasEvaluation =
              quizResult && !quizResult.warningMessage && question.id in quizResult.questionStatuses;
            const isQuestionCorrect = hasEvaluation
              ? quizResult!.questionStatuses[question.id]
              : undefined;

            return (
              <fieldset
                className="quizQuestion"
                key={question.id}
                style={
                  hasEvaluation
                    ? {
                        borderColor: isQuestionCorrect
                          ? "rgba(52, 211, 153, 0.6)"
                          : "rgba(248, 113, 113, 0.6)",
                        background: isQuestionCorrect
                          ? "rgba(6, 78, 59, 0.14)"
                          : "rgba(127, 29, 29, 0.14)",
                      }
                    : undefined
                }
              >
                <legend
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    flexWrap: "wrap",
                    width: "100%",
                  }}
                >
                  <span>
                    {index + 1}. {question.question}
                  </span>

                  {hasEvaluation && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        padding: "0.2rem 0.62rem",
                        borderRadius: "999px",
                        fontSize: "0.78rem",
                        fontWeight: 800,
                        background: isQuestionCorrect
                          ? "rgba(52, 211, 153, 0.18)"
                          : "rgba(248, 113, 113, 0.18)",
                        color: isQuestionCorrect ? "#34d399" : "#f87171",
                        border: isQuestionCorrect
                          ? "1px solid rgba(52, 211, 153, 0.45)"
                          : "1px solid rgba(248, 113, 113, 0.45)",
                      }}
                    >
                      {isQuestionCorrect ? "✓ Correcte" : "✗ Incorrecte"}
                    </span>
                  )}
                </legend>

                {question.options.map((option, optionIndex) => {
                  const isSelected = answers[question.id] === optionIndex;
                  const showChosenMarker = hasEvaluation && isSelected;

                  return (
                    <label
                      className="quizOption"
                      key={option}
                      style={
                        showChosenMarker
                          ? {
                              borderColor: isQuestionCorrect ? "#34d399" : "#f87171",
                              background: isQuestionCorrect
                                ? "rgba(52, 211, 153, 0.12)"
                                : "rgba(248, 113, 113, 0.12)",
                            }
                          : undefined
                      }
                    >
                      <input
                        type="radio"
                        name={question.id}
                        checked={isSelected}
                        disabled={isReviewingFailure}
                        onChange={() => {
                          setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
                        }}
                      />
                      <span style={{ flex: 1 }}>{option}</span>
                      {showChosenMarker && (
                        <strong
                          style={{
                            color: isQuestionCorrect ? "#34d399" : "#f87171",
                            fontSize: "0.95rem",
                            marginLeft: "0.5rem",
                          }}
                        >
                          {isQuestionCorrect ? "✓" : "✗"}
                        </strong>
                      )}
                    </label>
                  );
                })}
              </fieldset>
            );
          })}

          {!isReviewingFailure ? (
            <button className="primaryButton" onClick={submitQuiz}>
              Soumettre mes réponses
            </button>
          ) : (
            <button
              type="button"
              onClick={resetQuizAttempt}
              style={{
                padding: "0.82rem 1.25rem",
                borderRadius: "8px",
                border: "none",
                background: "#f59e0b",
                color: "#09131d",
                fontWeight: 800,
                fontSize: "0.95rem",
                cursor: "pointer",
              }}
            >
              ↻ Réinitialiser les réponses et recommencer le quiz
            </button>
          )}

          {quizResult && quizResult.warningMessage && (
            <div className="quizResult" style={{ marginTop: "1rem" }}>
              <strong>Action requise</strong>
              <p>{quizResult.warningMessage}</p>
            </div>
          )}

          {isReviewingFailure && quizResult && (
            <div
              className="quizResult"
              style={{
                marginTop: "1rem",
                borderColor: "rgba(248, 113, 113, 0.55)",
                background: "rgba(127, 29, 29, 0.25)",
              }}
            >
              <strong style={{ color: "#fca5a5", fontSize: "1.02rem" }}>
                Score obtenu : {quizResult.score} % ({quizResult.correctCount}/{quizResult.totalCount}) — Seuil de {REQUIRED_SCORE} % non atteint
              </strong>

              <div style={{ display: "grid", gap: "0.35rem", marginTop: "0.65rem", fontSize: "0.92rem" }}>
                {quizResult.passedNumbers.length > 0 && (
                  <p style={{ margin: 0, color: "#34d399" }}>
                    <strong>✓ Questions validées :</strong> n° {quizResult.passedNumbers.join(", ")}
                  </p>
                )}
                {quizResult.missedNumbers.length > 0 && (
                  <p style={{ margin: 0, color: "#f87171" }}>
                    <strong>✗ Questions ratées (à corriger) :</strong> n° {quizResult.missedNumbers.join(", ")}
                  </p>
                )}
              </div>

              <p style={{ marginTop: "0.65rem", marginBottom: 0, color: "#e2e8f0" }}>
                Repère les croix rouges (<strong>✗</strong>) ci-dessus, relis les points clés correspondants dans le cours, puis clique sur <strong>« ↻ Réinitialiser les réponses et recommencer le quiz »</strong>.
              </p>
            </div>
          )}

          {quizResult && quizResult.passed && (
            <div className="quizResult passed" style={{ marginTop: "1rem" }}>
              <strong>
                Félicitations ! Score : {quizResult.score} % ({quizResult.correctCount}/{quizResult.totalCount}) — Module validé
              </strong>
              <p>
                Ta maîtrise de cette compétence est enregistrée. Voici le récapitulatif détaillé des réponses :
              </p>
              {quizResult.explanations.map((explanation, index) => (
                <p key={index}>
                  <strong>Question {index + 1} :</strong> {explanation}
                </p>
              ))}

              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
                <Link className="secondaryButton" href="/">
                  ← Retour au parcours
                </Link>
                {nextModule && (
                  <Link className="primaryButton" href={`/modules/${nextModule.id}`}>
                    Passer au module suivant : {nextModule.title} →
                  </Link>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
