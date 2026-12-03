-- Editing reviews and comments: remember when a review was last edited, and let people edit their own.
-- Safe to run more than once.
alter table public.reviews add column if not exists updated_at timestamptz;

drop policy if exists "users edit their own reviews" on public.reviews;
create policy "users edit their own reviews" on public.reviews
  for update to authenticated
  using (user_id::text = auth.uid()::text)
  with check (user_id::text = auth.uid()::text);

-- Comments already have an updated_at column; people may edit their own.
drop policy if exists "users edit their own comments" on public.reviewcomment;
create policy "users edit their own comments" on public.reviewcomment
  for update to authenticated
  using (user_id::text = auth.uid()::text)
  with check (user_id::text = auth.uid()::text);
