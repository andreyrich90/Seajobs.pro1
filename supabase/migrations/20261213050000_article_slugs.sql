-- Guide and handbook URLs made of the title alone: /ru/guides/<slug>
-- instead of /ru/guides/<slug>-<uuid>. Every slug an article ever had is kept
-- in article_slugs, so an old one (from a title edited later) still resolves
-- and the page redirects it to the current one. news_articles.slugs holds the
-- current slug per language, for building links without a second query.
-- Idempotent. ASCII only: letters outside ASCII are written as U&'' escapes.

alter table public.news_articles add column if not exists slugs jsonb not null default '{}'::jsonb;

create table if not exists public.article_slugs (
  slug text primary key,
  article_id uuid not null references public.news_articles(id) on delete cascade,
  locale text not null,
  created_at timestamptz not null default now()
);
create index if not exists article_slugs_article_idx on public.article_slugs(article_id);

alter table public.article_slugs enable row level security;
drop policy if exists "Public reads slugs of published articles" on public.article_slugs;
create policy "Public reads slugs of published articles" on public.article_slugs
  for select using (exists (select 1 from public.news_articles a where a.id = article_id and a.is_published));
grant select on public.article_slugs to anon, authenticated;

-- The same idea as slugify() in lib/slug.ts (Cyrillic transliterated, Latin
-- diacritics dropped, anything else a hyphen), cut to 80 at a word boundary.
create or replace function public.article_slugify(t text) returns text
language plpgsql immutable set search_path = '' as $$
declare s text;
begin
  s := lower(coalesce(t, ''));
  s := translate(s, U&'\00ab\00bb"\0027\2019`', '');
  s := translate(s, U&'\00e1\00e0\00e2\00e4\00e3\00e5\0101\0103\0105\00e7\0107\010d\010f\0111\00e9\00e8\00ea\00eb\0113\0119\011b\00ed\00ec\00ee\00ef\012b\0142\013e\013a\0144\0148\00f1\00f3\00f2\00f4\00f6\00f5\0151\00f8\0159\0155\015b\0161\0219\015f\0165\021b\0163\00fa\00f9\00fb\00fc\016f\0171\00fd\00ff\017a\017c\017e', 'aaaaaaaaacccddeeeeeeeiiiiilllnnnooooooorrsssstttuuuuuuyyzzz');
  s := replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(s, U&'\0436', 'zh'), U&'\0445', 'kh'), U&'\0446', 'ts'), U&'\0447', 'ch'), U&'\0448', 'sh'), U&'\0449', 'shch'), U&'\044e', 'yu'), U&'\044f', 'ya'), U&'\0454', 'ye'), U&'\0457', 'yi'), U&'\044a', ''), U&'\044c', ''), U&'\00df', 'ss'), U&'\00e6', 'ae'), U&'\0153', 'oe'), U&'\00fe', 'th');
  s := translate(s, U&'\0430\0431\0432\0433\0491\0434\0435\0451\0437\0438\0456\0439\043a\043b\043c\043d\043e\043f\0440\0441\0442\0443\0444\044b\044d', 'abvggdeeziiyklmnoprstufye');
  s := regexp_replace(s, '[^a-z0-9]+', '-', 'g');
  s := regexp_replace(s, '^-+|-+$', '', 'g');
  if length(s) > 80 then
    if substr(s, 81, 1) = '-' or position('-' in left(s, 80)) = 0 then
      s := left(s, 80);
    else
      s := regexp_replace(left(s, 80), '-[^-]*$', '');
    end if;
    s := regexp_replace(s, '-+$', '');
  end if;
  return s;
end $$;

-- Before insert or a title change: a slug for every language with its own
-- title. A language whose slug already comes from the same title keeps it;
-- a slug another article holds gets -2, -3...
create or replace function public.article_slugs_fill() returns trigger
language plpgsql set search_path = '' as $$
declare k text; v text; base text; cand text; n int; cur text;
begin
  if new.title is null or jsonb_typeof(new.title) <> 'object' then return new; end if;
  new.slugs := coalesce(new.slugs, '{}'::jsonb);
  for k, v in select key, value from jsonb_each_text(new.title) loop
    if coalesce(btrim(v), '') = '' then continue; end if;
    base := public.article_slugify(v);
    if base = '' then continue; end if;
    cur := new.slugs ->> k;
    if cur is not null and (cur = base or cur ~ ('^' || base || '-[0-9]+$')) then continue; end if;
    cand := base; n := 1;
    while exists (select 1 from public.article_slugs s where s.slug = cand and s.article_id <> new.id) loop
      n := n + 1; cand := base || '-' || n;
    end loop;
    new.slugs := jsonb_set(new.slugs, array[k], to_jsonb(cand));
  end loop;
  return new;
end $$;

-- After: remember every current slug, so old ones keep resolving.
create or replace function public.article_slugs_keep() returns trigger
language plpgsql set search_path = '' as $$
declare k text; v text;
begin
  for k, v in select key, value from jsonb_each_text(coalesce(new.slugs, '{}'::jsonb)) loop
    insert into public.article_slugs (slug, article_id, locale) values (v, new.id, k)
    on conflict (slug) do nothing;
  end loop;
  return new;
end $$;

drop trigger if exists trg_article_slugs_fill on public.news_articles;
create trigger trg_article_slugs_fill before insert or update of title, slugs on public.news_articles
  for each row execute function public.article_slugs_fill();
drop trigger if exists trg_article_slugs_keep on public.news_articles;
create trigger trg_article_slugs_keep after insert or update of title, slugs on public.news_articles
  for each row execute function public.article_slugs_keep();

-- Backfill, oldest first, so an older article keeps the plain slug when two collide.
do $$
declare r record;
begin
  for r in select id from public.news_articles order by created_at, id loop
    update public.news_articles set slugs = slugs where id = r.id;
  end loop;
end $$;
