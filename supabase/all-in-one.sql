-- KnotQR: fresh Supabase project, paste ONCE in SQL Editor (order: v1, v2, v3, v4, seed, v5)
-- ===== migration.sql =====
-- KnotQR — Complete Database Migration
-- Paste into Supabase SQL Editor and run once.

-- ========== CAPSULES ==========
create table if not exists capsules (
  id uuid primary key default gen_random_uuid(),
  ciphertext text not null,
  iv text not null,
  lock_type text not null check (lock_type in ('crowd','time','once')),
  crowd_target int check (crowd_target between 2 and 5000),
  unlock_at timestamptz,
  burned boolean not null default false,
  created_at timestamptz not null default now(),
  check (length(ciphertext) < 20000),
  check (lock_type <> 'time'  or unlock_at    is not null),
  check (lock_type <> 'crowd' or crowd_target is not null)
);
alter table capsules enable row level security;

create table if not exists capsule_scans (
  capsule_id uuid references capsules(id) on delete cascade,
  device_id text not null check (length(device_id) between 8 and 64),
  primary key (capsule_id, device_id)
);
alter table capsule_scans enable row level security;

-- Public counter without secrets, for Realtime subscription on Stage Display
create table if not exists capsule_counters (
  id uuid primary key references capsules(id) on delete cascade,
  lock_type text not null,
  scans int not null default 0,
  target int,
  unlock_at timestamptz,
  opened boolean not null default false
);
alter table capsule_counters enable row level security;
drop policy if exists counters_read on capsule_counters;
create policy counters_read on capsule_counters for select using (true);
alter publication supabase_realtime add table capsule_counters;

create or replace function create_capsule(
  p_ciphertext text, p_iv text, p_lock text, p_target int, p_unlock_at timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into capsules(ciphertext, iv, lock_type, crowd_target, unlock_at)
  values (p_ciphertext, p_iv, p_lock,
          case when p_lock = 'crowd' then p_target end,
          case when p_lock = 'time' then p_unlock_at end)
  returning id into v_id;
  insert into capsule_counters(id, lock_type, target, unlock_at)
  values (v_id, p_lock, case when p_lock = 'crowd' then p_target end,
          case when p_lock = 'time' then p_unlock_at end);
  return v_id;
end $$;

-- Scan + unlock attempt. Returns status, and ciphertext only when condition is met.
create or replace function scan_capsule(p_id uuid, p_device text)
returns json language plpgsql security definer set search_path = public as $$
declare c capsules; v_scans int;
begin
  select * into c from capsules where id = p_id;
  if not found then return json_build_object('status','missing'); end if;

  if c.lock_type = 'once' then
    update capsules set burned = true, ciphertext = '' where id = p_id and not burned
      returning iv into c.iv;
    if not found then return json_build_object('status','burned'); end if;
    update capsule_counters set opened = true where id = p_id;
    return json_build_object('status','open','ciphertext', c.ciphertext, 'iv', c.iv);
  end if;

  if c.lock_type = 'crowd' then
    insert into capsule_scans values (p_id, p_device) on conflict do nothing;
    if found then
      update capsule_counters set scans = scans + 1,
             opened = (scans + 1 >= target) or opened
       where id = p_id returning scans into v_scans;
    else
      select scans into v_scans from capsule_counters where id = p_id;
    end if;
    if v_scans >= c.crowd_target then
      return json_build_object('status','open','scans',v_scans,'ciphertext',c.ciphertext,'iv',c.iv);
    end if;
    return json_build_object('status','locked','scans',v_scans,'target',c.crowd_target);
  end if;

  -- time
  if now() >= c.unlock_at then
    update capsule_counters set opened = true where id = p_id and not opened;
    return json_build_object('status','open','ciphertext',c.ciphertext,'iv',c.iv);
  end if;
  return json_build_object('status','locked','unlock_at',c.unlock_at,'server_now',now());
end $$;

-- Read without counting: for waiting phones and Stage Display after unlock. Does not work for 'once'.
create or replace function peek_capsule(p_id uuid)
returns json language sql security definer set search_path = public as $$
  select case
    when c.lock_type = 'crowd' and k.scans >= c.crowd_target
      or c.lock_type = 'time'  and now() >= c.unlock_at
    then json_build_object('status','open','ciphertext',c.ciphertext,'iv',c.iv)
    else json_build_object('status','locked') end
  from capsules c join capsule_counters k on k.id = c.id
  where c.id = p_id;
$$;

grant execute on function create_capsule(text,text,text,int,timestamptz) to anon, authenticated;
grant execute on function scan_capsule(uuid,text) to anon, authenticated;
grant execute on function peek_capsule(uuid) to anon, authenticated;

-- ========== NETWORK (DEGREES OF CONNECTION) ==========
create table if not exists profiles (
  id uuid primary key,
  display_name text not null check (length(display_name) between 1 and 40),
  country text not null check (country ~ '^[A-Z]{2}$'),
  city text,
  code text unique not null default substr(md5(gen_random_uuid()::text), 1, 8),
  created_at timestamptz not null default now()
);
alter table profiles enable row level security;
drop policy if exists profiles_read on profiles;
create policy profiles_read on profiles for select using (true);
drop policy if exists profiles_insert_self on profiles;
create policy profiles_insert_self on profiles for insert with check (id = auth.uid());
drop policy if exists profiles_update_self on profiles;
create policy profiles_update_self on profiles for update using (id = auth.uid());

create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, display_name, country)
  values (new.id,
          left(coalesce(nullif(new.raw_user_meta_data->>'full_name',''),
                        nullif(new.raw_user_meta_data->>'name',''), 'Builder'), 40),
          'MR')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function handle_new_user();

create table if not exists friendships (
  user_a uuid not null references profiles(id) on delete cascade,
  user_b uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
create index if not exists friendships_b on friendships(user_b);
alter table friendships enable row level security;

-- Layer-by-layer BFS, max 6 degrees. Each node expanded once.
create or replace function find_chain(a uuid, b uuid)
returns uuid[] language plpgsql security definer set search_path = public as $$
declare
  frontier uuid[] := array[a];
  visited  uuid[] := array[a];
  parent   jsonb  := '{}';
  nxt uuid[]; step jsonb; path uuid[]; cur uuid; depth int := 0;
begin
  if a = b then return array[a]; end if;
  while depth < 6 and cardinality(frontier) > 0 loop
    depth := depth + 1;
    with nb as (
      select user_a as src, user_b as dst from friendships where user_a = any(frontier)
      union all
      select user_b, user_a from friendships where user_b = any(frontier)
    ), fresh as (
      select distinct on (dst) src, dst from nb where not (dst = any(visited))
    )
    select coalesce(array_agg(dst), '{}'),
           coalesce(jsonb_object_agg(dst::text, src::text), '{}')
      into nxt, step from fresh;
    parent := parent || step;
    if b = any(nxt) then
      path := array[b]; cur := b;
      while cur <> a loop
        cur := (parent ->> cur::text)::uuid;
        path := cur || path;
      end loop;
      return path;
    end if;
    visited := visited || nxt;
    frontier := nxt;
  end loop;
  return null;
end $$;
revoke execute on function find_chain(uuid,uuid) from public, anon, authenticated;

-- Scan a person's code: compute chain BEFORE linking, then link directly without approval.
create or replace function scan_person(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); them uuid; chain uuid[];
begin
  if me is null then raise exception 'auth required'; end if;
  select id into them from profiles where code = p_code;
  if them is null then return json_build_object('status','missing'); end if;
  if them = me then return json_build_object('status','self'); end if;
  chain := find_chain(me, them);
  insert into friendships values (least(me, them), greatest(me, them)) on conflict do nothing;
  return json_build_object(
    'status', 'linked',
    'degrees', case when chain is null then null else cardinality(chain) - 1 end,
    'chain', (select json_agg(json_build_object('name', p.display_name, 'country', p.country, 'city', p.city)
                              order by array_position(chain, p.id))
                from profiles p where p.id = any(chain)));
end $$;
grant execute on function scan_person(text) to authenticated;

create or replace function my_countries()
returns json language sql security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('country', country, 'n', n) order by n desc), '[]')
  from (select p.country, count(*) n from friendships f
        join profiles p on p.id = case when f.user_a = auth.uid() then f.user_b else f.user_a end
        where auth.uid() in (f.user_a, f.user_b) group by p.country) t;
$$;
grant execute on function my_countries() to authenticated;

-- ===== migration_v2.sql =====
-- KnotQR v2 Migration: Multi-Condition Locks + Live Presence (Re-lock on leave)
-- Forward-only migration safe to run on top of v1.

-- 1. Extend capsules & capsule_counters for combined conditions + live presence
alter table capsules
  drop constraint if exists capsules_lock_type_check;
alter table capsules
  add constraint capsules_lock_type_check check (lock_type in ('crowd','time','once','combo'));

alter table capsules
  add column if not exists require_crowd boolean not null default false,
  add column if not exists require_time boolean not null default false,
  add column if not exists require_once boolean not null default false,
  add column if not exists live_presence boolean not null default false;

update capsules
set require_crowd = (lock_type = 'crowd'),
    require_time  = (lock_type = 'time'),
    require_once  = (lock_type = 'once')
where not require_crowd and not require_time and not require_once;

alter table capsule_counters
  add column if not exists require_crowd boolean not null default false,
  add column if not exists require_time boolean not null default false,
  add column if not exists require_once boolean not null default false,
  add column if not exists live_presence boolean not null default false,
  add column if not exists burned boolean not null default false;

update capsule_counters
set require_crowd = (lock_type = 'crowd'),
    require_time  = (lock_type = 'time'),
    require_once  = (lock_type = 'once')
where not require_crowd and not require_time and not require_once;

-- 2. Track last_seen per device for live presence capsules
alter table capsule_scans
  add column if not exists last_seen timestamptz not null default now();

create index if not exists idx_capsule_scans_active
  on capsule_scans (capsule_id, last_seen);

-- 3. Multi-condition capsule creation RPC
create or replace function create_capsule_v2(
  p_ciphertext text,
  p_iv text,
  p_require_crowd boolean,
  p_target int,
  p_require_time boolean,
  p_unlock_at timestamptz,
  p_require_once boolean,
  p_live_presence boolean
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_lock text;
  v_count int;
begin
  v_count := (case when p_require_crowd then 1 else 0 end)
           + (case when p_require_time  then 1 else 0 end)
           + (case when p_require_once  then 1 else 0 end);
  if v_count = 0 then
    raise exception 'At least one lock condition must be enabled';
  end if;

  if p_require_crowd and (p_target is null or p_target < 2 or p_target > 5000) then
    raise exception 'Crowd target must be between 2 and 5000';
  end if;
  if p_require_time and p_unlock_at is null then
    raise exception 'Unlock timestamp is required for time lock';
  end if;

  if v_count > 1 then
    v_lock := 'combo';
  elsif p_require_crowd then
    v_lock := 'crowd';
  elsif p_require_time then
    v_lock := 'time';
  else
    v_lock := 'once';
  end if;

  insert into capsules(
    ciphertext, iv, lock_type, crowd_target, unlock_at,
    require_crowd, require_time, require_once, live_presence
  ) values (
    p_ciphertext, p_iv, v_lock,
    case when p_require_crowd then p_target else null end,
    case when p_require_time  then p_unlock_at else null end,
    p_require_crowd, p_require_time, p_require_once,
    (p_require_crowd and p_live_presence)
  )
  returning id into v_id;

  insert into capsule_counters(
    id, lock_type, target, unlock_at,
    require_crowd, require_time, require_once, live_presence
  ) values (
    v_id, v_lock,
    case when p_require_crowd then p_target else null end,
    case when p_require_time  then p_unlock_at else null end,
    p_require_crowd, p_require_time, p_require_once,
    (p_require_crowd and p_live_presence)
  );

  return v_id;
end $$;

-- 4. Updated scan_capsule supporting combined conditions & live presence
create or replace function scan_capsule(p_id uuid, p_device text)
returns json language plpgsql security definer set search_path = public as $$
declare
  c capsules;
  v_scans int := 0;
  v_crowd_ok boolean;
  v_time_ok boolean;
begin
  select * into c from capsules where id = p_id;
  if not found then
    return json_build_object('status','missing');
  end if;

  if c.burned then
    return json_build_object('status','burned');
  end if;

  if c.require_crowd then
    if c.live_presence then
      -- Upsert active viewer & prune stale viewers (>15s)
      insert into capsule_scans(capsule_id, device_id, last_seen)
      values (p_id, p_device, now())
      on conflict (capsule_id, device_id) do update set last_seen = now();

      delete from capsule_scans
      where capsule_id = p_id and last_seen < now() - interval '15 seconds';

      select count(*)::int into v_scans from capsule_scans where capsule_id = p_id;
    else
      insert into capsule_scans(capsule_id, device_id, last_seen)
      values (p_id, p_device, now())
      on conflict (capsule_id, device_id) do nothing;

      select count(*)::int into v_scans from capsule_scans where capsule_id = p_id;
    end if;

    update capsule_counters
    set scans = v_scans,
        opened = (
          (not c.require_crowd or v_scans >= c.crowd_target)
          and (not c.require_time or now() >= c.unlock_at)
        )
    where id = p_id;
  end if;

  v_crowd_ok := (not c.require_crowd) or (v_scans >= c.crowd_target);
  v_time_ok  := (not c.require_time)  or (now() >= c.unlock_at);

  if v_crowd_ok and v_time_ok then
    if c.require_once then
      update capsules
      set burned = true, ciphertext = ''
      where id = p_id and not burned
      returning iv into c.iv;

      if not found then
        return json_build_object('status','burned');
      end if;

      update capsule_counters set opened = true, burned = true where id = p_id;
      return json_build_object(
        'status', 'open',
        'scans', v_scans,
        'target', c.crowd_target,
        'ciphertext', c.ciphertext,
        'iv', c.iv
      );
    end if;

    update capsule_counters set opened = true where id = p_id and not opened;
    return json_build_object(
      'status', 'open',
      'scans', v_scans,
      'target', c.crowd_target,
      'ciphertext', c.ciphertext,
      'iv', c.iv
    );
  end if;

  return json_build_object(
    'status', 'locked',
    'scans', v_scans,
    'target', c.crowd_target,
    'unlock_at', c.unlock_at,
    'server_now', now(),
    'require_crowd', c.require_crowd,
    'require_time', c.require_time,
    'require_once', c.require_once,
    'live_presence', c.live_presence
  );
end $$;

-- 5. Heartbeat for live presence viewers
create or replace function heartbeat_capsule(p_id uuid, p_device text)
returns json language plpgsql security definer set search_path = public as $$
declare
  c capsules;
  v_scans int := 0;
  v_opened boolean;
begin
  select * into c from capsules where id = p_id;
  if not found then return json_build_object('status','missing'); end if;
  if not c.live_presence then return json_build_object('status','ok'); end if;

  insert into capsule_scans(capsule_id, device_id, last_seen)
  values (p_id, p_device, now())
  on conflict (capsule_id, device_id) do update set last_seen = now();

  delete from capsule_scans
  where capsule_id = p_id and last_seen < now() - interval '15 seconds';

  select count(*)::int into v_scans from capsule_scans where capsule_id = p_id;
  v_opened := (not c.require_crowd or v_scans >= c.crowd_target)
          and (not c.require_time  or now() >= c.unlock_at);

  update capsule_counters set scans = v_scans, opened = v_opened where id = p_id;
  return json_build_object('status','ok','scans',v_scans,'opened',v_opened);
end $$;

-- 6. Leave capsule when closing browser/tab (immediately drops active count & re-locks if below target)
create or replace function leave_capsule(p_id uuid, p_device text)
returns json language plpgsql security definer set search_path = public as $$
declare
  c capsules;
  v_scans int := 0;
  v_opened boolean;
begin
  select * into c from capsules where id = p_id;
  if not found then return json_build_object('status','missing'); end if;
  if not c.live_presence then return json_build_object('status','ok'); end if;

  delete from capsule_scans where capsule_id = p_id and device_id = p_device;
  delete from capsule_scans where capsule_id = p_id and last_seen < now() - interval '15 seconds';

  select count(*)::int into v_scans from capsule_scans where capsule_id = p_id;
  v_opened := (not c.require_crowd or v_scans >= c.crowd_target)
          and (not c.require_time  or now() >= c.unlock_at);

  update capsule_counters set scans = v_scans, opened = v_opened where id = p_id;
  return json_build_object('status','ok','scans',v_scans,'opened',v_opened);
end $$;

-- 7. Updated peek_capsule (never reveals burned/once capsules; checks live presence)
create or replace function peek_capsule(p_id uuid)
returns json language plpgsql security definer set search_path = public as $$
declare
  c capsules;
  v_scans int := 0;
  v_crowd_ok boolean;
  v_time_ok boolean;
begin
  select * into c from capsules where id = p_id;
  if not found then return json_build_object('status','missing'); end if;
  if c.burned then return json_build_object('status','burned'); end if;
  if c.require_once then return json_build_object('status','locked'); end if;

  if c.require_crowd then
    if c.live_presence then
      delete from capsule_scans where capsule_id = p_id and last_seen < now() - interval '15 seconds';
      select count(*)::int into v_scans from capsule_scans where capsule_id = p_id;
    else
      select scans into v_scans from capsule_counters where id = p_id;
    end if;
  end if;

  v_crowd_ok := (not c.require_crowd) or (v_scans >= c.crowd_target);
  v_time_ok  := (not c.require_time)  or (now() >= c.unlock_at);

  if v_crowd_ok and v_time_ok then
    return json_build_object('status','open','ciphertext',c.ciphertext,'iv',c.iv,'scans',v_scans);
  end if;
  return json_build_object('status','locked','scans',v_scans);
end $$;

grant execute on function create_capsule_v2(text,text,boolean,int,boolean,timestamptz,boolean,boolean) to anon, authenticated;
grant execute on function heartbeat_capsule(uuid,text) to anon, authenticated;
grant execute on function leave_capsule(uuid,text) to anon, authenticated;

-- ===== migration_v3.sql =====
-- ============================================================
-- KnotQR v3 Migration: Profile Avatars (Idempotent)
-- Safe to run multiple times on top of migration.sql / migration_v2.sql.
-- ============================================================

alter table profiles add column if not exists avatar_url text;

update profiles p
set avatar_url = coalesce(
  nullif(u.raw_user_meta_data->>'avatar_url', ''),
  nullif(u.raw_user_meta_data->>'picture', '')
)
from auth.users u
where u.id = p.id
  and p.avatar_url is null;

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profiles(id, display_name, country, avatar_url)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data->>'full_name', ''),
                  nullif(new.raw_user_meta_data->>'name', ''), 'Builder'), 40),
    'MR',
    coalesce(
      nullif(new.raw_user_meta_data->>'avatar_url', ''),
      nullif(new.raw_user_meta_data->>'picture', '')
    )
  )
  on conflict (id) do update
    set avatar_url = coalesce(profiles.avatar_url, excluded.avatar_url);
  return new;
end $$;

create or replace function scan_person(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  them uuid;
  chain uuid[];
begin
  if me is null then raise exception 'auth required'; end if;
  select id into them from profiles where code = p_code;
  if them is null then return json_build_object('status', 'missing'); end if;
  if them = me then return json_build_object('status', 'self'); end if;

  chain := find_chain(me, them);
  insert into friendships values (least(me, them), greatest(me, them)) on conflict do nothing;

  return json_build_object(
    'status', 'linked',
    'degrees', case when chain is null then null else cardinality(chain) - 1 end,
    'chain', (
      select json_agg(
        json_build_object(
          'name', p.display_name,
          'country', p.country,
          'city', p.city,
          'avatar_url', p.avatar_url
        )
        order by array_position(chain, p.id)
      )
      from profiles p
      where p.id = any(chain)
    )
  );
end $$;

grant execute on function scan_person(text) to authenticated;

-- ===== migration_v4.sql =====
-- KnotQR v4: personal dashboard (my friends + my capsules). Safe to re-run.

alter table capsules add column if not exists owner_id uuid references profiles(id) on delete set null;
create index if not exists idx_capsules_owner on capsules (owner_id, created_at desc);

-- Owner = signed-in creator (null for anonymous visitors without a session).
create or replace function set_capsule_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is null and auth.uid() is not null
     and exists (select 1 from profiles where id = auth.uid()) then
    new.owner_id := auth.uid();
  end if;
  return new;
end $$;

drop trigger if exists trg_capsule_owner on capsules;
create trigger trg_capsule_owner before insert on capsules
  for each row execute function set_capsule_owner();

-- Status only: the message stays encrypted, the server never sees its text.
create or replace function my_capsules()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(row_to_json(t) order by t.created_at desc), '[]'::json)
  from (
    select c.id, c.created_at, c.require_crowd, c.require_time, c.require_once, c.live_presence,
           k.scans, k.target, k.unlock_at, k.opened, (c.burned or k.burned) as burned
    from capsules c join capsule_counters k on k.id = c.id
    where c.owner_id = auth.uid()
    limit 100
  ) t;
$$;

create or replace function my_friends()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(row_to_json(t) order by t.display_name), '[]'::json)
  from (
    select p.display_name, p.country, p.city, p.avatar_url, p.code
    from friendships f
    join profiles p on p.id = case when f.user_a = auth.uid() then f.user_b else f.user_a end
    where auth.uid() in (f.user_a, f.user_b)
  ) t;
$$;

revoke execute on function my_capsules() from public, anon;
revoke execute on function my_friends() from public, anon;
grant execute on function my_capsules() to authenticated;
grant execute on function my_friends() to authenticated;

-- ===== seed.sql =====
-- KnotQR — 12 Demo Seed Accounts across Global Event Cities
-- Paste into Supabase SQL Editor after running migration.sql.

insert into profiles(id, display_name, country, city, code) values
  ('00000000-0000-0000-0000-000000000001', 'Amina (Demo)',   'FR', 'Paris',       'seedpar1'),
  ('00000000-0000-0000-0000-000000000002', 'Youssef (Demo)', 'MA', 'Casablanca',  'seedcas1'),
  ('00000000-0000-0000-0000-000000000003', 'Kenji (Demo)',   'JP', 'Tokyo',       'seedtok1'),
  ('00000000-0000-0000-0000-000000000004', 'Sidi (Demo)',    'MR', 'Nouakchott',  'seednkc1'),
  ('00000000-0000-0000-0000-000000000005', 'Clara (Demo)',   'GB', 'London',      'seedlon1'),
  ('00000000-0000-0000-0000-000000000006', 'Marcus (Demo)',  'US', 'New York',    'seednyc1'),
  ('00000000-0000-0000-0000-000000000007', 'Layla (Demo)',   'EG', 'Cairo',       'seedcai1'),
  ('00000000-0000-0000-0000-000000000008', 'Tariq (Demo)',   'AE', 'Dubai',       'seeddxb1'),
  ('00000000-0000-0000-0000-000000000009', 'Jisoo (Demo)',   'KR', 'Seoul',       'seedsel1'),
  ('00000000-0000-0000-0000-000000000010', 'Lucas (Demo)',   'BR', 'Sao Paulo',   'seedgru1'),
  ('00000000-0000-0000-0000-000000000011', 'Elena (Demo)',   'DE', 'Berlin',      'seedber1'),
  ('00000000-0000-0000-0000-000000000012', 'Wei (Demo)',     'SG', 'Singapore',   'seedsin1')
on conflict (id) do nothing;

-- Connected graph across the 12 cities:
-- Main stage chain: You -> Amina (FR) -> Youssef (MA) -> Kenji (JP) [4 degrees from attendee]
insert into friendships(user_a, user_b) values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000005'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000006'),
  ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000010'),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000004'),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000007'),
  ('00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000008'),
  ('00000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000012'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000009'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000011'),
  ('00000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000011')
on conflict do nothing;

-- ===== migration_v5.sql =====
-- KnotQR v5: read-only globe demo. Same BFS as find_chain, restricted to seeded
-- demo profiles (fixed ids 00000000-0000-0000-0000-…), so edges made by real
-- users can never shortcut the demo. Writes nothing. Safe to re-run.

create or replace function public.demo_chain(p_from text, p_to text)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  a uuid; b uuid;
  frontier uuid[]; visited uuid[];
  parent jsonb := '{}';
  nxt uuid[]; step jsonb; path uuid[]; cur uuid; depth int := 0;
begin
  select id into a from public.profiles
   where code = p_from and id::text like '00000000-0000-0000-0000-%';
  select id into b from public.profiles
   where code = p_to and id::text like '00000000-0000-0000-0000-%';
  if a is null or b is null then return json_build_object('status', 'missing'); end if;

  frontier := array[a]; visited := array[a];
  if a <> b then
    while depth < 6 and cardinality(frontier) > 0 loop
      depth := depth + 1;
      with demo_edges as (
        select f.user_a, f.user_b from public.friendships f
         where f.user_a::text like '00000000-0000-0000-0000-%'
           and f.user_b::text like '00000000-0000-0000-0000-%'
      ), nb as (
        select user_a as src, user_b as dst from demo_edges where user_a = any(frontier)
        union all
        select user_b, user_a from demo_edges where user_b = any(frontier)
      ), fresh as (
        select distinct on (dst) src, dst from nb where not (dst = any(visited))
      )
      select coalesce(array_agg(dst), '{}'),
             coalesce(jsonb_object_agg(dst::text, src::text), '{}')
        into nxt, step from fresh;
      parent := parent || step;
      if b = any(nxt) then
        path := array[b]; cur := b;
        while cur <> a loop
          cur := (parent ->> cur::text)::uuid;
          path := cur || path;
        end loop;
        exit;
      end if;
      visited := visited || nxt;
      frontier := nxt;
    end loop;
  else
    path := array[a];
  end if;

  if path is null then return json_build_object('status', 'none'); end if;

  return json_build_object(
    'status', 'ok',
    'degrees', cardinality(path) - 1,
    'chain', (
      select json_agg(json_build_object(
               'name', p.display_name, 'country', p.country,
               'city', p.city, 'avatar_url', p.avatar_url)
             order by array_position(path, p.id))
        from public.profiles p where p.id = any(path)
    )
  );
end $$;

revoke execute on function public.demo_chain(text, text) from public;
grant execute on function public.demo_chain(text, text) to anon, authenticated;
