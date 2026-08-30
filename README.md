# TRAVELLER — The Overland Line

A scroll-driven, cinematic site for a fictional overland coach company. The centrepiece is
a single continuous journey: as you scroll, a coach actually drives an SVG road from a
dawn coastline, across a noon desert basin, up a dusk mountain pass and down into a city
at night — with the sky, the landscape, the lighting and the on-board clock all re-lit in
step with it.

```bash
npm install
npm run dev      # http://127.0.0.1:5188
npm run build    # static output in dist/
```

## The palette — "Nocturne Aubergine"

Deliberately not the usual travel-site navy/teal/orange. Defined in
[src/styles/tokens.css](src/styles/tokens.css).

| role | value | |
|---|---|---|
| ground | `#100713` → `#3A2049` | deep aubergine, plum, mauve |
| primary accent | `#38BFA2` | verdigris patina |
| secondary accent | `#EFAE43` | marigold ochre |
| neutral warm | `#F4EEE3` | bone |
| neutral cool | `#AC98B8` | smoked lilac |

Type: **Archivo** (variable width, kinetic display) / **Fraunces** (italic editorial) /
**Space Mono** (data + HUD).

## How the journey works

Nothing in the landscape is a bitmap. [src/js/world.js](src/js/world.js) generates the
whole world procedurally from a seeded noise function — the road profile, the mountain
ranges, the sea, the dunes, the pines, the bridge, the city, and the coach itself — as
four SVG layers at different parallax depths.

[src/js/journey.js](src/js/journey.js) drives it:

- The coach's position comes from `MotionPathPlugin.getPositionOnPath()` on the real road
  path, so it climbs, dips and tilts with the tarmac. Wheel rotation is derived from
  distance actually travelled.
- Each layer scrolls by **moving its SVG `viewBox`**, not by translating a 25 000px-wide
  element. Every layer stays exactly viewport-sized, so the GPU never has to hold a huge
  texture and the sequence scrubs at ~60fps.
- Time of day is six interpolated palettes (`PH` in `journey.js`) applied as CSS custom
  properties on the stage — one property change re-lights thousands of SVG nodes at once,
  including every city window.
- Camera elevation follows the road at 30%, inside a 24% overscan, so climbing reads as
  climbing without exposing the layer edges.

## Section by section

| section | technique |
|---|---|
| Preloader | `DrawSVGPlugin` route draw + coach on `MotionPath`, five-panel curtain wipe |
| Hero | `SplitText` masked character reveal, pointer parallax, scroll-sink |
| Tickers | infinite marquee whose speed reacts to scroll velocity |
| The Journey | the pinned sequence described above |
| Routes | pinned horizontal rail that banks into the direction of travel; six procedural card scenes ([src/js/cardart.js](src/js/cardart.js)) |
| Fleet | `MorphSVGPlugin` morphs one coach silhouette into three; spec counters |
| Numbers | odometer counters on enter |
| Voices | `Draggable` + `InertiaPlugin` with snap |
| Plan a route | pick two stops, `DrawSVG` redraws the leg, a coach loops along it |
| Footer | wordmark fills through a clip-path as a coach drives across it |

Smooth scroll is [Lenis](https://github.com/darkroomengineering/lenis), synced to
`ScrollTrigger` through a single `gsap.ticker`. Custom eases (`travel`, `coast`, `arrive`,
`brake`) are registered once in [src/js/core.js](src/js/core.js).

## Accessibility

`prefers-reduced-motion: reduce` disables smooth scrolling, the preloader, entrance
animations, the drag physics and the morphs. The journey still renders and still scrubs —
it just does it without inertia. All content is real text, and the site works without the
custom cursor on touch devices.

## Tooling

`tools/screenshots.mjs` drives a headless Chromium through the page at chosen scroll
positions for visual checks — see the header of that file for usage.
