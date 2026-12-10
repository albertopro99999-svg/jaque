-- JAQUE Cloud: server-owned ranked match ledger.
-- Client roles cannot create or modify ranked matches or their moves.
-- A trusted Edge Function must validate the complete move sequence before finalizing Elo.

create table if not exists public.ranked_matches (
  id uuid primary key default gen_random_uuid(),
  white_player_id uuid not null references auth.users(id) on delete restrict,
  black_player_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'completed', 'aborted')),
  initial_fen text not null default 'startpos',
  current_fen text,
  pgn text,
  result text check (result in ('1-0', '0-1', '1/2-1/2')),
  termination text check (termination in ('checkmate', 'stalemate', 'resignation', 'agreement', 'timeout', 'aborted')),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  check (white_player_id <> black_player_id),
  check (
    (status = 'completed' and result is not null and finished_at is not null)
    or status <> 'completed'
  )
);

create index if not exists ranked_matches_white_created_idx
  on public.ranked_matches (white_player_id, created_at desc);
create index if not exists ranked_matches_black_created_idx
  on public.ranked_matches (black_player_id, created_at desc);

create table if not exists public.ranked_match_moves (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.ranked_matches(id) on delete cascade,
  ply integer not null check (ply > 0),
  player_id uuid not null references auth.users(id) on delete restrict,
  san text not null,
  uci text not null,
  fen_after text not null,
  created_at timestamptz not null default now(),
  unique (match_id, ply)
);

create index if not exists ranked_match_moves_match_ply_idx
  on public.ranked_match_moves (match_id, ply);

alter table public.ranked_matches enable row level security;
alter table public.ranked_match_moves enable row level security;

-- No browser access: only trusted server-side code using service_role may read/write.
revoke all on public.ranked_matches from anon, authenticated;
revoke all on public.ranked_match_moves from anon, authenticated;
grant all on public.ranked_matches to service_role;
grant all on public.ranked_match_moves to service_role;
