import { User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./supabase";

export type OAuthProviderType = "google" | "linkedin_oidc";

export type AuthSession = {
  id: string;
  fullName: string;
  email: string;
  provider: string;
};

let sessionUpdate = Promise.resolve(true);
let pending: { token: string | null; request: Promise<boolean> } | undefined;

export function synchronizeMemberSession(token: string | null) {
  if (pending?.token === token) return pending.request;
  const request = sessionUpdate.then(async () => {
    try {
      const response = await fetch("/api/session", token ? {
        method: "POST", headers: { Authorization: `Bearer ${token}` },
      } : { method: "DELETE" });
      return response.ok;
    } catch {
      return false;
    }
  });
  pending = { token, request };
  sessionUpdate = request;
  void request.then(() => { if (pending?.request === request) pending = undefined; });
  return request;
}

export function mapUserToSession(user: User): AuthSession {
  const meta = user.user_metadata ?? {};
  const email = user.email ?? "";
  const fullName =
    (meta.full_name as string) ||
    (meta.name as string) ||
    email.split("@")[0] ||
    "Étudiant AutoSec";

  return {
    id: user.id,
    fullName,
    email,
    provider: (user.app_metadata?.provider as string) || "email",
  };
}

export async function getActiveSession(): Promise<AuthSession | null> {
  if (!supabase) return null;

  // Finaliser l'échange PKCE (?code=...) lors du retour depuis Google ou LinkedIn
  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    const code = url.searchParams.get("code");
    if (code) {
      url.searchParams.delete("code");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      await supabase.auth.exchangeCodeForSession(code);
    }
  }

  const { data } = await supabase.auth.getSession();
  if (!data.session?.user || !(await synchronizeMemberSession(data.session.access_token))) return null;
  return mapUserToSession(data.session.user);
}

export async function registerAccount(params: {
  fullName: string;
  email: string;
  password: string;
}): Promise<
  | { ok: true; session: AuthSession | null; needsEmailConfirmation: boolean }
  | { ok: false; error: string }
> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: "Configuration Supabase manquante dans .env.local." };
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: { full_name: params.fullName.trim() },
      emailRedirectTo: `${origin}/profile`,
    },
  });

  if (error) return { ok: false, error: error.message };

  if (data.session && !(await synchronizeMemberSession(data.session.access_token))) {
    return { ok: false, error: "L’accès à la formation n’a pas pu être confirmé. Réessaie de te connecter." };
  }
  const session = data.session?.user ? mapUserToSession(data.session.user) : null;
  return { ok: true, session, needsEmailConfirmation: !data.session };
}

export async function loginAccount(params: {
  email: string;
  password: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: "Configuration Supabase manquante dans .env.local." };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password,
  });

  if (error || !data.user || !data.session) {
    return {
      ok: false,
      error:
        error?.message === "Invalid login credentials"
          ? "E-mail ou mot de passe incorrect (ou e-mail non encore confirmé dans votre boîte mail)."
          : error?.message ?? "Échec de la connexion.",
    };
  }

  if (!(await synchronizeMemberSession(data.session.access_token))) {
    return { ok: false, error: "L’accès à la formation n’a pas pu être confirmé. Réessaie de te connecter." };
  }
  return { ok: true, session: mapUserToSession(data.user) };
}

export async function loginWithOAuth(
  provider: OAuthProviderType
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: "Configuration Supabase manquante dans .env.local." };
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${origin}/account`,
    },
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sendPasswordResetEmail(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: "Configuration Supabase manquante dans .env.local." };
  }

  const cleanEmail = email.trim();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { ok: false, error: "Veuillez saisir une adresse e-mail valide." };
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: `${origin}/auth?mode=reset-confirm`,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function completePasswordReset(
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: "Client Supabase non initialisé." };
  if (newPassword.length < 6) {
    return { ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateAccountCredentials(params: {
  fullName?: string;
  newEmail?: string;
  newPassword?: string;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: "Client Supabase non initialisé." };

  const updates: {
    email?: string;
    password?: string;
    data?: { full_name?: string };
  } = {};

  if (params.fullName && params.fullName.trim()) {
    updates.data = { full_name: params.fullName.trim() };
  }
  if (params.newEmail && params.newEmail.trim()) {
    updates.email = params.newEmail.trim();
  }
  if (params.newPassword && params.newPassword.trim()) {
    if (params.newPassword.trim().length < 6) {
      return { ok: false, error: "Le nouveau mot de passe doit contenir au moins 6 caractères." };
    }
    updates.password = params.newPassword.trim();
  }

  if (!updates.email && !updates.password && !updates.data) {
    return { ok: false, error: "Aucune modification renseignée." };
  }

  const { error } = await supabase.auth.updateUser(updates);
  if (error) return { ok: false, error: error.message };

  return {
    ok: true,
    message: updates.email
      ? "Demande enregistrée. Cliquez sur le lien de confirmation envoyé sur votre nouvelle adresse e-mail pour valider le changement."
      : "Informations du compte mises à jour avec succès.",
  };
}

export async function logoutAccount() {
  try {
    await supabase?.auth.signOut();
  } finally {
    await synchronizeMemberSession(null);
  }
}
