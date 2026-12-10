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
