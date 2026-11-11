/* ══════════════════════════════════════════════════════════════
   CARD ART — six small landscapes, built the same way the world
   is: ridged fractal noise for the silhouettes, aerial perspective
   for the depth, one light source for everything.

   Deliberately no motifs — no triangle peaks, no snow caps, no
   little drawn coach. What sells a place is the air between you
   and it, so each layer is only a silhouette, a gradient and the
   haze that sits in front of it.
   ══════════════════════════════════════════════════════════════ */
import { noise1, soft, ridged, profile, fillDown, p2, rng } from './terrain.js';

const VW = 420, VH = 280;

/* ── one ridge: a noise profile, filled with a vertical light ramp,
      then veiled by the air in front of it ── */
function ridge(id, i, { seed, y, amp, rough, freq = 1, top, bot, haze, hazeA, step = 5 }) {
  const n = noise1(seed);
  /* the base frequency is what decides whether a card reads as a
     landscape or as a horizon line: too low and every ridge is flat. */
  const fn = rough
    ? (x) => y - ridged(n, x * 0.0095 * freq + seed * 0.01, 5) * amp
    : (x) => y - soft(n, x * 0.0072 * freq + seed * 0.01, 4) * amp;
  const pts = profile(-10, VW + 10, step, fn);
  const g = `lg${id}-${i}`;
  return {
    def: `<linearGradient id="${g}" x1="0" y1="${p2(y - amp)}" x2="0" y2="${VH}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`,
    body: `<path d="${fillDown(pts, VH)}" fill="url(#${g})"/>`
      /* the haze is what makes distance legible */
      + (hazeA ? `<path d="${fillDown(pts, VH)}" fill="${haze}" opacity="${hazeA}"/>` : '')
  };
}

/* a still water plane. The shoreline is a haze, not a drawn line:
   a hard 1px edge is the single fastest way to look like a sticker. */
function water(id, y, near, far, glint) {
  return {
    def: `<linearGradient id="wt${id}" x1="0" y1="${y}" x2="0" y2="${VH}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${far}"/><stop offset="1" stop-color="${near}"/></linearGradient>
    <linearGradient id="wg${id}" x1="0" y1="${y - 10}" x2="0" y2="${y + 26}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${glint}" stop-opacity=".22"/>
      <stop offset="1" stop-color="${glint}" stop-opacity="0"/></linearGradient>`,
    body: `<rect x="0" y="${y}" width="${VW}" height="${VH - y}" fill="url(#wt${id})"/>`
      + `<rect x="0" y="${y - 10}" width="${VW}" height="36" fill="url(#wg${id})"/>`
  };
}

/* the light itself: a disc with two falloffs, never a hard circle */
function light(id, x, y, r, core, glow) {
  return {
    def: `<radialGradient id="sn${id}"><stop offset="0" stop-color="${core}" stop-opacity=".55"/>
      <stop offset=".22" stop-color="${core}" stop-opacity=".26"/>
      <stop offset=".6" stop-color="${glow}" stop-opacity=".1"/>
      <stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>`,
    body: `<circle cx="${x}" cy="${y}" r="${r * 3.4}" fill="url(#sn${id})"/>`
      + `<circle cx="${x}" cy="${y}" r="${r}" fill="${core}" opacity=".82"/>`
  };
}

/* the road, read as a line running away from you rather than a band */
function road(y, tilt, tarmac, edge) {
  const y0 = y + tilt, y1 = y - tilt;
  return `<path d="M-12,${y0 + 16} L${VW + 12},${y1 + 10} L${VW + 12},${y1 - 9} L-12,${y0 - 13} Z" fill="${tarmac}"/>`
    + `<path d="M-12,${y0 - 13} L${VW + 12},${y1 - 9}" stroke="${edge}" stroke-width="1" opacity=".42" fill="none"/>`
    + `<path d="M-12,${y0 + 2} L${VW + 12},${y1 + 1}" stroke="${edge}" stroke-width="1.4"
         stroke-dasharray="16 22" opacity=".5" fill="none"/>`;
}

/* a city is a field of light on the floor of a valley, not windows */
function glowfield(id, seed, y, spread, tint) {
  const r = rng(seed);
  let s = `<rect x="0" y="${y - 26}" width="${VW}" height="${spread + 26}" fill="url(#cg${id})" opacity=".55"/>`;
  for (let i = 0; i < 90; i++) {
    const x = r() * VW, yy = y + r() * spread;
    s += `<rect x="${p2(x)}" y="${p2(yy)}" width="${(0.8 + r() * 1.5).toFixed(1)}" height="1" fill="${tint}" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  }
  return {
    def: `<linearGradient id="cg${id}" x1="0" y1="${y - 26}" x2="0" y2="${y + spread}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${tint}" stop-opacity="0"/><stop offset=".45" stop-color="${tint}" stop-opacity=".22"/>
      <stop offset="1" stop-color="${tint}" stop-opacity="0"/></linearGradient>`,
    body: s
  };
}

function stars(seed, n, maxY, tint) {
  const r = rng(seed); let s = '';
  for (let i = 0; i < n; i++)
    s += `<circle cx="${p2(r() * VW)}" cy="${p2(r() * maxY)}" r="${(r() * 0.85 + 0.3).toFixed(2)}" fill="${tint}" opacity="${(0.2 + r() * 0.55).toFixed(2)}"/>`;
  return s;
}

/* ── the six places. Landscape colours only: basalt, oyster, sage,
      terracotta and the greys that sit between them. ── */
const PLACES = [
  { /* 01 Kalvari Coast — first light off the Atlantic */
    sky: ['#1A2028', '#4A4A4C', '#9A8272'],
    sun: { x: 306, y: 132, r: 15, core: '#F2D9BC', glow: '#C98A5E' },
    sea: { y: 188, far: '#333F45', near: '#1A2024', glint: '#C9C0B4' },
    ridges: [
      { seed: 12, y: 176, amp: 44, rough: true, top: '#4C4E4E', bot: '#33383A', haze: '#8E8A84', hazeA: .34 },
      { seed: 48, y: 196, amp: 26, rough: true, top: '#33383A', bot: '#22262A', haze: '#8E8A84', hazeA: .16 }
    ],
    near: { seed: 71, y: 262, amp: 40, rough: false, top: '#191817', bot: '#0D0C0C' },
    road: { y: 240, tilt: 9, tarmac: '#202020', edge: '#C9A187' }
  },
  { /* 02 Amber Basin — high noon, heat lifting off the floor */
    sky: ['#7E8A90', '#B4B0A4', '#DCC9A8'],
    sun: { x: 322, y: 104, r: 15, core: '#FFF8E8', glow: '#E5C99A' },
    ridges: [
      { seed: 5, y: 162, amp: 40, rough: true, freq: 1.3, top: '#9A948A', bot: '#877D73', haze: '#CFC7B6', hazeA: .52 },
      { seed: 33, y: 194, amp: 42, rough: false, freq: 1.5, top: '#A8825E', bot: '#8A6A4A', haze: '#CFC7B6', hazeA: .26 },
      { seed: 91, y: 226, amp: 30, rough: false, freq: 2.1, top: '#B08453', bot: '#8A6238', haze: '#CFC7B6', hazeA: .1 }
    ],
    near: { seed: 15, y: 268, amp: 30, rough: false, top: '#5E4632', bot: '#2E241C' },
    road: { y: 246, tilt: -9, tarmac: '#3A322C', edge: '#E8DCC6' }
  },
  { /* 03 Serrat Pass — the minute after the sun leaves the ridge */
    sky: ['#191B22', '#4C4046', '#A0705A'],
    sun: { x: 116, y: 108, r: 11, core: '#E8B489', glow: '#8B5A38' },
    ridges: [
      { seed: 21, y: 150, amp: 78, rough: true, top: '#5A555A', bot: '#3A363C', haze: '#8A8088', hazeA: .4 },
      { seed: 64, y: 186, amp: 62, rough: true, top: '#3E3A3E', bot: '#292629', haze: '#8A8088', hazeA: .2 },
      { seed: 88, y: 218, amp: 42, rough: true, top: '#262326', bot: '#18161A', haze: '#8A8088', hazeA: .08 }
    ],
    near: { seed: 40, y: 272, amp: 34, rough: true, top: '#151414', bot: '#0A0A0A' },
    road: { y: 252, tilt: 7, tarmac: '#1E1D1E', edge: '#C98A5E' }
  },
  { /* 04 Noctis Night Run — the valley with its lights still on */
    sky: ['#07080C', '#111318', '#232029'],
    stars: 70,
    moon: { x: 324, y: 62, r: 13, core: '#F2EFE8', glow: '#8A8A92' },
    city: { seed: 3, y: 206, spread: 30, tint: '#E5AC81' },
    ridges: [
      { seed: 9, y: 190, amp: 46, rough: true, top: '#22242C', bot: '#15161B', haze: '#3A3C46', hazeA: .3 },
      { seed: 57, y: 214, amp: 30, rough: true, top: '#16171C', bot: '#0C0D10', haze: '#3A3C46', hazeA: .12 }
    ],
    near: { seed: 26, y: 270, amp: 30, rough: false, top: '#0C0C0F', bot: '#060607' },
    road: { y: 250, tilt: -6, tarmac: '#151518', edge: '#C98A5E' }
  },
  { /* 05 Vell Lakes — cold water, flat light */
    sky: ['#2A2E33', '#5E6266', '#96968E'],
    sun: { x: 98, y: 86, r: 12, core: '#E4E2D8', glow: '#9CB7A4' },
    ridges: [
      { seed: 17, y: 154, amp: 58, rough: true, top: '#5A6062', bot: '#3E4446', haze: '#9AA09A', hazeA: .42 },
      { seed: 73, y: 180, amp: 34, rough: true, top: '#3A4040', bot: '#282C2C', haze: '#9AA09A', hazeA: .18 }
    ],
    sea: { y: 198, far: '#2A3635', near: '#151C1C', glint: '#C6D8CB' },
    near: { seed: 51, y: 272, amp: 26, rough: false, top: '#151716', bot: '#0A0B0A' },
    road: { y: 256, tilt: 6, tarmac: '#1C1E1D', edge: '#9CB7A4' }
  },
  { /* 06 The Full Overland — every chapter at once, seen from height */
    sky: ['#101216', '#2E2C30', '#6E5A4C'],
    stars: 30,
    sun: { x: 368, y: 104, r: 12, core: '#E8C6A4', glow: '#8B5A38' },
    ridges: [
      { seed: 2, y: 158, amp: 54, rough: true, top: '#4A4848', bot: '#332F2E', haze: '#7E7A76', hazeA: .38 },
      { seed: 44, y: 188, amp: 46, rough: true, top: '#332F2E', bot: '#211E1D', haze: '#7E7A76', hazeA: .2 },
      { seed: 86, y: 216, amp: 34, rough: false, top: '#211E1D', bot: '#141312', haze: '#7E7A76', hazeA: .08 }
    ],
    near: { seed: 62, y: 274, amp: 28, rough: false, top: '#121110', bot: '#080807' },
    road: { y: 254, tilt: 5, tarmac: '#1A1918', edge: '#C98A5E' },
    line: true
  }
];

function build(P, id) {
  const defs = [];
  let body = '';

  /* sky */
  defs.push(`<linearGradient id="sk${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${P.sky[0]}"/><stop offset="58%" stop-color="${P.sky[1]}"/>
    <stop offset="100%" stop-color="${P.sky[2]}"/></linearGradient>`);
  body += `<rect width="${VW}" height="${VH}" fill="url(#sk${id})"/>`;

  if (P.stars) body += stars(id + 17, P.stars, 150, '#F5F1EA');

  const disc = P.sun || P.moon;
  if (disc) { const l = light(id, disc.x, disc.y, disc.r, disc.core, disc.glow); defs.push(l.def); body += l.body; }

  /* distance first, so every nearer mass covers the air in front of it */
  P.ridges.forEach((cfg, i) => { const r = ridge(id, i, cfg); defs.push(r.def); body += r.body; });

  if (P.city) { const c = glowfield(id, P.city.seed, P.city.y, P.city.spread, P.city.tint); defs.push(c.def); body += c.body; }
  if (P.sea) { const w = water(id, P.sea.y, P.sea.near, P.sea.far, P.sea.glint); defs.push(w.def); body += w.body; }

  if (P.road) body += road(P.road.y, P.road.tilt, P.road.tarmac, P.road.edge);

  /* the route itself, only on the card that sells the whole line */
  if (P.line) {
    body += `<path d="M40,232 C104,232 116,150 178,148 S278,212 324,180 S372,120 386,112"
      fill="none" stroke="#C6D8CB" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 6" opacity=".72"/>`;
    [[40, 232], [178, 148], [324, 180], [386, 112]].forEach(([x, y]) => {
      body += `<circle cx="${x}" cy="${y}" r="3" fill="#E5AC81"/><circle cx="${x}" cy="${y}" r="6.5" fill="#E5AC81" opacity=".2"/>`;
    });
  }

  const n = ridge(id, 90, P.near);
  defs.push(n.def); body += n.body;

  /* the air in the frame itself: a low vignette and a top gradient,
     which is what a lens does and an illustration does not */
  defs.push(`<linearGradient id="vg${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0A0908" stop-opacity=".34"/>
    <stop offset=".34" stop-color="#0A0908" stop-opacity="0"/>
    <stop offset="1" stop-color="#0A0908" stop-opacity=".5"/></linearGradient>`);
  body += `<rect width="${VW}" height="${VH}" fill="url(#vg${id})"/>`;

  return `<defs>${defs.join('')}</defs>${body}`;
}

export default function paintCards() {
  document.querySelectorAll('.card__art').forEach((art, i) => {
    const P = PLACES[i % PLACES.length];
    art.innerHTML = `<svg class="card__scene" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice">${build(P, i)}</svg>`;
  });
}
