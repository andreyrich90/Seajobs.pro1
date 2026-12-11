"use client";

import { useCallback, useEffect, useState } from "react";
import { GraduationCap, Sparkles, Check, EyeOff, Trash2, RefreshCw, Headphones } from "lucide-react";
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
              </li>
            ))}
          </ol>
          {!questions.length && <p className="mt-4 text-sm text-mist">Здесь пока пусто.</p>}
        </div>
      )}
    </div>
  );
}
