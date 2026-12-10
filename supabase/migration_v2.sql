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
