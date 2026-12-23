-- Article tools for /admin/articles and the public article page:
--   * breaking label with an end time, key points, hand-picked related articles
--   * version history (article_revisions)
--   * per-article daily view counts (article_views) and view-based trending
-- Safe to run on the live database: it only adds things, no content changes.

-- ---------------------------------------------------------------------
-- New article fields
-- ---------------------------------------------------------------------
alter table public.articles
  add column breaking_until timestamptz,
  add column key_points  jsonb  not null default '[]'::jsonb check (jsonb_typeof(key_points) = 'array'),
  add column related_ids uuid[] not null default '{}';

-- ---------------------------------------------------------------------
-- Version history: the previous text is kept whenever the content changes.
-- Written only by the trigger; staff can read it, nobody can edit it.
-- ---------------------------------------------------------------------
create table public.article_revisions (
  id         uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete cascade,
  snapshot   jsonb not null,
  -- When this version was saved (not when it was replaced)
  saved_at   timestamptz not null,
  created_at timestamptz not null default now()
);

create index article_revisions_article_idx on public.article_revisions (article_id, saved_at desc);

create or replace function private.keep_article_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.article_revisions (article_id, snapshot, saved_at)
  values (old.id, to_jsonb(old), old.updated_at);

  -- Keep the latest 30 versions of each article
  delete from public.article_revisions r
  where r.article_id = old.id
    and r.id not in (
      select k.id from public.article_revisions k
      where k.article_id = old.id
      order by k.saved_at desc, k.created_at desc
      limit 30
    );
  return null;
end;
$$;

revoke all on function private.keep_article_revision() from public;

-- Publishing, archiving or featuring alone does not create a version
create trigger articles_keep_revision
  after update on public.articles
  for each row
  when (
    (old.title, old.excerpt, old.content, old.cover_image, old.cover_alt, old.cover_credit,
     old.sources, old.key_points, old.seo_title, old.seo_description)
    is distinct from
    (new.title, new.excerpt, new.content, new.cover_image, new.cover_alt, new.cover_credit,
     new.sources, new.key_points, new.seo_title, new.seo_description)
  )
  execute function private.keep_article_revision();

alter table public.article_revisions enable row level security;
grant select on public.article_revisions to authenticated;
create policy "article_revisions: staff read" on public.article_revisions
  for select to authenticated using ((select private.is_staff()));

-- ---------------------------------------------------------------------
-- Views: one row per article per day (India time). No visitor data is kept.
-- ---------------------------------------------------------------------
create table public.article_views (
  article_id uuid not null references public.articles (id) on delete cascade,
  day        date not null,
  views      integer not null default 0,
  primary key (article_id, day)
);

create index article_views_day_idx on public.article_views (day);

alter table public.article_views enable row level security;
grant select on public.article_views to authenticated;
create policy "article_views: staff read" on public.article_views
  for select to authenticated using ((select private.is_staff()));

-- Visitors can only add one view to a public article, never read or set counts
create or replace function public.record_article_view(p_slug text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.article_views as v (article_id, day, views)
  select a.id, (now() at time zone 'Asia/Kolkata')::date, 1
  from public.articles a
  where a.slug = p_slug
    and a.status in ('published', 'archived')
    and a.published_at <= now()
  on conflict (article_id, day) do update set views = v.views + 1;
$$;

revoke all on function public.record_article_view(text) from public;
grant execute on function public.record_article_view(text) to anon, authenticated;

-- Most-viewed current articles of the last 7 days, best first. Returns the
-- order only, so view numbers stay private to staff.
create or replace function public.trending_article_ids()
returns table (article_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select v.article_id
  from public.article_views v
  join public.articles a on a.id = v.article_id
  where v.day > (now() at time zone 'Asia/Kolkata')::date - 7
    and a.status = 'published'
    and a.published_at <= now()
  group by v.article_id, a.published_at
  order by sum(v.views) desc, a.published_at desc
  limit 20;
$$;

revoke all on function public.trending_article_ids() from public;
grant execute on function public.trending_article_ids() to anon, authenticated;

-- Totals for the admin list. Runs as the caller, so RLS limits it to staff.
create or replace function public.article_view_totals()
returns table (article_id uuid, total bigint, last_7_days bigint)
language sql
stable
set search_path = ''
as $$
  select v.article_id,
         sum(v.views)::bigint,
         coalesce(sum(v.views) filter (where v.day > (now() at time zone 'Asia/Kolkata')::date - 7), 0)::bigint
  from public.article_views v
  group by v.article_id;
$$;

revoke all on function public.article_view_totals() from public, anon;
grant execute on function public.article_view_totals() to authenticated;
