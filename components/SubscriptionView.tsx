"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Star, Lock, ArrowLeft, Clock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { supabase } from "@/lib/supabase/client";
import { useLang } from "@/components/LangProvider";
import {
  CURRENCIES, DEFAULT_CURRENCY, OFFER_PLANS, OFFER_PLAN_IDS, PLAN_IDS, SUB_PLANS, SUB_SELLING,
  formatMoney, isCurrency, planPrice, subLock, type AnyPlanId, type Currency,
} from "@/lib/subscription";
import type { FreeState } from "@/lib/freeUnlocks";
import { subCopy } from "@/lib/subscriptionCopy";

// The seafarer subscription: what it opens, the three plans, and where the
// seafarer stands. Rendered by the cabinet (/seafarer/subscription) and, with
// `guest`, by the public /subscription page, which shows the plans and prices
// to anyone — without an account the buttons lead to registration and back
// here, and nothing is read but the public EUR/UAH rate.
//
// Paying happens on monobank's page. Pressing a plan opens a checkout row and a
// monobank invoice in the chosen currency (POST /api/subscription) and the
// invoice's page in a new tab; this tab then polls GET ?check=1, which asks the
// bank about the invoice itself, until the row is paid. The invoice's redirect
// points back here with ?paid=1, so the tab the buyer lands in waits too.
//
// Currency: euro by default, dollars, or hryvnias for Ukrainian cards — the
// Ukrainian page starts on hryvnias; a choice is remembered in the browser.
// A seafarer with a running old-price offer (subscription_offers) sees the old
// plans instead; the server decides the price either way.
//
// Nothing here is a boundary: the routes that hand out contacts and CV files
// check the subscription themselves (lib/subscriptionAccess.ts).

const DATE_LOCALE: Record<string, string> = { en: "en-GB", ru: "ru-RU", ua: "uk-UA", pl: "pl-PL", ro: "ro-RO" };
/** How long a tab waits for the webhook before giving the buttons back. */
const WAIT_MS = 15 * 60_000;

type Status = {
  active: boolean; activeUntil: string | null; email: string | null; free: FreeState | null; companyFree?: FreeState | null;
  offer: { expiresAt: string } | null; payable: boolean;
  /** monobank's EUR/UAH; the hryvnia prices follow it. */
  eurUah: { rate: number; at: string } | null;
};
const CCY_KEY = "seajobs:sub-ccy";

export default function SubscriptionView({ guest = false }: { guest?: boolean }) {
  const { lang } = useLang();
  const c = subCopy(lang);
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState<AnyPlanId | null>(null);
  const [currency, setCurrency] = useState<Currency>(DEFAULT_CURRENCY);
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [stale, setStale] = useState(false);
  const [back, setBack] = useState<string | null>(null);
  // The window end before this tab sent the buyer to pay: a later one means
  // the payment landed. A first purchase has none, so "active" is enough then.
  const before = useRef<string | null>(null);
  const waitSince = useRef(0);

  const load = useCallback(async (check = false) => {
    if (guest) {
      // Public page: only the rate the hryvnia prices follow (fx_rates is
      // readable by anyone).
      const { data } = await supabase.from("fx_rates").select("rate, fetched_at").eq("pair", "EUR/UAH").maybeSingle();
      const s: Status = {
        active: false, activeUntil: null, email: null, free: null, offer: null, payable: true,
        eurUah: data ? { rate: Number(data.rate), at: String(data.fetched_at) } : null,
      };
      setStatus(s);
      return s;
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    try {
      const res = await fetch(`/api/subscription${check ? "?check=1" : ""}`, { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
      const j = (await res.json()) as Partial<Status> & { ok?: boolean };
      if (!j.ok) return null;
      const s: Status = {
        active: !!j.active, activeUntil: j.activeUntil ?? null, email: j.email ?? null, free: j.free ?? null, companyFree: j.companyFree ?? null,
        offer: j.offer ?? null, payable: j.payable !== false, eurUah: j.eurUah ?? null,
      };
      setStatus(s);
      return s;
    } catch {
      return null;
    }
  }, [guest]);

  // Where a guest goes to subscribe: registration (or sign-in), then back to
  // the cabinet's subscription page in this language.
  const target = `${lang === "en" ? "" : `/${lang}`}/seafarer/subscription`;
  const registerHref = `/auth/register?role=seafarer&redirect=${encodeURIComponent(target)}`;
  const loginHref = `/auth/login?redirect=${encodeURIComponent(target)}`;

  // ?back= (a vacancy, the CV page) and ?paid=1 (the checkout's redirect).
  // Read off location rather than useSearchParams, as elsewhere in the cabinet.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    try {
      const saved = localStorage.getItem(CCY_KEY);
      if (isCurrency(saved)) setCurrency(saved);
      else if (lang === "ua") setCurrency("UAH");
    } catch { if (lang === "ua") setCurrency("UAH"); }
    const b = q.get("back");
    if (b && b.startsWith("/") && !b.startsWith("//")) setBack(b);
    void load(q.get("paid") === "1").then((s) => {
      if (q.get("paid") === "1" && !s?.active) {
        before.current = s?.activeUntil ?? null;
        waitSince.current = Date.now();
        setWaiting(true);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  // A payment in flight: the webhook flips the row a few seconds after it
  // lands. Poll gently; give the buttons back once it is clearly not coming.
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(async () => {
      if (Date.now() - waitSince.current > WAIT_MS) {
        setWaiting(false);
        setStale(true);
        return;
      }
      const s = await load(true);
      if (s?.active && s.activeUntil !== before.current) setWaiting(false);
    }, 4000);
    return () => clearInterval(id);
  }, [waiting, load]);

  function pickCurrency(c: Currency) {
    setCurrency(c);
    setError(null);
    try { localStorage.setItem(CCY_KEY, c); } catch { /* per-browser convenience only */ }
  }

  async function buy(plan: AnyPlanId) {
    setBusy(plan);
    setError(null);
    // Open the tab before awaiting: a window opened after an await has lost
    // the click and is blocked on Safari and on mobile.
    const tab = window.open("", "_blank");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { tab?.close(); return; }
      const res = await fetch("/api/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        // Where the seafarer came from (a vacancy, the CV page), for the admin;
        // the locale, so the bank sends them back to this language.
        body: JSON.stringify({ plan, currency, offer: !!status?.offer, back, locale: lang }),
      });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; payUrl?: string; error?: string } | null;
      if (!j?.ok || !j.payUrl) {
        tab?.close();
        setError(j?.error === "CURRENCY_UNAVAILABLE" ? c.ccyOff : c.unavailable);
        return;
      }
      before.current = status?.activeUntil ?? null;
      waitSince.current = Date.now();
      setStale(false);
      setWaiting(true);
      if (tab) tab.location.href = j.payUrl;
      else window.location.href = j.payUrl;
    } catch {
      tab?.close();
      setError(c.unavailable);
    } finally {
      setBusy(null);
    }
  }

  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(DATE_LOCALE[lang] ?? "en-GB", {
    timeZone: "Europe/Kyiv", day: "numeric", month: "long", year: "numeric",
  });
  const until = status?.activeUntil ? fmtDate(status.activeUntil) : null;

  return (
    <div className="p-5 sm:p-8">
      {back && (
        <Link href={back} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brassInk hover:text-brass">
          <ArrowLeft size={15} /> {back.startsWith("/jobs/") ? c.back : c.backCv}
        </Link>
      )}

      <h1 className="font-display text-2xl font-semibold text-[#ffffff]">{c.title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">{c.lede}</p>

      <ul className="mt-4 grid max-w-2xl gap-2">
        {c.perks.map((p) => (
          <li key={p} className="flex items-start gap-2 text-sm text-foam">
            <Check size={16} className="mt-0.5 shrink-0 text-teal" /> {p}
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-2xl text-xs text-mist">{c.free}</p>

      {/* Where the seafarer stands — or, on the public page, how to start. */}
      {guest ? (
        <div className="mt-6 max-w-3xl rounded-2xl border border-brass/30 bg-brass/10 px-5 py-4">
          <p className="text-sm text-foam">{c.guestNote}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <a href={registerHref} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-4 py-2.5 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5">
              <Star size={15} /> {c.guestBuy}
            </a>
            <a href={loginHref} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-foam transition hover:border-white/30">
              {c.guestLogin}
            </a>
          </div>
        </div>
      ) : (
      <div className={`mt-6 max-w-3xl rounded-2xl border px-5 py-4 ${status?.active ? "border-teal/30 bg-teal/10" : "border-white/10 bg-card"}`}>
        {status === null ? (
          <p className="text-sm text-mist">…</p>
        ) : waiting ? (
          <p className="flex items-center gap-2 text-sm font-semibold text-foam">
            <Clock size={16} className="animate-pulse text-brassInk" /> {c.waiting}
          </p>
        ) : status.active && until ? (
          <p className="flex items-center gap-2 text-sm font-semibold text-teal">
            <Star size={16} /> {c.activeUntil.replace("{date}", until)}
          </p>
        ) : (
          <p className="flex items-center gap-2 text-sm text-mist">
            <Lock size={15} /> {c.inactive}
          </p>
        )}
        {/* No subscription: how much of the week's free tier is left. */}
        {SUB_SELLING && status && !status.active && !waiting && status.free && (
          <p className="mt-2 text-xs text-mist">
            {subLock(lang)
              .weekStatus.replace("{vac}", String(status.free.left)).replace("{vacLimit}", String(status.free.limit))
              .replace("{comp}", String(status.companyFree?.left ?? 0)).replace("{compLimit}", String(status.companyFree?.limit ?? 1))}
          </p>
        )}
        {stale && <p className="mt-2 text-xs text-mist">{c.trouble}</p>}
        {status?.active && !waiting && back && (
          <Link href={back} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-brassInk hover:text-brass">
            <ArrowLeft size={15} /> {back.startsWith("/jobs/") ? c.back : c.backCv}
          </Link>
        )}
      </div>
      )}

      {!SUB_SELLING && (
        <p className="mt-6 max-w-3xl rounded-2xl border border-brass/30 bg-brass/10 px-5 py-4 text-sm text-foam">{c.soon}</p>
      )}

      {/* The old-price week, for those who started a payment before monobank. */}
      {status?.offer && !waiting && (
        <div className="mt-6 max-w-3xl rounded-2xl border border-brass/50 bg-brass/10 px-5 py-4">
          <p className="font-semibold text-foam">{c.offerTitle.replace("{date}", fmtDate(status.offer.expiresAt))}</p>
          <p className="mt-1 text-sm text-mist">{c.offerBody.replace("{date}", fmtDate(status.offer.expiresAt))}</p>
        </div>
      )}

      {/* Currency. */}
      <div className="mt-6 flex max-w-3xl flex-wrap items-center gap-2">
        <span className="text-sm text-mist">{c.currency}:</span>
        {CURRENCIES.map((cur) => (
          <button
            key={cur}
            onClick={() => pickCurrency(cur)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
              currency === cur ? "border-brass bg-brass/15 text-brassInk" : "border-white/15 text-foam hover:border-white/30"
            }`}
          >
            {cur === "EUR" ? "€ EUR" : cur === "USD" ? "$ USD" : "₴ UAH"}
            {cur === "UAH" && <span className="ml-1 font-normal text-mist">· {c.uahHint}</span>}
          </button>
        ))}
      </div>

      {currency === "UAH" && status?.eurUah && (
        <p className="mt-2 max-w-3xl text-xs text-mist">
          {c.rateNote
            .replace("{rate}", status.eurUah.rate.toFixed(2).replace(".", lang === "en" ? "." : ","))
            .replace("{date}", fmtDate(status.eurUah.at))}
        </p>
      )}

      {(error || (status && !status.payable)) && (
        <p className="mt-4 max-w-3xl rounded-2xl border border-coral/40 bg-coral/10 px-5 py-3 text-sm text-foam">{error ?? c.unavailable}</p>
      )}

      {/* The three plans. */}
      <div className="mt-4 grid max-w-3xl gap-4 sm:grid-cols-3">
        {(status?.offer ? OFFER_PLAN_IDS : PLAN_IDS).map((plan) => {
          const { months, price } = status?.offer
            ? OFFER_PLANS[plan as keyof typeof OFFER_PLANS]
            : SUB_PLANS[plan as keyof typeof SUB_PLANS];
          const amount = planPrice(price, currency, status?.eurUah?.rate);
          // Hryvnias per month in whole units; euro and dollars to the cent.
          const perMonth = currency === "UAH" ? Math.round(amount / months) : Math.round((amount / months) * 100) / 100;
          const best = plan === "12m";
          return (
            <div
              key={plan}
              className={`relative flex flex-col rounded-2xl border p-5 ${best ? "border-brass/50 bg-brass/10" : "border-white/10 bg-card"}`}
            >
              {best && (
                <span className="absolute -top-3 left-5 rounded-full bg-gradient-to-br from-brass to-brass2 px-3 py-0.5 text-xs font-bold text-[#061523]">
                  {c.best}
                </span>
              )}
              <p className="text-sm font-semibold text-mist">{c.plan[plan]}</p>
              <p className="mt-1 font-display text-3xl font-bold text-brassInk">{formatMoney(amount, currency, lang)}</p>
              {months > 1 && <p className="mt-1 text-xs text-mist">{c.perMonth.replace("{price}", formatMoney(perMonth, currency, lang))}</p>}
              <div className="mt-auto pt-4">
                {guest ? (
                  <a
                    href={registerHref}
                    className="block w-full rounded-xl bg-gradient-to-br from-brass to-brass2 px-4 py-2.5 text-center text-sm font-bold text-[#061523] transition hover:-translate-y-0.5"
                  >
                    {c.buy}
                  </a>
                ) : (
                <button
                  onClick={() => void buy(plan)}
                  disabled={!status?.payable || busy !== null || waiting}
                  className="w-full rounded-xl bg-gradient-to-br from-brass to-brass2 px-4 py-2.5 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-50"
                >
                  {busy === plan ? "…" : status?.active ? `${c.extend} ${c.plan[plan]}` : c.buy}
                </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid max-w-3xl gap-2 text-xs leading-relaxed text-mist">
        <p>{c.noRenew}</p>
        <p>{c.payNote}</p>
        <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">{c.legal}</p>
      </div>
    </div>
  );
}
