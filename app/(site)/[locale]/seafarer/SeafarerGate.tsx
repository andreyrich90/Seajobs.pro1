"use client";

import { useState } from "react";
import { UserCheck, Upload } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { supabase } from "@/lib/supabase/client";
import { RANK_GROUPS } from "@/lib/ranks";
import { COUNTRY_LIST } from "@/lib/nationality";
import { seafarerOnboardingCopy } from "@/lib/seafarerOnboardingCopy";

// The short profile a seafarer fills before the cabinet opens (14 December
// 2026, the owner's decision): of 311 sign-ups in a week, 118 never gave a
// name, and an account that is only an e-mail tells a crewing agency nothing.
// SeafarerShell shows this in place of the page until all five fields hold
// something. The server-side boundary stays `profileGaps()` (lib/profileGate.ts)
// in api/vacancy-contact and api/company-contacts, plus the apply trigger;
// nationality is asked here only, for the agencies and for the statistics.

export const GATE_FIELDS = ["first_name", "last_name", "rank", "nationality", "phone"] as const;
export type GateDraft = Record<(typeof GATE_FIELDS)[number], string>;

export function gateMissing(d: Partial<Record<string, string | null>> | null): boolean {
  return GATE_FIELDS.some((k) => !(d?.[k] ?? "").trim());
}

const input = "w-full rounded-xl border border-white/10 bg-navy2 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-brass";

export default function SeafarerGate({ lang, userId, draft, exists, onDone }: {
  lang: string; userId: string; draft: GateDraft; exists: boolean; onDone: () => void;
}) {
  const c = seafarerOnboardingCopy(lang);
  const [f, setF] = useState<GateDraft>(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof GateDraft) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const row = Object.fromEntries(GATE_FIELDS.map((k) => [k, f[k].trim().replace(/\s+/g, " ")])) as GateDraft;
    if (gateMissing(row)) return setError(c.errRequired);
    if ((row.phone.match(/\d/g) ?? []).length < 7) return setError(c.errPhone);
    setBusy(true);
    try {
      const { error: err } = exists
        ? await supabase.from("seafarers").update(row).eq("id", userId)
        : await supabase.from("seafarers").insert({ id: userId, ...row });
      if (err) { setError(c.errFailed); return; }
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brass/15 text-brassInk">
          <UserCheck size={22} />
        </div>
        <h1 className="font-display text-2xl font-semibold text-white">{c.title}</h1>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-mist">{c.lede}</p>

      <form onSubmit={submit} className="mt-6 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.first} *
            <input className={input} value={f.first_name} onChange={set("first_name")} autoComplete="given-name" maxLength={60} />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.last} *
            <input className={input} value={f.last_name} onChange={set("last_name")} autoComplete="family-name" maxLength={60} />
          </label>
        </div>
        <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.rank} *
          <input className={input} value={f.rank} onChange={set("rank")} list="gate-ranks" placeholder={c.rankPh} maxLength={80} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.nationality} *
            <input className={input} value={f.nationality} onChange={set("nationality")} list="gate-countries" placeholder={c.nationalityPh} maxLength={60} />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-foam">{c.phone} *
            <input className={input} value={f.phone} onChange={set("phone")} placeholder="+380 …" inputMode="tel" autoComplete="tel" maxLength={40} />
            <span className="text-xs font-normal text-mist">{c.phoneHint}</span>
          </label>
        </div>
        <datalist id="gate-ranks">{RANK_GROUPS.flatMap((g) => g.ranks).map((r) => <option key={r} value={r} />)}</datalist>
        <datalist id="gate-countries">{COUNTRY_LIST.map((k) => <option key={k.code} value={k.name} />)}</datalist>

        <p className="rounded-xl border border-white/10 bg-card px-4 py-3 text-xs leading-relaxed text-mist">{c.why}</p>

        {error && <p className="rounded-xl border border-coral/30 bg-coral/10 px-4 py-2.5 text-sm text-coral">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-3 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5 disabled:opacity-50"
        >
          {busy ? c.saving : c.submit}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-teal/30 bg-teal/10 px-4 py-3">
        <Upload size={18} className="shrink-0 text-teal" />
        <p className="flex-1 text-sm font-semibold text-foam">{c.cvTitle}</p>
        <Link href="/maritime-cv" className="rounded-xl border border-teal/50 px-3.5 py-2 text-sm font-bold text-teal transition hover:bg-teal/10">
          {c.cvBtn}
        </Link>
      </div>
    </div>
  );
}
