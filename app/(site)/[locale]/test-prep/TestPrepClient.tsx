"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { Link } from "@/i18n/navigation";
import { GraduationCap, CheckCircle2, XCircle, MinusCircle, Lock, RotateCcw, ArrowRight, Headphones, Play, Pause, Flag, Timer, TrendingUp, Share2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { supabase } from "@/lib/supabase/client";
import type { TestPrepCopy } from "@/lib/testPrepCopy";
import { PASS_PERCENT } from "@/lib/testPrepTopics";

// The test itself. Questions arrive without their answers (api/test-prep);
// the choices stay in this page until "Check", and the server grades them.

type TopicItem = { key: string; test: "marlins" | "ces"; label: string };
type RankItem = { key: string; dept: "deck" | "engine" | "galley"; label: string };
type Question = { id: string; topic: string; question: string; options: string[]; clip?: { id: string; audio: string } | null };
type Result = {
  score: number; total: number; mark: "excellent" | "good" | "fair" | "weak";
  right: boolean[]; reveal: boolean; run?: string | null; share?: string | null; review: ({ correct: number; explanation: string | null; transcript?: string | null } | null)[] | null;
};
type Attempt = { id: string; test: string; topic: string | null; rank?: string | null; full_test: boolean; score: number; total: number; created_at: string };

const LETTERS = ["A", "B", "C", "D"];
/** As in the real test: a recording may be played twice. Presentation only — the file is public. */
const MAX_PLAYS = 2;
/** Exam mode: the time allowed per question, as on a timed test. */
const EXAM_SECONDS_PER_QUESTION = 90;

/** The player before a listening clip's questions: two plays while the test runs, free once it is checked. */
function ClipPlayer({ audio, done, c }: { audio: string; done: boolean; c: TestPrepCopy }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [plays, setPlays] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const left = MAX_PLAYS - plays;

  if (done) {
    return <audio controls preload="none" src={audio} className="w-full" />;
  }
  function toggle() {
    const a = ref.current;
    if (!a) return;
    if (playing) { a.pause(); return; }
    if (a.currentTime > 0 && !a.ended) { void a.play(); return; }
    if (left <= 0) return;
    setPlays((p) => p + 1);
    a.currentTime = 0;
    void a.play();
  }
  return (
    <div className="flex items-center gap-3 rounded-xl border border-brass/30 bg-brass/5 px-4 py-3">
      <audio
        ref={ref} src={audio} preload="auto"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setPos(0); }}
        onTimeUpdate={(e) => { const a = e.currentTarget; setPos(a.duration ? a.currentTime / a.duration : 0); }}
      />
      <button
        type="button" onClick={toggle} disabled={!playing && left <= 0 && pos === 0}
        aria-label={c.listen}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brass to-brass2 text-[#061523] disabled:opacity-40"
      >
        {playing ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-white"><Headphones size={15} className="text-brassInk" /> {c.listen}</p>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-brass" style={{ width: `${Math.round(pos * 100)}%` }} />
        </div>
        <p className="mt-1 text-xs text-mist">{left > 0 || playing ? c.playsLeft.replace("{n}", String(Math.max(0, left))) : c.noPlays}</p>
      </div>
    </div>
  );
}
/** The card that leads to the maritime English course (/english-courses-for-seafarers). */
const COURSE_CARD: Record<string, { t: string; d: string }> = {
  en: { t: "English courses for seafarers — free trial lesson", d: "Words with sound, listening with real accents, the grammar Marlins checks." },
  ru: { t: "Курсы английского для моряков — бесплатный пробный урок", d: "Слова со звуком, аудирование с реальными акцентами, грамматика из Marlins." },
  ua: { t: "Курси англійської для моряків — безкоштовний пробний урок", d: "Слова зі звуком, аудіювання з реальними акцентами, граматика з Marlins." },
  pl: { t: "Kursy angielskiego dla marynarzy — darmowa lekcja próbna", d: "Słowa z dźwiękiem, słuchanie z prawdziwymi akcentami, gramatyka z Marlins." },
  ro: { t: "Cursuri de engleză pentru marinari — lecție de probă gratuită", d: "Cuvinte cu sunet, ascultare cu accente reale, gramatica din Marlins." },
};

/** Share a signed practice result (/test-prep/r/<token>): the phone's share sheet, or links. */
function ShareResult({ token, pct, locale, c }: { token: string; pct: number; locale: string; c: TestPrepCopy }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}${locale === "en" ? "" : `/${locale}`}/test-prep/r/${encodeURIComponent(token)}`;
  const text = c.shareText.replace("{p}", String(pct));
  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ title: "SeaJobs.pro", text, url }); return; } catch { /* closed, fall back */ }
    }
    setOpen((v) => !v);
  }
  const enc = encodeURIComponent;
  return (
    <div className="mt-4">
      <button onClick={() => void share()} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-foam hover:border-brass/40">
        <Share2 size={15} className="text-brassInk" /> {c.share}
      </button>
      {open && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <a href={`https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-white/10 px-3 py-1.5 text-foam">Telegram</a>
          <a href={`https://wa.me/?text=${enc(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-white/10 px-3 py-1.5 text-foam">WhatsApp</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-white/10 px-3 py-1.5 text-foam">Facebook</a>
          <button onClick={() => { void navigator.clipboard?.writeText(url).then(() => setCopied(true)); }} className="rounded-lg bg-white/10 px-3 py-1.5 text-foam">
            {copied ? c.copied : c.copyLink}
          </button>
        </div>
      )}
      <p className="mt-1 text-xs text-mist">{c.shareNote}</p>
    </div>
  );
}

/** "Report a mistake" under a question: a short note to the admin (api/test-prep, action "report"). */
function ReportMistake({ questionId, c }: { questionId: string; c: TestPrepCopy }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "rate">("idle");
  async function send() {
    if (text.trim().length < 3) return;
    setState("sending");
    try {
      const res = await fetch("/api/test-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ action: "report", questionId, message: text }),
      });
      setState(res.ok ? "sent" : res.status === 429 ? "rate" : "error");
    } catch { setState("error"); }
  }
  if (state === "sent") return <p className="mt-3 text-xs text-teal">{c.reportThanks}</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1 text-xs text-mist hover:text-foam">
        <Flag size={12} /> {c.report}
      </button>
    );
  }
  return (
    <div className="mt-3 space-y-2">
      <textarea
        value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2}
        placeholder={c.reportPlaceholder}
        className="w-full rounded-xl border border-white/10 bg-navy2 px-3 py-2 text-sm text-white placeholder:text-mist/70"
      />
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => void send()} disabled={state === "sending" || text.trim().length < 3}
          className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-foam disabled:opacity-40">
          {c.reportSend}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-mist">✕</button>
        {state === "error" && <span className="text-xs text-coral">{c.failed}</span>}
        {state === "rate" && <span className="text-xs text-coral">{c.reportRate}</span>}
      </div>
    </div>
  );
}

const fill = (t: string, v: Record<string, number | string>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

async function authHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : {};
}

export default function TestPrepClient({
  copy: c, topics, ranks, sampleSize, fullSize, locale, landings = null,
}: {
  copy: TestPrepCopy; topics: TopicItem[]; ranks: RankItem[]; sampleSize: number; fullSize: number; locale: string;
  /** Links to the pages per test and rank (/test-prep/<slug>), shown under the picker. */
  landings?: { title: string; items: { href: string; label: string }[] } | null;
}) {
  // Where the reader came from (?from=vacancy, landing:…, article), for test_runs.
  const [from, setFrom] = useState<string | null>(null);
  const [test, setTest] = useState<"marlins" | "ces">("marlins");
  const [topic, setTopic] = useState<string | null>(null);
  // CES only: the rank the test is for (test_questions.ranks); null = every question.
  const [rank, setRank] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [full, setFull] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [history, setHistory] = useState<Attempt[]>([]);
  // Right answers per topic over the reader's recent attempts (signed in).
  const [progress, setProgress] = useState<{ topic: string; answered: number; right: number; pct: number }[]>([]);
  // Exam mode: a countdown, and the test is checked when it runs out.
  const [exam, setExam] = useState(false);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(0);

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [token, setToken] = useState("");
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  // When the test was handed out and when it was checked: the result shows the time taken.
  const [startedAt, setStartedAt] = useState(0);
  const [took, setTook] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMeta = useCallback(async (forRank: string | null = null) => {
    const h = await authHeaders();
    const [t, hist, prog] = await Promise.all([
      fetch(`/api/test-prep?topics=1${forRank ? `&rank=${forRank}` : ""}`, { headers: h, cache: "no-store" }).then((r) => r.json()).catch(() => null),
      h.Authorization
        ? fetch("/api/test-prep?history=1", { headers: h, cache: "no-store" }).then((r) => r.json()).catch(() => null)
        : Promise.resolve(null),
      h.Authorization
        ? fetch("/api/test-prep?progress=1", { headers: h, cache: "no-store" }).then((r) => r.json()).catch(() => null)
        : Promise.resolve(null),
    ]);
    if (t?.ok) { setCounts(t.counts ?? {}); setFull(!!t.full); setSignedIn(!!t.signedIn); }
    if (hist?.ok) setHistory(hist.attempts ?? []);
    if (prog?.ok) setProgress(prog.topics ?? []);
  }, []);

  useEffect(() => { void loadMeta(rank); }, [loadMeta, rank]);

  // An article's "Check yourself" card links here with ?test=&topic=.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("test");
    if (t === "marlins" || t === "ces") setTest(t);
    const rk = q.get("rank");
    if (rk && ranks.some((x) => x.key === rk)) setRank(rk);
    const tp = q.get("topic");
    if (tp && topics.some((x) => x.key === tp)) setTopic(tp);
    const fr = q.get("from");
    if (fr && /^[a-z0-9:_-]{1,40}$/i.test(fr)) setFrom(fr);
  }, [topics, ranks]);

  // Back here after signing in, in the reader's language.
  const [loginHref, setLoginHref] = useState("/auth/login?redirect=/test-prep");
  useEffect(() => { setLoginHref(`/auth/login?redirect=${encodeURIComponent(window.location.pathname)}`); }, []);

  // With a rank chosen, only the topics that rank has questions in.
  const visible = topics.filter((t) => t.test === test && (!(test === "ces" && rank) || (counts[t.key] ?? 0) > 0));
  const available = (key: string | null) =>
    key ? (counts[key] ?? 0) > 0 : visible.some((t) => (counts[t.key] ?? 0) > 0);
  const rankLabel = (key: string | null | undefined) => (key ? ranks.find((r) => r.key === key)?.label ?? key : "");
  const labelOf = (key: string | null) => (key ? topics.find((t) => t.key === key)?.label ?? key : c.allTopics);

  async function start(wantFull: boolean, mistakes = false) {
    setBusy(true); setError(null); setResult(null);
    try {
      const qs = mistakes
        ? new URLSearchParams({ mistakes: "1", locale })
        : new URLSearchParams({
            test, ...(topic ? { topic } : {}), ...(test === "ces" && rank ? { rank } : {}), full: wantFull ? "1" : "0",
            locale, ...(from ? { from } : {}),
          });
      const res = await fetch(`/api/test-prep?${qs}`, { headers: await authHeaders(), cache: "no-store" });
      const j = await res.json();
      if (!j.ok) { setError(j.error === "EMPTY" ? c.empty : j.error === "NO_MISTAKES" ? c.noMistakes : c.failed); return; }
      setQuestions(j.questions);
      setStartedAt(Date.now());
      setDeadline(exam ? Date.now() + j.questions.length * EXAM_SECONDS_PER_QUESTION * 1000 : 0);
      setToken(j.token);
      setAnswers(new Array(j.questions.length).fill(null));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError(c.failed);
    } finally { setBusy(false); }
  }

  async function check(timeUp = false) {
    if (!questions) return;
    if (!timeUp && answers.some((a) => a === null) && !confirm(c.unanswered)) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/test-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ token, answers, locale }),
      });
      const j = await res.json();
      if (!j.ok) { setError(j.error === "EXPIRED" ? c.expired : c.failed); return; }
      setResult(j);
      setTook(Math.round((Date.now() - startedAt) / 1000));
      window.scrollTo({ top: 0, behavior: "smooth" });
      void loadMeta(rank);
    } catch {
      setError(c.failed);
    } finally { setBusy(false); }
  }

  /** "Subscribe" pressed after a test: counted on its run (test_runs.sub_click_at). */
  function subClick() {
    if (!result?.run) return;
    try {
      navigator.sendBeacon("/api/test-prep", new Blob([JSON.stringify({ action: "subclick", run: result.run })], { type: "application/json" }));
    } catch { /* only a statistic */ }
  }

  // The exam clock: ticks while a timed test runs and checks it at zero.
  useEffect(() => {
    if (!deadline || result || !questions) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [deadline, result, questions]);
  const left = deadline && !result ? Math.max(0, Math.round((deadline - (now || Date.now())) / 1000)) : null;
  useEffect(() => {
    if (left === 0 && questions && !result && !busy) void check(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  function reset() {
    setDeadline(0);
    setQuestions(null); setResult(null); setAnswers([]); setToken(""); setError(null);
  }

  const answered = answers.filter((a) => a !== null).length;
  const pct = result ? Math.round((result.score / Math.max(1, result.total)) * 100) : 0;
  const passed = pct >= PASS_PERCENT;
  const wrongN = result && questions ? result.right.filter((ok, i) => !ok && answers[i] !== null).length : 0;
  const skippedN = result ? answers.filter((a) => a === null).length : 0;
  const mmss = `${Math.floor(took / 60)}:${String(took % 60).padStart(2, "0")}`;
  // Per topic, as the real tests report a section score.
  const byTopic = result && questions
    ? [...new Set(questions.map((q) => q.topic))].map((key) => {
        const idx = questions.map((q, i) => (q.topic === key ? i : -1)).filter((i) => i >= 0);
        const ok = idx.filter((i) => result.right[i]).length;
        return { key, ok, n: idx.length, p: Math.round((ok / idx.length) * 100) };
      })
    : [];
  const tone = (p: number) => (p >= PASS_PERCENT ? "rgb(var(--c-teal))" : p >= 50 ? "rgb(var(--c-brass2))" : "rgb(var(--c-coral))");

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
        <h1 className="flex items-center gap-2 font-display text-3xl font-semibold text-white">
          <GraduationCap size={28} className="shrink-0 text-brassInk" /> {c.title}
        </h1>
        <p className="mt-3 text-mist">{c.lede}</p>
        <p className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-mist">{c.disclaimer}</p>

        {error && <p className="mt-4 rounded-xl border border-coral/30 bg-coral/10 p-3 text-sm text-coral">{error}</p>}

        {/* ── Choosing a test ─────────────────────────────────────── */}
        {!questions && (
          <>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(["marlins", "ces"] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => { setTest(k); setTopic(null); if (k === "marlins") setRank(null); }}
                  className={`rounded-2xl border p-4 text-left transition ${test === k ? "border-brass/50 bg-brass/10" : "border-white/10 bg-card hover:border-white/25"}`}
                >
                  <span className="font-semibold text-white">{k === "marlins" ? c.marlinsName : c.cesName}</span>
                  <span className="mt-1 block text-sm text-mist">{k === "marlins" ? c.marlinsDesc : c.cesDesc}</span>
                </button>
              ))}
            </div>

            {/* CES by rank: an AB and a Chief Officer are asked different things. */}
            {test === "ces" && (
              <div className="mt-5">
                <p className="text-sm font-semibold text-foam">{c.rankTitle}</p>
                {(["deck", "engine", "galley"] as const).map((dept) => (
                  <div key={dept} className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="w-24 shrink-0 text-xs uppercase tracking-wider text-mist">{dept === "deck" ? c.deck : dept === "engine" ? c.engine : c.galley}</span>
                    {ranks.filter((r) => r.dept === dept).map((r) => (
                      <button
                        key={r.key}
                        onClick={() => { setRank(rank === r.key ? null : r.key); setTopic(null); }}
                        className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${rank === r.key ? "bg-teal/20 text-teal" : "bg-white/5 text-foam hover:bg-white/10"}`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                ))}
                <p className="mt-2 text-xs text-mist">{rank ? c.rankChosen.replace("{rank}", rankLabel(rank)) : c.anyRank}</p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {[null, ...visible.map((t) => t.key)].map((key) => (
                <button
                  key={key ?? "all"}
                  onClick={() => setTopic(key)}
                  disabled={!available(key)}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold transition disabled:opacity-35 ${topic === key ? "bg-brass/20 text-brassInk" : "bg-white/5 text-foam hover:bg-white/10"}`}
                >
                  {labelOf(key)}
                </button>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => void start(false)}
                disabled={busy || !available(topic)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-2.5 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-50"
              >
                {busy ? c.loading : fill(c.sample, { n: sampleSize })}
              </button>
              {full ? (
                <button
                  onClick={() => void start(true)}
                  disabled={busy || !available(topic)}
                  className="inline-flex items-center gap-2 rounded-xl border border-brass/40 px-5 py-2.5 text-sm font-bold text-brassInk transition hover:bg-brass/10 disabled:opacity-50"
                >
                  {fill(c.full, { n: fullSize })}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-sm text-mist">
                  <Lock size={14} className="text-brassInk" /> {fill(c.full, { n: fullSize })}
                </span>
              )}
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-mist">
              <input type="checkbox" checked={exam} onChange={(e) => setExam(e.target.checked)} />
              <Timer size={14} className="text-brassInk" /> {fill(c.examMode, { s: EXAM_SECONDS_PER_QUESTION })}
            </label>
            {!full && (
              <p className="mt-3 text-sm text-mist">
                {c.fullLock}{" "}
                {signedIn ? (
                  <Link href="/seafarer/subscription?back=/test-prep" className="font-semibold text-brassInk hover:text-brass">{c.subscribe} →</Link>
                ) : (
                  <Link href="/subscription" className="font-semibold text-brassInk hover:text-brass">{c.subscribe} →</Link>
                )}
              </p>
            )}

            {/* the maritime English course's trial lesson (lib/course.ts) */}
            <Link
              href="/english-courses-for-seafarers?from=test-prep"
              className="mt-8 flex items-center gap-3 rounded-2xl border border-brass/30 bg-brass/5 p-4 hover:border-brass/60"
            >
              <Headphones size={22} className="shrink-0 text-brassInk" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-white">{COURSE_CARD[locale]?.t ?? COURSE_CARD.en.t}</span>
                <span className="block text-sm text-mist">{COURSE_CARD[locale]?.d ?? COURSE_CARD.en.d}</span>
              </span>
              <ArrowRight size={18} className="shrink-0 text-brassInk" />
            </Link>

            {landings && (
              <nav className="mt-8">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-mist">{landings.title}</h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {landings.items.map((x) => (
                    <li key={x.href}>
                      <Link href={x.href} className="inline-block rounded-full border border-white/10 px-3 py-1 text-xs text-foam hover:border-brass/40">{x.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {history.length > 0 && (
              <div className="mt-8">
                {progress.length > 0 && (
                  <div className="mb-4 rounded-xl border border-white/10 bg-card p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-foam"><TrendingUp size={15} className="text-brassInk" /> {c.progress}</p>
                    <p className="mt-1 text-xs text-mist">{c.progressNote}</p>
                    <ul className="mt-3 space-y-2">
                      {progress.map((p) => {
                        const t = topics.find((x) => x.key === p.topic);
                        return (
                          <li key={p.topic}>
                            <div className="flex items-center justify-between gap-2 text-sm">
                              <span className="text-foam">{t ? `${t.test === "marlins" ? "Marlins" : "CES"} · ${t.label}` : p.topic}</span>
                              <span className="flex items-center gap-2 text-xs text-mist">
                                {p.right}/{p.answered} · <b style={{ color: tone(p.pct) }}>{p.pct}%</b>
                                {t && p.pct < PASS_PERCENT && (
                                  <button
                                    onClick={() => { setTest(t.test); setTopic(t.key); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                                    className="font-semibold text-brassInk hover:text-brass"
                                  >
                                    {c.train} →
                                  </button>
                                )}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div className="h-full" style={{ width: `${p.pct}%`, background: tone(p.pct) }} />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                {/* Work on mistakes: the questions whose latest answer was wrong. */}
                <div className="mb-4 rounded-xl border border-white/10 bg-card p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foam"><RotateCcw size={15} className="text-brassInk" /> {c.mistakes}</p>
                  <p className="mt-1 text-sm text-mist">{c.mistakesNote}</p>
                  {full ? (
                    <button
                      onClick={() => void start(true, true)} disabled={busy}
                      className="mt-3 inline-flex items-center gap-2 rounded-xl border border-brass/50 px-4 py-2 text-sm font-semibold text-brassInk transition hover:bg-brass/10 disabled:opacity-50"
                    >
                      {c.mistakesBtn} <ArrowRight size={15} />
                    </button>
                  ) : (
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-mist">
                      <Lock size={14} className="text-brassInk" /> {c.mistakesLock}{" "}
                      <Link href="/seafarer/subscription?back=/test-prep" className="font-semibold text-brassInk hover:text-brass">{c.subscribe} →</Link>
                    </p>
                  )}
                </div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-mist">{c.history}</h2>
                <ul className="mt-2 divide-y divide-white/5 rounded-2xl border border-white/10 bg-card">
                  {history.map((h) => (
                    <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <span className="text-foam">
                        {h.test === "marlins" ? "Marlins" : "CES"}{h.rank ? ` · ${rankLabel(h.rank)}` : ""} · {labelOf(h.topic)}
                      </span>
                      <span className="shrink-0 font-semibold text-white">
                        {Math.round((h.score / Math.max(1, h.total)) * 100)}% <span className="text-xs font-normal text-mist">({h.score}/{h.total})</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {!signedIn && (
              <p className="mt-6 text-xs text-mist">
                <NextLink href={loginHref} className="font-semibold text-brassInk hover:text-brass">{c.signIn}</NextLink>
              </p>
            )}
          </>
        )}

        {/* ── The result ──────────────────────────────────────────── */}
        {questions && result && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-mist">{c.resultTitle}</p>
            <div className="mt-3 flex flex-wrap items-center gap-5">
              {/* The score ring, as the real tests show it. */}
              <div className="relative h-28 w-28 shrink-0">
                <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90" aria-hidden="true">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="10" className="text-white/10" />
                  <circle
                    cx="60" cy="60" r="52" fill="none" stroke={tone(pct)} strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={`${(pct / 100) * 2 * Math.PI * 52} ${2 * Math.PI * 52}`}
                  />
                </svg>
                <span className="absolute inset-0 grid place-items-center font-display text-3xl font-semibold text-white">{pct}%</span>
              </div>
              <div className="min-w-0 flex-1">
                <span
                  className={`inline-block rounded-lg px-3 py-1 text-sm font-bold tracking-wide ${passed ? "bg-teal/15 text-teal" : "bg-coral/15 text-coral"}`}
                >
                  {passed ? c.passed : c.notPassed}
                </span>
                <p className="mt-2 text-foam">
                  {fill(c.score, { s: result.score, n: result.total })} — <b>{c.marks[result.mark]}</b>
                </p>
                <p className="mt-1 text-xs text-mist">{fill(c.passMark, { p: PASS_PERCENT })}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: c.correctLbl, value: result.score, cls: "text-teal" },
                { label: c.wrongLbl, value: wrongN, cls: "text-coral" },
                { label: c.skippedLbl, value: skippedN, cls: "text-mist" },
                { label: c.timeLbl, value: mmss, cls: "text-white" },
              ].map((t) => (
                <div key={t.label} className="rounded-xl border border-white/10 bg-navy2 px-3 py-2">
                  <p className="text-xs text-mist">{t.label}</p>
                  <p className={`font-display text-xl font-semibold ${t.cls}`}>{t.value}</p>
                </div>
              ))}
            </div>

            {byTopic.length > 1 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-mist">{c.byTopic}</p>
                <ul className="mt-2 space-y-2">
                  {byTopic.map((t) => (
                    <li key={t.key}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-foam">{labelOf(t.key)}</span>
                        <span className="shrink-0 font-semibold text-white">{t.p}% <span className="text-xs font-normal text-mist">({t.ok}/{t.n})</span></span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full" style={{ width: `${t.p}%`, backgroundColor: tone(t.p) }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-3 text-xs text-mist">{c.markNote}</p>
            {!result.reveal && (
              <div className="mt-4 rounded-xl border border-white/10 bg-card p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-foam"><Lock size={15} className="text-brassInk" /> {c.teaserTitle}</p>
                <p className="mt-1 text-sm text-mist">{c.teaserBody}</p>
                <Link
                  href={signedIn ? "/seafarer/subscription?back=/test-prep" : "/subscription"}
                  onClick={subClick}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-4 py-2 text-sm font-bold text-[#061523]"
                >
                  {c.subscribe} <ArrowRight size={15} />
                </Link>
              </div>
            )}
            {result.share && <ShareResult token={result.share} pct={pct} locale={locale} c={c} />}
            <button onClick={reset} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brassInk hover:text-brass">
              <RotateCcw size={14} /> {c.again}
            </button>
          </div>
        )}

        {/* ── The questions ───────────────────────────────────────── */}
        {questions && (
          <>
            {!result && <p className="mt-6 text-sm text-mist">{fill(c.answered, { a: answered, n: questions.length })}</p>}
            {left !== null && (
              <div className={`sticky top-2 z-20 mt-3 flex items-center justify-between rounded-xl border px-4 py-2 text-sm font-semibold backdrop-blur ${left < 60 ? "border-coral/50 bg-coral/15 text-coral" : "border-white/10 bg-navy2/90 text-foam"}`}>
                <span className="flex items-center gap-2"><Timer size={15} /> {c.timeLeft}</span>
                <span className="font-display text-lg tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>
              </div>
            )}
            <ol className="mt-4 space-y-4">
              {questions.map((q, i) => {
                const mine = answers[i];
                const review = result?.review?.[i] ?? null;
                const verdict = result ? (mine === null ? "skip" : result.right[i] ? "right" : "wrong") : null;
                // The clip plays once, above the first of its questions.
                const clipStart = q.clip && questions[i - 1]?.clip?.id !== q.clip.id;
                return (
                  <li key={q.id} className="rounded-2xl border border-white/10 bg-card p-5">
                    {clipStart && q.clip && (
                      <div className="mb-4">
                        <ClipPlayer key={`${token}:${q.clip.id}`} audio={q.clip.audio} done={!!result} c={c} />
                        {review?.transcript && (
                          <details className="mt-2">
                            <summary className="cursor-pointer text-sm text-mist">{c.transcript}</summary>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foam">{review.transcript}</p>
                          </details>
                        )}
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <p className="whitespace-pre-line text-white"><span className="mr-1.5 text-mist">{i + 1}.</span>{q.question}</p>
                      {verdict === "right" && <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-teal"><CheckCircle2 size={15} /> {c.right}</span>}
                      {verdict === "wrong" && <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-coral"><XCircle size={15} /> {c.wrong}</span>}
                      {verdict === "skip" && <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-mist"><MinusCircle size={15} /> {c.skipped}</span>}
                    </div>
                    <div className="mt-3 space-y-2">
                      {q.options.map((o, k) => {
                        const chosen = mine === k;
                        const isCorrect = review ? review.correct === k : false;
                        const tone = result
                          ? isCorrect
                            ? "border-teal/60 bg-teal/10"
                            : chosen
                            ? verdict === "right" ? "border-teal/60 bg-teal/10" : "border-coral/50 bg-coral/10"
                            : "border-white/10"
                          : chosen
                          ? "border-brass/60 bg-brass/10"
                          : "border-white/10 hover:border-white/25";
                        return (
                          <button
                            key={k}
                            type="button"
                            disabled={!!result}
                            onClick={() => setAnswers((a) => a.map((x, j) => (j === i ? k : x)))}
                            className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm text-foam transition ${tone}`}
                          >
                            <span className="font-semibold text-mist">{LETTERS[k]}</span>
                            <span>{o}</span>
                          </button>
                        );
                      })}
                    </div>
                    {review?.explanation && (
                      <p className="mt-3 text-sm leading-relaxed text-mist"><b className="text-foam">{c.explanation}:</b> {review.explanation}</p>
                    )}
                    <ReportMistake key={q.id} questionId={q.id} c={c} />
                  </li>
                );
              })}
            </ol>
            {!result && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => void check()}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-6 py-3 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5 disabled:opacity-50"
                >
                  {busy ? c.loading : c.finish}
                </button>
                <span className="text-sm text-mist">{fill(c.answered, { a: answered, n: questions.length })}</span>
              </div>
            )}
            {result && (
              <button onClick={reset} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brassInk hover:text-brass">
                <RotateCcw size={14} /> {c.again}
              </button>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
