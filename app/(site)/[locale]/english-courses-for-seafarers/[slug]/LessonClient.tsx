"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Volume2, Play, Pause, ChevronLeft, ChevronRight, CheckCircle2, XCircle, RotateCcw,
  Eye, EyeOff, Gauge, X, Trophy, Headphones, RotateCw, Languages, Lightbulb, BookOpen, Flag,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "@/i18n/navigation";
import CoursePitch from "@/components/CoursePitch";
import type { CourseSales } from "@/lib/courseSales";
import { supabase } from "@/lib/supabase/client";
import type { Lang } from "@/lib/langs";
import type { CourseCopy } from "@/lib/courseCopy";
import type { ChoiceView, DialogueView, ExerciseView, LessonView, RuleView, WordView } from "@/lib/course";
import { trackLine } from "@/lib/coursePlan";
import { saveCourseDone, saveCourseLast } from "@/lib/courseProgress";

// One lesson of the maritime English course, in up to seven steps: words,
// phrases, theory, listening, grammar, practice, test (phrases and theory only
// when the lesson has them). Every English word on the page can be tapped: a
// lesson word shows its reading and meaning and plays its recording; any other
// word is read by the browser's own voice. Answers are checked here — this is
// practice, not an exam — and the run is counted through api/english-course.

// ---------- sound: one thing plays at a time ----------

let current: HTMLAudioElement | null = null;

function stopAll() {
  if (current) { current.pause(); current = null; }
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
}

function browserSay(text: string, rate = 1) {
  const s = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!s) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = 0.9 * rate;
  const voices = s.getVoices();
  const v = voices.find((x) => x.lang === "en-GB") ?? voices.find((x) => x.lang.startsWith("en"));
  if (v) u.voice = v;
  s.speak(u);
}

function play(text: string, url?: string, rate = 1) {
  stopAll();
  if (!url) { browserSay(text, rate); return; }
  const a = new Audio(url);
  a.playbackRate = rate;
  current = a;
  void a.play().catch(() => browserSay(text, rate));
}

const norm = (t: string) => t.toLowerCase().replace(/’/g, "'").replace(/'s$/, "");

// ---------- small pieces ----------

function Say({ text, lookup, onWord }: { text: string; lookup: Map<string, WordView>; onWord: (t: string) => void }) {
  const parts = text.split(/([A-Za-z][A-Za-z'’-]*)/);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <button
            key={i}
            type="button"
            onClick={() => onWord(p)}
            className={`-mx-0.5 rounded px-0.5 hover:bg-brass/20 ${lookup.has(norm(p)) ? "underline decoration-brass/70 decoration-dotted underline-offset-4" : ""}`}
          >
            {p}
          </button>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function PlayBtn({ onClick, label, big }: { onClick: () => void; label: string; big?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brass to-brass2 text-[#061523] ${big ? "h-12 w-12" : "h-8 w-8"}`}
    >
      <Volume2 size={big ? 22 : 15} />
    </button>
  );
}

function Bold({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/);
  return <>{parts.map((p, i) => (i % 2 ? <strong key={i} className="text-white">{p}</strong> : <span key={i}>{p}</span>))}</>;
}

function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-foam">
      {text.trim().split(/\n\n+/).map((para, i) => {
        const lines = para.split("\n");
        const bullets = lines.filter((l) => l.startsWith("• "));
        const head = lines.filter((l) => !l.startsWith("• "));
        return (
          <div key={i}>
            {head.map((l, k) => <p key={k} className="leading-relaxed"><Bold text={l} /></p>)}
            {bullets.length > 0 && (
              <ul className="mt-1.5 space-y-1 pl-1">
                {bullets.map((l, k) => <li key={k} className="leading-relaxed">• <Bold text={l.slice(2)} /></li>)}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Choices({
  item, picked, onPick, reveal, c,
}: { item: { options: string[]; correct: number; why?: string }; picked: number | undefined; onPick: (k: number) => void; reveal: boolean; c: CourseCopy }) {
  const done = picked !== undefined && reveal;
  return (
    <div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {item.options.map((o, k) => {
          const chosen = picked === k;
          const tone = done
            ? k === item.correct
              ? "border-teal/60 bg-teal/10 text-white"
              : chosen ? "border-coral/50 bg-coral/10 text-white" : "border-white/10 text-mist"
            : chosen ? "border-brass/60 bg-brass/10 text-white" : "border-white/10 text-foam hover:border-white/25";
          return (
            <button key={k} type="button" disabled={done} onClick={() => onPick(k)} className={`rounded-xl border px-3 py-2.5 text-left text-sm ${tone}`}>
              {o}
            </button>
          );
        })}
      </div>
      {done && (
        <p className={`mt-2 flex items-start gap-1.5 text-sm ${picked === item.correct ? "text-teal" : "text-coral"}`}>
          {picked === item.correct ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <XCircle size={16} className="mt-0.5 shrink-0" />}
          <span>{picked === item.correct ? c.right : c.wrong}{item.why ? <span className="text-mist"> — {item.why}</span> : null}</span>
        </p>
      )}
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-white/10 bg-card p-4 sm:p-5">{children}</div>;
}

// ---------- the dialogue ----------

const clock = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** The conversation: play, pause, seek, ±5 s and a slower speed — a lesson, not an exam. */
function DialoguePlayer({ url, lines, c }: { url?: string; lines: { speaker: string; text: string }[]; c: CourseCopy }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [slow, setSlow] = useState(false);

  useEffect(() => { if (ref.current) ref.current.playbackRate = slow ? 0.8 : 1; }, [slow]);

  function toggle() {
    if (!url) {
      stopAll();
      for (const l of lines) browserSay(l.text, slow ? 0.8 : 1);
      return;
    }
    const a = ref.current;
    if (!a) return;
    if (playing) { a.pause(); return; }
    void a.play();
  }
  function seek(t: number) {
    const a = ref.current;
    if (!a || !Number.isFinite(t)) return;
    a.currentTime = Math.max(0, Math.min(dur || a.duration || 0, t));
    setTime(a.currentTime);
  }

  const skip = "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-foam hover:border-brass/50 disabled:opacity-40";
  return (
    <div className="rounded-xl border border-brass/30 bg-brass/5 px-3 py-3 sm:px-4">
      {url && (
        <audio
          ref={ref} src={url} preload="auto"
          onPlay={(e) => { if (current && current !== e.currentTarget) stopAll(); current = e.currentTarget; e.currentTarget.playbackRate = slow ? 0.8 : 1; setPlaying(true); }}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)}
          onDurationChange={(e) => setDur(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        />
      )}
      <div className="flex items-center gap-2 sm:gap-3">
        {url && (
          <button type="button" onClick={() => seek(time - 5)} aria-label={c.back5} title={c.back5} className={skip}>
            <RotateCcw size={15} />
          </button>
        )}
        <button
          type="button" onClick={toggle} aria-label={c.playDialogue}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brass to-brass2 text-[#061523]"
        >
          {playing ? <Pause size={20} /> : <Play size={20} />}
        </button>
        {url && (
          <button type="button" onClick={() => seek(time + 5)} aria-label={c.fwd5} title={c.fwd5} className={skip}>
            <RotateCw size={15} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-white"><Headphones size={15} className="shrink-0 text-brassInk" /> {c.playDialogue}</p>
          {url ? (
            <div className="mt-1 flex items-center gap-2">
              <input
                type="range" min={0} max={dur || 0} step={0.1} value={Math.min(time, dur || 0)}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label={c.seek}
                className="h-1.5 w-full cursor-pointer accent-[rgb(var(--c-brass))]"
              />
              <span className="shrink-0 text-xs tabular-nums text-mist">{clock(time)} / {clock(dur)}</span>
            </div>
          ) : (
            <div className="mt-1.5 h-1.5 rounded-full bg-white/10" />
          )}
        </div>
      </div>
      <div className="mt-2 flex justify-end">
        <button
          type="button" onClick={() => setSlow((s) => !s)}
          className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs ${slow ? "border-brass/60 text-brassInk" : "border-white/15 text-mist"}`}
        >
          <Gauge size={13} /> {slow ? c.normal : c.slower}
        </button>
      </div>
      {!url && <p className="mt-2 text-xs text-mist">{c.noAudio}</p>}
    </div>
  );
}

// ---------- build-the-sentence ----------

function OrderTask({ x, c }: { x: Extract<ExerciseView, { type: "order" }>; c: CourseCopy }) {
  const [chosen, setChosen] = useState<number[]>([]);
  const full = chosen.length === x.words.length;
  const built = chosen.map((i) => x.words[i]).join(" ");
  const clean = (s: string) => s.toLowerCase().replace(/[.!?]/g, "").replace(/\s+/g, " ").trim();
  const ok = full && clean(built) === clean(x.answer);

  return (
    <div>
      <div className={`mt-3 min-h-[3rem] rounded-xl border px-3 py-2.5 text-white ${full ? (ok ? "border-teal/60 bg-teal/10" : "border-coral/50 bg-coral/10") : "border-dashed border-white/20"}`}>
        {built || <span className="text-sm text-mist">…</span>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {x.words.map((w, i) => (
          <button
            key={i} type="button" disabled={chosen.includes(i) || full}
            onClick={() => setChosen((s) => [...s, i])}
            className="rounded-lg border border-white/15 bg-navy2 px-3 py-1.5 text-sm text-foam disabled:opacity-30"
          >
            {w}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {chosen.length > 0 && (
          <button type="button" onClick={() => setChosen([])} className="flex items-center gap-1 text-xs text-mist hover:text-foam">
            <RotateCcw size={13} /> {c.reset}
          </button>
        )}
        {full && (
          <p className={`flex items-start gap-1.5 text-sm ${ok ? "text-teal" : "text-coral"}`}>
            {ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <XCircle size={16} className="mt-0.5 shrink-0" />}
            <span>{ok ? c.right : `${c.wrong}: ${x.answer}.`}{x.hint ? <span className="text-mist"> — {x.hint}</span> : null}</span>
          </p>
        )}
      </div>
    </div>
  );
}

// ---------- a scene with its questions, a rule with its examples ----------

type SayFn = (t: string) => ReactNode;

function DialogueBlock({ d, c, say, showTr, showText, setShowText, ans, setAns, round, tag }: {
  d: DialogueView; c: CourseCopy; say: SayFn; showTr: boolean; showText: boolean; setShowText: (f: (v: boolean) => boolean) => void;
  ans: Record<number, number>; setAns: (f: (s: Record<number, number>) => Record<number, number>) => void; round: number; tag: string;
}) {
  return (
    <>
      <Card>
        <p className="text-xs font-semibold uppercase tracking-wide text-mist">{c.scene}</p>
        <h2 className="mt-1 font-display text-xl font-bold text-white">{d.title}</h2>
        <p className="mt-1 text-sm text-foam">{d.scene}</p>
        <div className="mt-4"><DialoguePlayer url={d.audio} lines={d.lines} c={c} /></div>
        <button type="button" onClick={() => setShowText((v) => !v)} className="mt-3 flex items-center gap-1.5 text-sm text-brassInk">
          {showText ? <EyeOff size={15} /> : <Eye size={15} />} {showText ? c.hideText : c.showText}
        </button>
        {showText && (
          <div className="mt-3 space-y-2">
            {d.lines.map((l, i) => (
              <div key={i}>
                <p className="text-sm leading-relaxed text-foam">
                  <span className="mr-1.5 font-semibold text-brassInk">{l.speaker}:</span>{say(l.text)}
                </p>
                {showTr && l.tr && <p className="mt-0.5 text-xs leading-relaxed text-mist">{l.tr}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>
      <h3 className="pt-2 font-display text-lg font-bold text-white">{c.questions}</h3>
      {d.questions.map((q, i) => (
        <Card key={`${round}-${tag}${i}`}>
          <p className="text-white"><span className="mr-1.5 text-mist">{i + 1}.</span>{q.q}</p>
          <Choices item={q} picked={ans[i]} onPick={(k) => setAns((s) => ({ ...s, [i]: k }))} reveal c={c} />
        </Card>
      ))}
    </>
  );
}

function RuleBlock({ r, c, say, showTr }: { r: RuleView; c: CourseCopy; say: SayFn; showTr: boolean }) {
  return (
    <>
      <Card>
        <h2 className="font-display text-xl font-bold text-white">{r.title}</h2>
        <div className="mt-3"><RichText text={r.body} /></div>
      </Card>
      <Card>
        <p className="text-sm font-semibold text-white">{c.examples}</p>
        <ul className="mt-3 space-y-2.5">
          {r.examples.map((e) => (
            <li key={e.text} className="flex items-start gap-2.5">
              <PlayBtn onClick={() => play(e.text, e.audio)} label={c.listenAll} />
              <div className="pt-1">
                <p className="text-foam">{say(e.text)}</p>
                {showTr && e.tr && <p className="mt-0.5 text-xs text-mist">{e.tr}</p>}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

// ---------- match words to meanings ----------

function MatchTask({ x, c }: { x: Extract<ExerciseView, { type: "match" }>; c: CourseCopy }) {
  // The meanings in a fixed shuffled order (stable per pair list).
  const order = useMemo(() => {
    const idx = x.pairs.map((_, i) => i);
    let seed = x.pairs.reduce((n, p) => n + p.en.length * 7 + p.tr.length, 13);
    for (let i = idx.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = Math.floor((seed / 233280) * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  }, [x.pairs]);
  const [left, setLeft] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [miss, setMiss] = useState<number | null>(null);
  function tryRight(k: number) {
    if (left === null) return;
    if (k === left) { setDone((d) => [...d, k]); setLeft(null); setMiss(null); }
    else { setMiss(k); }
  }
  const all = done.length === x.pairs.length;
  const btn = "w-full rounded-xl border px-3 py-2 text-left text-sm";
  return (
    <div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="space-y-2">
          {x.pairs.map((p, i) => (
            <button key={i} type="button" disabled={done.includes(i)} onClick={() => { setLeft(i); setMiss(null); }}
              className={`${btn} ${done.includes(i) ? "border-teal/50 bg-teal/10 text-white" : left === i ? "border-brass bg-brass/15 text-white" : "border-white/15 text-foam"}`}>
              {p.en}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {order.map((k) => (
            <button key={k} type="button" disabled={done.includes(k)} onClick={() => tryRight(k)}
              className={`${btn} ${done.includes(k) ? "border-teal/50 bg-teal/10 text-white" : miss === k ? "border-coral/50 bg-coral/10 text-white" : "border-white/15 text-foam"}`}>
              {x.pairs[k].tr}
            </button>
          ))}
        </div>
      </div>
      {all ? (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-teal"><CheckCircle2 size={16} /> {c.right}</p>
      ) : (
        done.length > 0 && <button type="button" onClick={() => { setDone([]); setLeft(null); setMiss(null); }} className="mt-2 flex items-center gap-1 text-xs text-mist hover:text-foam"><RotateCcw size={13} /> {c.reset}</button>
      )}
    </div>
  );
}

// ---------- hear and type ----------

function TypeTask({ x, c }: { x: Extract<ExerciseView, { type: "type" }>; c: CourseCopy }) {
  const [val, setVal] = useState("");
  const [shown, setShown] = useState(false);
  const clean = (t: string) => t.toLowerCase().replace(/[’']/g, "'").replace(/[.,!?;:]/g, "").replace(/\s+/g, " ").trim();
  const ok = [x.answer, ...x.alts].some((a) => clean(a) === clean(val));
  return (
    <div>
      <div className="mt-2 flex items-center gap-3">
        <PlayBtn big onClick={() => play(x.say, x.audio)} label={c.listenAll} />
        <p className="text-white">{c.typePrompt}</p>
      </div>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (val.trim()) setShown(true); }}>
        <input
          value={val} onChange={(e) => { setVal(e.target.value); setShown(false); }}
          placeholder={c.typePlaceholder} autoCapitalize="off" autoCorrect="off" spellCheck={false}
          className={`min-w-0 flex-1 rounded-xl border bg-navy2 px-3 py-2.5 text-sm text-white outline-none ${shown ? (ok ? "border-teal/60" : "border-coral/50") : "border-white/15 focus:border-brass/60"}`}
        />
        <button type="submit" className="shrink-0 rounded-xl bg-gradient-to-br from-brass to-brass2 px-4 text-sm font-bold text-[#061523]">{c.check}</button>
      </form>
      {shown && (
        <p className={`mt-2 flex items-start gap-1.5 text-sm ${ok ? "text-teal" : "text-coral"}`}>
          {ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <XCircle size={16} className="mt-0.5 shrink-0" />}
          <span>{ok ? c.right : `${c.wrong}: ${x.answer}`}{x.why ? <span className="text-mist"> — {x.why}</span> : null}</span>
        </p>
      )}
    </div>
  );
}

// ---------- "report a mistake" in a step ----------

function ReportMistake({ slug, step, locale, c }: { slug: string; step: string; locale: Lang; c: CourseCopy }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "rate">("idle");
  useEffect(() => { setOpen(false); setText(""); setState("idle"); }, [step]);
  async function send() {
    if (text.trim().length < 3) return;
    setState("sending");
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
      } catch { /* signed out */ }
      const res = await fetch("/api/english-course", {
        method: "POST", headers,
        body: JSON.stringify({ action: "report", lesson: slug, step, lang: locale, message: text }),
      });
      setState(res.ok ? "sent" : res.status === 429 ? "rate" : "error");
    } catch { setState("error"); }
  }
  if (state === "sent") return <p className="mt-4 text-xs text-teal">{c.reportThanks}</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-4 inline-flex items-center gap-1 text-xs text-mist hover:text-foam">
        <Flag size={12} /> {c.report}
      </button>
    );
  }
  return (
    <div className="mt-4 space-y-2">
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
        {state === "error" && <span className="text-xs text-coral">{c.reportFailed}</span>}
        {state === "rate" && <span className="text-xs text-coral">{c.reportRate}</span>}
      </div>
    </div>
  );
}

// ---------- the lesson ----------

type Picked = { tok: string; w?: WordView } | null;

export default function LessonClient({ lesson, copy: c, locale, pitch }: {
  lesson: LessonView; copy: CourseCopy; locale: Lang;
  /** the trial's subscription pitch: copy, the price and the paid lesson count */
  pitch?: { s: CourseSales; price: string; lessons: number };
}) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<Picked>(null);
  const [showText, setShowText] = useState(false);
  // The translation under English sentences; on by default, remembered per browser.
  const [showTr, setShowTr] = useState(true);
  useEffect(() => {
    try { if (localStorage.getItem("seajobs:course-tr") === "off") setShowTr(false); } catch { /* storage blocked */ }
  }, []);
  function toggleTr() {
    setShowTr((v) => {
      try { localStorage.setItem("seajobs:course-tr", v ? "off" : "on"); } catch { /* storage blocked */ }
      return !v;
    });
  }
  const [dAns, setDAns] = useState<Record<number, number>>({});
  const [d2Ans, setD2Ans] = useState<Record<number, number>>({});
  const [showText2, setShowText2] = useState(false);
  const [xAns, setXAns] = useState<Record<number, number>>({});
  const [tAns, setTAns] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [warn, setWarn] = useState(false);
  const [more, setMore] = useState(false);
  const [round, setRound] = useState(0);
  const runId = useRef<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const lookup = useMemo(() => {
    const m = new Map<string, WordView>();
    for (const w of lesson.words) for (const f of w.forms) m.set(norm(f), w);
    return m;
  }, [lesson.words]);

  const hasTr = lesson.words.some((w) => w.exTr) || lesson.phrases.some((f) => f.tr) || lesson.dialogue.lines.some((l) => l.tr) || lesson.rule.examples.some((e) => e.tr);

  type StepId = "words" | "phrases" | "theory" | "listen" | "grammar" | "practice" | "test";
  const steps: { id: StepId; label: string }[] = [
    { id: "words", label: c.steps[0] },
    ...(lesson.phrases.length ? [{ id: "phrases" as const, label: c.stepPhrases }] : []),
    ...(lesson.theory ? [{ id: "theory" as const, label: c.stepTheory }] : []),
    { id: "listen", label: c.steps[1] },
    { id: "grammar", label: c.steps[2] },
    { id: "practice", label: c.steps[3] },
    { id: "test", label: c.steps[4] },
  ];
  const sid = steps[step]?.id ?? "words";

  // Count the run (anonymous or not) once per visit.
  useEffect(() => {
    let gone = false;
    saveCourseLast(lesson.slug);
    (async () => {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
      } catch { /* signed out */ }
      const source = new URLSearchParams(window.location.search).get("from");
      const res = await fetch("/api/english-course", {
        method: "POST", headers,
        body: JSON.stringify({ action: "start", lesson: lesson.slug, lang: locale, source }),
      }).catch(() => null);
      const j = res ? await res.json().catch(() => null) : null;
      if (!gone && j?.id) runId.current = j.id;
    })();
    return () => { gone = true; stopAll(); };
  }, [lesson.slug, locale]);

  function beacon(action: string, extra: Record<string, unknown> = {}) {
    if (!runId.current) return;
    const body = JSON.stringify({ action, id: runId.current, ...extra });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/english-course", new Blob([body], { type: "application/json" }));
    else void fetch("/api/english-course", { method: "POST", headers: { "Content-Type": "application/json" }, body });
  }

  function onWord(tok: string) {
    const w = lookup.get(norm(tok));
    setPicked({ tok, w });
    // A lesson word's own recording when the tap is the word itself; any other
    // form ("joined") or word is read by the browser.
    const own = w && norm(tok) === w.w.toLowerCase();
    play(tok, own ? w.audio : undefined);
  }

  function go(n: number) {
    stopAll();
    setStep(n);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const score = lesson.test.reduce((n, q, i) => n + (tAns[i] === q.correct ? 1 : 0), 0);
  function checkTest() {
    if (lesson.test.some((_, i) => tAns[i] === undefined)) { setWarn(true); return; }
    setWarn(false);
    setChecked(true);
    const got = lesson.test.reduce((n, q, i) => n + (tAns[i] === q.correct ? 1 : 0), 0);
    beacon("finish", { score: got, total: lesson.test.length });
    saveCourseDone(lesson.slug, Math.round((got / Math.max(1, lesson.test.length)) * 100));
  }

  function again() {
    setDAns({}); setD2Ans({}); setXAns({}); setTAns({}); setChecked(false); setWarn(false); setShowText(false); setShowText2(false);
    setRound((r) => r + 1);
    go(0);
  }

  const pct = Math.round((score / Math.max(1, lesson.test.length)) * 100);
  const verdict = pct >= 85 ? c.great : pct >= 60 ? c.good : c.more;
  const say = (t: string) => <Say text={t} lookup={lookup} onWord={onWord} />;

  return (
    <>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-32 pt-8 sm:px-5">
          <div ref={top} className="scroll-mt-24" />
          <Link href="/english-courses-for-seafarers" className="inline-flex items-center gap-1 text-sm text-mist hover:text-foam">
            <ChevronLeft size={15} /> {c.back}
          </Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brassInk">{trackLine(lesson.track, lesson.audience, locale)} · {lesson.free ? c.free : c.paid}</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">{lesson.title}</h1>

          {/* steps */}
          <nav className="mt-5 flex gap-1.5 overflow-x-auto pb-1">
            {steps.map(({ label: s }, i) => (
              <button
                key={s} type="button" onClick={() => go(i)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${i === step ? "border-brass bg-brass text-[#061523]" : i < step ? "border-brass/40 text-brassInk" : "border-white/15 text-mist"}`}
              >
                {i + 1}. {s}
              </button>
            ))}
          </nav>

          {hasTr && (
            <button type="button" onClick={toggleTr} className="mt-3 flex items-center gap-1.5 text-xs text-brassInk">
              <Languages size={14} /> {showTr ? c.trHide : c.trShow}
            </button>
          )}

          <div className="mt-5 space-y-4">
            {sid === "words" && (
              <>
                <Card>
                  <p className="text-sm font-semibold text-white">{c.goalsTitle}:</p>
                  <ul className="mt-1.5 space-y-1 text-sm text-foam">
                    {lesson.goals.map((g) => <li key={g}>✓ {g}</li>)}
                  </ul>
                  <p className="mt-3 text-xs text-mist">{c.tapHint}</p>
                </Card>
                <div className="grid gap-3 sm:grid-cols-2">
                  {lesson.words.map((w) => (
                    <Card key={w.w}>
                      <div className="flex items-start gap-3">
                        <PlayBtn onClick={() => play(w.w, w.audio)} label={c.listenAll} />
                        <div className="min-w-0">
                          <p className="font-display text-lg font-bold text-white">{w.w}</p>
                          <p className="text-sm text-brassInk">{w.ipa}{w.cyr ? <span className="text-mist"> · {w.cyr}</span> : null}</p>
                          <p className="mt-1 text-sm text-foam">{w.tr}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-start gap-2 border-t border-white/10 pt-3">
                        <button type="button" onClick={() => play(w.ex, w.exAudio)} aria-label={c.example} className="mt-0.5 text-brassInk"><Volume2 size={16} /></button>
                        <div>
                          <p className="text-sm italic text-mist">{say(w.ex)}</p>
                          {showTr && w.exTr && <p className="mt-1 text-xs text-mist/80">{w.exTr}</p>}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </>
            )}

            {sid === "phrases" && (
              <>
                <p className="text-sm text-mist">{c.phrasesIntro}</p>
                <Card>
                  <ul className="divide-y divide-white/10">
                    {lesson.phrases.map((f) => (
                      <li key={f.en} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                        <PlayBtn onClick={() => play(f.en, f.audio)} label={c.listenAll} />
                        <div className="min-w-0 pt-0.5">
                          <p className="font-semibold text-white">{say(f.en)}</p>
                          {showTr && f.tr && <p className="mt-0.5 text-sm text-foam/85">{f.tr}</p>}
                          {f.note && <p className="mt-1 text-xs leading-relaxed text-mist">{f.note}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              </>
            )}

            {sid === "theory" && lesson.theory && (
              <>
                <p className="text-sm text-mist">{c.theoryIntro}</p>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white"><BookOpen size={20} className="text-brassInk" /> {lesson.theory.title}</h2>
                {lesson.theory.sections.map((x, i) => (
                  <Card key={i}>
                    <h3 className="font-display text-lg font-bold text-white">{x.h}</h3>
                    <div className="mt-2"><RichText text={x.body} /></div>
                    {x.tip && (
                      <div className="mt-3 flex items-start gap-2 rounded-xl border border-brass/30 bg-brass/5 px-3 py-2.5 text-sm text-foam">
                        <Lightbulb size={16} className="mt-0.5 shrink-0 text-brassInk" />
                        <span><span className="font-semibold text-brassInk">{c.tip}: </span><Bold text={x.tip} /></span>
                      </div>
                    )}
                  </Card>
                ))}
              </>
            )}

            {sid === "listen" && (
              <>
                <DialogueBlock d={lesson.dialogue} c={c} say={say} showTr={showTr} showText={showText} setShowText={setShowText}
                  ans={dAns} setAns={setDAns} round={round} tag="d" />
                {lesson.dialogue2 && (
                  <>
                    <h2 className="pt-4 font-display text-xl font-bold text-white">{c.moreListening}</h2>
                    <DialogueBlock d={lesson.dialogue2} c={c} say={say} showTr={showTr} showText={showText2} setShowText={setShowText2}
                      ans={d2Ans} setAns={setD2Ans} round={round} tag="e" />
                  </>
                )}
              </>
            )}

            {sid === "grammar" && (
              <>
                <RuleBlock r={lesson.rule} c={c} say={say} showTr={showTr} />
                {lesson.rules.map((r, i) => (
                  <div key={i} className="space-y-4 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-brassInk">{c.moreGrammar}</p>
                    <RuleBlock r={r} c={c} say={say} showTr={showTr} />
                  </div>
                ))}
              </>
            )}

            {sid === "practice" && (
              <>
                <p className="text-sm text-mist">{c.practiceIntro}</p>
                {lesson.exercises.map((x, i) => (
                  <Card key={`${round}-x${i}`}>
                    <p className="text-xs text-mist">{i + 1} / {lesson.exercises.length}</p>
                    {x.type === "listen" && (
                      <>
                        <div className="mt-1 flex items-center gap-3">
                          <PlayBtn big onClick={() => play(x.say, x.audio)} label={c.listenAll} />
                          <p className="text-white">{x.prompt ?? c.listenPrompt}</p>
                        </div>
                        <Choices item={x} picked={xAns[i]} onPick={(k) => setXAns((s) => ({ ...s, [i]: k }))} reveal c={c} />
                      </>
                    )}
                    {x.type === "gap" && (
                      <>
                        <p className="mt-1 text-white">{x.q.split("___").map((part, k, arr) => (
                          <span key={k}>{part}{k < arr.length - 1 && <span className="mx-1 inline-block min-w-[4rem] border-b-2 border-brass/60 text-center text-brassInk">{xAns[i] !== undefined ? x.options[xAns[i]] : " "}</span>}</span>
                        ))}</p>
                        <Choices item={x} picked={xAns[i]} onPick={(k) => setXAns((s) => ({ ...s, [i]: k }))} reveal c={c} />
                      </>
                    )}
                    {x.type === "order" && (
                      <>
                        <p className="mt-1 text-white">{c.orderPrompt}</p>
                        <OrderTask x={x} c={c} />
                      </>
                    )}
                    {x.type === "match" && (
                      <>
                        <p className="mt-1 text-white">{c.matchPrompt}</p>
                        <MatchTask x={x} c={c} />
                      </>
                    )}
                    {x.type === "pick" && (
                      <>
                        <p className="mt-1 text-xs uppercase tracking-wide text-mist">{c.pickPrompt}</p>
                        <p className="mt-1 text-white">{x.q}</p>
                        <Choices item={x} picked={xAns[i]} onPick={(k) => setXAns((s) => ({ ...s, [i]: k }))} reveal c={c} />
                      </>
                    )}
                    {x.type === "type" && <TypeTask x={x} c={c} />}
                  </Card>
                ))}
              </>
            )}

            {sid === "test" && (
              <>
                <p className="text-sm text-mist">{c.testIntro}</p>
                {lesson.test.map((q: ChoiceView, i) => (
                  <Card key={`${round}-t${i}`}>
                    <p className="text-white"><span className="mr-1.5 text-mist">{i + 1}.</span>{q.q}</p>
                    <Choices item={q} picked={tAns[i]} onPick={(k) => !checked && setTAns((s) => ({ ...s, [i]: k }))} reveal={checked} c={c} />
                  </Card>
                ))}
                {!checked && (
                  <div>
                    <button type="button" onClick={checkTest} className="rounded-xl bg-gradient-to-br from-brass to-brass2 px-6 py-3 text-sm font-bold text-[#061523]">
                      {c.checkTest}
                    </button>
                    {warn && <p className="mt-2 text-sm text-coral">{c.unanswered}</p>}
                  </div>
                )}
                {checked && (
                  <div className="rounded-2xl border border-brass/40 bg-gradient-to-br from-brass/15 to-transparent p-5 sm:p-6">
                    <div className="flex items-center gap-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-brass text-2xl font-bold text-white">{pct}%</div>
                      <div>
                        <p className="flex items-center gap-1.5 font-display text-xl font-bold text-white"><Trophy size={20} className="text-brassInk" /> {c.resultTitle}</p>
                        <p className="text-sm text-foam">{c.score.replace("{n}", String(score)).replace("{m}", String(lesson.test.length))}</p>
                        <p className="mt-1 text-sm text-mist">{verdict}</p>
                      </div>
                    </div>
                    <div className="mt-5 border-t border-white/10 pt-4">
                      {lesson.free && pitch ? (
                        <CoursePitch s={pitch.s} price={pitch.price} lessons={pitch.lessons} pct={pct} onCta={() => { if (!more) { setMore(true); beacon("more"); } }} />
                      ) : lesson.free ? (
                        <>
                          {more ? (
                            <p className="flex items-center gap-1.5 text-sm text-teal"><CheckCircle2 size={16} /> {c.thanks}</p>
                          ) : (
                            <button
                              type="button" onClick={() => { setMore(true); beacon("more"); }}
                              className="rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-2.5 text-sm font-bold text-[#061523]"
                            >
                              {c.wantMore}
                            </button>
                          )}
                          <p className="mt-3 text-sm text-mist">{c.subLine}</p>
                        </>
                      ) : null}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link href="/english-courses-for-seafarers" className="rounded-lg border border-white/15 px-4 py-2 text-sm text-foam hover:border-white/30">{c.back}</Link>
                        {lesson.free && !pitch && <Link href="/subscription" className="rounded-lg border border-white/15 px-4 py-2 text-sm text-foam hover:border-white/30">{c.subBtn}</Link>}
                        <Link href="/test-prep?test=marlins&from=course" className="rounded-lg border border-white/15 px-4 py-2 text-sm text-foam hover:border-white/30">{c.marlinsBtn}</Link>
                        <button type="button" onClick={again} className="flex items-center gap-1 rounded-lg border border-white/15 px-4 py-2 text-sm text-foam hover:border-white/30">
                          <RotateCcw size={14} /> {c.again}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <ReportMistake slug={lesson.slug} step={sid} locale={locale} c={c} />

          {/* step navigation */}
          <div className="mt-6 flex items-center justify-between gap-3">
            {step > 0 ? (
              <button type="button" onClick={() => go(step - 1)} className="flex items-center gap-1 rounded-xl border border-white/15 px-4 py-2.5 text-sm text-foam">
                <ChevronLeft size={16} /> {c.prev}
              </button>
            ) : <span />}
            {step < steps.length - 1 && (
              <button type="button" onClick={() => go(step + 1)} className="flex items-center gap-1 rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-2.5 text-sm font-bold text-[#061523]">
                {c.next}: {steps[step + 1].label} <ChevronRight size={16} />
              </button>
            )}
          </div>
          <p className="mt-8 text-xs text-mist">{c.note}</p>
        </main>
        <Footer />
      </div>

      {/* the tapped word */}
      {picked && (
        <div className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-md rounded-2xl border border-brass/40 bg-navy2 p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <PlayBtn
              onClick={() => play(picked.tok, picked.w && norm(picked.tok) === picked.w.w.toLowerCase() ? picked.w.audio : undefined)}
              label={c.listenAll}
            />
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-bold text-white">{picked.w ? picked.w.w : picked.tok}</p>
              {picked.w ? (
                <>
                  <p className="text-sm text-brassInk">{picked.w.ipa}{picked.w.cyr ? <span className="text-mist"> · {picked.w.cyr}</span> : null}</p>
                  <p className="mt-0.5 text-sm text-foam">{picked.w.tr}</p>
                </>
              ) : (
                <p className="text-xs text-mist">{c.browserVoice}</p>
              )}
            </div>
            <button type="button" onClick={() => setPicked(null)} aria-label="close" className="text-mist hover:text-foam"><X size={18} /></button>
          </div>
        </div>
      )}
    </>
  );
}
