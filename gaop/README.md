# AZi Wish Gaop

Standalone communication app shell within the AZi Wish repository. It has its own entry point, styles, script, PWA manifest, icon and service worker.

## Current state
- Responsive RTL messaging interface.
- Local draft bubbles; messages are not delivered or persisted remotely yet.
- Browser microphone recording and local audio preview.
- File selection and optional geolocation link generation.
- Light/dark appearance preference.
- Audio/video call controls are placeholders pending a secure LiveKit token endpoint.

## Next integration work
1. Confirm the intended Supabase Auth sharing model and approved account/session handoff.
2. Define and apply database schema + Row Level Security for conversations, memberships, messages, attachments and call signaling.
3. Add private Storage buckets and signed upload/download URLs.
4. Deploy a server-side LiveKit token endpoint; never expose LiveKit API secret in browser code.
5. Add push notifications, abuse reporting, blocking, retention controls and end-to-end security review.

The app is served at /Azi-wish/gaop/ while the separate GitHub repository creation capability is unavailable in the connected GitHub actions. Move this folder into a dedicated AZi-Wish-Gaop repository when repository creation is available.
