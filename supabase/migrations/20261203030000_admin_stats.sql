-- Numbers for the admin stats page (/admin/stats). Only admins can call it.
-- Everything is computed from tables that already exist, so there is nothing to track in the app.
-- Ids are compared as text: people's ids are text in the app's tables and uuid in auth.users.
-- "Active" means the person logged a listen, wrote a review or followed someone that day.
-- Safe to run more than once.

create or replace function public.admin_stats(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  days integer := least(greatest(coalesce(p_days, 30), 7), 365);
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  with activity as (
    select user_id::text as user_id, listen_date::date as day from public.album_listens
    union all select user_id::text, listen_date::date from public.song_listens
    union all select user_id::text, created_at::date from public.reviews
    union all select follower_id::text, follow_date::date from public.followers
  ),
  signups as (
    select id::text as user_id, created_at from auth.users
  ),
  series as (
    select generate_series(current_date - (days - 1), current_date, interval '1 day')::date as day
  ),
  daily as (
    select
      s.day,
      (select count(*) from signups u where u.created_at::date = s.day) as signups,
      (select count(distinct a.user_id) from activity a where a.day = s.day) as active,
      (select count(*) from public.album_listens l where l.listen_date::date = s.day)
        + (select count(*) from public.song_listens l where l.listen_date::date = s.day) as listens,
      (select count(*) from public.reviews r where r.created_at::date = s.day) as reviews,
      (select count(*) from public.followers f where f.follow_date::date = s.day) as follows
    from series s
  ),
  -- People who signed up in the window and have had at least a week to do something.
  cohort as (
    select user_id, created_at from signups
    where created_at >= now() - make_interval(days => days)
      and created_at <= now() - interval '7 days'
  ),
  cohort_flags as (
    select
      c.user_id,
      exists (
        select 1 from activity a
        where a.user_id = c.user_id and a.day > c.created_at::date and a.day <= c.created_at::date + 7
      ) as came_back,
      exists (
        select 1 from public.reviews r
        where r.user_id::text = c.user_id and r.created_at >= c.created_at and r.created_at < c.created_at + interval '7 days'
      ) as reviewed,
      exists (
        select 1 from public.followers f
        where f.follower_id::text = c.user_id and f.follow_date >= c.created_at and f.follow_date < c.created_at + interval '7 days'
      ) as followed
    from cohort c
  )
  select jsonb_build_object(
    'days', days,
    'totals', jsonb_build_object(
      'users', (select count(*) from signups),
      'album_listens', (select count(*) from public.album_listens),
      'song_listens', (select count(*) from public.song_listens),
      'reviews', (select count(*) from public.reviews),
      'follows', (select count(*) from public.followers),
      'active_1d', (select count(distinct user_id) from activity where day >= current_date),
      'active_7d', (select count(distinct user_id) from activity where day > current_date - 7),
      'active_30d', (select count(distinct user_id) from activity where day > current_date - 30)
    ),
    'daily', (select coalesce(jsonb_agg(to_jsonb(d) order by d.day), '[]'::jsonb) from daily d),
    'cohort', jsonb_build_object(
      'size', (select count(*) from cohort_flags),
      'came_back', (select count(*) from cohort_flags where came_back),
      'reviewed', (select count(*) from cohort_flags where reviewed),
      'followed', (select count(*) from cohort_flags where followed)
    )
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_stats(integer) from public, anon;
grant execute on function public.admin_stats(integer) to authenticated;
