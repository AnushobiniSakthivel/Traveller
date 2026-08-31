# TRAVELLER — The Overland Line

A scroll-driven site for a fictional overland coach company. There is exactly one
coach, and it drives **the entire page**: scrolling from the very top to the very
bottom is one continuous 1 240 km journey from a dawn coast to a city at midnight.
The world behind every section is the same fixed stage — each section only decides
how much of the drive it lets you watch.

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

## One drive, the length of the document

[src/js/ride.js](src/js/ride.js) owns the whole thing. `#world` is a single fixed,
viewport-sized stage behind every section; content stacks above it at `z-index: 1`.

Each top-level section declares its share of the journey in the markup:

```html
<section id="brk-pass" data-road="0.575,0.700" data-veil="0" data-lift="0" data-focus="0.42">
```

| attribute | meaning |
|---|---|
| `data-road` | the stretch of the 1 240 km line covered while this section is on screen |
| `data-veil` | how far the scrim closes over the world here — `0` is wide open, `0.94` is a reading panel |
| `data-lift` | camera elevation, used to drop the road below the hero's headline |
| `data-focus` | where across the frame the coach sits, so a section can move it out from under its own type |

At refresh, `buildMap()` turns those into piecewise-linear control-point arrays over
document space. Every frame, the viewport centre is looked up in all four and eased
toward, so **road position, light and camera never disagree with what is on screen**.
Because the ranges chain end to end, the coach never resets: it leaves the depot at
km 000 in the hero and pulls into Noctis at km 1240 in the footer, one continuous take.

Two short interlude sections (`#brk-pass`, `#brk-city`) exist purely to re-open the
veil between content blocks, which is where chapters 03 and 04 play.

### Load-bearing constraints

- **Layers scroll by moving their SVG `viewBox`**, never by translating a wide element.
  Every layer stays exactly viewport-sized, so the GPU never holds a 26 000px texture.
- **Relighting is skipped behind a closed veil.** Time of day is applied as custom
  properties on `#world`, which restyles thousands of SVG nodes at once; above
  `veil > 0.86` the camera keeps moving but the palette write is skipped until it
  could actually be seen.
- Time of day is six interpolated palettes (`PH` in `ride.js`) keyed to progress along
  the whole drive, so noon lands in the journey and the sun drops behind the ridge
  exactly at the Serrat interlude.

## The landscape

[src/js/terrain.js](src/js/terrain.js) is the maths the world is made of. Sine humps
read as cartoon because real ridgelines are self-similar, so silhouettes come from
seeded value-noise fBm — `soft` for hills, dunes and water, `ridged` for rock, which
sharpens crests and rounds valleys the way erosion does. On top of that:

- **Aerial perspective.** Distance is sold by mixing the sky's own colour back into
  everything far away, strongest at the horizon and gone a few hundred units later.
- **A light direction.** Every mass carries a vertical gradient; `shadowFaces()` finds
  the runs that descend away from the light and darkens them, which is what stops a
  mountain reading as a flat cut-out.
- **Real snow lines.** `snowFields()` emits snow for every run of ridge that clears a
  wobbling altitude line, then fades it out — not triangles stuck on peaks.
- **A tree line** whose density falls off with altitude, and bedding-plane strata over
  the rock faces.

Chapter-specific scenery (the sea, the city) lives on the **mid** layer, never the far
one: the far layer pans seven times slower, so anything placed there stays in frame for
two thirds of the journey. On the mid layer, one chapter is roughly one frame.

There is a ceiling here worth naming: this is cinematic illustration, not photography.
Genuinely photoreal scenery needs photographic or 3-D assets, which this build has none of.

## The coach

[src/js/coach.js](src/js/coach.js) is the single source of the vehicle: a touring
coach in true side elevation with its tyre contact patch at the origin, so it can be
dropped onto any path. Shell, glazing run with pillars, entrance door, chrome
beltline, livery chevron, luggage bays, roof pod, mirror, alloy wheels, destination
board, headlight throw and the pool it lays on the tarmac — every surface painted
from a custom property, so one geometry re-lights from dawn to night. A moving sheen
crosses the glass, and after dusk the cabin fills with warm light and silhouetted
passengers.

The same anatomy is redrawn at other scales: [src/js/fleet.js](src/js/fleet.js) morphs
it between three variants with MorphSVG, [src/js/cardart.js](src/js/cardart.js) puts a
miniature in every route card, and `coachGlyph()` is the mark in the header, the
preloader, the booking map and the footer.

## Booking — what the site is for

Booking is not a footnote at the bottom of the page. It appears three times, all views
onto one state in [src/js/booking.js](src/js/booking.js):

1. **The hero quick-search** — From / To / Depart / See fares, live from the first screen.
2. **A sticky rail** that follows you down the page with the current route, date, party
   and fare, and steps out of the way while you are inside the form itself.
3. **The full three-step flow**, sitting mid-page directly after the journey:

| step | what happens |
|---|---|
| Route | eight stops, direction swap, a calendar that knows the season's sailing days, nearby-date fares, departure slots whose remaining seats move with the date and cabin, party size, cabin class |
| Seats | a live deck plan — 2+2 seats, 1+1 berths or cabins — with taken places, window markers, and a running "pick N more" |
| Review | the full itinerary, plus hold luggage, galley meals and a flexible fare |

Change anything anywhere and the line redraws with DrawSVG, the coach walks the chosen
leg in the chosen direction, the arrival clock moves and the fare recounts. Confirming
issues an animated boarding pass with a reference, a perforated stub, the chosen places
and a barcode derived from that reference. No card details are ever collected.

Every dropdown is one component (`makeSelect`) — blurred panel, spring-staggered items,
a ticked active row, and full keyboard support (arrows, Enter, Escape).

## Section by section

| section | technique |
|---|---|
| Preloader | `DrawSVGPlugin` route draw + coach on `MotionPath`, five-panel curtain wipe |
| Hero | `SplitText` masked character reveal over the live world, camera lifted and focused right |
| Tickers | infinite marquee whose speed reacts to scroll velocity |
| The Journey | chapters 01–02, world wide open |
| Routes | pinned horizontal rail that banks into the direction of travel |
| Serrat interlude | the veil re-opens for chapter 03 at exactly the minute the sun goes |
| Fleet | `MorphSVGPlugin` morphs one coach into three; spec counters |
| Numbers · Voices | odometer counters; `Draggable` + `InertiaPlugin` with snap |
| Noctis interlude | chapter 04, the valley opens on the lit city |
| Booking | the interactive form above |
| Footer | wordmark fills through a clip-path as a coach drives across it |

Smooth scroll is [Lenis](https://github.com/darkroomengineering/lenis), synced to
`ScrollTrigger` through a single `gsap.ticker`. Custom eases (`travel`, `coast`,
`arrive`, `brake`) are registered once in [src/js/core.js](src/js/core.js).

## Cursor

[src/js/cursor.js](src/js/cursor.js) leads with a dot and trails a ring. The ring leans
and stretches into the pointer's own velocity, picks up a verb or a glyph per mode
(`link`, `drag`, `select`, `date`, `swap`, `plus`, `minus`, `go`), and **snaps to the
exact rounded bounds of any control worth pressing** — buttons, steppers, calendar
days, departure slots — staying glued to it while the page moves underneath.

## Type

One compact scale lives in [src/styles/tokens.css](src/styles/tokens.css)
(`--fs-nano` … `--fs-display`) and everything else derives from it, so the whole
interface can be tightened or loosened from one place rather than section by section.

## Accessibility

`prefers-reduced-motion: reduce` disables smooth scrolling, the preloader, entrance
animations, the drag physics, the morphs and the custom cursor. The journey still
renders and still scrubs — it just does it without inertia. All content is real text,
and the site works without the custom cursor on touch devices.

## Tooling

Playwright harnesses, all writing to `shots/` (start `npm run dev` first):

```bash
SHOTS='[{"name":"hero","abs":0},{"name":"pass","sel":"#brk-pass","frac":0.3}]' node tools/screenshots.mjs
node tools/booking-flow.mjs   # drives the form end to end and prints the resulting ticket
node tools/modes.mjs          # reduced-motion and mobile passes, reports horizontal overflow
node tools/cursor.mjs         # reports the cursor's mode and snapped geometry per control
node tools/ui-states.mjs      # opens the menu and a dropdown, and walks a listbox by keyboard
```
