/* ══════════════════════════════════════════════════════════════
   WORLD — procedural generation of the overland landscape.
   Nothing here is a bitmap. The silhouettes come from ridged
   fractal noise rather than sine humps, every mass is filled with
   a light-direction gradient, and distance is sold with real
   aerial perspective — which is the difference between a vector
   illustration and a photographed one.
   ══════════════════════════════════════════════════════════════ */

import { coach, coachDefs } from './coach.js';
import {
  rng, noise1, soft, ridged, smoothstep as smooth, p2,
  fillDown, profile, snowFields, shadowFaces
} from './terrain.js';

export const H = 1000;          // world height in user units
export const W = 14000;         // road-layer width
export const X0 = 620;          // bus start x (lead-in)
export const XEND = W - 700;    // bus end x — deep into Noctis
export const SPAN = XEND - X0;
export const HORIZON = 548;
export const ROAD_W = 62;       // road band thickness

const n2 = (r) => r() * 2 - 1;

/* ── the road profile: one continuous line, coast → basin → pass → city ── */
export function roadY(x) {
  const t = x / W;
  let y = 726;
  y += Math.sin(t * Math.PI * 6.1) * 26;          // long swells
  y += Math.sin(t * Math.PI * 17.3 + 1.1) * 9;    // small undulation
  y -= smooth(0.05, 0.22, t) * 34;                // rise off the coast
  y += smooth(0.24, 0.40, t) * 46;                // drop into the basin
  y -= smooth(0.52, 0.755, t) * 250;              // the climb to Serrat
  y += smooth(0.79, 0.96, t) * 205;               // descent into Noctis
  return y;
}

function roadPathD(step = 46) {
  let d = `M0,${roadY(0).toFixed(1)}`;
  for (let x = step; x <= W; x += step) d += `L${x},${roadY(x).toFixed(1)}`;
  return d;
}
export const ROAD_D = roadPathD();

/* ════════════ shared light ════════════
   One gradient vocabulary, mapped in world units so every layer is
   lit from the same place no matter how wide it is. */
function lightDefs(k) {
  return `
  <linearGradient id="${k}-rockA" gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="0" y2="900">
    <stop offset="0" style="stop-color:var(--far-a)"/><stop offset="1" style="stop-color:var(--far-b)"/>
  </linearGradient>
  <linearGradient id="${k}-rockB" gradientUnits="userSpaceOnUse" x1="0" y1="320" x2="0" y2="980">
    <stop offset="0" style="stop-color:var(--rock)"/><stop offset="1" style="stop-color:var(--mid-b)"/>
  </linearGradient>
  <linearGradient id="${k}-midA" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="1000">
    <stop offset="0" style="stop-color:var(--mid-a)"/><stop offset="1" style="stop-color:var(--mid-b)"/>
  </linearGradient>
  <linearGradient id="${k}-snow" gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="420">
    <stop offset="0"   style="stop-color:var(--snow)" stop-opacity=".92"/>
    <stop offset=".55" style="stop-color:var(--snow)" stop-opacity=".55"/>
    <stop offset="1"   style="stop-color:var(--snow)" stop-opacity="0"/>
  </linearGradient>

  <linearGradient id="${k}-deep" gradientUnits="userSpaceOnUse" x1="0" y1="470" x2="0" y2="1020">
    <stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".40"/>
  </linearGradient>
  <linearGradient id="${k}-rim" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="640">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity=".3"/>
    <stop offset=".35" stop-color="#FFFFFF" stop-opacity=".1"/>
    <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${k}-air" gradientUnits="userSpaceOnUse" x1="0" y1="${HORIZON - 60}" x2="0" y2="${HORIZON + 150}">
    <stop offset="0"   style="stop-color:var(--far-haze)" stop-opacity=".42"/>
    <stop offset=".45" style="stop-color:var(--far-haze)" stop-opacity=".16"/>
    <stop offset="1"   style="stop-color:var(--far-haze)" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${k}-dune" gradientUnits="userSpaceOnUse" x1="0" y1="620" x2="0" y2="1000">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity=".14"/>
    <stop offset=".4" stop-color="#FFFFFF" stop-opacity="0"/>
    <stop offset="1" stop-color="#000000" stop-opacity=".26"/>
  </linearGradient>
  <linearGradient id="${k}-sea" gradientUnits="userSpaceOnUse" x1="0" y1="${HORIZON + 74}" x2="0" y2="${HORIZON + 330}">
    <stop offset="0" style="stop-color:var(--sea-glint)" stop-opacity=".5"/>
    <stop offset=".18" style="stop-color:var(--sea)"/>
    <stop offset="1" style="stop-color:var(--sea-mid)"/>
  </linearGradient>
  <radialGradient id="${k}-cloud" cx=".5" cy=".62" r=".5">
    <stop offset="0" style="stop-color:var(--far-haze)" stop-opacity=".75"/>
    <stop offset="1" style="stop-color:var(--far-haze)" stop-opacity="0"/>
  </radialGradient>`;
}

/* ════════════ FAR LAYER — cloud banks, distant ranges, sea, skyline ════════════ */
export function farLayer(depth) {
  const w = Math.ceil(SPAN * depth + 3200);
  const r = rng(9174);
  /* a feature that belongs at road-progress t sits at t·W·depth in this
     layer's own space — the camera pans each layer by exactly that much. */
  const T = (t) => t * W * depth;
  let s = '';

  /* cloud banks, sitting on the haze */
  for (let i = 0; i < 26; i++) {
    const cx = r() * w, cy = 150 + r() * 260;
    const rx = 180 + r() * 340, ry = 26 + r() * 44;
    s += `<ellipse cx="${p2(cx)}" cy="${p2(cy)}" rx="${p2(rx)}" ry="${p2(ry)}" `
      + `fill="url(#far-cloud)" opacity="${(0.22 + r() * 0.4).toFixed(2)}"/>`;
  }

  /* haze band along the horizon */
  s += `<rect x="0" y="${HORIZON - 10}" width="${w}" height="${H - HORIZON + 60}" `
    + `fill="var(--far-haze,#3A1738)" opacity=".3"/>`;

  /* two ranges — ridged noise, gradient-lit, snow above the line, shadowed faces */
  const range = (seed, amp, base, freq, grad, snowY, op) => {
    const n = noise1(seed);
    const nb = noise1(seed + 991);
    const CH = W * depth;                 // one full journey, in this layer's units
    const pts = profile(-240, w + 240, 34, (x) => {
      const t = x / CH;
      /* low hills along the coast and the basin; a real range at the pass */
      const env = 0.3 + smooth(0.34, 0.60, t) * 0.9 - smooth(0.76, 0.94, t) * 1.0;
      let y = base;
      y -= ridged(n, x * freq, 5) * amp * Math.max(0.16, env);
      y -= soft(nb, x * freq * 0.31, 3) * amp * 0.3 * Math.max(0.2, env);
      return y;
    });
    let out = `<path d="${fillDown(pts, H + 60)}" fill="url(#${grad})" opacity="${op}"/>`;
    out += `<path d="${fillDown(pts, H + 60)}" fill="url(#far-rim)"/>`;
    for (const d of shadowFaces(pts, 70, H + 60)) out += `<path d="${d}" fill="#000" opacity=".13"/>`;
    const wob = (x) => soft(nb, x * 0.006, 2) * 46 - 23;
    for (const d of snowFields(pts, snowY, wob)) out += `<path d="${d}" fill="url(#far-snow)"/>`;
    out += `<path d="${fillDown(pts, H + 60)}" fill="url(#far-deep)"/>`;
    return out;
  };
  s += range(3, 178, HORIZON + 14, 0.0021, 'far-rockA', HORIZON - 96, '.92');
  s += range(11, 108, HORIZON + 66, 0.0034, 'far-rockB', HORIZON - 40, '1');

  /* No chapter content lives out here. This layer pans seven times
     slower than the road, so anything chapter-specific placed on it
     stays in frame for two thirds of the journey — the sea and the
     city belong on the mid layer, where one chapter is one frame. */

  /* aerial perspective: everything far away gets the sky's colour back */
  s += `<rect x="-240" y="${HORIZON - 60}" width="${w + 480}" height="260" fill="url(#far-air)"/>`;

  return svg(w, s, 'far');
}

/* ════════════ MID LAYER — cliffs, dunes, pine slopes, city blocks ════════════ */
export function midLayer(depth) {
  const w = Math.ceil(SPAN * depth + 3000);
  const r = rng(4402);
  const T = (t) => t * W * depth; // road progress → this layer's own x
  let s = '';

  /* rolling base hills the whole way */
  const nh = noise1(2201);
  const CH = W * depth;
  const hills = profile(-240, w + 240, 30, (x) => {
    const t = x / CH;
    let y = HORIZON + 132;
    y -= soft(nh, x * 0.0016, 4) * 96;
    y -= soft(nh, x * 0.0071, 3) * 30;
    y -= smooth(0.46, 0.70, t) * 150;
    y += smooth(0.76, 0.95, t) * 130;
    return y;
  });
  s += `<path d="${fillDown(hills, H + 60)}" fill="url(#mid-midA)"/>`;
  s += `<path d="${fillDown(hills, H + 60)}" fill="url(#mid-rim)"/>`;
  for (const d of shadowFaces(hills, 60, H + 60)) s += `<path d="${d}" fill="#000" opacity=".1"/>`;

  const c0 = T(0.0), c1 = T(0.235);

  /* ── the Atlantic ──
     Water does not end on a ruled line. The sea is bounded below by a
     shoreline that wanders and recedes as the coast gives out, with wet
     sand and a foam edge where it meets the land. ── */
  const nsh = noise1(9090);
  const shoreY = (x) => {
    const u = (x - c0) / Math.max(1, c1 - c0);
    return HORIZON + 330
      - smooth(0.50, 1.02, u) * 256          // the water pulls back into the basin
      + soft(nsh, x * 0.0035, 3) * 40 - 20;  // and wanders while it does
  };
  const sx0 = c0 - 700, sx1 = c1 + 260;
  const shore = profile(sx0, sx1, 16, shoreY);

  /* water */
  let seaD = `M${p2(sx0)},${p2(HORIZON + 74)}L${p2(sx1)},${p2(HORIZON + 74)}`;
  for (let i = shore.length - 1; i >= 0; i--) seaD += `L${p2(shore[i][0])},${p2(shore[i][1])}`;
  s += `<path d="${seaD}Z" fill="url(#mid-sea)"/>`;

  /* chop, shortening with distance and stopping at the water's edge */
  const nw = noise1(4321);
  for (let i = 0; i < 240; i++) {
    const wx = sx0 + r() * (sx1 - sx0);
    const edge = shoreY(wx);
    const span = edge - (HORIZON + 84);
    if (span < 24) continue;
    const wy = HORIZON + 84 + Math.pow(r(), 1.7) * (span - 14);
    const near = (wy - HORIZON - 84) / span;
    const len = 5 + near * 52 + soft(nw, i * 2.7, 2) * 22;
    s += `<rect x="${p2(wx)}" y="${p2(wy)}" width="${p2(len)}" height="${p2(1 + near * 1.5)}" rx=".7" `
      + `fill="var(--sea-glint,#7FE0C8)" opacity="${(0.06 + soft(nw, i * 1.3, 2) * 0.3).toFixed(2)}"/>`;
  }

  /* wet sand, then the foam line itself */
  let wetD = `M${p2(shore[0][0])},${p2(shore[0][1])}`;
  for (let i = 1; i < shore.length; i++) wetD += `L${p2(shore[i][0])},${p2(shore[i][1])}`;
  for (let i = shore.length - 1; i >= 0; i--) {
    wetD += `L${p2(shore[i][0])},${p2(shore[i][1] + 26 + soft(nsh, shore[i][0] * 0.02, 2) * 14)}`;
  }
  s += `<path d="${wetD}Z" fill="var(--sea-mid,#155448)" opacity=".38"/>`;
  let foam = `M${p2(shore[0][0])},${p2(shore[0][1])}`;
  for (let i = 1; i < shore.length; i++) foam += `L${p2(shore[i][0])},${p2(shore[i][1])}`;
  s += `<path d="${foam}" fill="none" stroke="var(--sea-glint,#7FE0C8)" stroke-width="2.2" opacity=".42"/>`;

  /* COAST — eroded cliff stacks and a bay */
  const nc = noise1(88);
  const cliff = profile(c0 - 400, c1 + 200, 22, (x) => {
    const u = (x - c0) / Math.max(1, c1 - c0);
    let y = HORIZON + 158;
    y -= ridged(nc, x * 0.0058, 4) * 132;
    y -= soft(nc, x * 0.0017, 2) * 40;
    y += smooth(0.86, 1.06, u) * 150;      // the cliffs die away into the basin
    return y;
  });
  s += `<path d="${fillDown(cliff, H + 60)}" fill="url(#mid-midA)"/>`;
  for (const d of shadowFaces(cliff, 96, H + 60)) s += `<path d="${d}" fill="#000" opacity=".2"/>`;
  s += `<path d="${fillDown(cliff, H + 60)}" fill="url(#mid-deep)"/>`;

  /* BASIN — long wind-carved dunes, lit crest and shadow slip-face */
  const d0 = T(0.245), d1 = T(0.52);
  for (let k = 0; k < 3; k++) {
    const nd = noise1(310 + k * 77);
    const dp = profile(d0 - 500, d1 + 300, 26, (x) => {
      const u = (x - d0) / Math.max(1, d1 - d0);
      return HORIZON + 152 + k * 44
        - soft(nd, x * 0.0014, 3) * (104 - k * 22)
        - soft(nd, x * 0.0062, 2) * 22
        - Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * 26;
    });
    s += `<path d="${fillDown(dp, H + 60)}" fill="var(--dune-${k + 1},#8A4433)" opacity="${1 - k * 0.1}"/>`;
    s += `<path d="${fillDown(dp, H + 60)}" fill="url(#mid-dune)"/>`;
    for (const d of shadowFaces(dp, 62 - k * 12, H + 60)) s += `<path d="${d}" fill="#000" opacity=".22"/>`;
    /* the sunlit crest line */
    let crest = `M${p2(dp[0][0])},${p2(dp[0][1])}`;
    for (let i = 1; i < dp.length; i++) crest += `L${p2(dp[i][0])},${p2(dp[i][1])}`;
    s += `<path d="${crest}" fill="none" stroke="#FFFFFF" stroke-width="1.8" opacity="${(0.24 - k * 0.05).toFixed(2)}"/>`;
  }

  /* PASS — a real range: ridged rock, snow above the line, a tree line below it */
  const p0 = T(0.48), p1 = T(0.86);
  const np = noise1(6120), nq = noise1(6121), nr = noise1(6122);
  const passEnv = (x) => {
    const u = (x - p0) / Math.max(1, p1 - p0);
    return smooth(-0.10, 0.22, u) * (1 - smooth(0.80, 1.08, u));
  };

  /* the high range, snow-capped */
  const peaks = profile(p0 - 500, p1 + 300, 15, (x) => {
    const env = passEnv(x);
    let y = HORIZON + 176;
    y -= ridged(np, x * 0.0021, 6) * 700 * env;
    y -= ridged(nq, x * 0.0085, 3) * 96 * env;
    return y;
  });
  s += `<path d="${fillDown(peaks, H + 60)}" fill="url(#mid-rockA)"/>`;
  s += `<path d="${fillDown(peaks, H + 60)}" fill="url(#mid-rim)"/>`;
  for (const d of shadowFaces(peaks, 170, H + 60)) s += `<path d="${d}" fill="#000" opacity=".3"/>`;
  const wob = (x) => soft(nq, x * 0.013, 3) * 96 - 40 + soft(np, x * 0.052, 2) * 30;
  for (const d of snowFields(peaks, HORIZON - 268, wob)) s += `<path d="${d}" fill="url(#mid-snow)"/>`;
  s += `<path d="${fillDown(peaks, H + 60)}" fill="url(#mid-deep)"/>`;

  /* a nearer, darker ridge in front of it — depth needs two planes */
  const fore = profile(p0 - 500, p1 + 300, 15, (x) => {
    const env = passEnv(x);
    return HORIZON + 208 - ridged(nr, x * 0.0038, 5) * 340 * env;
  });
  s += `<path d="${fillDown(fore, H + 60)}" fill="url(#mid-rockB)"/>`;
  for (const d of shadowFaces(fore, 120, H + 60)) s += `<path d="${d}" fill="#000" opacity=".24"/>`;
  s += `<path d="${fillDown(fore, H + 60)}" fill="url(#mid-deep)"/>`;

  /* the tree line: dense low down, thinning out as the ground rises */
  for (let i = 0; i < fore.length; i += 2) {
    const [x, y] = fore[i];
    if (x < p0 - 200 || x > p1 + 200) continue;
    const alt = (HORIZON + 208 - y) / 340;             // 0 at the valley, 1 at the crest
    const density = Math.max(0, 1 - alt * 1.55);
    if (soft(nq, x * 0.09, 2) > density) continue;
    const th = (26 + soft(np, x * 0.21, 2) * 44) * (0.55 + density * 0.65);
    s += pine(x, y + 12 + soft(np, x * 0.05, 2) * 26, th, 'var(--pine,#12211F)');
  }

  /* CITY — a far row for depth, then the blocks you actually arrive at */
  const y0 = T(0.845);
  for (let i = 0; i < 34; i++) {
    const bw = 30 + r() * 58, bx = y0 - 120 + i * 62 + r() * 18, bh = 70 + r() * 250;
    s += `<rect x="${p2(bx)}" y="${p2(HORIZON + 150 - bh)}" width="${p2(bw)}" height="${p2(bh + 220)}" fill="var(--city-far,#1A0F26)"/>`;
    if (r() > 0.5) s += `<rect x="${p2(bx + bw / 2 - 1)}" y="${p2(HORIZON + 150 - bh - 24)}" width="2" height="24" fill="var(--city-far,#1A0F26)"/>`;
  }
  for (let i = 0; i < 42; i++) {
    const bw = 44 + r() * 90, bx = y0 + i * 78 + r() * 24, bh = 90 + r() * 300;
    const by = HORIZON + 170 - bh;
    s += `<rect x="${p2(bx)}" y="${p2(by)}" width="${p2(bw)}" height="${p2(bh + 200)}" fill="var(--city-mid,#150B22)"/>`;
    const cols = Math.min(4, Math.max(1, Math.floor(bw / 18))), rows = Math.min(9, Math.floor(bh / 22));
    for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < rows; cy++) {
      if (r() > 0.52) continue;
      s += `<rect class="win" style="--k:${(0.3 + r() * 0.7).toFixed(2)}" x="${p2(bx + 7 + cx * 18)}" y="${p2(by + 12 + cy * 22)}" width="6" height="9" fill="var(--win,#EFAE43)"/>`;
    }
  }

  /* aerial perspective again, weaker — this layer is nearer */
  s += `<rect x="-240" y="${HORIZON - 40}" width="${w + 480}" height="165" fill="url(#mid-air)" opacity=".2"/>`;

  return svg(w, s, 'mid');
}

/* ════════════ ROAD LAYER — the ground, the line, the props, the coach ════════════ */
export function roadLayer() {
  const r = rng(777);
  let s = '';

  /* ground body under the road */
  const gp = profile(-200, W + 200, 40, (x) => roadY(x) + ROAD_W / 2 - 4);
  s += `<path d="${fillDown(gp, H + 40)}" fill="var(--ground)"/>`;
  s += `<path d="${fillDown(gp, H + 40)}" fill="url(#road-deep)"/>`;

  /* ── the road: a band of tarmac and one dashed line. Edge lines,
     verge strokes and a sheen on top of that read as noise at this
     scale, so they are gone. ── */
  s += `<path d="${ROAD_D}" fill="none" stroke="var(--tarmac)" stroke-width="${ROAD_W}" stroke-linecap="round"/>`;
  s += `<path id="road-dash" d="${ROAD_D}" fill="none" stroke="var(--dash,#EFAE43)" stroke-width="3" stroke-dasharray="30 44" opacity=".55"/>`;

  /* ── roadside: one kind of thing per chapter, sparsely, large enough to read ── */
  for (let x = 260; x < W - 200; x += 300 + r() * 260) {
    const t = x / W;
    const y = roadY(x) - ROAD_W / 2;
    if (t > 0.50 && t < 0.84) {
      /* the pass is the only chapter with roadside planting */
      s += pine(x, y + 8, 74 + r() * 62, 'var(--pine,#12211F)');
    } else if (t >= 0.86) {
      /* and the city approach is the only one with lamps */
      s += lamp(x, y, 1);
    }
  }

  /* the bridge on the pass */
  {
    const bx = 0.665 * W, bw = 620;
    const by = roadY(bx + bw / 2) + ROAD_W / 2;
    s += `<g opacity=".92">`;
    for (let i = 0; i <= 6; i++) {
      const px = bx + (bw / 6) * i;
      s += `<rect x="${p2(px)}" y="${p2(roadY(px) + ROAD_W / 2)}" width="7" height="${p2(H - roadY(px))}" fill="var(--bridge,#1A0F26)"/>`;
    }
    s += `<path d="M${p2(bx)},${p2(by + 120)} Q${p2(bx + bw / 2)},${p2(by + 250)} ${p2(bx + bw)},${p2(by + 120)}" fill="none" stroke="var(--bridge,#1A0F26)" stroke-width="9"/>`;
    s += `</g>`;
  }

  /* the coach */
  s += coach('bus');

  return svg(W, s, 'road');
}

/* ════════════ NEAR LAYER — foreground silhouettes ════════════ */
export function nearLayer(depth) {
  const w = Math.ceil(SPAN * depth + 3400);
  const r = rng(2029);
  let s = '';
  s += `<rect x="-240" y="${H - 300}" width="${w + 480}" height="340" fill="url(#near-deep)"/>`;
  for (let x = -200; x < w; x += 90 + r() * 190) {
    const k = r();
    const base = H + 10;
    if (k > 0.66) s += pine(x, base, 150 + r() * 190, 'var(--near-a)');
    else if (k > 0.34) {
      s += `<path d="M${p2(x)},${p2(base)} q${p2(28)},${p2(-52 - r() * 60)} ${p2(62)},0 Z" fill="var(--near-a)"/>`;
    } else {
      for (let g = 0; g < 7; g++) {
        const gx = x + g * 9;
        s += `<path d="M${p2(gx)},${p2(base)} q${p2(3)},${p2(-26 - r() * 28)} ${p2(9)},${p2(-38 - r() * 26)}" fill="none" stroke="var(--near-a)" stroke-width="3.4" stroke-linecap="round"/>`;
      }
    }
  }
  return svg(w, s, 'near');
}

/* ════════════ props ════════════ */
function pine(x, y, h, fill) {
  const w = h * 0.42;
  let d = `M${p2(x)},${p2(y)}`;
  for (let i = 0; i < 3; i++) {
    const yy = y - (h / 3) * i;
    const ww = w * (1 - i * 0.24);
    d += `L${p2(x - ww / 2)},${p2(yy)} L${p2(x)},${p2(yy - h / 2.1)} L${p2(x + ww / 2)},${p2(yy)} `;
  }
  d += `L${p2(x)},${p2(y - h)}Z`;
  return `<path d="${d}" fill="${fill}"/>` +
    `<rect x="${p2(x - 2)}" y="${p2(y - 10)}" width="4" height="12" fill="${fill}"/>`;
}
function lamp(x, y, side) {
  const s2 = side > 0 ? 1 : -1;
  return `<g><rect x="${p2(x)}" y="${p2(y - 168)}" width="4" height="168" fill="var(--pole,#241432)"/>`
    + `<path d="M${p2(x + 2)},${p2(y - 168)} q0,${p2(-26)} ${p2(30 * s2)},${p2(-26)}" fill="none" stroke="var(--pole,#241432)" stroke-width="4"/>`
    + `<ellipse class="lamp-glow" cx="${p2(x + 2 + 30 * s2)}" cy="${p2(y - 190)}" rx="8" ry="4.5" fill="var(--lamp,#EFAE43)"/>`
    + `<ellipse class="lamp-cone" cx="${p2(x + 2 + 30 * s2)}" cy="${p2(y + 6)}" rx="70" ry="12" fill="url(#lampGrad)"/></g>`;
}

/* ════════════ svg shell ════════════ */
function svg(w, inner, name) {
  const extra = name === 'road' ? `
    <linearGradient id="lampGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E5AC81" stop-opacity=".55"/>
      <stop offset="100%" stop-color="#E5AC81" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="road-sheen" gradientUnits="userSpaceOnUse" x1="0" y1="560" x2="0" y2="1000">
      <stop offset="0" style="stop-color:var(--s-c)" stop-opacity=".16"/>
      <stop offset="1" style="stop-color:var(--s-b)" stop-opacity=".05"/>
    </linearGradient>
    ${coachDefs('bus')}` : '';
  return `<svg viewBox="0 0 ${w} ${H}" preserveAspectRatio="none" data-layer="${name}" data-w="${w}">`
    + `<defs>${lightDefs(name)}${extra}</defs>${inner}</svg>`;
}
