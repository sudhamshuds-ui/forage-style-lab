-- Community: the dishes people share from the kitchen (src/kitchen/community.ts).
-- Anybody may read the ones that are not hidden. Nobody writes to the table directly: sharing and taking
-- back go through the two functions below, which check everything.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  shared_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 40),
  nickname text not null check (char_length(nickname) between 2 and 20),
  ingredients text[] not null check (cardinality(ingredients) between 1 and 3),
  course text not null check (course in ('Starter', 'Main', 'Dessert', 'Snack')),
  taste text not null check (taste in ('Savoury', 'Sweet', 'Both')),
  wild smallint not null check (wild between 0 and 100),
  attempt integer not null check (attempt between 0 and 1000000),
  room text not null check (room ~ '^[a-z-]{0,24}$'),
  -- Tick this in the table editor and the dish is gone from Community.
  hidden boolean not null default false,
  -- Whose it is: a fingerprint of a random number only that person's browser knows. Never readable from outside.
  hand text not null,
  unique (hand, ingredients, course, taste, wild, attempt)
);
create index dishes_newest on public.dishes (shared_at desc) where not hidden;

alter table public.dishes enable row level security;
create policy "Anybody sees what is not hidden" on public.dishes for select to anon, authenticated using (not hidden);
revoke all on public.dishes from anon, authenticated;
grant select (id, shared_at, name, nickname, ingredients, course, taste, wild, attempt, room) on public.dishes to anon, authenticated;

-- Words that may not be in a name or a nickname. `anywhere`: not even inside another word.
create table private.words (word text primary key, anywhere boolean not null default false);
-- Who shared how often lately (rows older than a day are thrown away).
create table private.shares (at timestamptz not null default now(), hand text not null);
create index shares_at on private.shares (at);

create function private.unkind(said text) returns boolean
language sql stable set search_path = '' as $$
  with plain as (select translate(lower(normalize(said, NFKD)), '013457@$!', 'oieastasi') as t),
  parts as (select t, regexp_replace(t, '[^a-z]+', '', 'g') as squashed, regexp_split_to_array(t, '[^a-z]+') as list from plain)
  select exists (
    select 1 from private.words w, parts p
    where w.word = any (p.list) or w.word = p.squashed or (w.anywhere and strpos(p.squashed, w.word) > 0)
  );
$$;

create function public.share_dish(
  p_hand uuid, p_name text, p_nickname text, p_ingredients text[], p_course text, p_taste text, p_wild integer, p_attempt integer, p_room text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_hand text := encode(sha256(convert_to(p_hand::text, 'UTF8')), 'hex');
  v_name text := btrim(regexp_replace(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g'), '\s+', ' ', 'g'));
  v_nickname text := btrim(regexp_replace(regexp_replace(coalesce(p_nickname, ''), '[[:cntrl:]<>]', '', 'g'), '\s+', ' ', 'g'));
  v_id uuid;
begin
  if p_hand is null or char_length(v_name) not between 1 and 40 or char_length(v_nickname) not between 2 and 20
    or coalesce(cardinality(p_ingredients), 0) not between 1 and 3
    or exists (select 1 from unnest(p_ingredients) i where i is null or i !~ '^[a-z-]{2,24}$')
    or (select count(distinct i) from unnest(p_ingredients) i) <> cardinality(p_ingredients)
  then raise exception 'dish'; end if;
  -- No addresses and no numbers to call.
  if (v_name || ' ' || v_nickname) ~* '(https?:|www\.|[a-z0-9]\.(com|net|org|io|co|me|app|xyz|ru|link)\y|@[a-z0-9]|\d[\d .-]{6,}\d)' or private.unkind(v_name) or private.unkind(v_nickname)
  then raise exception 'words'; end if;

  -- One you share already only takes its new name.
  update public.dishes set name = v_name, nickname = v_nickname
    where hand = v_hand and ingredients = p_ingredients and course = p_course and taste = p_taste and wild = p_wild and attempt = p_attempt
    returning id into v_id;
  if v_id is not null then return v_id; end if;

  -- One at a time from here, so that the counting is right.
  perform pg_advisory_xact_lock(7261);
  delete from private.shares where at < now() - interval '1 day';
  if (select count(*) from private.shares where hand = v_hand) >= 20
    or (select count(*) from private.shares where at > now() - interval '1 hour') >= 120
  then raise exception 'limit'; end if;
  insert into private.shares (hand) values (v_hand);
  insert into public.dishes (name, nickname, ingredients, course, taste, wild, attempt, room, hand)
    values (v_name, v_nickname, p_ingredients, p_course, p_taste, p_wild, p_attempt, coalesce(p_room, ''), v_hand)
    returning id into v_id;
  return v_id;
exception when check_violation or not_null_violation then raise exception 'dish';
end;
$$;

create function public.unshare_dish(p_hand uuid, p_id uuid) returns boolean
language sql security definer set search_path = '' as $$
  with gone as (delete from public.dishes where id = p_id and hand = encode(sha256(convert_to(p_hand::text, 'UTF8')), 'hex') returning 1)
  select exists (select 1 from gone);
$$;

revoke all on function private.unkind(text) from public, anon, authenticated;
revoke all on function public.share_dish(uuid, text, text, text[], text, text, integer, integer, text) from public;
revoke all on function public.unshare_dish(uuid, uuid) from public;
grant execute on function public.share_dish(uuid, text, text, text[], text, text, integer, integer, text) to anon, authenticated;
grant execute on function public.unshare_dish(uuid, uuid) to anon, authenticated;
