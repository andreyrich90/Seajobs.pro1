import { createHash } from "node:crypto";

// Who is behind a free open, as far as a request can tell (18 December 2026,
// the owner's request: one free vacancy a week per person, not per e-mail
// address). Server only.
//
//   ipKey     — a salted hash of the caller's network address, never the
//               address itself. IPv6 is cut to its /64, since one home or
//               phone is given a whole /64 and can hop inside it.
//   deviceKey — the random id the browser keeps (lib/deviceId.ts), sent as
//               the `x-device-id` header or the `sj_did` cookie.
//
// lib/freeUnlocks.ts stores both on every free open and refuses one when
// another account already used a free open this week from the same device
// or network.

export type FreeGuard = { ipHash: string | null; deviceId: string | null };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function callerIp(req: Request): string | null {
  const raw = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip")?.trim() || "";
  if (!raw) return null;
  if (raw.includes(":") && !/^\d+\.\d+\.\d+\.\d+$/.test(raw)) {
    // IPv6: keep the first four groups (/64), expanding "::" first.
    const [head, tail = ""] = raw.toLowerCase().split("::");
    const h = head ? head.split(":") : [];
    const t = tail ? tail.split(":") : [];
    const full = raw.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
    return `v6:${full.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}`;
  }
  return raw;
}

export function ipKey(req: Request): string | null {
  const ip = callerIp(req);
  if (!ip) return null;
  return createHash("sha256").update(`free-open:${process.env.CRON_SECRET ?? ""}:${ip}`).digest("hex").slice(0, 32);
}

export function deviceKey(req: Request): string | null {
  const fromHeader = req.headers.get("x-device-id")?.trim() ?? "";
  if (UUID_RE.test(fromHeader)) return fromHeader.toLowerCase();
  const cookie = (req.headers.get("cookie") ?? "").match(/(?:^|;\s*)sj_did=([^;]+)/)?.[1] ?? "";
  return UUID_RE.test(cookie) ? cookie.toLowerCase() : null;
}

export function freeGuard(req: Request): FreeGuard {
  return { ipHash: ipKey(req), deviceId: deviceKey(req) };
}
