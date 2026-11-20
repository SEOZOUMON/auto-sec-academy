import type { CurriculumModule } from "../data/curriculum";
import { supabase } from "./supabase";

export type LocalProgress = {
  moduleId: string;
  status: "todo" | "in_progress" | "mastered" | "completed";
  progressPercent: number;
  updatedAt: string;
};

export type RoadmapStatus = "todo" | "in_progress" | "mastered";

export type LocalQuizScore = {
  moduleId: string;
  score: number;
  passed: boolean;
  updatedAt: string;
};

const baseProgressKey = "auto-sec-progress";
const baseQuizKey = "auto-sec-quiz-scores";
const baseFlagsKey = "auto-sec-validated-flags";
const activeUidKey = "auto-sec-active-uid";

function scopedKey(base: string): string {
  if (typeof window === "undefined") return base;
  const uid = window.localStorage.getItem(activeUidKey);
  return uid ? `${base}-${uid}` : base;
}

function readRawKey<T>(exactKey: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(exactKey);
    return value ? (JSON.parse(value) as T[]) : [];
  } catch {
    return [];
  }
}

function read<T>(baseKey: string): T[] {
  if (typeof window === "undefined") return [];
  const primary = readRawKey<T>(scopedKey(baseKey));
  if (primary.length > 0) return primary;
  // Fallback sur l'ancienne clé non préfixée si présente
  return readRawKey<T>(baseKey);
}

function write<T>(baseKey: string, value: T[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(scopedKey(baseKey), JSON.stringify(value));
}

async function pushAllToSupabase() {
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    window.localStorage.setItem(activeUidKey, data.user.id);
    await supabase.auth.updateUser({
      data: {
        autosec_progress: getLocalProgress(),
        autosec_quiz_scores: getLocalQuizScores(),
        autosec_flags: getValidatedFlags(),
      },
    });
  } catch {
    // Fallback local conservé hors ligne
  }
}

export async function syncFromSupabase(): Promise<boolean> {
  if (!supabase || typeof window === "undefined") return false;
  try {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      window.localStorage.removeItem(activeUidKey);
      return false;
    }

    const uid = data.user.id;
    window.localStorage.setItem(activeUidKey, uid);

    const meta = (data.user.user_metadata ?? {}) as {
      autosec_progress?: LocalProgress[];
      autosec_quiz_scores?: LocalQuizScore[];
      autosec_flags?: string[];
    };

    // Fusionner : distant Supabase + clé utilisateur + ancienne clé locale non préfixée
    const legacyProg = readRawKey<LocalProgress>(baseProgressKey);
    const scopedProg = readRawKey<LocalProgress>(`${baseProgressKey}-${uid}`);
    const remoteProg = Array.isArray(meta.autosec_progress) ? meta.autosec_progress : [];

    const progMap = new Map<string, LocalProgress>();
    for (const item of [...remoteProg, ...legacyProg, ...scopedProg]) {
      const existing = progMap.get(item.moduleId);
      if (!existing || item.updatedAt > existing.updatedAt) {
        progMap.set(item.moduleId, item);
      }
    }
    const mergedProg = [...progMap.values()];
    write(baseProgressKey, mergedProg);

    const legacyQuiz = readRawKey<LocalQuizScore>(baseQuizKey);
    const scopedQuiz = readRawKey<LocalQuizScore>(`${baseQuizKey}-${uid}`);
    const remoteQuiz = Array.isArray(meta.autosec_quiz_scores) ? meta.autosec_quiz_scores : [];

    const quizMap = new Map<string, LocalQuizScore>();
    for (const item of [...remoteQuiz, ...legacyQuiz, ...scopedQuiz]) {
      const existing = quizMap.get(item.moduleId);
      if (!existing || item.score > existing.score || item.updatedAt > existing.updatedAt) {
        quizMap.set(item.moduleId, item);
      }
    }
    const mergedQuiz = [...quizMap.values()];
    write(baseQuizKey, mergedQuiz);

    const legacyFlags = readRawKey<string>(baseFlagsKey);
    const scopedFlags = readRawKey<string>(`${baseFlagsKey}-${uid}`);
    const remoteFlags = Array.isArray(meta.autosec_flags) ? meta.autosec_flags : [];
    const mergedFlags = [...new Set([...remoteFlags, ...legacyFlags, ...scopedFlags])];
    write(baseFlagsKey, mergedFlags);

    if (
      mergedProg.length !== remoteProg.length ||
      mergedQuiz.length !== remoteQuiz.length ||
      mergedFlags.length !== remoteFlags.length
    ) {
      await supabase.auth.updateUser({
        data: {
          autosec_progress: mergedProg,
          autosec_quiz_scores: mergedQuiz,
          autosec_flags: mergedFlags,
        },
      });
    }

    return true;
  } catch {
    return false;
  }
}

export function getLocalProgress(): LocalProgress[] {
  return read<LocalProgress>(baseProgressKey);
}

export function getRoadmapStatus(moduleId: string): RoadmapStatus {
  const status = getLocalProgress().find((item) => item.moduleId === moduleId)?.status;
  if (status === "completed" || status === "mastered") return "mastered";
  if (status === "in_progress") return "in_progress";
  return "todo";
}

export function saveRoadmapStatus(moduleId: string, status: RoadmapStatus) {
  return saveLocalProgress({
    moduleId,
    status: status === "mastered" ? "mastered" : status,
    progressPercent: status === "mastered" ? 100 : status === "in_progress" ? 25 : 0,
  });
}

export function saveLocalProgress(progress: Omit<LocalProgress, "updatedAt">) {
  const next = {
    ...progress,
    updatedAt: new Date().toISOString(),
  };
  const values = getLocalProgress().filter((item) => item.moduleId !== progress.moduleId);
  write(baseProgressKey, [...values, next]);
  void pushAllToSupabase();
  return next;
}

export function getLocalQuizScores(): LocalQuizScore[] {
  return read<LocalQuizScore>(baseQuizKey);
}

export function saveLocalQuizScore(score: Omit<LocalQuizScore, "updatedAt">) {
  const next = {
    ...score,
    updatedAt: new Date().toISOString(),
  };
  const values = getLocalQuizScores().filter((item) => item.moduleId !== score.moduleId);
  write(baseQuizKey, [...values, next]);
  void pushAllToSupabase();
  return next;
}

export function getValidatedFlags(): string[] {
  return read<string>(baseFlagsKey);
}

export function saveValidatedFlag(flag: string) {
  const values = new Set(getValidatedFlags());
  values.add(flag);
  write(baseFlagsKey, [...values]);
  void pushAllToSupabase();
}

export function hasValidatedFlag(flag: string) {
  return getValidatedFlags().includes(flag);
}

export async function syncLabFlag(labId: number, flag: string) {
  void pushAllToSupabase();
  const userId = getStoredUserId();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!userId || !apiUrl) return;
  try {
    await fetch(`${apiUrl}/api/v1/labs/${labId}/flags`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flag, user_id: userId }),
    });
  } catch {
    // Validation locale et Supabase Auth conservées.
  }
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
  void pushAllToSupabase();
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
    // Stockage local et Supabase Auth conservés.
  }
}
