# Iraqi Cinema — 3D seat booking (demo)

Mobile-first, Arabic-first (RTL/LTR) cinema booking: Movies → Date → Showtimes (grouped by hall class) → **3D hall** → Seats → Checkout → Digital ticket.
All data, payments and bookings are **fictional demo data** (no payment integration).

## Features
- **Movies**: hero carousel, tabs (Now showing / IMAX / Coming soon), date strip, 13+ age gate (once per session).
- **Venues**: 12 cinemas, 7 hall classes (regular, vip, gold, atmos, max, imax, outdoor), each with its own 3D room. All seats are single. The selected venue is saved in localStorage and used everywhere.
- **Per-venue lineups**: two headline films play at every venue; the rest vary by venue (`src/data/seed.ts`).
- **Seat picker**: instanced 3D seats, view-from-seat, lights toggle, 2D mini map, seat-count stepper, auto-pick of adjacent seats, 5:00 hold timer.
- **Accessible seating**: each hall has two wheelchair spaces beside the aisle in a middle row (`RowSpec.accessible`, seat numbers). They show as a blue floor marker in 3D and a wheelchair icon on the 2D map, are priced as standard seats, and the neighbouring seats are flagged as companion seats. The seat-view camera drops to wheelchair eye height.
- **Reminders & notifications**: after booking, a default 1-hour reminder is set; change it (30 min, 1 h, 3 h, 1 day) on the ticket page. Bell in the header opens the notification centre; optional browser notifications; "Add to calendar" downloads an .ics with an alarm. Alerts only fire while the site is open (no push backend).
- **Loyalty**: points balance (1 per 1,000 IQD), tier progress by lifetime points, stats, points history, redeemable discount vouchers (50 / 100 / 250 points) kept in a wallet and applied at checkout. Demo only: stored in this browser.
- **Catalogue**: 35 demo titles (28 now showing, 7 coming soon); titles without a licensed poster in `src/assets/posters` use generated key-art. The home carousel shows the 6 newest releases; recent releases get a "New" badge.
- **Cinemas**: searchable list with today's film count and next show; each cinema has a detail page (address, map directions, halls, full showtimes by date and hall class, "make it my cinema").
- **Checkout**: order summary (per-seat lines, food, voucher discount, total, points to earn), remove seats in place, collapsible food add-ons, payment methods with descriptions and a demo note.
- **Watchlist & settings**: watchlist sorted/grouped with showtimes button, share and clear; `/settings` for language, my cinema, default reminder, browser alerts, data export and wipe.
- **Account**: details card with name editing (phone fixed), collapsible history and tiers, sign-out confirmation.
- **Movies & showtimes**: Now showing / IMAX / coming-soon tabs (MAX stays a hall type in booking), genre chips, format badges and the next start time on every title.
- **Film page**: screen-type filter with prices on showtimes, IMAX badge, share, release countdown, similar films.
- **Cast**: top-billed actors on film pages (33 titles; names from public announcements, verify before launch).
- **Search**: header search button opens an overlay (does not move the page): live Arabic-spelling-tolerant search over title, tagline and genre, genre chips, results link to the movie page.
- **Ticket**: QR code, share as PNG (Web Share, or download as fallback), My tickets list.
- **Loyalty** (Account tab): local demo profile and card, 1 point per 1,000 IQD, computed from local bookings.
- **Extras**: demo food basket; it is not attached to bookings yet.
- **Posters**: put `src/assets/posters/<movie-id>.jpg` (see the README there); films without one get a typographic fallback.

Routes: `/` movies, `/cinemas`, `/extras`, `/account`, `/movie/:id`, `/showtime/:id/seats`, `/checkout`, `/ticket/:id`, `/tickets`, `/embed/seats`.

```
npm install && npm run dev      # http://localhost:5173
npm run build
```
Deploy to GitHub Pages: `BASE=/cinnema1/ npx vite build`, then copy `dist` to the `gh-pages` branch.
QA override: append `?quality=high|low|map` to the seats URL.

## Architecture
- `src/domain` types, pricing, seat-grid generation (from declarative `Hall.rows`).
- `src/data/seed.ts` demo cinemas/halls/movies; `src/api/repository.ts` the *only* data surface (`CinemaRepository`) — swap the mock for HTTP; same interface serves a future admin (movies, cinemas, halls, seats, showtimes, pricing, bookings, customers).
- `src/three` lazy-loaded R3F scene: seats are 3 InstancedMeshes (one per tier) + marks, `frameloop="demand"`, nearest-seat screen-space picking (forgiving on touch), OrbitControls (1-finger rotate, 2-finger pinch/pan), "view from seat".
- Weak devices / no WebGL / WebGL context loss → accessible 2D seat map (real buttons, arrow-key navigation).
- Seat states use shape + icon, not only colour. `prefers-reduced-motion` honoured.

## 3D seat picker inside the native app (WebView)
Route: `/embed/seats` — only the seat picker (no header/footer). The app keeps its own movies, showtimes, payment and tickets; this screen just returns the chosen seats.

```js
// React Native
<WebView ref={ref} source={{ uri: 'https://<host>/embed/seats?lang=ar' }}
  onMessage={(e) => { const m = JSON.parse(e.nativeEvent.data)
    if (m.type === 'cinema:ready') ref.current.postMessage(JSON.stringify({ type: 'cinema:init', payload: config }))
    if (m.type === 'cinema:continue') goToPayment(m.seats, m.total) }} />
```
`config` (see `src/lib/embed.ts`): `{ lang, maxSeats, movie:{title,arabicTitle}, cinemaName, hall:{name,hallClass,aisleAfter,rows:[{label,type,count,disabled?,accessible?}]}, reserved:["F8"], prices:{standard,premium,couple} }`.
Events to the host: `cinema:ready`, `cinema:selection {seats,total}`, `cinema:continue {seats,total}` via `ReactNativeWebView.postMessage`, iOS `webkit.messageHandlers.cinemaBridge`, Android `CinemaBridge.postMessage`, or `window.parent.postMessage` (iframe/Flutter web). Native can also call `window.CinemaSeats.init(config)`.

## Demo-only / not production
Showtimes, availability, seat holds, payments, auth, profile and loyalty are all local mock or localStorage. A real deployment needs a backend (server-side seat holds), real payment providers (never store card data client-side) and real authentication — replace `mockRepository` in `src/api/repository.ts`.
