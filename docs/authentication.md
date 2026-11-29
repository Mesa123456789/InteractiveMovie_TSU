# Supabase authentication and player onboarding

Copy `.env.example` to `.env.local` for local development and supply the project URL, publishable key (or legacy anon key), and canonical `APP_ORIGIN`. Set the public variables when building the app. Use a separate Supabase project or local stack for testing. The app uses the signed-in player's role for profile reads and writes.

## Email setup

Enable the Email provider. In Supabase Auth URL Configuration, set the Site URL to `APP_ORIGIN` and allow the exact `<APP_ORIGIN>/auth/confirm` URL for each environment. Set up email delivery for the intended audience. In the **Confirm signup** template, point the confirmation link to `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`. In the **Reset password** template, use `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`. The page verifies tokens on explicit submission. Configure **Confirm email** according to project requirements. With it disabled, registration returns directly to sign-in.

## Database integration contract

The [profile migration](../supabase/migrations/20261129090100_profiles.sql) creates `public.profiles` on a fresh database and adds timestamps and any missing profile rules to a compatible existing table. Verify that any existing table matches the following contract before applying it. The older `profile-guardrails.sql` is a reference for previous deployments.

| Column | Expected type and behavior |
| --- | --- |
| `id` | UUID primary key referencing `auth.users(id)`. This is the upsert conflict key. |
| `display_name` | Nickname, required for completed onboarding, 1–80 characters after trimming. |
| `avatar_id`, `profile_version` | Avatar selection and version `2` for the current onboarding form. |
| `gender`, `age`, `china_experience` | Legacy fields preserved for v1 profiles. New research demographics live separately and require study consent. |
| `onboarding_completed` | Boolean saved with the validated nickname and avatar. |

The app blocks all movie pages when the profile cannot be loaded, and redirects authenticated players with incomplete profiles to `/onboarding`. Playback progress is stored separately from submitted research responses. New profiles do not need to enroll in research. See the [research database audit](research-database-audit.md) for the rollout and approval gates.

## Tests

`npm run test:e2e -- --project=auth` runs the auth and onboarding browser scenarios against the repository's isolated HTTP double, including simulated email delivery and a refused profile write. It does not require project credentials. To run the movie and mobile browser suites against a separately running test deployment, set `PLAYWRIGHT_BASE_URL`, `PLAYWRIGHT_PLAYER_EMAIL`, and `PLAYWRIGHT_PLAYER_PASSWORD` for a dedicated account with completed onboarding.

## Release checks

- Onboarding requires players to accept the inline gameplay privacy explanation before saving their profile. Set `PLAYER_PRIVACY_URL` to display the project's full notice when it is available. Approved research uses its own versioned consent flow.
- Verify the actual `profiles` schema, apply the reviewed ownership and validation changes, and test that one authenticated player cannot read or update another player's row. Check any existing privileged views or functions that expose profile data.
- Verify signup with confirmations enabled and disabled, valid and invalid login, recovery email delivery and reset, first-time and returning players, failed profile writes, session refresh, sign-out and protected-route access on the configured project. With local Supabase, use its Mailpit inbox for confirmation and reset emails.
