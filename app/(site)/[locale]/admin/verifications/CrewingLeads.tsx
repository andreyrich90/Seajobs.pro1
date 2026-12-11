"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Check, X } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

// "Поиск крюингов" on /admin/verifications: crewing agencies Claude found on
// the web (lib/crewingLeads.ts, api/admin/crewing-leads). Nothing runs by
// itself: "Найти" searches one country when the admin presses it. Approved leads join the
// Partner invitation above (the next "send a batch" includes them); rejected
// ones are never offered again.

type Lead = {
  id: string; company: string; country: string | null; city: string | null; website: string | null;
  email: string; phone: string | null; about: string | null; source_url: string | null; query: string | null;
  created_at: string;
};
type Counts = { pending: number; approved: number; rejected: number };

const when = (d: string) => new Date(d).toLocaleString("ru-RU", { timeZone: "Europe/Kyiv", day: "numeric", month: "short" });

export default function CrewingLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [countries, setCountries] = useState<string[]>([]);
  const [country, setCountry] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const call = useCallback(async (method: "GET" | "POST", body?: unknown) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("no session");
    const res = await fetch("/api/admin/crewing-leads", {
      method,
      headers: { Authorization: `Bearer ${session.access_token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await res.json().catch(() => ({}));
    if (!j.ok && !j.unavailable) throw new Error(j.error ?? `HTTP ${res.status}`);
    return j;
  }, []);

  const load = useCallback(async () => {
    try {
      const j = await call("GET");
      if (j.unavailable) { setUnavailable(true); return; }
      setLeads(j.pending ?? []);
      setCounts(j.counts ?? null);
      setCountries(j.countries ?? []);
      setCountry((c) => c || j.countries?.[0] || "");
      setPicked(new Set());
    } catch (e) {
      setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    }
  }, [call]);

  useEffect(() => { void load(); }, [load]);

  async function search() {
    if (!country) return;
    setBusy("search");
    setMsg(`Ищем крюинги: ${country}… Это занимает 1–3 минуты.`);
    try {
      const j = await call("POST", { action: "search", country });
      setMsg(`${country}: найдено ${j.found}, новых добавлено ${j.stored}${j.skipped ? `, уже известных или без адреса на сайте пропущено ${j.skipped}` : ""}. Поисковых запросов: ${j.searches}.`);
      await load();
    } catch (e) {
      setMsg(`Ошибка поиска: ${e instanceof Error ? e.message : "error"}`);
    } finally {
      setBusy(null);
    }
  }

  async function decide(ids: string[], decision: "approve" | "reject") {
    if (!ids.length) return;
    setBusy(decision);
    setMsg(null);
    try {
      const j = await call("POST", { action: "decide", ids, decision });
      setMsg(decision === "approve"
        ? `Одобрено: ${j.updated}. Они получат приглашение со следующей партией.`
        : `Отклонено: ${j.updated}.`);
      await load();
    } catch (e) {
      setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    } finally {
      setBusy(null);
    }
  }

  const toggle = (id: string) => setPicked((p) => {
    const n = new Set(p);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  if (unavailable) return null;
  const sel = [...picked];

  return (
    <section id="leads" className="rounded-2xl border border-white/10 bg-card p-5">
      <h2 className="flex items-center gap-2 font-semibold text-white">
        <Search size={16} className="text-brassInk" /> Поиск крюингов ({counts?.pending ?? 0} на проверке)
      </h2>
      <p className="mt-1 text-sm text-mist">
        ИИ ищет в интернете крюинговые агентства страны и берёт e-mail только с их собственного сайта (ссылка на страницу — «источник»).
        Поиск запускается только вручную — кнопкой «Найти сейчас». Уже известные адреса (аккаунты, вакансии, отправленные письма) пропускаются.
        Одобренные попадут в «Приглашение крюингам без аккаунта» выше; отклонённые больше не предлагаются.
        {counts && <> Одобрено всего: {counts.approved}, отклонено: {counts.rejected}.</>}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="rounded-xl border border-white/10 bg-navy2 px-3 py-2 text-sm text-white"
        >
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button
          onClick={() => void search()}
          disabled={busy !== null || !country}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-brass to-brass2 px-3.5 py-2 text-sm font-bold text-[#061523] disabled:opacity-50"
        >
          <Search size={15} /> {busy === "search" ? "Ищем…" : "Найти сейчас"}
        </button>
      </div>

      {msg && <p className="mt-3 text-sm text-foam">{msg}</p>}

      {leads.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPicked(sel.length === leads.length ? new Set() : new Set(leads.map((l) => l.id)))}
            className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-semibold text-foam"
          >
            {sel.length === leads.length ? "Снять все" : "Выбрать все"}
          </button>
          <button
            onClick={() => void decide(sel, "approve")}
            disabled={!sel.length || busy !== null}
            className="flex items-center gap-1 rounded-xl bg-teal/15 px-3 py-1.5 text-xs font-bold text-teal disabled:opacity-40"
          >
            <Check size={13} /> Одобрить выбранные ({sel.length})
          </button>
          <button
            onClick={() => void decide(sel, "reject")}
            disabled={!sel.length || busy !== null}
            className="flex items-center gap-1 rounded-xl bg-coral/15 px-3 py-1.5 text-xs font-bold text-coral disabled:opacity-40"
          >
            <X size={13} /> Отклонить выбранные
          </button>
        </div>
      )}

      <div className="mt-3 flex flex-col gap-2">
        {leads.length === 0 && <p className="text-sm text-mist">Новых найденных крюингов нет.</p>}
        {leads.map((l) => (
          <label key={l.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-navy2 p-3">
            <input type="checkbox" checked={picked.has(l.id)} onChange={() => toggle(l.id)} className="mt-1 h-4 w-4 shrink-0 accent-[#c9a227]" />
            <div className="min-w-0 flex-1 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-white">
                  {l.company} <span className="font-normal text-mist">· {[l.city, l.country].filter(Boolean).join(", ") || l.query}</span>
                </p>
                <span className="text-xs text-mist">{when(l.created_at)}</span>
              </div>
              <p className="mt-1 break-all text-foam">✉️ {l.email}{l.phone && <span className="text-mist"> · 📞 {l.phone}</span>}</p>
              {l.about && <p className="mt-1 text-mist">{l.about}</p>}
              <p className="mt-1 flex flex-wrap gap-3 text-xs">
                {l.website && <a href={l.website} target="_blank" rel="noopener noreferrer" className="text-brassInk underline">сайт</a>}
                {l.source_url && <a href={l.source_url} target="_blank" rel="noopener noreferrer" className="text-brassInk underline">источник адреса</a>}
              </p>
            </div>
          </label>
        ))}
      </div>
    </section>
  );
}
