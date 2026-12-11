-- Ticket the Techie: leaderboard + "SF Neighborhood Enforcement War" totals.
-- Idempotent: safe to run more than once (SQL editor or migration).

-- ---------------------------------------------------------------- tables

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid(),
  initials text not null check (char_length(initials) between 1 and 3),
  neighborhood text not null check (
    neighborhood in ('Presidio', 'Mission', 'North Beach', 'SoMa', 'Hayes Valley', 'Castro')
  ),
  score int not null check (score >= 0 and score <= 50000),
  tickets_landed int not null check (tickets_landed >= 0 and tickets_landed <= 300)
);

create index if not exists scores_top_idx on public.scores (score desc, created_at);

create table if not exists public.city_totals (
  neighborhood text primary key,
  total_score bigint not null default 0,
  total_tickets bigint not null default 0
);

insert into public.city_totals (neighborhood)
values ('Presidio'), ('Mission'), ('North Beach'), ('SoMa'), ('Hayes Valley'), ('Castro')
on conflict do nothing;

-- ------------------------------------------------------- access control

alter table public.scores enable row level security;
alter table public.city_totals enable row level security;

grant select on public.scores, public.city_totals to anon, authenticated;
grant insert on public.scores to anon, authenticated;

drop policy if exists "Scores are public" on public.scores;
create policy "Scores are public"
  on public.scores for select
  to anon, authenticated
  using (true);

-- Anonymous sign-ins carry a real auth.uid(), so every player can post only as themselves.
drop policy if exists "Players post their own scores" on public.scores;
create policy "Players post their own scores"
  on public.scores for insert
  to anon, authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "City totals are public" on public.city_totals;
create policy "City totals are public"
  on public.city_totals for select
  to anon, authenticated
  using (true);

-- No insert/update/delete policy on city_totals: only the trigger below writes to it.

-- ------------------------------------------------- neighborhood totals

create or replace function public.bump_city_totals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A single upsert: the row lock makes concurrent score inserts add up correctly.
  insert into public.city_totals as t (neighborhood, total_score, total_tickets)
  values (new.neighborhood, new.score, new.tickets_landed)
  on conflict (neighborhood) do update
    set total_score = t.total_score + excluded.total_score,
        total_tickets = t.total_tickets + excluded.total_tickets;
  return new;
end;
$$;

revoke execute on function public.bump_city_totals() from public, anon, authenticated;

drop trigger if exists scores_bump_city_totals on public.scores;
create trigger scores_bump_city_totals
  after insert on public.scores
  for each row execute function public.bump_city_totals();

-- ------------------------------------------------------------- realtime

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'scores'
  ) then
    alter publication supabase_realtime add table public.scores;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'city_totals'
  ) then
    alter publication supabase_realtime add table public.city_totals;
  end if;
end;
$$;
