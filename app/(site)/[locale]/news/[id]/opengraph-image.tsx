import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import { NEWS } from "@/lib/data";
import { articleIdFromParam } from "@/lib/articleLookup";

export const alt = "Maritime news on SeaJobs.pro";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function loc(field: unknown, lang: string): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  if (typeof field === "object") {
    const obj = field as Record<string, unknown>;
    const uk = lang === "ua" ? obj.uk : undefined;
    return loc(obj[lang] ?? uk ?? obj.en ?? obj.ru ?? Object.values(obj)[0], lang);
  }
  return "";
}

function fmtDate(d: string, lang: string): string {
  if (!d) return "";
  try {
    return new Date(d).toLocaleDateString(
      lang === "ua" ? "uk-UA" : lang === "pl" ? "pl-PL" : lang === "ru" ? "ru-RU" : "en-GB",
      { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" },
    );
  } catch {
    return "";
  }
}

// Base64 without Buffer, so this does not depend on which runtime the route
// ends up on.
function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const CHUNK = 0x8000; // chunked, or a large cover blows the argument limit
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

const COVER_TIMEOUT_MS = 4000;
const COVER_MAX_BYTES = 4_000_000;

/**
 * Fetch the cover ourselves and inline it as a data URI.
 *
 * Covers are free-text URLs on whatever host the author used — next.config.js
 * allows any HTTPS origin — so one of them going away is a matter of when, not
 * if. While Satori fetched the URL itself, a dead host threw mid-render and the
 * whole card came back 500, which Google files as a *server error against the
 * article* rather than as a missing image. Inlining means Satori touches the
 * network never: either we hold the bytes or the card falls back to its
 * gradient, which is a perfectly good card.
 */
async function inlineCover(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(COVER_TIMEOUT_MS) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > COVER_MAX_BYTES) return null;
    return `data:${type};base64,${toBase64(buf)}`;
  } catch {
    // Dead host, timeout, redirect to an HTML error page — all the same answer.
    return null;
  }
}

type Resolved = { title: string; tag: string; date: string; coverUrl: string | null; gradient: string };

async function resolve(id: string, locale: string): Promise<Resolved> {
  const fallback: Resolved = { title: "Maritime News", tag: "News", date: "", coverUrl: null, gradient: "linear-gradient(135deg,#0c4a6e,#155e75)" };
  const found = NEWS.find((n) => n.slug === id || `static-${n.id}` === id || String(n.id) === id);
  let uuid: string | null = null;
  if (!found) {
    try {
      uuid = await articleIdFromParam(createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!), id);
    } catch { uuid = null; }
  }
  if (found) {
    return {
      title: loc(found.title, locale).slice(0, 90),
      tag: found.tag,
      date: found.date,
      coverUrl: found.coverUrl ?? null,
      gradient: found.gradient,
    };
  }
  if (uuid) {
    try {
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const { data } = await sb.from("news_articles").select("title, tag, cover_url, cover_gradient, published_at, created_at").eq("id", uuid).single();
      if (data) {
        return {
          title: loc(data.title, locale).slice(0, 90) || fallback.title,
          tag: data.tag ?? "News",
          date: data.published_at ?? data.created_at ?? "",
          coverUrl: data.cover_url ?? null,
          gradient: data.cover_gradient ?? fallback.gradient,
        };
      }
    } catch { /* fall through */ }
  }
  return fallback;
}

export default async function Image({ params }: { params: Promise<{ id: string; locale: string }> }) {
  const { id, locale } = await params;
  const a = await resolve(id, locale);
  const cover = await inlineCover(a.coverUrl);

  // A cover that is already a finished card (a missing-seafarer appeal, with
  // the name, the ship and the contact drawn on it) is marked with ?og=raw:
  // the link preview then shows it as it is, since the title laid over it
  // would sit on top of its own text.
  if (cover && a.coverUrl && /[?&]og=raw\b/.test(a.coverUrl)) {
    return new ImageResponse(
      (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" style={{ width: 1200, height: 630, objectFit: "cover" }} />
      ),
      size,
    );
  }

  // Facebook (and most chat apps) crop link-preview images toward a near-square
  // frame instead of showing the full 1200x630 canvas, so anything close to the
  // left/right edges gets cut off. Keep all text/badges inside a centered
  // SAFE_WIDTH column that stays within that crop on every platform.
  const SAFE_WIDTH = 640;

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: "serif",
          padding: "56px 0",
          position: "relative",
          background: cover ? "#0a1f33" : a.gradient,
        }}
      >
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" style={{ position: "absolute", inset: 0, width: 1200, height: 630, objectFit: "cover" }} />
        )}
        {/* dark overlay for legibility */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(10,31,51,0.55) 0%, rgba(10,31,51,0.85) 100%)" }} />

        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, position: "relative", width: SAFE_WIDTH }}>
          <div
            style={{
              width: 44, height: 44, borderRadius: 12,
              background: "linear-gradient(135deg, #c9a227, #e3c04a)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#061523" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {/* The same lucide Anchor the header uses — a ring, a shank and
                  the flukes — with the bottom arc written as two cubics instead
                  of an SVG arc, which Satori draws unreliably. The old shape (a
                  filled disc, a crossbar and a curve bulging upward) came out
                  reading as a stick figure at card size. */}
              <circle cx="12" cy="5" r="3" />
              <path d="M12 22 L12 8" />
              <path d="M5 12 L2 12 C2 17.52 6.48 22 12 22 C17.52 22 22 17.52 22 12 L19 12" />
            </svg>
          </div>
          <span style={{ fontSize: 30, fontWeight: 700, color: "#ffffff", letterSpacing: "-1px" }}>
            SeaJobs<span style={{ color: "#e3c04a" }}>.pro</span>
          </span>
        </div>

        {/* Body */}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: SAFE_WIDTH }}>
          <span style={{ fontSize: 20, color: "#e3c04a", background: "rgba(201,162,39,0.15)", border: "1px solid rgba(201,162,39,0.35)", borderRadius: 999, padding: "5px 16px" }}>
            {a.tag}
          </span>
          <div style={{ width: "100%", fontSize: 38, fontWeight: 700, color: "#ffffff", lineHeight: 1.15, letterSpacing: "-0.5px", textAlign: "center" }}>
            {a.title}
          </div>
        </div>

        {/* Footer */}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: SAFE_WIDTH }}>
          <span style={{ fontSize: 20, color: "#cdd9e1" }}>{fmtDate(a.date, locale)}</span>
          <span style={{ fontSize: 18, color: "#8aa0b0" }}>Read on seajobs.pro</span>
        </div>

        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 6, background: "linear-gradient(90deg, #c9a227, #e3c04a)" }} />
      </div>
    ),
    size,
  );
}
