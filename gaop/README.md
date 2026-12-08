# AZi Gaop

AZi Gaop is a focused private-messaging web app. Its visual language is inspired by the AZi virtual project: pearl-grey daylight surfaces, smoky-navy night mode, restrained steel-blue accents, soft borders and compact controls. It is a separate communication experience, not a copy of the AZi social feed.

## Included in the current web build
- Responsive RTL messaging interface.
- Shared Supabase email/phone authentication flow (phone verification depends on SMS provider configuration).
- Direct conversation lookup and creation through the configured Supabase RPC.
- Conversation and message reads, text-message inserts, and realtime message notifications through Supabase.
- Browser microphone recording with local audio preview only.
- File/photo/video selection UI; remote upload is not implemented yet.
- Location-link preparation through browser geolocation; the user must send the generated link.
- AZi-inspired pearl light theme by default and smoky-navy dark theme.

## Not yet live
- Audio/video calls: controls are placeholders until a secure LiveKit token endpoint and call signaling are deployed.
- File and media delivery: private Storage upload/download and access rules are still required.
- Recorded audio is not uploaded or delivered to the other participant.
- Push notifications and end-to-end encryption are not implemented.

## Deployment
The current app is served from `/Azi-wish/gaop/` in the AZi Wish repository. A successful UI deployment does not by itself verify Supabase permissions, messaging delivery, calls, or media upload. Test with two separate accounts before treating it as production-ready.
