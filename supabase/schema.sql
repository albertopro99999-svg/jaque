-- JAQUE Cloud: ejecutar completo en Supabase > SQL Editor.
-- La anon key puede estar en el frontend; RLS protege los datos.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  elo integer not null default 1000 check (elo between 100 and 4000),
  jaqwinn bigint not null default 0 check (jaqwinn >= 0),
  wins integer not null default 0 check (wins >= 0),
  draws integer not null default 0 check (draws >= 0),
  losses integer not null default 0 check (losses >= 0),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_username_lower_uidx on public.profiles (lower(username));
alter table public.profiles enable row level security;
drop policy if exists "Profiles are public to read" on public.profiles;
create policy "Profiles are public to read" on public.profiles for select using (true);
drop policy if exists "Users insert their profile" on public.profiles;
create policy "Users insert their profile" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "Users update their profile" on public.profiles;
create policy "Users update their profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references public.profiles(id) on delete cascade,
  receiver uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  unique(sender, receiver),
  check (sender <> receiver)
);
alter table public.friend_requests enable row level security;
drop policy if exists "Participants read friend requests" on public.friend_requests;
create policy "Participants read friend requests" on public.friend_requests for select
using (auth.uid() = sender or auth.uid() = receiver);
drop policy if exists "Users send friend requests" on public.friend_requests;
create policy "Users send friend requests" on public.friend_requests for insert
with check (auth.uid() = sender and status = 'pending');
drop policy if exists "Receiver responds to requests" on public.friend_requests;
create policy "Receiver responds to requests" on public.friend_requests for update
using (auth.uid() = receiver) with check (auth.uid() = receiver and status in ('accepted','declined'));

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  opponent_name text not null default 'Rival',
  result text not null check (result in ('win','draw','loss')),
  elo_change integer not null default 0,
  played_at timestamptz not null default now()
);
create index if not exists matches_player_played_idx on public.matches(player_id, played_at desc);
alter table public.matches enable row level security;
drop policy if exists "Players read own matches" on public.matches;
create policy "Players read own matches" on public.matches for select using (auth.uid() = player_id);
drop policy if exists "Players insert own matches" on public.matches;
create policy "Players insert own matches" on public.matches for insert with check (auth.uid() = player_id);

create or replace view public.leaderboard
with (security_invoker = true) as
select id, username, elo, wins, draws, losses,
       (wins + draws + losses) as games
from public.profiles
order by elo desc, wins desc;

grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;
revoke insert, update on public.profiles from authenticated;
grant insert (id, username) on public.profiles to authenticated;
grant update (username) on public.profiles to authenticated;
grant select, insert, update on public.friend_requests to authenticated;
grant select, insert on public.matches to authenticated;
grant select on public.leaderboard to anon, authenticated;
