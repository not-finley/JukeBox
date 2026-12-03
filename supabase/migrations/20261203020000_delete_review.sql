-- Deleting a review, by its author or a moderator.
-- A function (not a plain delete) because a review has comments, likes and notifications pointing at it, and the author
-- isn't allowed to remove other people's comments directly. Safe to run more than once.
create or replace function public.delete_review(p_review_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner text;
begin
  select user_id::text into v_owner from public.reviews where review_id::text = p_review_id;
  if v_owner is null then
    return false;
  end if;

  if v_owner <> auth.uid()::text and not public.is_admin() then
    raise exception 'You can only delete your own reviews' using errcode = '42501';
  end if;

  delete from public.reviewcomment where review_id::text = p_review_id;
  delete from public.reviewlikes where review_id::text = p_review_id;
  delete from public.notifications where entity_id::text = p_review_id;
  delete from public.reviews where review_id::text = p_review_id;
  return true;
end;
$$;

revoke all on function public.delete_review(text) from public, anon;
grant execute on function public.delete_review(text) to authenticated;

-- Deleting a comment, by its author or a moderator. Replies to it go with it.
create or replace function public.delete_comment(p_comment_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner text;
begin
  select user_id::text into v_owner from public.reviewcomment where comment_id::text = p_comment_id;
  if v_owner is null then
    return false;
  end if;

  if v_owner <> auth.uid()::text and not public.is_admin() then
    raise exception 'You can only delete your own comments' using errcode = '42501';
  end if;

  delete from public.notifications
    where entity_id::text = p_comment_id
       or entity_id::text in (select comment_id::text from public.reviewcomment where parent_id::text = p_comment_id);
  delete from public.reviewcomment where parent_id::text = p_comment_id;
  delete from public.reviewcomment where comment_id::text = p_comment_id;
  return true;
end;
$$;

revoke all on function public.delete_comment(text) from public, anon;
grant execute on function public.delete_comment(text) to authenticated;
