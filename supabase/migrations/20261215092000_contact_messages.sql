-- Messages from the public contact form (/contact), read in /admin/messages.
-- Anyone may insert (with limits); only staff may read or change them.

create type public.message_status as enum ('new', 'read', 'archived');

create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 1 and 120),
  email      text not null check (length(email) <= 200 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  subject    text not null check (length(trim(subject)) between 1 and 200),
  message    text not null check (length(trim(message)) between 10 and 5000),
  status     public.message_status not null default 'new',
  created_at timestamptz not null default now()
);

create index contact_messages_created_at_idx on public.contact_messages (created_at desc);
create index contact_messages_email_created_idx on public.contact_messages (lower(email), created_at desc);

-- Flood guard: at most 5 messages per email address per hour, 200 per hour overall.
create or replace function private.contact_messages_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.contact_messages
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.contact_messages where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'rate limit: too many messages' using errcode = 'P0001';
  end if;
  new.status := 'new';
  new.created_at := now();
  return new;
end;
$$;

create trigger contact_messages_rate_limit
  before insert on public.contact_messages
  for each row execute function private.contact_messages_rate_limit();

alter table public.contact_messages enable row level security;

grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;

create policy "contact_messages: anyone sends" on public.contact_messages
  for insert to anon, authenticated with check (true);
create policy "contact_messages: staff read" on public.contact_messages
  for select to authenticated using ((select private.is_staff()));
create policy "contact_messages: staff update" on public.contact_messages
  for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "contact_messages: admins delete" on public.contact_messages
  for delete to authenticated using ((select private.is_staff(true)));
