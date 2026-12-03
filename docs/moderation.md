# Moderation: reports and blocking

Required by Google Play for apps with user-generated content.

## What people can do
- **Report** a review, a comment, or a profile (flag icon). They pick a reason and can add details. Reports are private.
- **Block** someone (from their profile, or from a review or comment, with a confirmation tap). Blocked people's reviews, comments and profile are hidden from the blocker, and the blocker stops following them. Blocked users are listed under **Settings → Blocked users**, where they can be unblocked.

## One-time setup
1. Run `supabase/migrations/20261203000000_reports_and_blocks.sql` and `20261203020000_delete_review.sql` (the second is what lets moderators remove a review or comment along with what hangs off it) (SQL editor, or `supabase db push`). It creates `content_reports`, `user_blocks` and `admins`, with row-level security so people can only see their own blocks and nobody but admins can read reports.
2. Make yourself a moderator, in the SQL editor:
   ```sql
   insert into public.admins (user_id) values ('<your user id from Authentication → Users>');
   ```
3. **Settings → Moderation → Reports** now appears for you (page: `/admin/reports`). Anyone else who opens that URL sees the normal not-found page.

## Handling a report
Open reports show the reason, the reporter's note, a copy of the reported text (kept even if the author edits or deletes it), and links to the review or profile. You can **Remove** the review or comment, **Mark resolved**, or **Dismiss**. Removing a user's account is deliberately manual (Supabase dashboard).

Check the reports page regularly. Play expects reports to be acted on, and it helps to say in the store listing that you review them.
