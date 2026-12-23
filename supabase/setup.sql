-- Horn OK Please: run this once in Supabase, under SQL Editor.

-- One row per player: name and the whole save (levels, stars, settings, totals, unfinished level).
create table if not exists public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Player' check (char_length(name) between 1 and 24),
  save jsonb not null default '{}' check (jsonb_typeof(save) = 'object' and pg_column_size(save) < 65536),
  level int generated always as (case when save->>'top' ~ '^[0-9]{1,6}$' then (save->>'top')::int end) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row each time a level is won or lost.
create table if not exists public.plays (
  id uuid primary key,
  player uuid not null references public.players (id) on delete cascade,
  level int not null check (level > 0),
  won boolean not null,
  stars int not null check (stars between 0 and 3),
  seconds int not null check (seconds >= 0),
  moves int not null check (moves >= 0),
  helps int not null check (helps >= 0),
  at timestamptz not null default now()
);
create index if not exists plays_player on public.plays (player);
create index if not exists plays_level on public.plays (level);

create or replace function public.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); new.created_at = old.created_at; return new; end $$;
drop trigger if exists touch on public.players;
create trigger touch before update on public.players for each row execute function public.touch();

-- Players can reach only their own rows. Guests can reach nothing.
alter table public.players enable row level security;
alter table public.plays enable row level security;
revoke all on public.players, public.plays from anon, authenticated;
grant select, insert, update on public.players to authenticated;
grant select, insert on public.plays to authenticated;

drop policy if exists "read own player" on public.players;
drop policy if exists "add own player" on public.players;
drop policy if exists "change own player" on public.players;
drop policy if exists "read own plays" on public.plays;
drop policy if exists "add own plays" on public.plays;
create policy "read own player" on public.players for select to authenticated using ((select auth.uid()) = id);
create policy "add own player" on public.players for insert to authenticated with check ((select auth.uid()) = id);
create policy "change own player" on public.players for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "read own plays" on public.plays for select to authenticated using ((select auth.uid()) = player);
create policy "add own plays" on public.plays for insert to authenticated with check ((select auth.uid()) = player);

-- Lets a player delete their own account. Everything of theirs goes with it.
create or replace function public.delete_me() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
