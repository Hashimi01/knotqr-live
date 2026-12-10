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
