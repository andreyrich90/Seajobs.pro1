// A random id this browser keeps, sent with a free open so that one person
// with several e-mail addresses gets one free vacancy a week, not one per
// address (lib/freeGuard.ts reads it). It is not a fingerprint: nothing about
// the device is read, and clearing the site's data makes a new one. Kept in
// localStorage and a first-party cookie, so losing one of them keeps it.

const KEY = "seajobs:did";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function deviceId(): string | null {
  if (typeof window === "undefined") return null;
  let id: string | null = null;
  try { id = localStorage.getItem(KEY); } catch { /* blocked storage */ }
  if (!id || !UUID_RE.test(id)) {
    const fromCookie = document.cookie.match(/(?:^|;\s*)sj_did=([^;]+)/)?.[1] ?? "";
    id = UUID_RE.test(fromCookie) ? fromCookie : crypto.randomUUID();
  }
  try { localStorage.setItem(KEY, id); } catch { /* fine */ }
  try { document.cookie = `sj_did=${id}; path=/; max-age=31536000; SameSite=Lax; Secure`; } catch { /* fine */ }
  return id;
}

/** Headers for a free-open request: the bearer token plus the device id. */
export function freeOpenHeaders(token: string): Record<string, string> {
  const id = deviceId();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    ...(id ? { "x-device-id": id } : {}),
  };
}
