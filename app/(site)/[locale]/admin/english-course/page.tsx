"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Headphones, RefreshCw, BarChart3, ExternalLink, Flag } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { trackLine } from "@/lib/coursePlan";

// /admin/english-course — the maritime English course (lib/course.ts,
// api/admin/english-course): each lesson's audio (ElevenLabs, voiced here) and
// how many people start, finish and ask for the next lessons.

type Lesson = {
  id: string; slug: string; module: number; position: number; free: boolean; track: string; audience: string; status: "live" | "draft";
  title: string; audioDone: number; audioTotal: number; dialogue: string | null; voiceError: string | null;
};
type Report = { id: string; lesson_slug: string; step: string | null; lang: string | null; message: string; status: "open" | "closed"; created_at: string };
type Agg = { started: number; signedIn: number; finished: number; avgPct: number | null; more: number; byLang: [string, number][]; bySource: [string, number][] };

async function call(method: "GET" | "POST", body?: unknown) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/admin/english-course", {
    method,
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
}

function Stat({ title, a }: { title: string; a: Agg }) {
  return (
    <div className="rounded-xl border border-white/10 bg-card p-4">
      <p className="text-sm font-semibold text-white">{title}</p>
      <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <p><span className="block text-2xl font-bold text-white">{a.started}</span><span className="text-mist">начали ({a.signedIn} с аккаунтом)</span></p>
        <p><span className="block text-2xl font-bold text-white">{a.finished}</span><span className="text-mist">дошли до теста</span></p>
        <p><span className="block text-2xl font-bold text-white">{a.avgPct ?? "—"}{a.avgPct !== null ? "%" : ""}</span><span className="text-mist">средний результат</span></p>
        <p><span className="block text-2xl font-bold text-brassInk">{a.more}</span><span className="text-mist">«хочу следующие уроки»</span></p>
      </div>
      {a.started > 0 && (
        <p className="mt-2 text-xs text-mist">
          Языки: {a.byLang.map(([k, n]) => `${k} ${n}`).join(", ")} · Откуда: {a.bySource.map(([k, n]) => `${k} ${n}`).join(", ")}
        </p>
      )}
    </div>
  );
}

export default function AdminEnglishCourse() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [week, setWeek] = useState<Agg | null>(null);
  const [month, setMonth] = useState<Agg | null>(null);
  const [hasKey, setHasKey] = useState(true);
  const [reports, setReports] = useState<Report[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const j = await call("GET");
    if (!j.ok) { setErr(j.unavailable ? "Таблицы курса нет: нужна миграция 20261214000000_english_course.sql" : j.error); return; }
    setErr(null);
    setLessons(j.lessons); setReports(j.reports ?? []); setWeek(j.week); setMonth(j.month); setHasKey(j.hasKey);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function voice(l: Lesson, redo: boolean) {
    if (redo && !confirm(`Переозвучить весь урок «${l.title}» заново? Старые файлы заменятся.`)) return;
    setBusy(l.id); setMsg(null);
    const j = await call("POST", { action: "voice", id: l.id, redo });
    setBusy(null);
    if (!j.ok) { setMsg(j.error === "NO_KEY" ? "Нет ELEVENLABS_API_KEY в Vercel." : `Ошибка: ${j.error}`); return; }
    setMsg(`Озвучено ${j.voiced}, ошибок ${j.failed}, осталось ${j.left} из ${j.total}.${j.left ? " Нажмите ещё раз." : ""}${j.errors?.length ? ` ${j.errors[0]}` : ""}`);
    void load();
  }

  async function sync() {
    setBusy("sync"); setMsg(null);
    const j = await call("POST", { action: "sync" });
    setBusy(null);
    if (!j.ok) { setMsg(`Ошибка: ${j.error}`); return; }
    const ru: Record<string, string> = { created: "добавлен", updated: "обновлён", unchanged: "без изменений" };
    setMsg(`Уроки из репозитория: ${j.results.map((r: { slug: string; result: string }) => `${r.slug} — ${ru[r.result] ?? r.result}`).join("; ")}. Новые и изменённые фразы нужно озвучить.`);
    void load();
  }

  async function setReport(r: Report, status: "open" | "closed") {
    setBusy(r.id);
    await call("POST", { action: "report", id: r.id, status });
    setBusy(null);
    void load();
  }

  async function setStatus(l: Lesson, status: "live" | "draft") {
    setBusy(l.id);
    await call("POST", { action: "status", id: l.id, status });
    setBusy(null);
    void load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-white"><BookOpen size={22} className="text-brassInk" /> Курс морского английского</h1>
        <p className="mt-1 text-sm text-mist">Уроки пишутся в сессии Claude Code. Здесь — озвучка (ElevenLabs: слова и примеры — британский голос, диалог — голоса по акцентам) и статистика пробного урока.</p>
      </div>
      {err && <p className="rounded-xl border border-coral/40 bg-coral/10 p-3 text-sm text-coral">{err}</p>}
      {!hasKey && <p className="rounded-xl border border-coral/40 bg-coral/10 p-3 text-sm text-coral">В Vercel не задан ELEVENLABS_API_KEY — озвучка недоступна, страница читает слова голосом браузера.</p>}
      <button disabled={busy === "sync"} onClick={sync} className="rounded-lg border border-brass/50 px-4 py-2 text-sm font-semibold text-brassInk disabled:opacity-40">
        {busy === "sync" ? "Загружаем…" : "Загрузить уроки из репозитория"}
      </button>
      {msg && <p className="rounded-xl border border-white/10 bg-card p-3 text-sm text-foam">{msg}</p>}

      <div className="space-y-3">
        {lessons.map((l) => (
          <div key={l.id} className="rounded-xl border border-white/10 bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-mist">{trackLine(l.track, l.audience, "ru")} · {l.free ? "бесплатный" : "по подписке"} · {l.status === "live" ? "опубликован" : "черновик"}</p>
                <p className="font-semibold text-white">{l.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-foam">
                  <Headphones size={14} className="text-brassInk" /> Звук: {l.audioDone} из {l.audioTotal}
                  {l.audioDone === l.audioTotal && <span className="text-teal">· готово</span>}
                </p>
                {l.voiceError && <p className="mt-1 text-xs text-coral">Последняя ошибка: {l.voiceError}</p>}
                {l.dialogue && <audio controls preload="none" src={l.dialogue} className="mt-2 w-full max-w-sm" />}
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={`/ru/english-courses-for-seafarers/${l.slug}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-foam"><ExternalLink size={13} /> Открыть</a>
                <button disabled={busy === l.id || !hasKey || l.audioDone === l.audioTotal} onClick={() => voice(l, false)} className="rounded-lg bg-gradient-to-br from-brass to-brass2 px-3 py-1.5 text-xs font-bold text-[#061523] disabled:opacity-40">
                  {busy === l.id ? "Озвучиваем… (до 3 мин)" : "Озвучить"}
                </button>
                <button disabled={busy === l.id || !hasKey} onClick={() => voice(l, true)} className="flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-foam disabled:opacity-40">
                  <RefreshCw size={13} /> Переозвучить всё
                </button>
                <button disabled={busy === l.id} onClick={() => setStatus(l, l.status === "live" ? "draft" : "live")} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-foam disabled:opacity-40">
                  {l.status === "live" ? "Снять" : "Опубликовать"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div id="reports" className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
          <Flag size={18} className="text-brassInk" /> Сообщения об ошибках
          <span className="text-sm font-normal text-mist">({reports.filter((r) => r.status === "open").length} открытых)</span>
        </h2>
        {reports.length === 0 && <p className="text-sm text-mist">Пока никто не сообщал об ошибках в уроках.</p>}
        {reports.map((r) => (
          <div key={r.id} className={`rounded-xl border p-3 ${r.status === "open" ? "border-coral/40 bg-card" : "border-white/10 bg-card opacity-60"}`}>
            <p className="text-xs text-mist">
              {new Date(r.created_at).toLocaleString("ru-RU")} · <a href={`/ru/english-courses-for-seafarers/${r.lesson_slug}`} target="_blank" rel="noreferrer" className="text-brassInk underline">{r.lesson_slug}</a> · шаг {r.step ?? "?"} · {r.lang ?? "?"}
            </p>
            <p className="mt-1 whitespace-pre-line text-sm text-foam">{r.message}</p>
            <button disabled={busy === r.id} onClick={() => setReport(r, r.status === "open" ? "closed" : "open")} className="mt-2 rounded-lg border border-white/15 px-3 py-1 text-xs text-foam disabled:opacity-40">
              {r.status === "open" ? "Закрыть" : "Открыть снова"}
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white"><BarChart3 size={18} className="text-brassInk" /> Кто проходит</h2>
        {week && <Stat title="7 дней" a={week} />}
        {month && <Stat title="30 дней" a={month} />}
      </div>
    </div>
  );
}
