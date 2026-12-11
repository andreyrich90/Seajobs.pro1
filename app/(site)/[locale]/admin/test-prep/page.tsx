"use client";

import { useCallback, useEffect, useState } from "react";
import { GraduationCap, Sparkles, Check, EyeOff, Trash2, RefreshCw, Headphones, BarChart3, Flag, Pencil } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

// /admin/test-prep — the test trainer's question bank (lib/testPrep.ts,
// api/admin/test-prep). Claude writes drafts per topic; an admin reads them
// and publishes. Only "live" questions reach /test-prep.

type Status = "draft" | "live" | "off";
type Q = {
  id: string; topic: string; level: string; question: string; options: string[];
  correct: number; explanation: string | null; status: Status; ranks: string[] | null; created_at: string;
};
type TopicRow = { key: string; test: "marlins" | "ces"; label: string; listening?: boolean };
type Agg = { started: number; finished: number; signedIn: number; subClicks: number; avgPct: number | null };
type Stats = { month: Agg; week: Agg; bySource: (Agg & { key: string })[]; byTest: (Agg & { key: string })[] };
type Report = {
  id: string; message: string; status: "open" | "closed"; created_at: string; seafarer_id: string | null;
  test_questions: { id: string; topic: string; question: string; options: string[]; correct: number; explanation: string | null; status: Status } | null;
};
const SOURCE_RU: Record<string, string> = {
  direct: "напрямую", vacancy: "со страниц вакансий", landing: "со страниц тестов (SEO)", article: "из статей",
};

/** Fix a question in place: text, options, the right one, the explanation. */
function QuestionEditor({ q, onSave, onCancel }: {
  q: { id: string; question: string; options: string[]; correct: number; explanation: string | null };
  onSave: (v: { id: string; question: string; options: string[]; correct: number; explanation: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const [question, setQuestion] = useState(q.question);
  const [options, setOptions] = useState<string[]>([...q.options]);
  const [correct, setCorrect] = useState(q.correct);
  const [explanation, setExplanation] = useState(q.explanation ?? "");
  const [saving, setSaving] = useState(false);
  const box = "w-full rounded-lg border border-white/10 bg-navy2 px-2.5 py-1.5 text-sm text-white";
  return (
    <div className="mt-3 space-y-2 rounded-xl border border-brass/30 bg-brass/5 p-3">
      <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} className={box} />
      {options.map((o, k) => (
        <label key={k} className="flex items-center gap-2">
          <input type="radio" checked={correct === k} onChange={() => setCorrect(k)} title="Правильный ответ" />
          <span className="w-4 text-xs text-mist">{LETTERS[k]}</span>
          <input value={o} onChange={(e) => setOptions((a) => a.map((x, j) => (j === k ? e.target.value : x)))} className={box} />
        </label>
      ))}
      <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={2} placeholder="Объяснение" className={box} />
      <div className="flex gap-2">
        <button
          onClick={async () => { setSaving(true); try { await onSave({ id: q.id, question, options, correct, explanation }); } finally { setSaving(false); } }}
          disabled={saving}
          className="rounded-lg bg-teal/20 px-3 py-1.5 text-xs font-semibold text-teal disabled:opacity-50"
        >
          {saving ? "Сохраняем…" : "Сохранить"}
        </button>
        <button onClick={onCancel} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-foam">Отмена</button>
      </div>
      <p className="text-xs text-mist">Кружок слева отмечает правильный ответ. В открытых тестах варианты показываются в этом порядке.</p>
    </div>
  );
}

type Clip = { id: string; title: string; transcript: string; audio: string | null; voicedAt: string | null; error: string | null; questions: number };

const STATUS_RU: Record<Status, string> = { draft: "черновики", live: "опубликованы", off: "выключены" };
const LETTERS = ["A", "B", "C", "D"];

export default function AdminTestPrep() {
  const [topics, setTopics] = useState<TopicRow[]>([]);
  const [counts, setCounts] = useState<Record<string, Record<Status, number>>>({});
  const [topic, setTopic] = useState("");
  const [status, setStatus] = useState<Status>("draft");
  const [questions, setQuestions] = useState<Q[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [count, setCount] = useState(10);
  const [maxBatch, setMaxBatch] = useState(20);
  const [rankList, setRankList] = useState<{ key: string; label: string }[]>([]);
  // Generate for one CES rank; empty = the topic's usual ranks.
  const [rank, setRank] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [clips, setClips] = useState<Clip[]>([]);
  const [eleven, setEleven] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [untranslated, setUntranslated] = useState<number | null>(null);
  const [trMsg, setTrMsg] = useState<string | null>(null);
  const [qotdPosted, setQotdPosted] = useState(0);
  const [qMsg, setQMsg] = useState<string | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [showClosed, setShowClosed] = useState(false);
  // The question being edited (from a report or from the list).
  const [editing, setEditing] = useState<string | null>(null);

  const call = useCallback(async (method: "GET" | "POST", body?: unknown, qs = "") => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("no session");
    const res = await fetch(`/api/admin/test-prep${qs}`, {
      method,
      headers: { Authorization: `Bearer ${session.access_token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await res.json().catch(() => ({}));
    if (!j.ok && !j.unavailable) throw new Error(j.error ?? `HTTP ${res.status}`);
    return j;
  }, []);

  const load = useCallback(async (t: string, s: Status): Promise<void> => {
    try {
      const j = await call("GET", undefined, t ? `?topic=${t}&status=${s}` : "");
      if (j.unavailable) { setUnavailable(true); return; }
      setTopics(j.topics ?? []);
      setCounts(j.counts ?? {});
      setQuestions(j.questions ?? []);
      setAttempts(j.attempts ?? 0);
      setMaxBatch(j.maxBatch ?? 20);
      setRankList(j.ranks ?? []);
      setClips(j.clips ?? []);
      setStats(j.stats ?? null);
      setUntranslated(typeof j.untranslated === "number" ? j.untranslated : null);
      setQotdPosted(j.qotdPosted ?? 0);
      setReports(j.reports ?? []);
      setEleven(!!j.eleven);
      setPicked(new Set());
      // First visit: open the first topic.
      if (!t && j.topics?.[0]) {
        setTopic(j.topics[0].key);
        return load(j.topics[0].key, s);
      }
    } catch (e) {
      setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    }
  }, [call]);

  useEffect(() => { void load("", "draft"); }, [load]);

  async function generate() {
    setBusy("gen"); setMsg("ИИ пишет вопросы, это 1–2 минуты…");
    try {
      const j = await call("POST", { action: "generate", topic, count, rank: rank || undefined });
      setMsg(`Готово: ${j.stored} новых черновиков${j.dropped ? `, ${j.dropped} отброшено (неполные)` : ""}. Прочитайте и опубликуйте.`);
      setStatus("draft");
      await load(topic, "draft");
    } catch (e) {
      setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    } finally { setBusy(null); }
  }

  async function act(action: "status" | "delete", ids: string[], to?: Status) {
    if (!ids.length) return;
    if (action === "delete" && !confirm(`Удалить ${ids.length} вопрос(ов) навсегда?`)) return;
    setBusy(action);
    try {
      await call("POST", { action, ids, status: to });
      await load(topic, status);
    } catch (e) {
      setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    } finally { setBusy(null); }
  }

  // Voice the next unvoiced clips (or one again) with ElevenLabs, on the server.
  async function voice(clipId?: string) {
    setBusy("voice");
    setVoiceMsg(clipId ? "Переозвучиваем…" : "Озвучиваем, до 12 сцен за нажатие — это 1–3 минуты…");
    try {
      const j = await call("POST", { action: "voice", clipId });
      setVoiceMsg(
        `Озвучено: ${j.voiced}${j.failed ? `, ошибок: ${j.failed}` : ""}. Осталось без звука: ${j.left}.` +
        (j.errors?.length ? ` ${j.errors[0]}` : ""),
      );
      await load(topic, status);
    } catch (e) {
      const m = e instanceof Error ? e.message : "error";
      setVoiceMsg(m === "NO_KEY" ? "Нет ключа: добавьте ELEVENLABS_API_KEY в Vercel (Sensitive) и сделайте Redeploy." : `Ошибка: ${m}`);
    } finally { setBusy(null); }
  }

  async function showVoices() {
    setBusy("voices");
    try {
      const j = await call("POST", { action: "voices" });
      const by = new Map<string, number>();
      for (const v of j.voices as { accent: string; gender: string }[]) {
        const k = `${v.accent || "без акцента"} ${v.gender === "female" ? "♀" : v.gender === "male" ? "♂" : ""}`.trim();
        by.set(k, (by.get(k) ?? 0) + 1);
      }
      setVoiceMsg(`Голосов в аккаунте: ${j.voices.length}. ${[...by].map(([k, n]) => `${k}: ${n}`).join(" · ")}`);
    } catch (e) {
      const m = e instanceof Error ? e.message : "error";
      setVoiceMsg(m === "NO_KEY" ? "Нет ключа: добавьте ELEVENLABS_API_KEY в Vercel (Sensitive) и сделайте Redeploy." : `Ошибка: ${m}`);
    } finally { setBusy(null); }
  }

  async function saveEdit(v: { id: string; question: string; options: string[]; correct: number; explanation: string }) {
    try {
      await call("POST", { action: "edit", ...v });
      setEditing(null);
      await load(topic, status);
    } catch (e) {
      alert(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    }
  }

  async function translate() {
    setBusy("tr"); setTrMsg("Переводим объяснения, до 100 за нажатие — 1–3 минуты…");
    try {
      const j = await call("POST", { action: "translate" });
      setTrMsg(`Переведено: ${j.translated}. Осталось: ${j.left}.${j.errors?.length ? ` Ошибка: ${j.errors[0]}` : ""}`);
      setUntranslated(j.left);
    } catch (e) {
      setTrMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    } finally { setBusy(null); }
  }

  async function postQotd(test: "marlins" | "ces") {
    if (!confirm(`Опубликовать вопрос дня (${test === "marlins" ? "Marlins" : "CES"}) в Telegram-канал сейчас?`)) return;
    setBusy("qotd");
    try {
      const j = await call("POST", { action: "qotd", test });
      setQMsg(j.ok ? "Опубликовано в канале." : `Не вышло: ${j.error}`);
      setQotdPosted((n) => n + (j.ok ? 1 : 0));
    } catch (e) {
      setQMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`);
    } finally { setBusy(null); }
  }

  async function setReport(ids: string[], to: "open" | "closed") {
    try { await call("POST", { action: "report", ids, status: to }); await load(topic, status); }
    catch (e) { setMsg(`Ошибка: ${e instanceof Error ? e.message : "error"}`); }
  }

  const openReports = reports.filter((r) => r.status === "open");
  const closedReports = reports.filter((r) => r.status === "closed");
  const conv = (a: Agg) => (a.finished ? `${Math.round((100 * a.subClicks) / a.finished)}%` : "—");

  const voicedCount = clips.filter((c) => c.audio).length;
  const isListening = !!topics.find((t) => t.key === topic)?.listening;

  if (unavailable) {
    return <div className="p-6 text-sm text-mist">Таблицы тренажёра ещё не созданы: примените миграцию 20261212000000_test_prep.sql.</div>;
  }

  const sel = [...picked];
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div className="mx-auto max-w-5xl p-6">
      <h1 className="flex items-center gap-2 font-display text-2xl font-semibold text-white">
        <GraduationCap size={22} className="text-brassInk" /> Тренажёр тестов
      </h1>
      <p className="mt-1 text-sm text-mist">
        Вопросы в формате Marlins и CES, написанные ИИ для SeaJobs.pro (не настоящие вопросы тестов). Новые приходят черновиками —
        прочитайте и опубликуйте; на /test-prep попадают только опубликованные. Пройдено тестов: {attempts}.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((t) => {
          const c = counts[t.key] ?? { draft: 0, live: 0, off: 0 };
          return (
            <button
              key={t.key}
              onClick={() => { setTopic(t.key); void load(t.key, status); }}
              className={`rounded-xl border px-3 py-2 text-left text-sm transition ${topic === t.key ? "border-brass/50 bg-brass/10" : "border-white/10 bg-card hover:border-white/25"}`}
            >
              <span className="text-xs uppercase text-mist">{t.test === "marlins" ? "Marlins" : "CES"}</span>
              <span className="block font-semibold text-white">{t.label}</span>
              <span className="text-xs text-mist">в тесте {c.live} · черновики {c.draft}{c.off ? ` · выкл ${c.off}` : ""}</span>
            </button>
          );
        })}
      </div>

      {stats && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-card p-5">
          <h2 className="flex items-center gap-2 font-semibold text-white">
            <BarChart3 size={17} className="text-brassInk" /> Прохождения (все, и без входа в аккаунт)
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([["За 7 дней", stats.week], ["За 30 дней", stats.month]] as const).flatMap(([label, a]) => [
              <div key={`${label}s`} className="rounded-xl border border-white/10 p-3">
                <p className="text-xs text-mist">{label}: начали / закончили</p>
                <p className="font-display text-xl font-semibold text-white">{a.started} / {a.finished}</p>
              </div>,
              <div key={`${label}c`} className="rounded-xl border border-white/10 p-3">
                <p className="text-xs text-mist">{label}: средний % · нажали «подписку»</p>
                <p className="font-display text-xl font-semibold text-white">
                  {a.avgPct ?? "—"}{a.avgPct !== null ? "%" : ""} · {a.subClicks} <span className="text-sm text-mist">({conv(a)})</span>
                </p>
              </div>,
            ])}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {([["Откуда пришли (30 дней)", stats.bySource, (k: string) => SOURCE_RU[k] ?? k], ["Какие тесты (30 дней)", stats.byTest, (k: string) => k]] as const).map(([title, rows, name]) => (
              <div key={title}>
                <p className="text-xs font-semibold uppercase tracking-wider text-mist">{title}</p>
                <table className="mt-1 w-full text-sm">
                  <tbody>
                    {rows.slice(0, 12).map((r) => (
                      <tr key={r.key} className="border-b border-white/5">
                        <td className="py-1 text-foam">{name(r.key)}</td>
                        <td className="py-1 text-right text-mist">{r.started} → {r.finished}</td>
                        <td className="py-1 text-right text-mist">{r.avgPct ?? "—"}{r.avgPct !== null ? "%" : ""}</td>
                        <td className="py-1 text-right text-brassInk">{r.subClicks ? `★ ${r.subClicks}` : ""}</td>
                      </tr>
                    ))}
                    {!rows.length && <tr><td className="py-1 text-mist">Пока нет данных.</td></tr>}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-mist">«Начали» — выданные тесты, «закончили» — нажали «Проверить». ★ — нажали «Оформить подписку» после теста.</p>
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-white/10 bg-card p-5">
        <h2 className="font-semibold text-white">🌐 Объяснения на языке читателя</h2>
        <p className="mt-1 text-sm text-mist">
          Вопросы остаются на английском, как на настоящих тестах, а объяснение подписчик видит на русском, украинском, польском или румынском.
          Перевод делает Claude, по 100 объяснений за нажатие. Без перевода показывается английское.
          {untranslated !== null && <> Ждут перевода: <b className="text-foam">{untranslated}</b>.</>}
        </p>
        <button onClick={() => void translate()} disabled={busy !== null || untranslated === 0}
          className="mt-3 rounded-xl border border-white/15 px-3.5 py-2 text-sm font-semibold text-foam disabled:opacity-50">
          {busy === "tr" ? "Переводим…" : "Перевести объяснения"}
        </button>
        {trMsg && <p className="mt-2 text-sm text-foam">{trMsg}</p>}
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-card p-5">
        <h2 className="font-semibold text-white">📣 Вопрос дня в Telegram-канале</h2>
        <p className="mt-1 text-sm text-mist">
          Каждый день в 09:47 UTC в канал вакансий уходит один вопрос в виде викторины Telegram: читатели отвечают прямо в канале,
          Telegram показывает правильный ответ и объяснение, а кнопка ведёт на бесплатный тест. Marlins и CES чередуются, вопрос не повторяется.
          Уже опубликовано: <b className="text-foam">{qotdPosted}</b>.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => void postQotd("marlins")} disabled={busy !== null} className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-semibold text-foam disabled:opacity-50">Опубликовать сейчас: Marlins</button>
          <button onClick={() => void postQotd("ces")} disabled={busy !== null} className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-semibold text-foam disabled:opacity-50">Опубликовать сейчас: CES</button>
        </div>
        {qMsg && <p className="mt-2 text-sm text-foam">{qMsg}</p>}
      </div>

      <div id="reports" className="mt-6 rounded-2xl border border-white/10 bg-card p-5">
        <h2 className="flex items-center gap-2 font-semibold text-white">
          <Flag size={17} className="text-coral" /> Сообщения об ошибках в вопросах ({openReports.length} открытых)
        </h2>
        {!openReports.length && <p className="mt-2 text-sm text-mist">Открытых сообщений нет.</p>}
        <ul className="mt-3 space-y-3">
          {(showClosed ? [...openReports, ...closedReports] : openReports).map((r) => {
            const q = r.test_questions;
            return (
              <li key={r.id} className={`rounded-xl border p-3 ${r.status === "open" ? "border-coral/30" : "border-white/10 opacity-70"}`}>
                <p className="text-xs text-mist">{new Date(r.created_at).toLocaleString("ru-RU")} · {r.seafarer_id ? "моряк с аккаунтом" : "без аккаунта"}{q ? ` · ${topics.find((t) => t.key === q.topic)?.label ?? q.topic}` : ""}{q?.status === "off" ? " · вопрос выключен" : ""}</p>
                <p className="mt-1 whitespace-pre-line text-sm font-semibold text-white">«{r.message}»</p>
                {q && (
                  <div className="mt-2 rounded-lg bg-white/5 p-2.5">
                    <p className="whitespace-pre-line text-sm text-foam">{q.question}</p>
                    <ul className="mt-1 space-y-0.5">
                      {q.options.map((o, k) => (
                        <li key={k} className={`text-xs ${k === q.correct ? "font-semibold text-teal" : "text-mist"}`}>{LETTERS[k]}. {o} {k === q.correct && "✓"}</li>
                      ))}
                    </ul>
                    {q.explanation && <p className="mt-1 text-xs text-mist">💡 {q.explanation}</p>}
                    {editing === `r:${r.id}` && <QuestionEditor q={q} onSave={saveEdit} onCancel={() => setEditing(null)} />}
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  {q && editing !== `r:${r.id}` && (
                    <button onClick={() => setEditing(`r:${r.id}`)} className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-xs text-foam">
                      <Pencil size={12} /> Исправить вопрос
                    </button>
                  )}
                  {q && q.status === "live" && (
                    <button onClick={() => void act("status", [q.id], "off")} className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-xs text-foam">
                      <EyeOff size={12} /> Выключить вопрос
                    </button>
                  )}
                  {r.status === "open"
                    ? <button onClick={() => void setReport([r.id], "closed")} className="rounded-lg bg-teal/15 px-2.5 py-1 text-xs font-semibold text-teal">Закрыть сообщение</button>
                    : <button onClick={() => void setReport([r.id], "open")} className="rounded-lg border border-white/15 px-2.5 py-1 text-xs text-mist">Открыть снова</button>}
                </div>
              </li>
            );
          })}
        </ul>
        {closedReports.length > 0 && (
          <button onClick={() => setShowClosed((v) => !v)} className="mt-3 text-xs text-mist hover:text-foam">
            {showClosed ? "Скрыть закрытые" : `Показать закрытые (${closedReports.length})`}
          </button>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-card p-5">
        <h2 className="flex items-center gap-2 font-semibold text-white">
          <Headphones size={17} className="text-brassInk" /> Аудирование (ElevenLabs)
        </h2>
        <p className="mt-1 text-sm text-mist">
          Сцен: {clips.length}, озвучено: {voicedCount}. Вопросы сцены попадают в тест только когда у неё есть звук.
          Голоса берутся из вашего аккаунта ElevenLabs по акценту и полу из сценария; голос с нужным акцентом
          (индийский, филиппинский, славянский…) можно добавить из библиотеки ElevenLabs в «My voices».
          {!eleven && " Ключ ещё не задан: ELEVENLABS_API_KEY в Vercel (Sensitive), затем Redeploy."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => void voice()} disabled={busy !== null || !eleven || voicedCount === clips.length}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-brass to-brass2 px-3.5 py-2 text-sm font-bold text-[#061523] disabled:opacity-50"
          >
            <Headphones size={15} /> {busy === "voice" ? "Озвучиваем…" : `Озвучить (${clips.length - voicedCount} без звука)`}
          </button>
          <button onClick={() => void showVoices()} disabled={busy !== null || !eleven}
            className="rounded-xl border border-white/15 px-3 py-2 text-xs text-foam disabled:opacity-50">
            Какие голоса есть
          </button>
        </div>
        {voiceMsg && <p className="mt-3 text-sm text-foam">{voiceMsg}</p>}
        {clips.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-mist">Все сцены</summary>
            <ol className="mt-2 space-y-2">
              {clips.map((c) => (
                <li key={c.id} className="rounded-xl border border-white/10 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{c.title}</span>
                    <span className="text-xs text-mist">вопросов: {c.questions}</span>
                    {c.audio
                      ? <span className="text-xs text-teal">со звуком</span>
                      : <span className="text-xs text-coral">без звука{c.error ? `: ${c.error}` : ""}</span>}
                    {eleven && (
                      <button onClick={() => void voice(c.id)} disabled={busy !== null}
                        className="ml-auto rounded-lg border border-white/15 px-2 py-1 text-xs text-foam disabled:opacity-50">
                        {c.audio ? "Переозвучить" : "Озвучить"}
                      </button>
                    )}
                  </div>
                  {c.audio && <audio controls preload="none" src={c.audio} className="mt-2 w-full" />}
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-mist">{c.transcript}</p>
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>

      {topic && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-card p-5">
          {isListening && (
            <p className="mb-3 text-sm text-mist">Вопросы аудирования пишутся вместе со сценой, а не генератором — озвучивайте сцены в блоке выше.</p>
          )}
          <div className={`flex flex-wrap items-center gap-2 ${isListening ? "hidden" : ""}`}>
            <span className="text-sm text-mist">Написать новых:</span>
            <input
              type="number" min={1} max={maxBatch} value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(maxBatch, Number(e.target.value) || 1)))}
              className="w-20 rounded-xl border border-white/10 bg-navy2 px-3 py-2 text-sm text-white"
            />
            {topics.find((t) => t.key === topic)?.test === "ces" && (
              <select
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                className="rounded-xl border border-white/10 bg-navy2 px-3 py-2 text-sm text-white"
              >
                <option value="">для обычных должностей темы</option>
                {rankList.map((r) => <option key={r.key} value={r.key}>для: {r.label}</option>)}
              </select>
            )}
            <button
              onClick={() => void generate()} disabled={busy !== null}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-brass to-brass2 px-3.5 py-2 text-sm font-bold text-[#061523] disabled:opacity-50"
            >
              <Sparkles size={15} /> {busy === "gen" ? "Пишем…" : "Сгенерировать"}
            </button>
            <button onClick={() => void load(topic, status)} className="ml-auto flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs text-foam">
              <RefreshCw size={13} /> Обновить
            </button>
          </div>
          {msg && <p className="mt-3 text-sm text-foam">{msg}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            {(["draft", "live", "off"] as Status[]).map((s) => (
              <button
                key={s}
                onClick={() => { setStatus(s); void load(topic, s); }}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${status === s ? "bg-brass/20 text-brassInk" : "bg-white/5 text-mist"}`}
              >
                {STATUS_RU[s]} ({counts[topic]?.[s] ?? 0})
              </button>
            ))}
          </div>

          {questions.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setPicked(sel.length === questions.length ? new Set() : new Set(questions.map((q) => q.id)))}
                className="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-semibold text-foam"
              >
                {sel.length === questions.length ? "Снять все" : "Выбрать все"}
              </button>
              {status !== "live" && (
                <button onClick={() => void act("status", sel, "live")} disabled={!sel.length || busy !== null}
                  className="flex items-center gap-1 rounded-xl bg-teal/15 px-3 py-1.5 text-xs font-semibold text-teal disabled:opacity-40">
                  <Check size={13} /> Опубликовать ({sel.length})
                </button>
              )}
              {status === "live" && (
                <button onClick={() => void act("status", sel, "off")} disabled={!sel.length || busy !== null}
                  className="flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-foam disabled:opacity-40">
                  <EyeOff size={13} /> Выключить ({sel.length})
                </button>
              )}
              <button onClick={() => void act("delete", sel)} disabled={!sel.length || busy !== null}
                className="flex items-center gap-1 rounded-xl bg-coral/15 px-3 py-1.5 text-xs font-semibold text-coral disabled:opacity-40">
                <Trash2 size={13} /> Удалить ({sel.length})
              </button>
            </div>
          )}

          <ol className="mt-4 space-y-3">
            {questions.map((q, i) => (
              <li key={q.id} className={`rounded-xl border p-4 ${picked.has(q.id) ? "border-brass/40 bg-brass/5" : "border-white/10"}`}>
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={picked.has(q.id)} onChange={() => toggle(q.id)} className="mt-1" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-mist">
                      #{i + 1} · {q.level}
                      {q.ranks?.length ? ` · ${q.ranks.map((k) => rankList.find((r) => r.key === k)?.label ?? k).join(", ")}` : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-white">{q.question}</p>
                    <ul className="mt-2 space-y-1">
                      {q.options.map((o, k) => (
                        <li key={k} className={`text-sm ${k === q.correct ? "font-semibold text-teal" : "text-foam"}`}>
                          {LETTERS[k]}. {o} {k === q.correct && "✓"}
                        </li>
                      ))}
                    </ul>
                    {q.explanation && <p className="mt-2 text-xs leading-relaxed text-mist">💡 {q.explanation}</p>}
                  </div>
                </label>
                {editing === `q:${q.id}`
                  ? <QuestionEditor q={q} onSave={saveEdit} onCancel={() => setEditing(null)} />
                  : (
                    <button onClick={() => setEditing(`q:${q.id}`)} className="mt-2 flex items-center gap-1 text-xs text-mist hover:text-foam">
                      <Pencil size={12} /> Исправить
                    </button>
                  )}
              </li>
            ))}
          </ol>
          {!questions.length && <p className="mt-4 text-sm text-mist">Здесь пока пусто.</p>}
        </div>
      )}
    </div>
  );
}
