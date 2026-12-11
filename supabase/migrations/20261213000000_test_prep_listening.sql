-- The test trainer's listening part (Marlins "Listening"): short scenes on
-- board or on the radio, voiced by ElevenLabs from /admin/test-prep, each
-- followed by one or two questions in test_questions (clip_id).
--
-- A clip's script is a list of lines: {"speaker":"A","accent":"indian",
-- "gender":"male","text":"..."}; the server picks a voice of that accent and
-- gender from the owner's ElevenLabs account. audio_url is set once the clip
-- is voiced; until then its questions are never handed out.
--
-- Service role only, like test_questions: the transcript is an answer key.
-- The audio itself is public (bucket test-audio), under a random name.
-- Idempotent.

create table if not exists public.test_clips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  script jsonb not null,
  transcript text not null,
  audio_url text,
  audio_path text,
  voiced_at timestamptz,
  voice_error text,
  created_at timestamptz not null default now()
);

alter table public.test_clips enable row level security;
revoke all on public.test_clips from anon, authenticated;

alter table public.test_questions
  add column if not exists clip_id uuid references public.test_clips(id) on delete cascade;
create index if not exists test_questions_clip_idx on public.test_questions (clip_id);

insert into storage.buckets (id, name, public)
values ('test-audio', 'test-audio', true)
on conflict (id) do update set public = true;
