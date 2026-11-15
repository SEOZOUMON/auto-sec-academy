import type { CurriculumModule } from "../data/curriculum";

export type LocalProgress = {
  moduleId: string;
  status: "in_progress" | "completed";
  progressPercent: number;
  updatedAt: string;
};

export type LocalQuizScore = {
  moduleId: string;
  score: number;
  passed: boolean;
  updatedAt: string;
};

const progressKey = "auto-sec-progress";
const quizKey = "auto-sec-quiz-scores";
const flagsKey = "auto-sec-validated-flags";

function read<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getLocalProgress(): LocalProgress[] {
  return read<LocalProgress>(progressKey);
}

export function saveLocalProgress(progress: Omit<LocalProgress, "updatedAt">) {
  const next = {
    ...progress,
    updatedAt: new Date().toISOString(),
  };
  const values = getLocalProgress().filter((item) => item.moduleId !== progress.moduleId);
  write(progressKey, [...values, next]);
  return next;
}

export function getLocalQuizScores(): LocalQuizScore[] {
  return read<LocalQuizScore>(quizKey);
}

export function saveLocalQuizScore(score: Omit<LocalQuizScore, "updatedAt">) {
  const next = {
    ...score,
    updatedAt: new Date().toISOString(),
  };
  const values = getLocalQuizScores().filter((item) => item.moduleId !== score.moduleId);
  write(quizKey, [...values, next]);
  return next;
}

export function getValidatedFlags(): string[] {
  return read<string>(flagsKey);
}

export function saveValidatedFlag(flag: string) {
  const values = new Set(getValidatedFlags());
  values.add(flag);
  write(flagsKey, [...values]);
}

export function getStoredUserId(): number | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem("auto-sec-user-id");
  return value ? Number(value) : null;
}

export async function syncProgress(
  module: CurriculumModule,
  progress: LocalProgress,
) {
  const userId = getStoredUserId();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!userId || !apiUrl) return;
  try {
    await fetch(`${apiUrl}/api/v1/users/${userId}/progress/${module.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: progress.status,
        progress_percent: progress.progressPercent,
      }),
    });
  } catch {
    // Local storage remains the source of truth when the API is unavailable.
  }
}

