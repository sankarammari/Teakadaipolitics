-- Archived articles stay public (old links keep working) but leave the main
-- feeds: the site lists them only on /archive. Drafts remain staff-only.

drop policy "articles: public reads published" on public.articles;
create policy "articles: public reads published and archived" on public.articles
  for select to anon, authenticated
  using (
    (status in ('published', 'archived') and published_at is not null and published_at <= now())
    or (select private.is_staff())
  );

drop policy "article_tags: public reads for published articles" on public.article_tags;
create policy "article_tags: public reads for public articles" on public.article_tags
  for select to anon, authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1 from public.articles a
      where a.id = article_id
        and a.status in ('published', 'archived')
        and a.published_at is not null
        and a.published_at <= now()
    )
  );

create index articles_archived_idx on public.articles (published_at desc) where status = 'archived';
