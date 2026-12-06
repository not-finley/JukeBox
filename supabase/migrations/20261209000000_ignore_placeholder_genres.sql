-- Placeholder genres such as "unknown" say nothing about the music, and one can top the genre charts.
-- Part 1 stops new ones being saved. Part 2 removes the ones already there.
-- Safe to run more than once.

-- Part 1: set_artist_genres skips placeholder names.
create or replace function public.set_artist_genres(p_artist_id text, p_genres text[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text[];
  added integer := 0;
begin
  if not exists (select 1 from public.artists where artist_id::text = p_artist_id) then
    return 0;
  end if;
  if exists (select 1 from public.artist_genres where artist_id::text = p_artist_id) then
    return 0;
  end if;

  select coalesce(array_agg(distinct g), '{}') into cleaned
  from (
    select left(lower(btrim(x)), 60) as g from unnest(coalesce(p_genres, '{}')) as x limit 20
  ) t
  where g <> ''
    and g not in ('unknown', 'n/a', 'none', 'undefined', 'null', 'unclassified', 'not specified');

  insert into public.genres (name)
  select g from unnest(cleaned) as g
  where not exists (select 1 from public.genres e where lower(e.name) = g);

  insert into public.artist_genres (artist_id, genre_id)
  select p_artist_id, e.genre_id
  from public.genres e
  where lower(e.name) = any (cleaned)
  on conflict do nothing;

  get diagnostics added = row_count;
  return added;
end;
$$;

revoke all on function public.set_artist_genres(text, text[]) from public, anon;
grant execute on function public.set_artist_genres(text, text[]) to authenticated;

-- Part 2: remove placeholder genres that are already saved. Artists that only had one are left with no genre,
-- which the stats treat as "not known yet", and the backfill script will try them again.
-- To see what this removes first:
--   select g.name, count(ag.artist_id) as artists from public.genres g
--   left join public.artist_genres ag on ag.genre_id = g.genre_id
--   where lower(btrim(g.name)) in ('unknown', 'n/a', 'none', 'undefined', 'null', 'unclassified', 'not specified')
--   group by g.name;
delete from public.artist_genres
where genre_id in (
  select genre_id from public.genres
  where lower(btrim(name)) in ('unknown', 'n/a', 'none', 'undefined', 'null', 'unclassified', 'not specified')
);
delete from public.genres
where lower(btrim(name)) in ('unknown', 'n/a', 'none', 'undefined', 'null', 'unclassified', 'not specified');
