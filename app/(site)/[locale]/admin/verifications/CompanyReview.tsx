"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, Check, X, Mail, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { isFreeMail } from "@/lib/freeMail";

// "Новые компании" on /admin/verifications: every new company waits here
// after the onboarding form (api/admin/company-access). Approving opens
// publishing and seafarer search; the company hears it in the bell and by mail.
// Below: empty company accounts — a reminder first, deletion only after 30
// days and a week after the reminder.

type Item = {
  id: string; name: string | null; location: string | null; phones: string[] | null;
  contact_person: string | null; website: string | null; registry_no: string | null;
  social_url: string | null; description: string | null; onboarded_at: string;
  access_status: string; access_note: string | null; email: string | null;
};
type Empty = { total: number; toRemind: number; toDelete: number };

const when = (d: string) => new Date(d).toLocaleString("ru-RU", { timeZone: "Europe/Kyiv", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const href = (u: string) => (/^https?:\/\//i.test(u) ? u : `https://${u}`);

export default function CompanyReview() {
  const [items, setItems] = useState<Item[]>([]);
  const [empty, setEmpty] = useState<Empty | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [unavailable, setUnavailable] = useState(false);

  const call = useCallback(async (method: "GET" | "POST", body?: unknown) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("no session");
    const res = await fetch("/api/admin/company-access", {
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
      setItems(j.items ?? []);
      setEmpty(j.empty ?? null);
    } catch (e) {
      setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    }
  }, [call]);

  useEffect(() => { void load(); }, [load]);

  async function decide(id: string, decision: "approve" | "reject") {
    const note = reasons[id]?.trim() ?? "";
    setBusy(id);
    setMsg(null);
    try {
      const j = await call("POST", { action: "decide", id, decision, note });
      setMsg(decision === "approve" ? `Одобрено${j.mailed ? ", письмо отправлено" : ""}.` : `Отклонено${j.mailed ? ", письмо отправлено" : ""}.`);
      await load();
    } catch (e) {
      setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    } finally {
      setBusy(null);
    }
  }

  async function bulk(action: "remind" | "cleanup") {
    setBusy(action);
    setMsg(null);
    try {
      const dry = await call("POST", { action });
      if (!dry.count) { setMsg(action === "remind" ? "Напоминать некому." : "Удалять некого."); return; }
      const ask = action === "remind"
        ? `Отправить напоминание (с news@ через Brevo) ${dry.count} пустым аккаунтам компаний? В письме есть подсказка для моряков, как переключить аккаунт.`
        : `Удалить ${dry.count} пустых аккаунтов компаний (старше 30 дней, напоминание было неделю назад и раньше)? Отменить нельзя.`;
      if (!confirm(ask)) return;
      const j = await call("POST", { action, send: true });
      setMsg(action === "remind"
        ? `Напоминаний отправлено: ${j.mailed}${j.failed ? `, ошибок: ${j.failed}` : ""}.${j.stopped ? ` Остановлено: ${j.stopped}.` : ""}`
        : `Удалено: ${j.deleted}${j.failed ? `, ошибок: ${j.failed}` : ""}.`);
      await load();
    } catch (e) {
      setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    } finally {
      setBusy(null);
    }
  }

  if (unavailable) return null;
  const pending = items.filter((i) => i.access_status === "pending");
  const rejected = items.filter((i) => i.access_status === "rejected");

  return (
    <section id="companies" className="rounded-2xl border border-white/10 bg-card p-5">
      <h2 className="flex items-center gap-2 font-semibold text-white">
        <Building2 size={16} className="text-brassInk" /> Новые компании на проверке ({pending.length})
      </h2>
      <p className="mt-1 text-sm text-mist">
        Каждая новая компания после анкеты ждёт здесь. Пока не одобрена, она может только готовить
        вакансии (неактивные) — публикация и поиск моряков откроются после «Одобрить».
      </p>

      {msg && <p className="mt-3 text-sm text-foam">{msg}</p>}

      <div className="mt-4 flex flex-col gap-3">
        {pending.length === 0 && <p className="text-sm text-mist">Новых компаний нет.</p>}
        {pending.map((c) => (
          <div key={c.id} className="rounded-xl border border-white/10 bg-navy2 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold text-white">{c.name ?? "—"} <span className="font-normal text-mist">· {c.location ?? "—"}</span></p>
              <span className="text-xs text-mist">{when(c.onboarded_at)}</span>
            </div>
            <div className="mt-2 grid gap-1 text-sm text-foam sm:grid-cols-2">
              <span>✉️ {c.email ?? "—"}{isFreeMail(c.email) && <span className="ml-2 rounded bg-coral/15 px-1.5 py-0.5 text-xs text-coral">публичная почта</span>}</span>
              <span>📞 {c.phones?.[0] ?? "—"}</span>
              <span>👤 {c.contact_person ?? "—"}</span>
              {c.registry_no && <span>📄 {c.registry_no}</span>}
              {c.website && <a href={href(c.website)} target="_blank" rel="noopener noreferrer" className="text-brassInk underline">🌐 {c.website}</a>}
              {c.social_url && <a href={href(c.social_url)} target="_blank" rel="noopener noreferrer" className="text-brassInk underline">🔗 {c.social_url}</a>}
            </div>
            {c.description && <p className="mt-2 whitespace-pre-line text-sm text-mist">{c.description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() => void decide(c.id, "approve")}
                disabled={busy === c.id}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-brass to-brass2 px-3.5 py-2 text-sm font-bold text-[#061523] disabled:opacity-50"
              >
                <Check size={15} /> Одобрить
              </button>
              <input
                value={reasons[c.id] ?? ""}
                onChange={(e) => setReasons((r) => ({ ...r, [c.id]: e.target.value }))}
                placeholder="причина отказа (увидит компания)"
                className="min-w-[12rem] flex-1 rounded-xl border border-white/10 bg-navy px-3 py-2 text-sm text-white outline-none focus:border-brass"
              />
              <button
                onClick={() => void decide(c.id, "reject")}
                disabled={busy === c.id}
                className="flex items-center gap-1.5 rounded-xl border border-coral/40 px-3.5 py-2 text-sm font-bold text-coral disabled:opacity-50"
              >
                <X size={15} /> Отклонить
              </button>
            </div>
          </div>
        ))}
      </div>

      {rejected.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-mist">Отклонённые ({rejected.length})</summary>
          <div className="mt-2 flex flex-col gap-2">
            {rejected.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm">
                <span className="text-foam">{c.name ?? "—"}</span>
                <span className="text-mist">{c.email}</span>
                {c.access_note && <span className="text-coral">· {c.access_note}</span>}
                <button onClick={() => void decide(c.id, "approve")} disabled={busy === c.id} className="ml-auto text-xs font-bold text-brassInk">Одобрить всё же</button>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Empty company accounts: most are seafarers who picked the wrong role. */}
      {empty && (
        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="text-sm text-mist">
            Пустых аккаунтов компаний (без анкеты и без вакансий): <b className="text-white">{empty.total}</b>.
            Многие из них — моряки, выбравшие не ту роль: в напоминании есть кнопка «Я моряк».
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => void bulk("remind")}
              disabled={busy === "remind" || !empty.toRemind}
              className="flex items-center gap-1.5 rounded-xl border border-brass/50 px-3.5 py-2 text-sm font-bold text-brassInk disabled:opacity-50"
            >
              <Mail size={15} /> Напомнить ({empty.toRemind})
            </button>
            <button
              onClick={() => void bulk("cleanup")}
              disabled={busy === "cleanup" || !empty.toDelete}
              className="flex items-center gap-1.5 rounded-xl border border-coral/40 px-3.5 py-2 text-sm font-bold text-coral disabled:opacity-50"
            >
              <Trash2 size={15} /> Удалить старые пустые ({empty.toDelete})
            </button>
          </div>
          <p className="mt-2 text-xs text-mist">
            Напоминание — аккаунтам старше 3 дней, один раз. Удаление — только тех, кто старше 30 дней и получил напоминание неделю назад и раньше.
          </p>
        </div>
      )}
    </section>
  );
}
