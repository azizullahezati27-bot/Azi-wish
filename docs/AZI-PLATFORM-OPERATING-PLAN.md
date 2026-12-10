# AZi Platform — Operating Plan

## Mission
AZi Platform is the central product and technical coordination layer for the AZi ecosystem. It does not merge every product into one permission boundary; each product keeps its own data access, secrets, deployment controls, and release checks.

## Product boundaries
- **AZi Platform:** shared identity principles, service directory, operational standards, security baseline, and integration contracts.
- **AZi App:** social publishing, video/feed, creator tools, and marketplace.
- **AZi Messenger:** private messages, groups, voice/video calling, and media lifecycle.
- **AZi VPN:** independent privacy/connectivity product with separate infrastructure and security review.
- **Complex Paradi:** long-term research and development initiative; not a dependency for current releases.

## Current verified baseline
- Public web repository: `azizullahezati27-bot/Azi-wish`.
- Web delivery currently uses GitHub Pages.
- The repository includes a Capacitor 8 setup for Android/iOS packaging.
- Supabase project is connected to the AZi web application.
- Database contains App, Messenger, creator monetization, marketplace, and notification-related objects.
- Supabase logs have shown invalid-credential sign-in attempts and HTTP 403 responses from the `azi-live-token` Edge Function. These are investigation items, not proof of a platform-wide outage.
- Three membership helper functions had public/anonymous execution revoked and authenticated/service-role execution verified during the initial security pass.

## Delivery order
1. **Baseline and safety:** inventory repository, Supabase schema, policies, functions, storage buckets, Edge Functions, secrets usage, and deployment workflows. Back up before risky changes.
2. **Identity and access:** test signup, login, recovery, session handling, role checks, RLS, and admin-only functions using separate test accounts.
3. **Core platform reliability:** verify App feed and media, Messenger delivery and group membership, then voice/video signaling and TURN connectivity.
4. **Mobile readiness:** keep the web app as the shared UI source while validating Capacitor Android builds first; validate iOS in an available macOS/Xcode environment.
5. **Release readiness:** privacy/terms, moderation/reporting, abuse controls, crash/error monitoring, accessibility, performance, store assets, signing, and staged release.

## Security rules
- Never commit Supabase service-role keys, database passwords, signing keys, TURN credentials, or provider secrets.
- Never expose private credentials in browser JavaScript or public GitHub files.
- Do not bulk-revoke function privileges or change RLS policies without checking callers and testing with anon, authenticated, and service roles.
- Keep VPN infrastructure and credentials separate from the social app and Messenger.
- Prefer migrations reviewed in Git over undocumented production-only SQL changes.
- Test destructive media cleanup with non-production fixtures before enabling or changing schedules.

## Immediate work queue
- [ ] Inventory root files, build scripts, Capacitor configuration, and GitHub Actions.
- [ ] Add a reproducible Supabase CLI configuration and migration workflow without exposing secrets.
- [ ] Review all SECURITY DEFINER functions and their authorization checks.
- [ ] Review tables flagged by Supabase advisors and write least-privilege RLS policies.
- [ ] Enable leaked-password protection after confirming the Auth configuration and compatibility.
- [ ] Trace `azi-live-token` 403 responses and verify the intended caller/authentication flow.
- [ ] Run two-account end-to-end tests for login, posts, messages, groups, and calls.
- [ ] Produce Android debug build and installation test; then plan signed AAB and iOS archive.

## Change control
Changes to production data access, authentication settings, billing, storage deletion, or secrets require a backup/recovery plan and a focused test. Prefer a feature branch and pull request for application code. No release is considered complete until the deployed build and its core user journeys are tested.
