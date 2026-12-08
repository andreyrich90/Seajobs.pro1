"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

// monobank's acquiring statement on /admin/subscriptions: every payment of the
// last N days with what the bank credits after its fee (api/admin/subscription,
// action "statement"). The bank pays the money out to the FOP account
// separately, usually the next working day, and the API does not say when —
// so the column is "к зачислению", never "зачислено".

type Item = {
  invoiceId: string; status: string; date: string | null; card: string | null;
  amount: number; ccy: number; profit: number | null; refunded: number;
  email: string | null; months: number | null; asked: string | null; offer: boolean;
};
type Totals = { payments: number; amount: number; profit: number; fee: number; refunded: number };

const CCY: Record<number, string> = { 980: "грн", 978: "EUR", 840: "USD" };
const money = (n: number, ccy = 980) => `${n.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${CCY[ccy] ?? ccy}`;
const when = (d: string | null) =>
  d ? new Date(d).toLocaleString("ru-RU", { timeZone: "Europe/Kyiv", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const STATUS: Record<string, string> = { success: "оплачено", processing: "в обработке", hold: "холд", failure: "отказ" };

export default function MonoStatement() {
  const [days, setDays] = useState(7);
  const [items, setItems] = useState<Item[] | null>(null);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(d = days) {
    setBusy(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch("/api/admin/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: "statement", days: d }),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; items?: Item[]; totals?: Totals };
      if (!j.ok) { setError(j.error ?? `HTTP ${res.status}`); return; }
      setItems(j.items ?? []);
      setTotals(j.totals ?? null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-5 rounded-2xl border border-white/10 bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm font-semibold text-foam">Выписка monobank</p>
        {[1, 7, 31].map((d) => (
          <button
            key={d}
            onClick={() => { setDays(d); void load(d); }}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${days === d && items ? "border-brass text-brassInk" : "border-white/10 text-mist"}`}
          >
            {d === 1 ? "сутки" : `${d} дн.`}
          </button>
        ))}
        <button
          onClick={() => void load()}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1 text-xs font-semibold text-brassInk disabled:opacity-50"
        >
          <RefreshCw size={13} className={busy ? "animate-spin" : ""} /> {items ? "Обновить" : "Загрузить"}
        </button>
      </div>
      <p className="mt-1 text-xs text-mist">
        «К зачислению» — сумма после комиссии банка. На счёт ФОП monobank переводит её отдельно, обычно на следующий рабочий день;
        дату перевода банк через API не сообщает — её видно в web.monobank.ua → Еквайринг.
      </p>

      {error && <p className="mt-3 rounded-xl border border-coral/30 bg-coral/10 px-3 py-2 text-sm text-coral">{error}</p>}

      {totals && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-mist">Оплат: <b className="text-white">{totals.payments}</b></span>
          <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-mist">Оплачено: <b className="text-white">{money(totals.amount)}</b></span>
          <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-mist">Комиссия: <b className="text-white">{money(totals.fee)}</b></span>
          <span className="rounded-xl border border-teal/30 bg-teal/10 px-3 py-1.5 text-mist">К зачислению: <b className="text-teal">{money(totals.profit)}</b></span>
          {totals.refunded > 0 && <span className="rounded-xl border border-coral/30 bg-coral/10 px-3 py-1.5 text-mist">Возвраты: <b className="text-coral">{money(totals.refunded)}</b></span>}
        </div>
      )}

      {items && (items.length === 0 ? (
        <p className="mt-3 text-sm text-mist">За этот период оплат нет.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs text-mist">
                <th className="py-1.5 pr-3 font-semibold">Когда (Киев)</th>
                <th className="py-1.5 pr-3 font-semibold">Кто / тариф</th>
                <th className="py-1.5 pr-3 font-semibold">Счёт</th>
                <th className="py-1.5 pr-3 font-semibold">Оплачено</th>
                <th className="py-1.5 pr-3 font-semibold">К зачислению</th>
                <th className="py-1.5 font-semibold">Статус</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.invoiceId} className="border-t border-white/5 align-top">
                  <td className="py-2 pr-3 text-xs text-mist">{when(i.date)}</td>
                  <td className="py-2 pr-3 text-foam">
                    {i.email ?? <span className="text-mist">не с сайта</span>}
                    {i.months && <span className="block text-xs text-mist">{i.months} мес.{i.offer ? " · старая цена" : ""}{i.card ? ` · ${i.card}` : ""}</span>}
                  </td>
                  <td className="py-2 pr-3 text-xs text-mist">{i.asked ?? "—"}</td>
                  <td className="py-2 pr-3 text-foam">{money(i.amount, i.ccy)}</td>
                  <td className="py-2 pr-3 font-semibold text-teal">{i.profit !== null ? money(i.profit, i.ccy) : "—"}</td>
                  <td className="py-2 text-xs">
                    <span className={i.status === "success" ? "text-teal" : i.status === "failure" ? "text-coral" : "text-mist"}>{STATUS[i.status] ?? i.status}</span>
                    {i.refunded > 0 && <span className="block text-coral">возврат {money(i.refunded, i.ccy)}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
