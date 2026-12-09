"use client";

import { useState } from "react";
import { useRouter as useNextRouter } from "next/navigation";
import { Anchor, Ship, Clock, XCircle, ShieldCheck, LogOut } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { supabase } from "@/lib/supabase/client";
import { onboardingCopy } from "@/lib/companyOnboardingCopy";

// The two things CompanyShell may show instead of (or above) a cabinet page:
//
//   CompanyOnboarding — the form a company fills before its cabinet opens
//     (api/company/onboarding), with "I'm a seafarer" for someone who picked
//     the wrong role (api/account/switch-role).
//   ReviewNotice — a new company waits for an admin; publishing
//     and seafarer search stay closed until then. The database enforces the
//     publishing (20261209000000_company_onboarding.sql); this is the words.

export type Draft = {
  name: string; country: string; phone: string; contact: string;
  website: string; registry: string; social: string; about: string;
};

const EMPTY: Draft = { name: "", country: "", phone: "", contact: "", website: "", registry: "", social: "", about: "" };

async function token(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

const input = "w-full rounded-xl border border-white/10 bg-navy2 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-brass";

export function CompanyOnboarding({ lang, draft, onDone, onLogout }: {
  lang: string; draft: Draft | null; onDone: () => void; onLogout: () => void;
}) {
  const c = onboardingCopy(lang);
  const nextRouter = useNextRouter();
  const [f, setF] = useState<Draft>({ ...EMPTY, ...(draft ?? {}) });
  const [busy, setBusy] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (f.name.trim().length < 2 || !f.country.trim() || !f.contact.trim()) return setError(c.errRequired);
    if ((f.phone.match(/\d/g) ?? []).length < 7) return setError(c.errPhone);
    if (!f.website.trim() && !f.registry.trim() && !f.social.trim()) return setError(c.errOneOf);
    if (f.about.trim().length < 20) return setError(c.errAbout);
    setBusy(true);
    try {
      const t = await token();
      if (!t) return;
      const res = await fetch("/api/company/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
        body: JSON.stringify(f),
      });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!j?.ok) {
        setError(j?.error === "PHONE" ? c.errPhone : j?.error === "ABOUT" ? c.errAbout : j?.error === "ONE_OF" ? c.errOneOf : j?.error === "REQUIRED" ? c.errRequired : c.errFailed);
        return;
      }
      onDone();
    } finally {
      setBusy(false);
    }
  }

  async function toSeafarer() {
    if (!confirm(c.seafarerConfirm)) return;
    setSwitching(true);
    try {
      const t = await token();
      if (!t) return;
      const res = await fetch("/api/account/switch-role", { method: "POST", headers: { Authorization: `Bearer ${t}` } });
      const j = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!j?.ok) { setError(c.errFailed); return; }
      try { localStorage.setItem("user_role", "seafarer"); } catch { /* fine */ }
      nextRouter.replace(lang === "en" ? "/seafarer/dashboard" : `/${lang}/seafarer/dashboard`);
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="min-h-screen bg-deep">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brass to-brass2">
            <Anchor size={18} className="text-[#061523]" strokeWidth={2.4} />
          </div>
          <span className="font-display text-xl font-bold text-white">SeaJobs<span className="text-brassInk">.pro</span></span>
        </Link>
        <button onClick={onLogout} className="flex items-center gap-1.5 text-sm font-semibold text-mist hover:text-white">
          <LogOut size={16} />
        </button>
      </header>

      <div className="mx-auto max-w-xl px-5 py-8">
        {/* The wrong door, first: most empty company accounts were seafarers. */}
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-teal/30 bg-teal/10 px-4 py-3">
          <Ship size={20} className="shrink-0 text-teal" />
          <p className="flex-1 text-sm font-semibold text-foam">{c.seafarerQ}</p>
          <button
            onClick={() => void toSeafarer()}
            disabled={switching}
            className="rounded-xl border border-teal/50 px-3.5 py-2 text-sm font-bold text-teal transition hover:bg-teal/10 disabled:opacity-50"
          >
            {switching ? "…" : c.seafarerBtn}
          </button>
        </div>

        <h1 className="font-display text-2xl font-semibold text-white">{c.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-mist">{c.lede}</p>

        <form onSubmit={submit} className="mt-6 grid gap-4">
          <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.name} *
            <input className={input} value={f.name} onChange={set("name")} maxLength={120} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.country} *
              <input className={input} value={f.country} onChange={set("country")} placeholder={c.countryPh} maxLength={120} />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.phone} *
              <input className={input} value={f.phone} onChange={set("phone")} placeholder="+380 …" inputMode="tel" maxLength={40} />
            </label>
          </div>
          <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.contact} *
            <input className={input} value={f.contact} onChange={set("contact")} placeholder={c.contactPh} maxLength={120} />
          </label>

          <div role="group" aria-labelledby="co-one-of" className="grid gap-3 rounded-2xl border border-white/10 bg-card p-4">
            <p id="co-one-of" className="text-sm font-semibold leading-snug text-foam">{c.oneOfTitle} *</p>
            <label className="grid gap-1.5 text-xs font-semibold text-mist">{c.website}
              <input className={input} value={f.website} onChange={set("website")} placeholder="https://" maxLength={200} />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-mist">{c.registry}
              <input className={input} value={f.registry} onChange={set("registry")} maxLength={80} />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-mist">{c.social}
              <input className={input} value={f.social} onChange={set("social")} placeholder="https://linkedin.com/company/…" maxLength={200} />
            </label>
          </div>

          <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.about} *
            <textarea className={`${input} min-h-[96px]`} value={f.about} onChange={set("about")} placeholder={c.aboutPh} maxLength={2000} />
          </label>

          {error && <p className="rounded-xl border border-coral/30 bg-coral/10 px-4 py-2.5 text-sm text-coral">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-3 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5 disabled:opacity-50"
          >
            {busy ? c.saving : c.submit}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ReviewNotice({ lang, status, note, compact }: { lang: string; status: string; note: string | null; compact?: boolean }) {
  const c = onboardingCopy(lang);
  const rejected = status === "rejected";
  return (
    <div className={compact ? "mx-5 mt-5 sm:mx-8" : "p-5 sm:p-8"}>
      <div className={`max-w-3xl rounded-2xl border px-5 py-4 ${rejected ? "border-coral/40 bg-coral/10" : "border-brass/40 bg-brass/10"}`}>
        <p className="flex items-center gap-2 font-semibold text-foam">
          {rejected ? <XCircle size={18} className="text-coral" /> : <Clock size={18} className="text-brassInk" />}
          {rejected ? c.rejectedTitle : c.pendingTitle}
        </p>
        {!compact && (
          <p className="mt-2 text-sm leading-relaxed text-mist">{rejected ? c.rejectedBody : c.pendingBody}</p>
        )}
        {rejected && note && <p className="mt-2 text-sm text-foam">{c.reason}: {note}</p>}
        {!rejected && !compact && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="text-sm text-mist">{c.pendingFaster}</p>
            <Link href="/company/verification" className="inline-flex items-center gap-1.5 rounded-xl border border-brass/50 px-3.5 py-2 text-sm font-bold text-brassInk">
              <ShieldCheck size={15} /> {c.pendingFasterBtn}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
