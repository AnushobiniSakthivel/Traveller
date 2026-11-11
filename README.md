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

## The palette — "Basalt Nocturne"

Landscape colours rather than screen colours, which is what stops the world reading as a
poster and starts it reading as a place. Defined in
[src/styles/tokens.css](src/styles/tokens.css); the six time-of-day phases that light the
world derive from the same family in `PH` (`src/js/ride.js`).

| role | value | |
|---|---|---|
| ground | `#0A0908` → `#443D37` | warm black through stone |
| primary accent | `#9CB7A4` | dry sage |
| secondary accent | `#C98A5E` | burnt terracotta |
| neutral warm | `#F5F1EA` | oyster |
| neutral cool | `#A9A096` | driftwood |

It replaced an aubergine/verdigris/marigold scheme that read closer to synthwave than to
somewhere you would actually go.

Every translucency on the site is mixed from these five through channel tokens
(`--void-rgb`, `--bone-rgb`, `--patina-rgb` …) rather than a hand-typed `rgba()`, so the
panels, scrims and tints cannot drift away from the palette they are supposed to belong to.

Type: **Instrument Sans** (interface and display) / **Instrument Serif** (italic accent
lines) / **JetBrains Mono** (keys, fares and HUD).

## Surfaces and motion

One recipe builds every card, popover, field and form in the site, and it lives in
[src/styles/tokens.css](src/styles/tokens.css):

| token group | what it decides |
|---|---|
| `--surface` `--field` `--panel` `--pop` | the four depths anything can sit at over the world |
| `--rule` `--rule-2` | the only two hairline weights |
| `--sh-2` `--sh-3` `--sh-pop` | elevation, each carrying `--edge`, the hairline of light along a panel's top edge |
| `--r-xs` … `--r-pill` | the radius ladder |
| `--ease` `--t1` `--t2` `--t3` | one curve — a hard exponential settle — and three named durations |

Because the world runs behind everything, every panel fill is translucent and blurred
rather than solid: the landscape stays faintly legible through the booking form, which is
what keeps the page reading as one place rather than as a form laid over a picture.

Supporting copy shares a single entrance. Elements declare it in the markup —
`data-reveal="fade|up|left|right|scale"`, optionally grouped with `data-reveal-group` so
siblings travel together — and `reveal()` in [src/js/util.js](src/js/util.js) claims each
node once, so a section animating its own scope and the global pass can never animate the
same element twice.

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

**Clutter is the enemy, not detail.** Birds, cacti, palms, railings, telegraph poles,
km signs, roadside scrub and road edge-lines were all removed: at the scale the world is
actually seen, they read as visual noise rather than as landscape. What is left is a road,
a light direction, and large clean masses. Where water meets land there is a wandering
shoreline with wet sand and a foam edge, and the headland is drawn *in front* of the water
so it never ends on a ruled line.

There is a ceiling here worth naming: this is cinematic illustration, not photography.
Genuinely photoreal scenery needs photographic or 3-D assets, which this build has none of —
the reference sites lean on 24+ photographs each to do this job.

## The coach

[src/js/coach.js](src/js/coach.js) is the single source of the vehicle: a touring
coach in true side elevation with its tyre contact patch at the origin, so it can be
dropped onto any path. Shell, glazing run with pillars, entrance door, chrome
beltline, livery chevron, luggage bays, roof pod, mirror, alloy wheels, destination
board, headlight throw and the pool it lays on the tarmac — every surface painted
from a custom property, so one geometry re-lights from dawn to night. A moving sheen
crosses the glass, and after dusk the cabin fills with warm light and silhouetted
passengers.

The coach casts no ground shadow and carries no panel seams or glass seals: at the size
it is actually seen, those read as scratches on the image rather than as detail.

The same anatomy is redrawn at other scales. [src/js/fleet.js](src/js/fleet.js) shows
three variants that **share one body** — identical shell, wheels, glazing run and ride
height. Only the fit-out changes (nine window bays, a glass roof, or shade louvres), and
a light sweeps down the flank as it does. An earlier version morphed the outline between
variants, which made the coach visibly grow and shrink as you scrolled: that reads as a
glitch, not as a feature. [src/js/cardart.js](src/js/cardart.js) puts a miniature in every
route card, and `coachGlyph()` is the mark in the header, the preloader and the footer.

## Restraint

Measured off the two reference sites: their UI text is a flat ~12px, their corner radii
are 13–99px, their palettes are two colours, and each carries one `h1` and a handful of
`h2`s across a 12–24 000px page. Traveller now follows that: one compact type scale, large
radii, and no HUD/ticker/compass/coordinate chrome. The trip computer is two numbers and a
hairline. The menu is a modal card, not a second page.

## Booking — what the site is for

Booking is not a footnote at the bottom of the page. It appears three times, all views
onto one state in [src/js/booking.js](src/js/booking.js):

1. **The hero quick-search** — From / To / Depart / See fares, live from the first screen.
2. **A sticky rail** that follows you down the page with the current route, date, party
   and fare, and steps out of the way while you are inside the form itself.
3. **The full three-step flow**, sitting mid-page directly after the journey:

It is deliberately a **demo, not a booking system**: one panel, eight stops with a
direction swap, a calendar that knows the season's sailing days, four departures with
seats remaining, party size and cabin class. Change anything and the line redraws with
DrawSVG, the coach walks the chosen leg in the chosen direction, the arrival clock moves
and the fare recounts. Holding the seats folds the panel into a boarding pass with a
reference, a perforated stub and a barcode derived from that reference. No card details
are ever collected.

Every dropdown is one component (`makeSelect`) — blurred panel, spring-staggered items,
a ticked active row, and full keyboard support (arrows, Enter, Escape).

## Section by section

| section | technique |
|---|---|
| Preloader | `DrawSVGPlugin` route draw + coach on `MotionPath`, five-panel curtain wipe |
| Hero | `SplitText` masked character reveal over the live world, camera lifted and focused right |
| Header | glass on scroll, hides downward and returns upward, and marks the section you are in |
| The Journey | chapters 01–02, world wide open |
| Routes | pinned horizontal rail that banks into the direction of travel; each card's art is a small landscape built from the same fractal noise as the world — silhouette, graded light and haze, no drawn motifs |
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

A dot that tracks exactly, a ring that trails behind it, and one change of state over
anything pressable. An earlier version leaned and stretched with pointer velocity, carried
a glyph per mode and snapped to each control's exact bounds — all of which read as busy.
Quiet is the point.

## Type

One compact scale lives in [src/styles/tokens.css](src/styles/tokens.css)
(`--fs-nano` … `--fs-display`) and everything else derives from it, so the whole
interface can be tightened or loosened from one place rather than section by section.
Tracking is tokenised the same way (`--tr-key`, `--tr-lab`) so the small uppercase labels
never drift apart from section to section.

The accent lines are set solid rather than in a clipped gradient: the headings are split
into per-character spans, and a background clipped to the parent paints nothing once the
glyphs live in its children.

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
node tools/ui-states.mjs      # menu, dropdown, keyboard listbox, and a hard fleet-scrub check
```

`ui-states.mjs` carries two regression guards worth knowing about:

- it scrubs the fleet section back and forth at speed and asserts the coach still has its
  wheels and trim — a half-finished cross-fade being retimed left a bare box twice;
- it wheels over an open listbox and asserts the **menu** scrolled and the page did not.
  Lenis owns the wheel globally, so every internally-scrolling panel needs
  `data-lenis-prevent` or the page moves instead.
