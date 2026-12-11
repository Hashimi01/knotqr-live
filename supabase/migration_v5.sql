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
