# Traveller: end-to-end review and cinematic update

Traveller is a fictional coach-travel concept, not a live booking site. This update keeps the original four chapters and makes the journey read as one photographic scroll story.

## Project map

| Part | What it does |
| --- | --- |
| `index.html` | Single page: opening, journey, trip planner, routes, fleet, numbers, voices and footer. Navigation uses anchors, not separate pages. |
| `src/main.js` and `src/js/core.js` | Vite assembles the site. Vanilla JavaScript initializes each section; GSAP and Lenis handle animation and scroll. |
| `src/js/ride.js` and `src/js/cinema.js` | The viewport position maps to sections' `data-road` values. One progress value drives the footage-like camera movement, chapter labels, odometer and time. The reading scrim keeps controls legible. |
| `src/js/world.js`, `terrain.js`, `coach.js` | The original procedural SVG world remains the fallback; its per-frame geometry and lighting updates are skipped whenever a scene image is available. |
| `src/js/destinations.js` and `src/js/fleet.js` | Routes use matching scene stills, with the previous card illustrations as a load-failure fallback. Fleet controls keep the original coach diagram and specs. |
| `src/js/booking.js` | Quick search, planner and sticky summary share in-memory journey selections. The planner simulates dates, departures, availability, cabin, fare and a demo boarding pass. No server, real reservation, or payment. |

## Why this direction

- The original artwork was layered SVG, which explains the illustrated feel even with carefully drawn terrain. The new visual track follows **Kalvari Coast → Amber Basin → Serrat Pass → Noctis City** with original photographic-style stills, subtle pans and reversible crossfades. This is scroll-scrubbed motion, not streamed video or real-time 3D.
- Screen-wide scenes replace the layered illustration without putting travel text or form controls into the image. Each still uses a phone-safe focal point. The previous image remains fully opaque beneath a dissolving frame to avoid empty flashes.
- Local WebP assets replace external image fetches. The coast is prioritized; the other scenes load behind it. Reduced-motion mode removes the camera pan and crossfade. A shorter journey and a fast, non-resetting opening leave room for the photography without making controls feel far away.
- [Rose Island by Rhumb Studio](https://www.rhumb.co/work/rose-island) informed the scene beats. [Jake Scully's Land Rover project](https://www.jakescully.com/project/landrover) informed the restrained editorial treatment. [Chrome's scrollytelling guide](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/scrollytelling) informed the motion fallback. No images or layouts were copied from those references.

## Run and check

```bash
npm run dev
npm run build
node tools/cinema-check.mjs
```

The static build is in `dist/`. Existing Playwright diagnostics cover keyboard/UI states, narrow viewports and booking. A real travel launch would still need an actual timetable, availability/payment services, real contact links, and a full navigation accessibility review.

## Verified on the local preview

- Production build passed. The five WebP assets total roughly 709 KiB; the first coastal scene is about 101 KiB.
- Chromium passed the four-scene story on desktop and at 390 px, both forward and backward. Tested the dissolve midpoint, the final 1,240 km reading, and zero horizontal page overflow.
- Reduced-motion playback and image-load failure fallback passed. The keyboard route picker, isolated dropdown scroll, and fleet state diagnostics ran without console/runtime errors.
- The demo planner still works end to end: quick search, date, departure, party, cabin, price and demo pass. A cabin switch now clears any newly unavailable departure before computing the arrival time.
