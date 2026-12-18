"use client";

import { useState } from "react";
import { RefreshCw, Smartphone, Wifi } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

// Free opens from one device or one network by several accounts
// (api/admin/free-abuse). A device group is almost always one person with
// several e-mail addresses; a network group can also be a ship's Wi-Fi or one
// crewing office, so it is worth a look before blocking. "Блок" switches
// profiles.is_blocked, as on /admin/users.

type Account = { id: string; name: string; rank: string | null; email: string | null; blocked: boolean; joined: string | null };
type Group = { kind: "device" | "network"; opens: number; refused: number; last: string; accounts: Account[] };

const when = (d: string | null) =>
  d ? new Date(d).toLocaleString("ru-RU", { timeZone: "Europe/Kyiv", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

export default function FreeAbuse() {
  const [days, setDays] = useState(7);
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [refused, setRefused] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(d = days) {
    setBusy(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(`/api/admin/free-abuse?days=${d}`, { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; groups?: Group[]; refusedTotal?: number };
      if (!j.ok) { setError(j.error ?? `HTTP ${res.status}`); return; }
      setGroups(j.groups ?? []);
      setRefused(j.refusedTotal ?? 0);
    } finally {
      setBusy(false);
    }
  }

  async function toggleBlock(a: Account) {
    if (!a.blocked && !confirm(`Заблокировать ${a.email ?? a.name}?`)) return;
    const { error: err } = await supabase.from("profiles").update({ is_blocked: !a.blocked }).eq("id", a.id);
    if (err) { setError(err.message); return; }
    setGroups((gs) => gs?.map((g) => ({ ...g, accounts: g.accounts.map((x) => (x.id === a.id ? { ...x, blocked: !a.blocked } : x)) })) ?? null);
  }

  return (
    <div className="mb-5 rounded-2xl border border-white/10 bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <p className="text-sm font-semibold text-foam">Несколько аккаунтов с одного устройства или сети</p>
          <p className="mt-0.5 text-xs text-mist">
            Бесплатный просмотр вакансии — один в неделю на устройство (второй аккаунт на том же устройстве получает отказ). Сеть не блокирует — один Wi-Fi у всего экипажа; группы по сети показаны только для сведения.
          </p>
        </div>
        {[7, 30].map((d) => (
          <button
            key={d}
            onClick={() => { setDays(d); void load(d); }}
            disabled={busy}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${days === d && groups ? "border-brass/50 bg-brass/10 text-brassInk" : "border-white/10 text-mist hover:text-white"}`}
          >
            {d} дн.
          </button>
        ))}
        <button onClick={() => void load()} disabled={busy} className="rounded-xl border border-white/10 p-1.5 text-mist hover:text-white disabled:opacity-50" aria-label="Обновить">
          <RefreshCw size={14} className={busy ? "animate-spin" : ""} />
        </button>
      </div>

      {error && <p className="mt-3 text-xs text-coral">{error}</p>}
      {groups && (
        <p className="mt-3 text-xs text-mist">
          Групп: <b className="text-white">{groups.length}</b> · отказано в бесплатном просмотре: <b className="text-white">{refused}</b>
        </p>
      )}
      {groups && groups.length === 0 && <p className="mt-2 text-sm text-mist">Ничего подозрительного за этот период.</p>}

      <div className="mt-3 grid gap-3">
        {groups?.map((g, i) => (
          <div key={i} className="rounded-xl border border-white/10 bg-navy2 p-3">
            <p className="flex flex-wrap items-center gap-2 text-xs text-mist">
              {g.kind === "device" ? <Smartphone size={14} className="text-coral" /> : <Wifi size={14} className="text-brassInk" />}
              <b className="text-foam">{g.kind === "device" ? "Одно устройство" : "Одна сеть (IP)"}</b>
              · аккаунтов {g.accounts.length} · открыто {g.opens} · отказано {g.refused} · последнее {when(g.last)}
            </p>
            <ul className="mt-2 grid gap-1.5">
              {g.accounts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-foam">{a.name}</span>
                  {a.rank && <span className="text-mist">{a.rank}</span>}
                  <span className="text-mist">{a.email ?? "—"}</span>
                  <span className="text-mist">рег. {when(a.joined)}</span>
                  <button
                    onClick={() => void toggleBlock(a)}
                    className={`ml-auto rounded-lg border px-2 py-0.5 font-bold ${a.blocked ? "border-teal/40 text-teal" : "border-coral/40 text-coral"}`}
                  >
                    {a.blocked ? "Разблокировать" : "Блок"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {!groups && !busy && (
        <button onClick={() => void load()} className="mt-3 rounded-xl border border-white/10 px-3 py-1.5 text-xs font-bold text-mist hover:text-white">
          Показать
        </button>
      )}
    </div>
  );
}
