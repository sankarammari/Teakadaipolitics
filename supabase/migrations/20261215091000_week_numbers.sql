-- Homepage "இந்த வாரம் எண்களில்" cards, edited in /admin/numbers by any staff.
-- When the table is empty the site falls back to src/data/numbers.ts.

create table public.week_numbers (
  id           uuid primary key default gen_random_uuid(),
  value        numeric not null,
  decimals     smallint not null default 0 check (decimals between 0 and 3),
  prefix       text not null default '',
  suffix       text not null default '',
  label        text not null check (length(trim(label)) > 0),
  article_slug text not null default '',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger week_numbers_set_updated_at
  before update on public.week_numbers
  for each row execute function private.set_updated_at();

alter table public.week_numbers enable row level security;

grant select on public.week_numbers to anon, authenticated;
grant insert, update, delete on public.week_numbers to authenticated;

create policy "week_numbers: public reads" on public.week_numbers
  for select to anon, authenticated using (true);
create policy "week_numbers: staff insert" on public.week_numbers
  for insert to authenticated with check ((select private.is_staff()));
create policy "week_numbers: staff update" on public.week_numbers
  for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "week_numbers: staff delete" on public.week_numbers
  for delete to authenticated using ((select private.is_staff()));

-- Start from the cards currently in src/data/numbers.ts
insert into public.week_numbers (value, prefix, suffix, label, article_slug, sort_order) values
  (6, '', '', 'புதிய தமிழ்ப் படங்களுக்கு முதல் வாரத்தில் இனி நாளொன்றுக்கு அனுமதிக்கப்படும் காட்சிகள் (முன்பு 5)', 'tamil-films-six-shows-a-day-first-week', 1),
  (3, '', '%', 'அக்டோபரில் தமிழ்நாட்டின் ஜிஎஸ்டி வளர்ச்சி என்று திமுக முன்வைத்த எண் (ஆந்திரம்: 24%)', 'stalin-reverse-gear-gst-growth-row', 2),
  (1110, '₹', ' கோடி', 'பெருந்துறை விழாவில் மகளிர் சுயஉதவிக் குழுக்களுக்கு வழங்கப்பட்ட வங்கிக் கடன்', 'perundurai-shg-bank-loans-rs-1110-crore', 3),
  (69, '', '%', 'சமூகநீதிக் கணக்கெடுப்பு மூலம் சட்ட அடித்தளத்தை வலுப்படுத்த அரசு விரும்பும் இடஒதுக்கீடு', 'social-justice-survey-commission-69-percent-reservation', 4);
