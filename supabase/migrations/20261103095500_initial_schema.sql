-- =====================================================================
-- Teakadai Politics: initial schema
--
-- Tables: categories, articles, tags, article_tags, videos, staff
-- Security model:
--   * Every table has RLS on.
--   * Anonymous visitors can only READ published content.
--   * Only rows in public.staff (admin / editor) can WRITE, checked by
--     private.is_staff(); being logged in is not enough.
--   * Helper functions live in the "private" schema, which the Data API
--     does not expose, so they can't be called over REST.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.article_status as enum ('draft', 'published', 'archived');
create type public.content_type as enum ('news', 'analysis', 'opinion');
create type public.staff_role as enum ('admin', 'editor');

-- ---------------------------------------------------------------------
-- Private schema for helpers (not exposed through the Data API)
-- ---------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- Keeps updated_at current on every UPDATE
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Staff: who may manage content. One row per admin/editor auth user.
-- Admins are added by hand (SQL) after they first sign up.
-- ---------------------------------------------------------------------
create table public.staff (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  role         public.staff_role not null default 'editor',
  display_name text,
  created_at   timestamptz not null default now()
);

-- True when the current user is staff (optionally: an admin).
-- security definer so it can read public.staff regardless of that
-- table's own RLS; search_path pinned so it can't be hijacked.
create or replace function private.is_staff(require_admin boolean default false)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff s
    where s.user_id = (select auth.uid())
      and (not require_admin or s.role = 'admin')
  );
$$;

revoke all on function private.is_staff(boolean) from public;
grant execute on function private.is_staff(boolean) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Articles
--   content:      array of typed blocks, the same shape the site renders
--                 (paragraph, heading, list, quote, fact, statement,
--                 chart, timeline)
--   sources:      [{ "label": "...", "url": "..." }]
--   cover_credit: { "author", "license", "sourceUrl" } for photos that
--                 are not the publication's own
-- ---------------------------------------------------------------------
create table public.articles (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           text not null check (length(trim(title)) > 0),
  excerpt         text not null default '',
  content         jsonb not null default '[]'::jsonb check (jsonb_typeof(content) = 'array'),
  content_type    public.content_type not null default 'news',
  category_id     uuid not null references public.categories (id) on delete restrict,
  author_id       uuid references auth.users (id) on delete set null,
  cover_image     text,
  cover_alt       text not null default '',
  cover_credit    jsonb check (cover_credit is null or jsonb_typeof(cover_credit) = 'object'),
  sources         jsonb not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array'),
  seo_title       text,
  seo_description text,
  status          public.article_status not null default 'draft',
  is_featured     boolean not null default false,
  trending_score  integer not null default 0,
  reading_time    integer check (reading_time is null or reading_time > 0),
  published_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- A published article must say when it was published
  constraint articles_published_needs_date check (status <> 'published' or published_at is not null)
);

create index articles_category_idx  on public.articles (category_id);
create index articles_author_idx    on public.articles (author_id);
create index articles_published_idx on public.articles (published_at desc) where status = 'published';
create index articles_featured_idx  on public.articles (published_at desc) where status = 'published' and is_featured;
create index articles_trending_idx  on public.articles (trending_score desc) where status = 'published';

create trigger articles_set_updated_at
  before update on public.articles
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Tags (many-to-many with articles)
-- ---------------------------------------------------------------------
create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (length(trim(name)) > 0),
  slug       text not null unique,
  created_at timestamptz not null default now()
);

create table public.article_tags (
  article_id uuid not null references public.articles (id) on delete cascade,
  tag_id     uuid not null references public.tags (id) on delete cascade,
  primary key (article_id, tag_id)
);

-- The primary key covers lookups by article; this one covers lookups by tag
create index article_tags_tag_idx on public.article_tags (tag_id);

-- ---------------------------------------------------------------------
-- Videos (YouTube). youtube_video_id empty = announced, not yet uploaded.
-- ---------------------------------------------------------------------
create table public.videos (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            text not null check (length(trim(title)) > 0),
  description      text not null default '',
  youtube_video_id text not null default '',
  channel_name     text not null default 'Teakadai Politics',
  thumbnail        text,
  thumbnail_credit jsonb check (thumbnail_credit is null or jsonb_typeof(thumbnail_credit) = 'object'),
  category_id      uuid not null references public.categories (id) on delete restrict,
  duration_label   text,
  is_featured      boolean not null default false,
  is_published     boolean not null default false,
  published_at     timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index videos_category_idx  on public.videos (category_id);
create index videos_published_idx on public.videos (published_at desc) where is_published;

create trigger videos_set_updated_at
  before update on public.videos
  for each row execute function private.set_updated_at();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.staff        enable row level security;
alter table public.categories   enable row level security;
alter table public.articles     enable row level security;
alter table public.tags         enable row level security;
alter table public.article_tags enable row level security;
alter table public.videos       enable row level security;

-- New tables are not exposed automatically in this project, so grant
-- exactly what each role needs; RLS then narrows it row by row.
grant select on public.categories, public.articles, public.tags, public.article_tags, public.videos
  to anon, authenticated;
grant insert, update, delete on public.categories, public.articles, public.tags, public.article_tags, public.videos
  to authenticated;
grant select on public.staff to authenticated;
grant insert, update, delete on public.staff to authenticated;

-- ---- staff -----------------------------------------------------------
-- Staff can see the staff list; a user can always see their own row
-- (so the admin panel can tell whether you are staff).
create policy "staff: read own row or as staff" on public.staff
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));

-- Only admins manage staff
create policy "staff: admins insert" on public.staff
  for insert to authenticated
  with check ((select private.is_staff(true)));
create policy "staff: admins update" on public.staff
  for update to authenticated
  using ((select private.is_staff(true)))
  with check ((select private.is_staff(true)));
create policy "staff: admins delete" on public.staff
  for delete to authenticated
  using ((select private.is_staff(true)));

-- ---- categories -------------------------------------------------------
create policy "categories: public reads active" on public.categories
  for select to anon, authenticated
  using (is_active or (select private.is_staff()));
create policy "categories: staff insert" on public.categories
  for insert to authenticated with check ((select private.is_staff()));
create policy "categories: staff update" on public.categories
  for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "categories: admins delete" on public.categories
  for delete to authenticated using ((select private.is_staff(true)));

-- ---- articles ---------------------------------------------------------
-- The public sees published articles whose publish time has arrived
-- (so scheduling works); staff see everything, drafts included.
create policy "articles: public reads published" on public.articles
  for select to anon, authenticated
  using ((status = 'published' and published_at <= now()) or (select private.is_staff()));
create policy "articles: staff insert" on public.articles
  for insert to authenticated with check ((select private.is_staff()));
create policy "articles: staff update" on public.articles
  for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "articles: admins delete" on public.articles
  for delete to authenticated using ((select private.is_staff(true)));

-- ---- tags -------------------------------------------------------------
create policy "tags: public reads" on public.tags
  for select to anon, authenticated using (true);
create policy "tags: staff insert" on public.tags
  for insert to authenticated with check ((select private.is_staff()));
create policy "tags: staff update" on public.tags
  for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "tags: staff delete" on public.tags
  for delete to authenticated using ((select private.is_staff()));

-- ---- article_tags -----------------------------------------------------
create policy "article_tags: public reads for published articles" on public.article_tags
  for select to anon, authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1 from public.articles a
      where a.id = article_id and a.status = 'published' and a.published_at <= now()
    )
  );
create policy "article_tags: staff insert" on public.article_tags
  for insert to authenticated with check ((select private.is_staff()));
create policy "article_tags: staff delete" on public.article_tags
  for delete to authenticated using ((select private.is_staff()));

-- ---- videos -----------------------------------------------------------
create policy "videos: public reads published" on public.videos
  for select to anon, authenticated
  using (is_published or (select private.is_staff()));
create policy "videos: staff insert" on public.videos
  for insert to authenticated with check ((select private.is_staff()));
create policy "videos: staff update" on public.videos
  for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "videos: admins delete" on public.videos
  for delete to authenticated using ((select private.is_staff(true)));

-- =====================================================================
-- Storage: one public "media" bucket for article and video images.
-- Anyone can view; only staff can upload, replace or delete.
-- Images only, at most 5 MB each.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

-- Public files are served by URL without a policy; listing them (admin
-- media picker) needs this one.
create policy "media: staff list" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (select private.is_staff()));
create policy "media: staff upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select private.is_staff()));
create policy "media: staff update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select private.is_staff()))
  with check (bucket_id = 'media' and (select private.is_staff()));
create policy "media: staff delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select private.is_staff()));
