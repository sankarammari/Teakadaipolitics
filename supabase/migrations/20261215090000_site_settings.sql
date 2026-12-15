-- Site-wide settings edited in /admin/settings: tagline, description,
-- contact email, social accounts, main menu and an announcement bar.
-- One row (id = 1) holding a jsonb document; the app merges it over the
-- defaults in src/config/site.ts, so a missing key never breaks the site.

create table public.site_settings (
  id         smallint primary key default 1 check (id = 1),
  settings   jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function private.set_updated_at();

insert into public.site_settings (id, settings) values (1, '{}'::jsonb) on conflict do nothing;

alter table public.site_settings enable row level security;

grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;

create policy "site_settings: public reads" on public.site_settings
  for select to anon, authenticated using (true);
create policy "site_settings: admins insert" on public.site_settings
  for insert to authenticated with check ((select private.is_staff(true)));
create policy "site_settings: admins update" on public.site_settings
  for update to authenticated
  using ((select private.is_staff(true)))
  with check ((select private.is_staff(true)));
