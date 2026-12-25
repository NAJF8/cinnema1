# Iraqi Cinema — 3D seat booking (handoff prompt)

Paste this into a new Claude Code session opened on the project folder.

## What this project is
Vite + React 19 + TypeScript web app for "Iraqi Cinema" (Arabic-first RTL/LTR). Mobile-first booking flow in the style of the native app:
Movies (hero carousel, tabs Now showing / IMAX / Coming soon, date strip) → Showtimes bottom sheet grouped by hall class (age gate 13+ once per session)
→ "Are you sure" dialog → 3D seat picker (react-three-fiber, instanced seats, seat view, lights toggle, 2D mini map, seat-count stepper, 5:00 hold timer,
auto-pick of adjacent seats) → Checkout (mock payments only) → Ticket (QR, share as PNG) → My tickets. Extra tabs: Cinemas, Extras (demo food basket), Account (local demo profile + loyalty card, 1 point per 1,000 IQD).
Embeddable seat-only screen for the native app: `/embed/seats` (postMessage / ReactNativeWebView bridge, see README + src/lib/embed.ts).

Run: `npm i && npm run dev`. Deploy: `BASE=/cinnema1/ npx vite build` → copy dist to `gh-pages` branch (live: https://najf8.github.io/cinnema1/).
Key places: src/data/seed.ts (venues, halls, movies), src/api/repository.ts (only data surface; swap for the real API), src/three/* (3D), src/pages/*, src/components/BookFlow.tsx, src/i18n/index.tsx, src/styles/global.css.
Posters: drop images in src/assets/posters/<movie-id>.jpg (see README there). Provided so far: avengers-doomsday, jumanji-open-world, dune-part-three, avatar-fire-and-ash, zootopia-2.

## Done
- Brand applied (logo, red/charcoal/silver), AR/EN, RTL.
- 12 venues and 7 hall classes (regular, vip, gold, atmos, max, imax, outdoor) with per-class 3D rooms; all seats single (no couple seats).
- Per-venue lineups (2 headline films everywhere, the rest vary); venue saved in localStorage and reused everywhere.
- Real movie titles + user-supplied posters; blurred poster backgrounds; poster on the 3D screen; typographic fallback for films without a poster.
- Simplified, calm seat page, showtimes sheet and checkout (one column).
- Ticket image sharing (canvas PNG, Web Share or download), loyalty card, extras basket (demo), embed mode.
- Fixes: sheet rendered inside header (now portal), hook-in-loop crash when switching venue, hero carousel layout.

## Missing / next
1. Real backend: showtimes, hall plans, seat availability, holds and payments from the cinema's API (replace mockRepository; seat holds must be server-side).
2. Real payments (ZainCash, AsiaPay, card) — everything is a demo and labelled so. Never store card data client-side.
3. Real auth for accounts/loyalty (currently localStorage profile, points computed from local bookings).
4. Real hall layouts/seat shapes from the actual halls (Matterport tours were blocked by Cloudflare); movie data (ratings, synopsis, directors) is minimal; add real showtimes.
5. Official posters for Avengers: Secret Wars and The Batman Part II (+ higher-res versions of the others, and a non-Korean Doomsday poster). Wide backdrops are not used.
6. Enable GitHub Pages manually (Settings → Pages → gh-pages /root) — the API call was refused.
7. Not tested on real iPhone/Android devices; portrait view of the small Gold hall crops the screen top; tablet breakpoint only lightly checked.
8. No automated tests (only manual Playwright runs); no analytics; Extras basket doesn't attach to bookings.
9. Update README to mention loyalty, extras and per-venue lineups.
