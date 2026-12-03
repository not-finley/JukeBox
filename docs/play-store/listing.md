# Google Play listing: Jukeboxd

Draft copy and answers for Play Console. Limits are Play's: title 30, short description 80, full description 4000 characters.

## Store listing

**App name** (21/30)
```
Jukeboxd: Music Diary
```

**Short description** (74/80)
```
Log, rate and review the albums and songs you love. See what friends play.
```

**Full description**
```
Jukeboxd is a diary for your music. Log what you listen to, rate it, write about it, and see what your friends are playing.

KEEP A LISTENING DIARY
Mark any album or song as listened and build a dated history of what you've been playing. Filter it by albums or songs and look back whenever you like.

RATE AND REVIEW
Give albums and songs a star rating, including half stars, and write a review if you have something to say. Read what other people thought, like their reviews and join in.

FIND YOUR NEXT RECORD
Search the full catalogue of albums, songs and artists. Browse what's trending across Jukeboxd right now, and save things to your Listen next list for later.

FOLLOW FRIENDS
Follow people with similar taste and see what they've listened to, rated and reviewed in your home feed. When you join, pick a few albums you love and Jukeboxd suggests people to follow.

MAKE PLAYLISTS
Build playlists of albums and songs, drag them into order, and share them with others.

A PROFILE THAT'S YOURS
Show off your favourite albums, your listens, your reviews and your ratings in one place.

DARK AND LIGHT
Pick dark or light, or let Jukeboxd follow your phone's theme.

YOUR DATA IS YOURS
No ads. Your data isn't sold. You can delete your account and everything with it at any time, in Settings.

Music information and artwork come from Spotify and Deezer. Jukeboxd is an independent project and isn't affiliated with or endorsed by either.
```

**Category:** Music & Audio (alternative: Social)
**Tags:** Music, Social, Reviews, Playlists, Diary
**Contact email:** finley.harrison@me.com *(public, change it if you'd rather use a separate address)*
**Website:** https://www.jukeboxd.ca
**Privacy policy:** https://www.jukeboxd.ca/privacy

## Graphics

| Asset | File | Notes |
|---|---|---|
| App icon (512x512) | `icon-512.png` | |
| Feature graphic (1024x500) | `feature-graphic-1024x500.png` | Regenerate with `scripts/make-feature-graphic.mjs` |
| Phone screenshots (1080x1920) | `screenshots/01` to `06` | Play needs at least 2, up to 8 |

**Screenshot order:** home feed, trending, album page, library, profile, home in light mode.

The screenshots were taken from the real app UI with made-up data: the covers are generated placeholders and the names are invented. Before submitting, consider retaking them from a real phone with a real account. Real artwork makes the listing look much better. Don't use someone else's album covers in a way that implies endorsement.

## Content rating questionnaire (likely answers)

- Category: social / reference app, not a game.
- **User-generated content: yes.** Users post reviews, comments, usernames and photos, and can interact with each other.
- Violence, sexual content, profanity, drugs, gambling: none produced by the app. User reviews could contain any, which is why moderation matters (see below).
- Shares location: no. Digital purchases: no.
- Expect a "Teen" level because of user-generated content. Answer honestly, since a mismatch can get the app removed.

## Data safety form (matches the privacy policy)

| Data | Collected | Shared | Why | Optional |
|---|---|---|---|---|
| Email address | Yes | No | Account management | Required |
| Name, username | Yes | No | Account, shown on profile | Required |
| Profile photo, bio | Yes | No | Profile (public) | Optional |
| Reviews, ratings, comments, playlists, listens, follows | Yes | No | App functionality (public to other users) | Optional |
| Support messages | Yes | Yes, to Discord (a service provider) | Support | Optional |
| App interactions and device info | Yes | Vercel Analytics (service provider) | Analytics | Required |

- Data is encrypted in transit: **yes** (https).
- Users can request deletion: **yes**. Account deletion in Settings → Delete account removes it immediately. The privacy policy also covers deleting by email.
- Data is **not sold** and not used for advertising.
- Account deletion link for Play: https://www.jukeboxd.ca/settings (the in-app route) and the privacy policy page.

Check these against the real behaviour before submitting. The form is your declaration, not mine.

## App access (for reviewers)

Reviewers can't create an account for you, so give them a login. Create a test account with a plain email and password, then enter it under **App content → App access** with a note such as "Sign in with these details. Google sign-in also works."

## Before you submit: things I found in the app

1. **Reporting and blocking (likely blocker).** Play's user-generated content policy requires an in-app way to report objectionable content and block abusive users, plus a way to moderate. I couldn't find either in the app. Apps like this are commonly rejected for it. A "Report" option on reviews and comments, a "Block user" option on profiles, and a place where reports land (even a Discord channel or a table you check) would cover it.
2. **Public contact email.** See above.
3. **Closed test.** New personal developer accounts usually must run a closed test with about 12 testers for 14 days before applying for production.
