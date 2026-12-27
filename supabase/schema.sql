-- ============================================================================
-- Granny Awards (Lightweight Yearly Edition) — Supabase Schema
-- 투표 테이블 없이 초경량 구성 (회차, 부문, 후보/수상작, 설정)
-- ============================================================================

create table if not exists public.granny_settings (
  id text primary key default 'main',
  active_edition_id text not null default 'ed-8',
  updated_at timestamptz not null default now()
);

create table if not exists public.granny_editions (
  id text primary key,
  number int not null,
  year int not null,
  title text not null,
  tagline text default '',
  event_date text default '',
  location text default '',
  reveal_at text default '',
  manual_reveal boolean not null default false,
  status text not null default 'open' check (status in ('open', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.granny_categories (
  id text primary key,
  name text not null,
  icon text not null default '🏆',
  description text default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.granny_entries (
  id text primary key,
  edition_id text not null references public.granny_editions(id) on delete cascade,
  category_id text not null references public.granny_categories(id) on delete cascade,
  title text not null,
  subtitle text default '',
  submitted_by text not null default '익명',
  comment text default '',
  image_url text default '',
  link_url text default '',
  youtube_title text default '',
  award_type text not null default 'best',
  custom_category text default '',
  is_winner boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_granny_entries_edition on public.granny_entries(edition_id);

alter table public.granny_settings enable row level security;
alter table public.granny_editions enable row level security;
alter table public.granny_categories enable row level security;
alter table public.granny_entries enable row level security;

drop policy if exists "public_all_settings" on public.granny_settings;
create policy "public_all_settings" on public.granny_settings for all using (true) with check (true);

drop policy if exists "public_all_editions" on public.granny_editions;
create policy "public_all_editions" on public.granny_editions for all using (true) with check (true);

drop policy if exists "public_all_categories" on public.granny_categories;
create policy "public_all_categories" on public.granny_categories for all using (true) with check (true);

drop policy if exists "public_all_entries" on public.granny_entries;
create policy "public_all_entries" on public.granny_entries for all using (true) with check (true);

-- anon / authenticated 역할에 테이블 권한 명시 부여
grant usage on schema public to anon, authenticated;
grant all on table
  public.granny_settings,
  public.granny_editions,
  public.granny_categories,
  public.granny_entries
to anon, authenticated;

do $$
begin
  alter publication supabase_realtime add table public.granny_settings;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.granny_editions;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.granny_categories;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.granny_entries;
exception when duplicate_object then null;
end $$;
