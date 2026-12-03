import "server-only";

import { createClient } from "@supabase/supabase-js";

export const proofIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

export function getAssessmentClients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const secret = process.env.SUPABASE_VERIFICATION_SECRET_KEY;
  if (!url || !anonKey || !secret) return null;

  return {
    authClient: createClient(url, anonKey, options),
    storageClient: createClient(url, secret, options),
  };
}
