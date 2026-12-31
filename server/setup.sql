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

-- Players' names (server/name.ts): one player each, big or small letters and spaces make no difference; free again after 60 days without a visit.
create table if not exists public.bear_names (k text primary key, who text not null unique, name text not null, at timestamptz not null default now());
alter table public.bear_names enable row level security;
revoke all on public.bear_names from anon, authenticated;
grant all on public.bear_names to service_role;
create or replace function public.bear_name(p_k text, p_who text, p_name text) returns boolean language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('bear_name'));
  if exists (select 1 from public.bear_names where k = p_k and who <> p_who and at > now() - interval '60 days') then return false; end if;
  delete from public.bear_names where k = p_k or who = p_who;
  insert into public.bear_names (k, who, name) values (p_k, p_who, p_name);
  return true;
end $$;
revoke all on function public.bear_name(text, text, text) from public, anon, authenticated;
grant execute on function public.bear_name(text, text, text) to service_role;
