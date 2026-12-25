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
