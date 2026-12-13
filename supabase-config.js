// Single source of truth for Supabase public client configuration.
// Replace the REPLACE_ME_* placeholders with values from Supabase -> Project Settings -> API.
export const SUPABASE_CDN_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

export const SUPABASE_URL = "https://REPLACE_ME_PROJECT_REF.supabase.co";
export const SUPABASE_ANON_KEY = "REPLACE_ME_ANON_KEY";

export function isSupabaseConfigured(url = SUPABASE_URL, key = SUPABASE_ANON_KEY) {
  if (typeof url !== "string" || typeof key !== "string") return false;
  const u = url.trim();
  const k = key.trim();
  if (!u || !k) return false;
  if (u.includes("REPLACE_ME") || k.includes("REPLACE_ME")) return false;
  return /^https:\/\/.+/i.test(u);
}
