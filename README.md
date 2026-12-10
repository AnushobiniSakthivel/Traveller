# Traveller · Tamil Nadu road trips

Traveller is a fictional travel site for exploring private coach hire and shared day tours. The prices and dates are demonstration data; it does not make bookings, send messages or accept payments.

## Run locally

```sh
npm ci
npm run dev       # http://127.0.0.1:5188
npm run build     # production files in dist/
```

The current entry point is `index.html`, with `src/india.js` and `src/styles/traveller.css`. The Three.js journey and cabin viewer load on demand. Reduced-motion and non-WebGL visitors can still read the journey and explore the seat plans. The older overland prototype modules are not part of this page.

## Browser checks

With the local server running and Playwright Chromium installed:

```sh
node tools/refresh-check.mjs
node tools/fleet-calendar-check.mjs
```

The refresh check delays the 3D module to test the first paint, the layout handoff, deep links and the reduced-motion fallback.
