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
