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

-- The purses (server/purse.ts): coupons, gems, levels and everything drawn. A browser shows its key (only a digest is kept); all browsers of one LINE account share a purse.
-- s: the purse, x: what only the server needs (race ticket, counters, what was brought along), v: goes up with every change. r: this browser's last answers by the number of the letter they answer, so that a letter sent twice counts once.
create table if not exists public.bear_purses (id uuid primary key default gen_random_uuid(), v bigint not null default 0, s jsonb not null, x jsonb not null default '{}', line text unique, born timestamptz not null default now(), at timestamptz not null default now());
create table if not exists public.bear_pkeys (h text primary key, purse uuid not null references public.bear_purses(id) on delete cascade, prev uuid, r jsonb not null default '[]', at timestamptz not null default now());
create index if not exists bear_pkeys_purse on public.bear_pkeys (purse);
create table if not exists public.bear_races (id text primary key, win integer not null, lanes jsonb not null, bets jsonb not null, at timestamptz not null default now());
-- Which purse a transfer went to and how many coupons it brought. Those from before were given by the page itself.
alter table public.bear_slips add column if not exists purse uuid, add column if not exists got integer;
alter table public.bear_purses enable row level security; alter table public.bear_pkeys enable row level security; alter table public.bear_races enable row level security;
revoke all on public.bear_purses, public.bear_pkeys, public.bear_races from anon, authenticated;
grant all on public.bear_purses, public.bear_pkeys, public.bear_races to service_role;
create or replace function public.bear_purse_get(p_h text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'v', p.v, 's', p.s, 'x', p.x, 'line', p.line, 'r', k.r, 'prev', k.prev) from public.bear_pkeys k join public.bear_purses p on p.id = k.purse where k.h = p_h $$;
-- Keeps a change, if nobody was quicker (v), together with the answers and the transfers it used: all or nothing.
create or replace function public.bear_purse_put(p_h text, p_id uuid, p_v bigint, p_s jsonb, p_x jsonb, p_r jsonb, p_slips jsonb) returns boolean language plpgsql set search_path = '' as $$
declare q jsonb;
begin
  update public.bear_purses set s = p_s, x = p_x, v = v + 1, at = now() where id = p_id and v = p_v; if not found then return false; end if;
  update public.bear_pkeys set r = p_r, at = now() where h = p_h and purse = p_id; if not found then raise exception 'moved'; end if;
  for q in select * from jsonb_array_elements(p_slips) loop
    update public.bear_slips set purse = p_id, got = (q->>'got')::integer where ref = q->>'ref' and (got is null or (q->>'fix')::boolean) and (purse is null or purse = p_id); if not found then raise exception 'slip'; end if;
  end loop;
  return true;
end $$;
-- A browser's first visit: the purse of its LINE account if there is one, else a new one.
create or replace function public.bear_purse_new(p_h text, p_s jsonb, p_x jsonb, p_line text) returns jsonb language plpgsql set search_path = '' as $$
declare u uuid;
begin
  perform pg_advisory_xact_lock(hashtext('bear_purse')); if exists (select 1 from public.bear_pkeys where h = p_h) then return public.bear_purse_get(p_h); end if;
  if p_line is not null then select id into u from public.bear_purses where line = p_line; end if;
  if u is null then insert into public.bear_purses (s, x, line) values (p_s, p_x, p_line) returning id into u; end if;
  insert into public.bear_pkeys (h, purse) values (p_h, u); return public.bear_purse_get(p_h);
end $$;
-- Signing in with LINE. p_here: this browser's purse becomes the account's (and that of its other browsers); else the browser takes the account's (made from p_s if there is none yet).
create or replace function public.bear_purse_link(p_h text, p_line text, p_here boolean, p_s jsonb, p_x jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare m uuid; u uuid;
begin
  perform pg_advisory_xact_lock(hashtext('bear_purse')); select purse into m from public.bear_pkeys where h = p_h; if m is null then return null; end if; select id into u from public.bear_purses where line = p_line;
  if u = m then return public.bear_purse_get(p_h); end if;
  if p_here then
    if exists (select 1 from public.bear_purses where id = m and line is not null) then return jsonb_build_object('taken', true); end if;
    if u is not null then update public.bear_purses set line = null where id = u; update public.bear_pkeys set purse = m, prev = null where purse = u; end if;
    update public.bear_purses set line = p_line where id = m; update public.bear_pkeys set prev = null where h = p_h;
  else
    if u is null then insert into public.bear_purses (s, x, line) values (p_s, p_x, p_line) returning id into u; end if; update public.bear_pkeys set purse = u, prev = m where h = p_h;
  end if;
  return public.bear_purse_get(p_h);
end $$;
-- Signing out: back to the purse this browser had before, if it had put one aside.
create or replace function public.bear_purse_back(p_h text) returns jsonb language plpgsql set search_path = '' as $$
begin update public.bear_pkeys set purse = prev, prev = null where h = p_h and prev is not null; return public.bear_purse_get(p_h); end $$;
revoke all on function public.bear_purse_get(text), public.bear_purse_put(text, uuid, bigint, jsonb, jsonb, jsonb, jsonb), public.bear_purse_new(text, jsonb, jsonb, text), public.bear_purse_link(text, text, boolean, jsonb, jsonb), public.bear_purse_back(text) from public, anon, authenticated;
grant execute on function public.bear_purse_get(text), public.bear_purse_put(text, uuid, bigint, jsonb, jsonb, jsonb, jsonb), public.bear_purse_new(text, jsonb, jsonb, text), public.bear_purse_link(text, text, boolean, jsonb, jsonb), public.bear_purse_back(text) to service_role;

-- Profiles and hearts (server/card.ts). p: who (digest of the public key, the friend code is its beginning), c: what friends see (name, level, looks), h: hearts received, seen: up to when they have been told.
create table if not exists public.bear_cards (p text primary key, c jsonb not null default '{}', h integer not null default 0, seen timestamptz not null default now(), at timestamptz not null default now());
-- a gave b a heart on day d: once a day for each friend
create table if not exists public.bear_hearts (a text not null, b text not null, d date not null, at timestamptz not null default now(), primary key (a, b, d));
create index if not exists bear_hearts_b on public.bear_hearts (b, at);
alter table public.bear_cards enable row level security; alter table public.bear_hearts enable row level security;
revoke all on public.bear_cards, public.bear_hearts from anon, authenticated; grant all on public.bear_cards, public.bear_hearts to service_role;
create or replace function public.bear_heart(p_a text, p_b text, p_d date) returns jsonb language plpgsql set search_path = '' as $$
declare n integer; t integer;
begin
  perform pg_advisory_xact_lock(hashtext('heart:' || p_a)); select count(*) into t from public.bear_hearts where a = p_a and d = p_d; if t >= 200 then return jsonb_build_object('full', 1); end if;
  insert into public.bear_hearts (a, b, d) values (p_a, p_b, p_d) on conflict do nothing; get diagnostics n = row_count;
  if n = 1 then insert into public.bear_cards (p, h, seen) values (p_b, 1, now() - interval '1 minute') on conflict (p) do update set h = public.bear_cards.h + 1; end if;
  return jsonb_build_object('ok', n, 'h', (select h from public.bear_cards where p = p_b));
end $$;
-- Keeps somebody's own profile and answers who gave them hearts since the last time.
create or replace function public.bear_card(p_p text, p_c jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare s timestamptz; n jsonb; t integer;
begin
  insert into public.bear_cards (p, c) values (p_p, p_c) on conflict do nothing; select seen, h into s, t from public.bear_cards where p = p_p for update;
  select coalesce(jsonb_agg(x.a), '[]') into n from (select a from public.bear_hearts where b = p_p and at > s order by at desc limit 200) x;
  update public.bear_cards set c = p_c, at = now(), seen = case when jsonb_array_length(n) > 0 then clock_timestamp() else seen end where p = p_p; return jsonb_build_object('h', t, 'new', n);
end $$;
revoke all on function public.bear_heart(text, text, date), public.bear_card(text, jsonb) from public, anon, authenticated; grant execute on function public.bear_heart(text, text, date), public.bear_card(text, jsonb) to service_role;
