# Iraqi Cinema — 3D seat booking (demo)

Mobile-first, Arabic-first (RTL/LTR) cinema booking: Movies → Cinema → Date → Showtime → **3D hall** → Seats → Checkout → Digital ticket.
All data, payments and bookings are **fictional demo data** (no payment integration).

```
npm install && npm run dev      # http://localhost:5173
npm run build
```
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
`config` (see `src/lib/embed.ts`): `{ lang, maxSeats, movie:{title,arabicTitle}, cinemaName, hall:{name,hallClass,aisleAfter,rows:[{label,type,count,disabled?}]}, reserved:["F8"], prices:{standard,premium,couple} }`.
Events to the host: `cinema:ready`, `cinema:selection {seats,total}`, `cinema:continue {seats,total}` via `ReactNativeWebView.postMessage`, iOS `webkit.messageHandlers.cinemaBridge`, Android `CinemaBridge.postMessage`, or `window.parent.postMessage` (iframe/Flutter web). Native can also call `window.CinemaSeats.init(config)`.
