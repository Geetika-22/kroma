/**
 * Client-side "bring your own key" storage.
 * Keys never leave the browser except as a request header to /api/edit.
 */

export type UserKeys = {
  gemini?: string;
  openrouter?: string;
  grok?: string;
};

const STORAGE_KEY = "kroma-user-keys";

export function loadUserKeys(): UserKeys {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as UserKeys;
    return {
      gemini: parsed.gemini?.trim() || undefined,
      openrouter: parsed.openrouter?.trim() || undefined,
      grok: parsed.grok?.trim() || undefined,
    };
  } catch {
    return {};
  }
}

export function saveUserKeys(keys: UserKeys) {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      gemini: keys.gemini?.trim() || "",
      openrouter: keys.openrouter?.trim() || "",
      grok: keys.grok?.trim() || "",
    })
  );
}

export function userKeyHeaders(keys: UserKeys): Record<string, string> {
  const h: Record<string, string> = {};
  if (keys.gemini) h["x-kroma-gemini-key"] = keys.gemini;
  if (keys.openrouter) h["x-kroma-openrouter-key"] = keys.openrouter;
  if (keys.grok) h["x-kroma-grok-key"] = keys.grok;
  return h;
}
