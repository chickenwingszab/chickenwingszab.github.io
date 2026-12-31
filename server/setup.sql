-- Run once in the SQL editor of Supabase. Only the function "line" may touch these tables.
create table if not exists public.bear_players (id text primary key, v bigint not null default 0, d text, prev text, at timestamptz not null default now());
create table if not exists public.bear_tokens (h text primary key, id text not null references public.bear_players(id) on delete cascade, at timestamptz not null default now());
alter table public.bear_players enable row level security;
alter table public.bear_tokens enable row level security;
revoke all on public.bear_players, public.bear_tokens from anon, authenticated;
grant all on public.bear_players, public.bear_tokens to service_role;
-- For the function "slip": every transfer counts once.
create table if not exists public.bear_slips (ref text primary key, id text not null, baht integer not null, ok boolean not null default false, paid timestamptz, at timestamptz not null default now());
alter table public.bear_slips enable row level security;
revoke all on public.bear_slips from anon, authenticated;
grant all on public.bear_slips to service_role;
-- Who paid, with the picture of the slip: locked for the owner's key, so that nobody else can read it. own: saved by the owner's page itself.
create table if not exists public.bear_boxes (id text primary key, box text not null, own boolean not null default false, at timestamptz not null default now());
alter table public.bear_boxes enable row level security;
revoke all on public.bear_boxes from anon, authenticated;
grant all on public.bear_boxes to service_role;
