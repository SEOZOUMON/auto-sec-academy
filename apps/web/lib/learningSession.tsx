"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getActiveSession, mapUserToSession, synchronizeMemberSession, type AuthSession } from "./auth";
import { supabase } from "./supabase";
import {
  getLocalProgress,
  getLocalQuizScores,
  getValidatedFlags,
  isLocalProgressAccount,
  setLocalProgressAccount,
  syncFromSupabase,
  type LocalProgress,
  type LocalQuizScore,
} from "./storage";

const LearningSessionContext = createContext<AuthSession | null | undefined>(undefined);

export function LearningSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>();

  useEffect(() => {
    let mounted = true;
    let receivedAuthEvent = false;
    let authVersion = 0;

    function applySession(next: AuthSession | null) {
      setLocalProgressAccount(next?.id ?? null);
      setSession(next);
    }

    const listener = supabase?.auth.onAuthStateChange((event, current) => {
      receivedAuthEvent = true;
      const version = ++authVersion;
      const update = current || event === "SIGNED_OUT"
        ? synchronizeMemberSession(current?.access_token ?? null)
        : Promise.resolve(true);
      void update.then((valid) => {
        if (mounted && version === authVersion) applySession(current && valid ? mapUserToSession(current.user) : null);
      });
    });

    void getActiveSession().catch(() => null).then((current) => {
      if (mounted && !receivedAuthEvent) applySession(current);
    });

    return () => {
      mounted = false;
      listener?.data.subscription.unsubscribe();
    };
  }, []);

  return <LearningSessionContext.Provider value={session}>{children}</LearningSessionContext.Provider>;
}

export function useLearningSession() {
  return useContext(LearningSessionContext);
}

export function useProgressAccount() {
  const session = useLearningSession();
  return session === undefined ? undefined : session?.id ?? null;
}

type ProgressSnapshot = {
  accountId: string | null;
  progress: LocalProgress[];
  quizScores: LocalQuizScore[];
  flags: string[];
};

export function useLearningProgress() {
  const accountId = useProgressAccount();
  const [snapshot, setSnapshot] = useState<ProgressSnapshot>();

  const refresh = useCallback(() => {
    if (accountId === undefined || !isLocalProgressAccount(accountId)) return;
    setSnapshot({
      accountId,
      progress: getLocalProgress(accountId),
      quizScores: getLocalQuizScores(accountId),
      flags: getValidatedFlags(accountId),
    });
  }, [accountId]);

  useEffect(() => {
    let mounted = true;
    refresh();
    if (accountId) {
      void syncFromSupabase(accountId).then((synced) => {
        if (mounted && synced) refresh();
      });
    }
    return () => { mounted = false; };
  }, [accountId, refresh]);

  return { accountId, snapshot: snapshot?.accountId === accountId ? snapshot : undefined, refresh };
}
