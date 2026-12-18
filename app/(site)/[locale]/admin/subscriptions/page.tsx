"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { Check, X, RefreshCw, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { PLAN_IDS, SUB_PLANS, SUB_SELLING, subPrice, type AnyPlanId, type PlanId } from "@/lib/subscription";
import { parseSubSource } from "@/lib/subscriptionSource";
import { countryOf, normalizeNationality } from "@/lib/nationality";
import { Link } from "@/i18n/navigation";
import MonoStatement from "./MonoStatement";
import FreeAbuse from "./FreeAbuse";

// Seafarer subscriptions, and the one lever a person has over them.
//
// The webhook opens a subscription by itself and this screen is normally a
// ledger. It exists for the payments the matcher refuses to guess at — another
// mailbox and no checkout in the window, two buyers at once — for refunds, and
// for someone who paid without opening a checkout here at all ("Выдать").
// Whatever is done by hand keeps `paid_ref = manual:<admin id>`.

type Row = {
  id: string;
  seafarer_id: string;
  plan: AnyPlanId;
  provider?: string | null;
  offer?: boolean | null;
  months: number;
  email: string;
  status: string;
  paid_at: string | null;
  paid_until: string | null;
  paid_amount: number | null;
  paid_currency: string | null;
  paid_ref: string | null;
  created_at: string;
  /** The page the checkout started from; absent before its migration. */
  source?: string | null;
};

function when(d: string | null, withTime = true) {
  if (!d) return "—";
  return new Date(d).toLocaleString("ru-RU", {
    timeZone: "Europe/Kyiv", day: "numeric", month: "short", year: withTime ? undefined : "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export default function AdminSubscriptionsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [ranks, setRanks] = useState<Record<string, string>>({});
  // Where the seafarer is from: the flag and the country, or the raw text
  // when lib/nationality.ts cannot place it.
  const [countries, setCountries] = useState<Record<string, { flag: string; name: string }>>({});
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [grantEmail, setGrantEmail] = useState("");
  const [fx, setFx] = useState<{ rate: number; fetched_at: string } | null>(null);
  const [grantPlan, setGrantPlan] = useState<PlanId>("3m");
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data, error: err } = await supabase
      .from("seafarer_subscriptions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300);
    if (err) {
      // Missing only if the migration has not been run; say so rather than
      // showing an empty list that reads as "no sales yet".
      setError(err.message);
      setRows([]);
      setLoading(false);
      return;
    }
    setError(null);
    const list = (data ?? []) as Row[];
    setRows(list);
    const ids = [...new Set(list.map((r) => r.seafarer_id))];
    if (ids.length) {
      const { data: people } = await supabase.from("seafarers").select("id, first_name, last_name, rank, nationality").in("id", ids);
      const map: Record<string, string> = {};
      const rankMap: Record<string, string> = {};
      const countryMap: Record<string, { flag: string; name: string }> = {};
      for (const p of people ?? []) {
        const raw = (p.nationality ?? "").trim();
        if (raw) {
          const code = normalizeNationality(raw);
          countryMap[p.id] = code ? { flag: countryOf(code).flag, name: countryOf(code).name } : { flag: "🏳️", name: raw };
        }
        map[p.id] = [p.first_name, p.last_name].filter(Boolean).join(" ") || "—";
        if (p.rank) rankMap[p.id] = p.rank;
      }
      setNames(map);
      setRanks(rankMap);
      setCountries(countryMap);
    }
    // Titles of the vacancies the checkouts started from.
    const vacIds = [...new Set(list.map((r) => parseSubSource(r.source)).flatMap((s) => (s?.kind === "vacancy" ? [s.id] : [])))];
    if (vacIds.length) {
      const { data: vacs } = await supabase.from("vacancies").select("id, title").in("id", vacIds);
      const map: Record<string, string> = {};
      for (const v of vacs ?? []) map[v.id] = v.title;
      setTitles(map);
    }
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  // monobank's EUR/UAH behind the hryvnia prices (public table fx_rates).
  async function loadFx() {
    const { data } = await supabase.from("fx_rates" as never).select("rate, fetched_at").eq("pair", "EUR/UAH").maybeSingle();
    setFx((data as { rate: number; fetched_at: string } | null) ?? null);
  }
  useEffect(() => { void loadFx(); }, []);

  async function call(payload: Record<string, unknown>, key: string) {
    setBusy(key);
    setNotice(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return false;
      const res = await fetch("/api/admin/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(payload),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; until?: string };
      if (!j.ok) {
        setError(
          j.error === "no_account" ? "Аккаунта с такой почтой нет."
            : j.error === "not_seafarer" ? "Это не аккаунт моряка."
              : `Не удалось сохранить (${j.error ?? res.status})`,
        );
        return false;
      }
      setError(null);
      if (j.until) setNotice(`Доступ до ${when(j.until, false)}.`);
      await load();
      return true;
    } finally {
      setBusy(null);
    }
  }

  const now = Date.now();
  const active = new Set(rows.filter((r) => r.paid_until && new Date(r.paid_until).getTime() > now).map((r) => r.seafarer_id)).size;
  const paid = rows.filter((r) => r.paid_at);
  // Money comes in several currencies since monobank (EUR, USD, UAH), so it
  // is summed per currency and never added across them.
  const sums = (list: Row[]) => {
    const m: Record<string, number> = {};
    for (const r of list) {
      if (r.paid_ref?.startsWith("manual:") || r.paid_amount === null) continue;
      const cur = (r.paid_currency || "USD").toUpperCase();
      m[cur] = (m[cur] ?? 0) + Number(r.paid_amount);
    }
    const parts = Object.entries(m).sort((a, b) => b[1] - a[1]).map(([c, v]) => `${v.toFixed(2)} ${c}`);
    return parts.length ? parts.join(" · ") : "0";
  };
  const revenue = sums(paid);
  // Income by calendar month on the Kyiv clock (where the business is run),
  // counted the same way as the total: manual grants carry no money.
  const kyivMonth = (t: string | number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/Kyiv" }).slice(0, 7);
  const thisMonth = kyivMonth(now);
  const [ty, tm] = thisMonth.split("-").map(Number);
  const lastMonth = tm === 1 ? `${ty - 1}-12` : `${ty}-${String(tm - 1).padStart(2, "0")}`;
  const monthName = (ym: string) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString("ru-RU", { month: "long", timeZone: "UTC" });
  const inMonth = (ym: string) => paid.filter((r) => r.paid_at && kyivMonth(r.paid_at) === ym);
  const thisRows = inMonth(thisMonth);
  const lastRows = inMonth(lastMonth);
  const thisRevenue = sums(thisRows);
  const lastRevenue = sums(lastRows);

  return (
    <div className="p-5 sm:p-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Subscriptions</h1>
          <p className="mt-1 text-sm text-mist">
            Подписка моряков: {PLAN_IDS.map((p) => `${SUB_PLANS[p].months} мес. — ${subPrice(p)}`).join(" · ")}.{" "}
            {SUB_SELLING ? "Оплата через monobank (EUR, USD, UAH)." : "Продажа выключена."}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-mist">
            Курс monobank EUR/UAH: <b className="text-white">{fx ? Number(fx.rate).toFixed(2) : "—"}</b>
            {fx && <span>(обновлён {when(fx.fetched_at)}; гривны = цена в евро × курс, вверх до целой; сверяем каждый понедельник)</span>}
            <button
              onClick={async () => {
                if (await call({ action: "fx" }, "fx")) setNotice("Курс обновлён.");
                await loadFx();
              }}
              disabled={busy === "fx"}
              className="rounded-lg border border-white/10 px-2 py-0.5 text-xs font-semibold text-brassInk disabled:opacity-50"
            >
              {busy === "fx" ? "…" : "Обновить курс сейчас"}
            </button>
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-mist transition hover:text-white"
        >
          <RefreshCw size={15} /> Обновить
        </button>
      </div>

      <div className="mb-5 flex flex-wrap gap-3 text-sm">
        <span className="rounded-xl border border-teal/20 bg-teal/10 px-4 py-2 text-teal">
          Активных сейчас: <b>{active}</b>
        </span>
        <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-mist">
          Оплат: <b className="text-white">{paid.length}</b>
        </span>
        <span className="rounded-xl border border-brass/20 bg-brass/10 px-4 py-2 text-brassInk">
          Получено: <b>{revenue}</b>
        </span>
        <span className="rounded-xl border border-brass/20 bg-brass/10 px-4 py-2 text-brassInk" title="По киевскому времени; ручные выдачи не считаются">
          За {monthName(thisMonth)}: <b>{thisRevenue}</b> <span className="text-mist">· {thisRows.length} оплат</span>
        </span>
        <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-mist" title="По киевскому времени; ручные выдачи не считаются">
          За {monthName(lastMonth)}: <b className="text-white">{lastRevenue}</b> · {lastRows.length} оплат
        </span>
        <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-mist">
          Ждут оплаты: <b className="text-white">{rows.filter((r) => r.status === "pending").length}</b>
        </span>
      </div>

      {/* monobank's acquiring statement: what the bank credits after its fee. */}
      <MonoStatement />

      {/* Several accounts taking the free vacancy from one device or network. */}
      <FreeAbuse />

      {/* The old-price week for those who left a Buy Me a Coffee checkout unpaid. */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-brass/30 bg-brass/5 p-4">
        <div className="min-w-[16rem] flex-1">
          <p className="text-sm font-semibold text-foam">Старые цены на неделю — тем, кто начал оплату и не оплатил</p>
          <p className="mt-0.5 text-xs text-mist">
            Письмо с news@ (Brevo) на языке моряка: 3 мес. €5, 6 мес. €8, 12 мес. €12 до конца недели, потом обычные цены.
            На странице подписки у них 7 дней будут старые тарифы. Отправлять после того, как оплата через monobank заработала. Повторно никому не пишем.
          </p>
        </div>
        <button
          onClick={async () => {
            setBusy("offer");
            try {
              const { data: { session } } = await supabase.auth.getSession();
              if (!session) return;
              const post = (send: boolean) => fetch("/api/admin/subscription", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
                body: JSON.stringify({ action: "offer", send }),
              }).then((r) => r.json());
              const dry = await post(false);
              if (!dry.ok) { setError(`Ошибка: ${dry.error}`); return; }
              if (!dry.targets) { setNotice(`Некому отправлять (уже получили: ${dry.alreadyOffered}).`); return; }
              if (!dry.ready) { setError("Сначала нужен MONO_TOKEN и Brevo в Vercel — иначе кнопка в письме не сработает."); return; }
              if (!confirm(`Отправить письмо со старыми ценами (7 дней) ${dry.targets} морякам?`)) return;
              const j = await post(true);
              if (!j.ok) { setError(`Ошибка: ${j.error}`); return; }
              setNotice(`Отправлено: ${j.mailed}${j.failed ? `, ошибок: ${j.failed}` : ""}. Старые цены действуют до ${when(j.expiresAt, false)}.${j.stopped ? ` Остановлено: ${j.stopped}.` : ""}`);
            } finally {
              setBusy(null);
            }
          }}
          disabled={busy === "offer"}
          className="rounded-xl border border-brass/50 px-4 py-2 text-sm font-bold text-brassInk disabled:opacity-50"
        >
          {busy === "offer" ? "Отправляем…" : "Отправить письмо"}
        </button>
      </div>

      {/* For a seafarer who paid without opening a checkout here. */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await call({ action: "grant", email: grantEmail, plan: grantPlan }, "grant")) setGrantEmail("");
        }}
        className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-card p-4"
      >
        <span className="text-sm font-semibold text-foam">Выдать подписку:</span>
        <input
          type="email"
          required
          value={grantEmail}
          onChange={(e) => setGrantEmail(e.target.value)}
          placeholder="почта аккаунта моряка"
          className="min-w-[14rem] flex-1 rounded-xl border border-white/10 bg-navy2 px-3 py-2 text-sm text-white outline-none focus:border-brass"
        />
        <select
          value={grantPlan}
          onChange={(e) => setGrantPlan(e.target.value as PlanId)}
          className="rounded-xl border border-white/10 bg-navy2 px-3 py-2 text-sm text-white outline-none focus:border-brass"
        >
          {PLAN_IDS.map((p) => <option key={p} value={p}>{SUB_PLANS[p].months} мес.</option>)}
        </select>
        <button
          type="submit"
          disabled={busy === "grant"}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-brass to-brass2 px-4 py-2 text-sm font-bold text-[#061523] disabled:opacity-50"
        >
          <Plus size={15} /> Выдать
        </button>
      </form>

      {error && <p className="mb-4 rounded-xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm text-coral">{error}</p>}
      {notice && <p className="mb-4 rounded-xl border border-teal/30 bg-teal/10 px-4 py-3 text-sm text-teal">{notice}</p>}

      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[980px] text-left">
          <thead className="bg-deep">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-mist">Моряк</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-mist">Почта</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-mist">Откуда</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-mist">Тариф</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-mist">Открыта</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-mist">Статус</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-mist">Действие</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-mist">Загрузка…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-mist">Подписок пока нет.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="bg-card hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <p className="font-semibold text-white">{names[r.seafarer_id] ?? "—"}</p>
                  {countries[r.seafarer_id] ? (
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-foam">
                      <span className="text-lg leading-none">{countries[r.seafarer_id].flag}</span>
                      {countries[r.seafarer_id].name}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-mist">страна не указана</p>
                  )}
                  {ranks[r.seafarer_id] ? (
                    <p className="mt-0.5 inline-block rounded-full border border-brass/20 bg-brass/10 px-2 py-0.5 text-xs font-semibold text-brassInk">
                      {ranks[r.seafarer_id]}
                    </p>
                  ) : (
                    <p className="text-xs text-mist">должность не указана</p>
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-foam">{r.email}</td>
                <td className="max-w-[16rem] px-4 py-3 text-xs">
                  <SourceCell source={r.source} titles={titles} manual={!!r.paid_ref?.startsWith("manual:")} />
                </td>
                <td className="px-4 py-3 text-sm text-foam">{r.months} мес.</td>
                <td className="px-4 py-3 text-xs text-mist">{when(r.created_at)}</td>
                <td className="px-4 py-3 text-sm">
                  {r.status === "paid" ? (
                    <>
                      <span className="rounded-full border border-teal/20 bg-teal/10 px-2.5 py-0.5 text-xs font-semibold text-teal">
                        до {when(r.paid_until, false)}
                      </span>
                      <p className="mt-1 text-xs text-mist">
                        {r.paid_amount !== null ? `${r.paid_amount} ${r.paid_currency ?? ""} · ` : ""}
                        {r.paid_ref?.startsWith("manual:") ? "вручную" : r.provider === "monobank" ? "monobank" : "платёж от BMC"}
                        {r.offer ? " · старая цена" : ""}
                      </p>
                    </>
                  ) : r.status === "refunded" ? (
                    <span className="rounded-full border border-coral/20 bg-coral/10 px-2.5 py-0.5 text-xs font-semibold text-coral">возврат / закрыта</span>
                  ) : (
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-mist">ждёт оплаты</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    {r.status === "paid" ? (
                      <button
                        onClick={() => void call({ action: "close", id: r.id }, r.id)}
                        disabled={busy === r.id}
                        title="Закрыть доступ — например, после возврата денег"
                        className="flex items-center gap-1.5 rounded-lg border border-coral/20 bg-coral/10 px-3 py-1.5 text-xs font-semibold text-coral transition hover:bg-coral/20 disabled:opacity-50"
                      >
                        <X size={13} /> Закрыть
                      </button>
                    ) : r.status === "pending" ? (
                      <button
                        onClick={() => void call({ action: "open", id: r.id }, r.id)}
                        disabled={busy === r.id}
                        title="Открыть доступ — когда платёж пришёл, но не сопоставился"
                        className="flex items-center gap-1.5 rounded-lg border border-teal/20 bg-teal/10 px-3 py-1.5 text-xs font-semibold text-teal transition hover:bg-teal/20 disabled:opacity-50"
                      >
                        <Check size={13} /> Открыть доступ
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 max-w-2xl text-xs leading-relaxed text-mist">
        Обычно здесь ничего делать не нужно: оплата открывает подписку сама, и в Telegram приходит
        «⭐ ПІДПИСКА». «Открыть доступ» — когда платёж пришёл, но система отказалась угадывать
        (другая почта, или двое оплачивали одновременно). «Выдать» — когда человек заплатил, не
        нажимая тариф на сайте. Повторная оплата добавляет месяцы к текущему сроку.
      </p>
    </div>
  );
}

/** Where the checkout started: the vacancy (linked), the CV page, another page, or nothing. */
function SourceCell({ source, titles, manual }: { source?: string | null; titles: Record<string, string>; manual: boolean }) {
  const s = parseSubSource(source);
  if (!s) return <span className="text-mist">{manual ? "выдана вручную" : "страница подписки"}</span>;
  if (s.kind === "vacancy") {
    return (
      <Link href={s.path} className="font-semibold text-brassInk hover:text-brass">
        {titles[s.id] ?? "вакансия"}
      </Link>
    );
  }
  if (s.kind === "cv") return <span className="text-foam">страница CV</span>;
  return <span className="break-all text-foam">{s.path}</span>;
}
