// ElevenLabs, for the test trainer's listening clips (test_clips, voiced from
// /admin/test-prep). Server only: the key is ELEVENLABS_API_KEY, a sensitive
// variable in Vercel, never in code or chat.
//
// A clip is voiced with text-to-dialogue (one request, every speaker in it);
// each speaker gets a voice of the accent and gender the script asks for,
// picked from the voices in the owner's account ("My voices" — a voice added
// from the ElevenLabs library shows up here too). When no voice has that
// accent, any of that gender will do, so a clip is never refused for it.

const API = "https://api.elevenlabs.io";
/** Small files: speech needs no more. */
const OUTPUT = "mp3_44100_64";
/** The dialogue model; ElevenLabs' own default for this endpoint. */
const MODEL = "eleven_v3";
/** ElevenLabs keeps one dialogue request reliable up to this many characters. */
export const MAX_CLIP_CHARS = 2000;

export type ClipLine = { speaker: string; accent?: string; gender?: "male" | "female"; text: string };
export type Voice = { voice_id: string; name: string; accent: string; gender: string };

export function elevenKey(): string | null {
  return process.env.ELEVENLABS_API_KEY || null;
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const key = elevenKey();
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "xi-api-key": key, ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) {
    const body = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`ElevenLabs ${res.status}: ${body}`);
  }
  return res;
}

/** Every voice in the account, with the accent and gender from its labels. */
export async function listVoices(): Promise<Voice[]> {
  const out: Voice[] = [];
  let token: string | null = null;
  for (let page = 0; page < 10; page++) {
    const qs = new URLSearchParams({ page_size: "100" });
    if (token) qs.set("next_page_token", token);
    const res = await call(`/v2/voices?${qs}`);
    const j = (await res.json()) as {
      voices?: { voice_id: string; name: string; labels?: Record<string, string> }[];
      has_more?: boolean;
      next_page_token?: string | null;
    };
    for (const v of j.voices ?? []) {
      out.push({
        voice_id: v.voice_id,
        name: v.name,
        accent: (v.labels?.accent ?? "").toLowerCase(),
        gender: (v.labels?.gender ?? "").toLowerCase(),
      });
    }
    if (!j.has_more || !j.next_page_token) break;
    token = j.next_page_token;
  }
  return out;
}

/**
 * A voice per speaker: the asked accent and gender first, then the gender
 * alone, then anything — never the same voice for two speakers while another
 * is free.
 */
export function castVoices(lines: ClipLine[], voices: Voice[]): Map<string, Voice> {
  const cast = new Map<string, Voice>();
  const used = new Set<string>();
  const speakers = [...new Map(lines.map((l) => [l.speaker, l])).values()];
  const fits = (v: Voice, accent?: string, gender?: string) =>
    (!accent || v.accent.includes(accent.toLowerCase())) && (!gender || v.gender === gender);
  const take = (s: ClipLine, pool: Voice[]): boolean => {
    const free = pool.filter((v) => !used.has(v.voice_id));
    if (!free.length) return false;
    const pick = free[Math.floor(Math.random() * free.length)];
    cast.set(s.speaker, pick);
    used.add(pick.voice_id);
    return true;
  };
  // Exact accent matches first, so a speaker whose accent the account lacks
  // cannot take the voice another speaker needs.
  for (const s of speakers) take(s, voices.filter((v) => fits(v, s.accent, s.gender)));
  for (const s of speakers) {
    if (cast.has(s.speaker)) continue;
    if (take(s, voices.filter((v) => fits(v, undefined, s.gender))) || take(s, voices)) continue;
    if (!voices[0]) throw new Error("No voices in the ElevenLabs account");
    cast.set(s.speaker, voices[0]);
  }
  return cast;
}

/** The clip as one MP3. */
export async function voiceDialogue(lines: ClipLine[], cast: Map<string, Voice>): Promise<Buffer> {
  const chars = lines.reduce((n, l) => n + l.text.length, 0);
  if (chars > MAX_CLIP_CHARS) throw new Error(`Clip too long: ${chars} characters`);
  const res = await call(`/v1/text-to-dialogue?output_format=${OUTPUT}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      model_id: MODEL,
      inputs: lines.map((l) => ({ text: l.text, voice_id: cast.get(l.speaker)!.voice_id })),
    }),
  });
  return Buffer.from(await res.arrayBuffer());
}

/** The model for a single word or sentence: steadier than v3 on a few words. */
const TTS_MODEL = "eleven_multilingual_v2";

/** One voice reading a word or a sentence, as one MP3 (the course's words). */
export async function voiceText(text: string, voice: Voice): Promise<Buffer> {
  if (text.length > MAX_CLIP_CHARS) throw new Error(`Text too long: ${text.length} characters`);
  const res = await call(`/v1/text-to-speech/${encodeURIComponent(voice.voice_id)}?output_format=${OUTPUT}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: TTS_MODEL }),
  });
  return Buffer.from(await res.arrayBuffer());
}

/**
 * The narrator for words and example sentences: a British voice of the asked
 * gender when the account has one, the same one every time (by name), so a
 * lesson's words do not change speaker from one to the next.
 */
export function narrator(voices: Voice[], gender: "male" | "female" = "female"): Voice {
  const byName = [...voices].sort((a, b) => a.name.localeCompare(b.name));
  return (
    byName.find((v) => v.accent.includes("british") && v.gender === gender) ??
    byName.find((v) => v.accent.includes("british")) ??
    byName.find((v) => v.gender === gender) ??
    byName[0]
  );
}
