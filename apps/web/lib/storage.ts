import type { CurriculumModule } from "../data/curriculum";
import { supabase, updateProgressMetadata } from "./supabase";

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

function getLocalProgressAccount(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(activeUidKey);
  } catch {
    return null;
  }
}

export function setLocalProgressAccount(uid: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (uid) window.localStorage.setItem(activeUidKey, uid);
    else window.localStorage.removeItem(activeUidKey);
  } catch {
    // Le navigateur peut bloquer le stockage local.
  }
}

export function isLocalProgressAccount(uid: string | null) {
  return typeof window !== "undefined" && getLocalProgressAccount() === uid;
}

function lessonReadsKey(moduleId: string, uid: string | null) {
  return `autosec-read-lessons-v2:${uid ? `user:${uid}` : "guest"}:${moduleId}`;
}

export function getLocalLessonReads(moduleId: string, uid: string | null): string[] {
  return readRawKey<string>(lessonReadsKey(moduleId, uid));
}

export function saveLocalLessonReads(moduleId: string, uid: string | null, lessons: string[]) {
  window.localStorage.setItem(lessonReadsKey(moduleId, uid), JSON.stringify(lessons));
}

function scopedKey(base: string, accountId?: string | null): string {
  const uid = accountId === undefined ? getLocalProgressAccount() : accountId;
  return uid ? `${base}-${uid}` : base;
}

function readRawKey<T>(exactKey: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(exactKey);
    const parsed = value ? JSON.parse(value) : null;
    return Array.isArray(parsed) ? parsed as T[] : [];
  } catch {
    return [];
  }
}

function read<T>(baseKey: string, accountId?: string | null): T[] {
  return readRawKey<T>(scopedKey(baseKey, accountId));
}

function write<T>(baseKey: string, value: T[], accountId: string | null) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(scopedKey(baseKey, accountId), JSON.stringify(value));
}

function mergeByModule<T extends { moduleId: string }>(
  remote: T[],
  local: T[],
  preferCandidate: (candidate: T, current: T) => boolean,
): T[] {
  const byModule = new Map<string, T>();
  for (const candidate of [...remote, ...local]) {
    const current = byModule.get(candidate.moduleId);
    if (!current || preferCandidate(candidate, current)) byModule.set(candidate.moduleId, candidate);
  }
  return [...byModule.values()];
}

function preferQuizScore(candidate: LocalQuizScore, current: LocalQuizScore): boolean {
  if (candidate.passed !== current.passed) return candidate.passed;
  if (candidate.score !== current.score) return candidate.score > current.score;
  return candidate.updatedAt > current.updatedAt;
}

function sameEntries<T>(original: T[], merged: T[]): boolean {
  return original.length === merged.length && original.every((item, index) => item === merged[index]);
}

async function mergeAccountProgress(accountId: string): Promise<boolean> {
  if (!supabase || !isLocalProgressAccount(accountId)) return false;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !isLocalProgressAccount(accountId)) return false;

    const { data, error } = await supabase.auth.getUser(session.access_token);
    if (error || data.user?.id !== accountId || !isLocalProgressAccount(accountId)) return false;

    const meta = (data.user.user_metadata ?? {}) as {
      autosec_progress?: LocalProgress[];
      autosec_quiz_scores?: LocalQuizScore[];
      autosec_flags?: string[];
    };

    const remoteProg = Array.isArray(meta.autosec_progress) ? meta.autosec_progress : [];
    const remoteQuiz = Array.isArray(meta.autosec_quiz_scores) ? meta.autosec_quiz_scores : [];
    const remoteFlags = Array.isArray(meta.autosec_flags) ? meta.autosec_flags : [];

    const mergedProg = mergeByModule(remoteProg, getLocalProgress(accountId),
      (candidate, current) => candidate.updatedAt > current.updatedAt);
    const mergedQuiz = mergeByModule(remoteQuiz, getLocalQuizScores(accountId), preferQuizScore);
    const mergedFlags = [...new Set([...remoteFlags, ...getValidatedFlags(accountId)])];
    write(baseProgressKey, mergedProg, accountId);
    write(baseQuizKey, mergedQuiz, accountId);
    write(baseFlagsKey, mergedFlags, accountId);

    if (
      !sameEntries(remoteProg, mergedProg) ||
      !sameEntries(remoteQuiz, mergedQuiz) ||
      !sameEntries(remoteFlags, mergedFlags)
    ) {
      await updateProgressMetadata(session.access_token, {
        autosec_progress: mergedProg,
        autosec_quiz_scores: mergedQuiz,
        autosec_flags: mergedFlags,
      }).catch(() => undefined);
    }

    return true;
  } catch {
    return false;
  }
}

let pendingSync = Promise.resolve(false);

export function syncFromSupabase(accountId = getLocalProgressAccount()): Promise<boolean> {
  if (!supabase || !accountId) return Promise.resolve(false);
  pendingSync = pendingSync.then(() => mergeAccountProgress(accountId));
  return pendingSync;
}

export function getLocalProgress(accountId?: string | null): LocalProgress[] {
  return read<LocalProgress>(baseProgressKey, accountId);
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
    status,
    progressPercent: status === "mastered" ? 100 : status === "in_progress" ? 25 : 0,
  });
}

export function saveLocalProgress(progress: Omit<LocalProgress, "updatedAt">) {
  const accountId = getLocalProgressAccount();
  const next = {
    ...progress,
    updatedAt: new Date().toISOString(),
  };
  const values = getLocalProgress(accountId).filter((item) => item.moduleId !== progress.moduleId);
  write(baseProgressKey, [...values, next], accountId);
  void syncFromSupabase(accountId);
  return next;
}

export function getLocalQuizScores(accountId?: string | null): LocalQuizScore[] {
  return read<LocalQuizScore>(baseQuizKey, accountId);
}

export function saveLocalQuizScore(score: Omit<LocalQuizScore, "updatedAt">) {
  const accountId = getLocalProgressAccount();
  const next = {
    ...score,
    updatedAt: new Date().toISOString(),
  };
  const scores = getLocalQuizScores(accountId);
  const previous = scores.find((item) => item.moduleId === next.moduleId);
  if (previous && !preferQuizScore(next, previous)) return previous;
  const values = scores.filter((item) => item.moduleId !== next.moduleId);
  write(baseQuizKey, [...values, next], accountId);
  void syncFromSupabase(accountId);
  return next;
}

export function getValidatedFlags(accountId?: string | null): string[] {
  return read<string>(baseFlagsKey, accountId);
}

export function saveValidatedFlag(flag: string) {
  const accountId = getLocalProgressAccount();
  const values = new Set(getValidatedFlags(accountId));
  values.add(flag);
  write(baseFlagsKey, [...values], accountId);
  void syncFromSupabase(accountId);
}

export function hasValidatedFlag(flag: string, accountId?: string | null) {
  return getValidatedFlags(accountId).includes(flag);
}

export async function syncLabFlag(labId: number, flag: string) {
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
