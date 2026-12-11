import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { ArrowRight, GraduationCap, ChevronRight } from "lucide-react";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getServerSupabase } from "@/lib/supabase/admin";
import { pageAll } from "@/lib/pageAll";
import { canonicalUrl, hreflangAlternates, OG_LOCALE, alternateOgLocales, DEFAULT_OG_IMAGE } from "@/lib/seo";
import type { Lang } from "@/lib/langs";
import { TOPICS } from "@/lib/testPrepTopics";
import { FULL_SIZE, SAMPLE_SIZE } from "@/lib/testPrep";
import { explanationFor } from "@/lib/testPrepTranslate";
import {
  LANDING_COPY, TEST_LANDINGS, fillCopy, rankEn, rankLocal, rankLocalShort, testLandingBySlug, type TestLanding,
} from "@/lib/testPrepLandings";

// /test-prep/<slug> — the test trainer's pages for search (lib/testPrepLandings.ts):
// Marlins, CES, and CES per rank. Each shows what is asked, how many questions
// the bank holds, a few sample questions with their answers, and a button into
// the test (/test-prep?…&from=landing:<slug>, counted in test_runs). Only these
// few samples carry answers; the test itself never sends them before the end.

export const revalidate = 86400;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => TEST_LANDINGS.map((l) => ({ locale, slug: l.slug })));
}

type Row = {
  id: string; topic: string; question: string; options: string[]; correct: number;
  explanation: string | null; clip_id: string | null; explanation_i18n: Record<string, string> | null;
};

/** The live questions a page is about (a rank's, every CES one, or Marlins without unvoiced listening). */
async function loadBank(l: TestLanding): Promise<Row[]> {
  const db = getServerSupabase();
  const rows = await pageAll<Row>((f, t) => {
    let q = db
      .from("test_questions")
      .select("id, topic, question, options, correct, explanation, explanation_i18n, clip_id")
      .eq("status", "live")
      .eq("test", l.test);
    if (l.rank) q = q.contains("ranks", [l.rank]);
    return q.order("id").range(f, t);
  });
  if (l.test !== "marlins") return rows;
  const { data: clips, error } = await db.from("test_clips").select("id").not("audio_url", "is", null);
  if (error) throw new Error(error.message);
  const voiced = new Set((clips ?? []).map((c: { id: string }) => c.id));
  return rows.filter((r) => !r.clip_id || voiced.has(r.clip_id));
}

function titles(l: TestLanding, lang: Lang, n: number, topics: string) {
  const c = LANDING_COPY[lang] ?? LANDING_COPY.en;
  if (l.test === "marlins") return { title: c.marlinsTitle, h1: c.marlinsH1, lede: fillCopy(c.marlinsLede, { n }) };
  if (!l.rank) return { title: c.cesTitle, h1: c.cesH1, lede: fillCopy(c.cesLede, { n }) };
  const v = { rank: rankLocal(l.rank, lang), rankEn: rankEn(l.rank), n, topics };
  // The title already names the English rank, so its local part drops a repeated code.
  const short = rankLocalShort(l.rank, lang);
  const title = lang === "en" || short === rankEn(l.rank) ? fillCopy(c.rankTitle, v).replace(` (${v.rank})`, "") : fillCopy(c.rankTitle, { ...v, rank: short });
  return { title, h1: fillCopy(c.rankH1, v), lede: fillCopy(c.rankLede, v) };
}

const topicLabel = (key: string, lang: Lang) => {
  const t = TOPICS.find((x) => x.key === key);
  return t ? t.label[lang] ?? t.label.en : key;
};

/** Topics with their question counts, largest first. */
function topicCounts(rows: Row[]) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.topic, (m.get(r.topic) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
}

/** Up to five samples, one per topic, never a listening question (it needs its audio). */
function samples(rows: Row[], counts: [string, number][]) {
  const out: Row[] = [];
  for (const [topic] of counts) {
    if (out.length >= 5) break;
    const r = rows.find((x) => x.topic === topic && !x.clip_id);
    if (r) out.push(r);
  }
  return out;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const l = testLandingBySlug(slug);
  if (!hasLocale(routing.locales, locale) || !l) return {};
  const lang = locale as Lang;
  const c = LANDING_COPY[lang] ?? LANDING_COPY.en;
  const { title, h1 } = titles(l, lang, 0, "");
  const description = `${h1}. ${c.desc}`;
  const path = `/test-prep/${slug}`;
  return {
    title,
    description,
    openGraph: {
      images: [DEFAULT_OG_IMAGE], title, description, type: "website", siteName: "SeaJobs.pro",
      locale: OG_LOCALE[locale], alternateLocale: alternateOgLocales(locale),
    },
    twitter: { card: "summary_large_image", title, description },
    alternates: { canonical: canonicalUrl(path, locale), languages: hreflangAlternates(path) },
  };
}

export default async function TestLandingPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const l = testLandingBySlug(slug);
  if (!hasLocale(routing.locales, locale) || !l) notFound();
  const lang = locale as Lang;
  const c = LANDING_COPY[lang] ?? LANDING_COPY.en;

  const rows = await loadBank(l);
  const counts = topicCounts(rows);
  const topicList = counts.slice(0, 6).map(([k]) => topicLabel(k, lang)).join(", ");
  const { h1, lede } = titles(l, lang, rows.length, topicList);
  const picks = samples(rows, counts);

  const qs = new URLSearchParams({ test: l.test, ...(l.rank ? { rank: l.rank } : {}), from: `landing:${slug}` });
  const startHref = `/test-prep?${qs}`;
  const LETTERS = ["A", "B", "C", "D"];

  // The sample questions as a quiz, with the answers the page shows.
  const jsonLd = picks.length
    ? {
        "@context": "https://schema.org",
        "@type": "Quiz",
        name: h1,
        about: l.test === "marlins" ? "Maritime English (Marlins test practice)" : `CES test practice${l.rank ? ` for ${rankEn(l.rank)}` : ""}`,
        inLanguage: "en",
        hasPart: picks.map((p) => ({
          "@type": "Question",
          eduQuestionType: "Multiple choice",
          text: p.question,
          suggestedAnswer: p.options.filter((_, k) => k !== p.correct).map((o) => ({ "@type": "Answer", text: o })),
          acceptedAnswer: { "@type": "Answer", text: p.options[p.correct] },
        })),
      }
    : null;

  const others = TEST_LANDINGS.filter((x) => x.slug !== slug);
  const nameOf = (x: TestLanding) => (x.test === "marlins" ? "Marlins" : x.rank ? rankLocal(x.rank, lang) : "CES");

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
        <div>
          <nav className="flex items-center gap-1 text-xs text-mist">
            <Link href="/test-prep" className="hover:text-foam">{c.crumbs}</Link>
            <ChevronRight size={12} />
            <span className="text-foam">{l.test === "marlins" ? "Marlins" : l.rank ? `CES · ${rankEn(l.rank)}` : "CES"}</span>
          </nav>

          <h1 className="mt-3 flex items-start gap-2 font-display text-3xl font-semibold text-white">
            <GraduationCap size={28} className="mt-1 shrink-0 text-brassInk" /> {h1}
          </h1>
          <p className="mt-3 leading-relaxed text-foam">{lede}</p>
          <p className="mt-2 text-sm leading-relaxed text-mist">{fillCopy(c.how, { sample: SAMPLE_SIZE, full: FULL_SIZE })}</p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href={startHref} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-6 py-3 text-sm font-bold text-[#061523]">
              {c.start} <ArrowRight size={16} />
            </Link>
            <span className="text-xs text-mist">{fillCopy(c.startNote, { sample: SAMPLE_SIZE })}</span>
          </div>

          {counts.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-semibold text-white">{c.topicsTitle}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {counts.map(([k, n]) => (
                  <li key={k} className="rounded-full border border-white/10 bg-card px-3 py-1 text-sm text-foam">
                    {topicLabel(k, lang)} <span className="text-mist">· {n}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {picks.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-semibold text-white">{c.sampleTitle}</h2>
              <p className="mt-1 text-sm text-mist">{c.sampleNote}</p>
              <ol className="mt-4 space-y-4">
                {picks.map((p, i) => (
                  <li key={p.id} className="rounded-2xl border border-white/10 bg-card p-5">
                    <p className="text-xs uppercase tracking-wider text-mist">{topicLabel(p.topic, lang)}</p>
                    <p className="mt-1 whitespace-pre-line text-white"><span className="mr-1.5 text-mist">{i + 1}.</span>{p.question}</p>
                    <ul className="mt-3 space-y-1.5">
                      {p.options.map((o, k) => (
                        <li key={k} className="rounded-lg border border-white/10 px-3 py-2 text-sm text-foam">
                          <span className="mr-2 font-semibold text-mist">{LETTERS[k]}</span>{o}
                        </li>
                      ))}
                    </ul>
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm font-semibold text-brassInk">{c.showAnswer}</summary>
                      <p className="mt-2 text-sm text-teal">{LETTERS[p.correct]}. {p.options[p.correct]}</p>
                      {p.explanation && <p className="mt-1 text-sm leading-relaxed text-mist"><b className="text-foam">{c.why}:</b> {explanationFor(p, lang)}</p>}
                    </details>
                  </li>
                ))}
              </ol>
              <div className="mt-5">
                <Link href={startHref} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-6 py-3 text-sm font-bold text-[#061523]">
                  {c.start} <ArrowRight size={16} />
                </Link>
              </div>
            </section>
          )}

          <section className="mt-10">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-mist">{l.test === "ces" && l.rank ? c.otherRanks : c.otherTests}</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {others.map((x) => (
                <li key={x.slug}>
                  <Link href={`/test-prep/${x.slug}`} className="inline-block rounded-full border border-white/10 px-3 py-1 text-sm text-foam hover:border-brass/40">
                    {x.test === "ces" && x.rank ? `CES · ${nameOf(x)}` : nameOf(x)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <p className="mt-8 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-mist">{c.disclaimer}</p>
        </div>
      </main>
      <Footer />
      </div>
    </>
  );
}
