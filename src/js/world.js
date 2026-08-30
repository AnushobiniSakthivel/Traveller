/* ══════════════════════════════════════════════════════════════
   WORLD — procedural generation of the overland landscape.
   Nothing here is a bitmap: every ridge, dune, pine, streetlight
   and the coach itself is built from math so the journey stays
   sharp at any viewport and can be re-lit for four times of day.
   ══════════════════════════════════════════════════════════════ */

export const H = 1000;          // world height in user units
export const W = 14000;         // road-layer width
export const X0 = 620;          // bus start x (lead-in)
export const XEND = W - 1800;   // bus end x
export const SPAN = XEND - X0;
export const HORIZON = 548;
export const ROAD_W = 62;       // road band thickness

/* deterministic noise so the landscape is identical every load */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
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

/* ── helpers ── */
const p2 = (n) => Math.round(n * 10) / 10;
function polyDown(pts, bottom = H + 40) {
  let d = `M${p2(pts[0][0])},${p2(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += `L${p2(pts[i][0])},${p2(pts[i][1])}`;
  d += `L${p2(pts[pts.length - 1][0])},${bottom}L${p2(pts[0][0])},${bottom}Z`;
  return d;
}
function ridgePts(x0, x1, step, fn) {
  const pts = [];
  for (let x = x0; x <= x1; x += step) pts.push([x, fn(x)]);
  return pts;
}

/* ════════════ FAR LAYER — distant ranges, sea horizon, skyline ════════════ */
export function farLayer(depth) {
  const w = Math.ceil(SPAN * depth + 3200);
  const r = rng(9174);
  let s = '';

  /* haze band along the horizon */
  s += `<rect x="0" y="${HORIZON - 6}" width="${w}" height="${H - HORIZON + 46}" fill="var(--far-haze,#3A1738)" opacity=".34"/>`;

  /* two silhouette ranges */
  const range = (amp, base, seed, cls, op) => {
    const rr = rng(seed);
    const pts = ridgePts(-200, w + 200, 60, (x) => {
      const t = x / w;
      let y = base;
      y -= Math.abs(Math.sin(x * 0.0016 + seed)) * amp;
      y -= Math.abs(Math.sin(x * 0.0041 + seed * 0.7)) * amp * 0.42;
      y += n2(rr) * 5;
      /* mountains grow through the pass chapter, flatten for the city */
      y -= smooth(0.42, 0.62, t) * amp * 0.75;
      y += smooth(0.78, 0.94, t) * amp * 0.9;
      return y;
    });
    return `<path d="${polyDown(pts)}" fill="var(${cls})" opacity="${op}"/>`;
  };
  s += range(150, HORIZON + 6, 3, '--far-a', '.9');
  s += range(96, HORIZON + 54, 11, '--far-b', '1');

  /* distant sea for the coast chapter */
  const seaEnd = SPAN * 0.245 * depth + 1400;
  s += `<rect x="-200" y="${HORIZON + 40}" width="${seaEnd}" height="${H}" fill="var(--sea,#1B6D5C)" opacity=".55"/>`;
  for (let i = 0; i < 90; i++) {
    const x = -180 + r() * (seaEnd + 120), y = HORIZON + 58 + r() * 190;
    s += `<rect x="${p2(x)}" y="${p2(y)}" width="${p2(18 + r() * 46)}" height="2" rx="1" fill="var(--sea-glint,#7FE0C8)" opacity="${(0.1 + r() * 0.3).toFixed(2)}"/>`;
  }

  /* Noctis skyline, far towers */
  const cityX = SPAN * 0.865 * depth + 900;
  for (let i = 0; i < 46; i++) {
    const bw = 26 + r() * 62;
    const bx = cityX + i * 46 + r() * 14;
    const bh = 60 + r() * 240;
    s += `<rect x="${p2(bx)}" y="${p2(HORIZON + 96 - bh)}" width="${p2(bw)}" height="${p2(bh + 120)}" fill="var(--city-far,#1A0F26)"/>`;
    if (r() > 0.45) s += `<rect x="${p2(bx + bw / 2 - 1)}" y="${p2(HORIZON + 96 - bh - 26)}" width="2" height="26" fill="var(--city-far,#1A0F26)"/>`;
  }

  /* birds */
  for (let i = 0; i < 16; i++) {
    const bx = 400 + r() * (w - 800), by = 120 + r() * 260, sc = 0.6 + r() * 0.9;
    s += `<path class="bird" d="M${p2(bx)},${p2(by)} q${p2(9 * sc)},${p2(-7 * sc)} ${p2(18 * sc)},0 q${p2(9 * sc)},${p2(-7 * sc)} ${p2(18 * sc)},0" fill="none" stroke="var(--bird,#3A2049)" stroke-width="${p2(2 * sc)}" stroke-linecap="round" opacity=".7"/>`;
  }

  return svg(w, s, 'far');
}

/* ════════════ MID LAYER — cliffs, dunes, pine slopes, city blocks ════════════ */
export function midLayer(depth) {
  const w = Math.ceil(SPAN * depth + 3000);
  const r = rng(4402);
  const T = (t) => t * SPAN * depth + 700; // world-progress → mid-layer x
  let s = '';

  /* rolling base hills the whole way */
  const pts = ridgePts(-200, w + 200, 42, (x) => {
    const t = x / w;
    let y = HORIZON + 128;
    y -= Math.abs(Math.sin(x * 0.0027 + 2.1)) * 78;
    y -= Math.abs(Math.sin(x * 0.0061 + 0.4)) * 36;
    y -= smooth(0.46, 0.70, t) * 150;
    y += smooth(0.76, 0.95, t) * 130;
    return y;
  });
  s += `<path d="${polyDown(pts)}" fill="var(--mid-a)"/>`;

  /* COAST — cliff stacks and a bay */
  const c0 = T(0.0), c1 = T(0.235);
  for (let x = c0 - 300; x < c1; x += 250 + r() * 160) {
    const h = 90 + r() * 110, wd = 220 + r() * 200;
    const b = HORIZON + 152;
    s += `<path d="M${p2(x)},${p2(b)} L${p2(x + wd * 0.10)},${p2(b - h * 0.72)} `
      + `Q${p2(x + wd * 0.22)},${p2(b - h)} ${p2(x + wd * 0.40)},${p2(b - h * 0.94)} `
      + `L${p2(x + wd * 0.78)},${p2(b - h * 0.66)} L${p2(x + wd * 0.92)},${p2(b - h * 0.30)} `
      + `L${p2(x + wd)},${p2(b)} Z" fill="var(--mid-b)"/>`;
  }
  s += `<rect x="${p2(c0 - 400)}" y="${p2(HORIZON + 148)}" width="${p2(c1 - c0 + 500)}" height="${H}" fill="var(--sea-mid,#155448)" opacity=".8"/>`;

  /* BASIN — long ochre dunes */
  const d0 = T(0.245), d1 = T(0.50);
  for (let k = 0; k < 3; k++) {
    const dp = ridgePts(d0 - 400, d1 + 300, 40, (x) => {
      const u = (x - d0) / (d1 - d0);
      return HORIZON + 150 + k * 42
        - Math.abs(Math.sin(x * 0.0021 + k * 1.7)) * (92 - k * 20)
        - Math.sin(u * Math.PI) * 26;
    });
    s += `<path d="${polyDown(dp)}" fill="var(--dune-${k + 1},#8A4433)" opacity="${1 - k * 0.14}"/>`;
  }

  /* PASS — layered peaks + pine slopes */
  const p0 = T(0.50), p1 = T(0.80);
  for (let x = p0 - 200; x < p1; x += 260 + r() * 160) {
    const h = 200 + r() * 250, wd = 260 + r() * 220;
    const peakY = HORIZON + 120 - h;
    s += `<path d="M${p2(x)},${p2(HORIZON + 160)} L${p2(x + wd * 0.5)},${p2(peakY)} L${p2(x + wd)},${p2(HORIZON + 160)} Z" fill="var(--mid-b)"/>`;
    s += `<path d="M${p2(x + wd * 0.5)},${p2(peakY)} L${p2(x + wd * 0.31)},${p2(peakY + h * 0.3)} L${p2(x + wd * 0.42)},${p2(peakY + h * 0.24)} L${p2(x + wd * 0.5)},${p2(peakY + h * 0.34)} L${p2(x + wd * 0.6)},${p2(peakY + h * 0.22)} L${p2(x + wd * 0.7)},${p2(peakY + h * 0.3)} Z" fill="var(--snow,#CFC3D6)" opacity=".8"/>`;
  }
  for (let x = p0; x < p1 + 200; x += 26 + r() * 22) {
    const th = 34 + r() * 38, ty = HORIZON + 168 + r() * 40;
    s += pine(x, ty, th, 'var(--pine,#12211F)');
  }

  /* CITY — mid-distance blocks with lit windows */
  const y0 = T(0.845);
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

  return svg(w, s, 'mid');
}

/* ════════════ ROAD LAYER — the ground, the line, the props, the coach ════════════ */
export function roadLayer() {
  const r = rng(777);
  let s = '';

  /* ground body under the road */
  const gp = ridgePts(-200, W + 200, 40, (x) => roadY(x) + ROAD_W / 2 - 4);
  s += `<path d="${polyDown(gp)}" fill="var(--ground)"/>`;

  /* verge highlight */
  s += `<path d="${ROAD_D}" fill="none" stroke="var(--verge,#2C1738)" stroke-width="${ROAD_W + 16}" stroke-linecap="round"/>`;
  /* tarmac */
  s += `<path d="${ROAD_D}" fill="none" stroke="var(--tarmac)" stroke-width="${ROAD_W}" stroke-linecap="round"/>`;
  /* centre line */
  s += `<path id="road-dash" d="${ROAD_D}" fill="none" stroke="var(--dash,#EFAE43)" stroke-width="3.4" stroke-dasharray="34 40" opacity=".8"/>`;
  /* edge lines */
  s += `<path d="${ROAD_D}" fill="none" stroke="var(--edge,#F4EEE3)" stroke-width="1.6" opacity=".22" transform="translate(0,${-ROAD_W / 2 + 3})"/>`;
  s += `<path d="${ROAD_D}" fill="none" stroke="var(--edge,#F4EEE3)" stroke-width="1.6" opacity=".22" transform="translate(0,${ROAD_W / 2 - 3})"/>`;

  /* ── roadside props, chosen by chapter ── */
  for (let x = 220; x < W - 200; x += 118 + r() * 92) {
    const t = x / W;
    const y = roadY(x) + ROAD_W / 2 + 4;
    const side = r() > 0.5 ? 1 : -1;
    const yy = side > 0 ? y + 6 : roadY(x) - ROAD_W / 2 - 2;

    if (t < 0.235) {
      /* coast: palms, railings, rocks */
      if (r() > 0.55) s += palm(x, yy, 62 + r() * 46);
      else if (r() > 0.4) s += `<path d="M${p2(x)},${p2(yy)} q${p2(16)},${p2(-14 - r() * 12)} ${p2(34)},0 Z" fill="var(--rock,#241432)"/>`;
      else s += railing(x, yy, 96);
    } else if (t < 0.505) {
      /* basin: cacti, boulders, heat posts */
      if (r() > 0.5) s += cactus(x, yy, 44 + r() * 40);
      else s += `<ellipse cx="${p2(x)}" cy="${p2(yy)}" rx="${p2(14 + r() * 22)}" ry="${p2(7 + r() * 9)}" fill="var(--rock,#3A1B22)"/>`;
    } else if (t < 0.80) {
      /* pass: pines and guard posts */
      s += pine(x, yy, 58 + r() * 54, 'var(--pine,#12211F)');
      if (r() > 0.7) s += railing(x + 40, yy, 70);
    } else {
      /* city approach: streetlights and low walls */
      if (r() > 0.42) s += lamp(x, roadY(x) - ROAD_W / 2, side);
      else s += `<rect x="${p2(x)}" y="${p2(yy - 16)}" width="${p2(50 + r() * 60)}" height="16" fill="var(--rock,#1A0F26)"/>`;
    }
  }

  /* telegraph poles the whole way */
  for (let x = 300; x < W; x += 620) {
    const y = roadY(x) - ROAD_W / 2;
    s += `<g opacity=".7"><rect x="${p2(x)}" y="${p2(y - 150)}" width="4" height="150" fill="var(--pole,#241432)"/>`
      + `<rect x="${p2(x - 22)}" y="${p2(y - 148)}" width="48" height="3.4" fill="var(--pole,#241432)"/></g>`;
    if (x + 620 < W) {
      const y2 = roadY(x + 620) - ROAD_W / 2;
      s += `<path d="M${p2(x + 2)},${p2(y - 144)} Q${p2(x + 312)},${p2((y + y2) / 2 - 108)} ${p2(x + 622)},${p2(y2 - 144)}" fill="none" stroke="var(--pole,#241432)" stroke-width="1.6" opacity=".55"/>`;
    }
  }

  /* km markers at each chapter head */
  [[0.02, '000'], [0.25, '240'], [0.505, '610'], [0.79, '980']].forEach(([t, km]) => {
    const x = t * W, y = roadY(x) - ROAD_W / 2;
    s += `<g><rect x="${p2(x)}" y="${p2(y - 74)}" width="3.4" height="74" fill="var(--sign-post,#4E2E60)"/>`
      + `<rect x="${p2(x - 26)}" y="${p2(y - 106)}" width="60" height="34" rx="3" fill="var(--sign,#2C1738)" stroke="var(--patina)" stroke-width="1.6"/>`
      + `<text x="${p2(x + 4)}" y="${p2(y - 83)}" font-family="Space Mono, monospace" font-size="19" fill="var(--patina-2)" text-anchor="middle">${km}</text></g>`;
  });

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
  s += bus();

  return svg(W, s, 'road');
}

/* ════════════ NEAR LAYER — foreground silhouettes ════════════ */
export function nearLayer(depth) {
  const w = Math.ceil(SPAN * depth + 3400);
  const r = rng(2029);
  let s = '';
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
function palm(x, y, h) {
  let s = `<path d="M${p2(x)},${p2(y)} q${p2(-5)},${p2(-h / 2)} ${p2(6)},${p2(-h)}" fill="none" stroke="var(--palm,#2C1738)" stroke-width="5" stroke-linecap="round"/>`;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI + (i / 5) * Math.PI;
    const fx = x + 6 + Math.cos(a) * h * 0.5, fy = y - h + Math.sin(a) * h * 0.22;
    s += `<path d="M${p2(x + 6)},${p2(y - h)} Q${p2((x + 6 + fx) / 2)},${p2(fy - 16)} ${p2(fx)},${p2(fy)}" fill="none" stroke="var(--palm,#2C1738)" stroke-width="4" stroke-linecap="round"/>`;
  }
  return s;
}
function cactus(x, y, h) {
  return `<g fill="var(--cactus,#1B6D5C)">`
    + `<rect x="${p2(x - 7)}" y="${p2(y - h)}" width="14" height="${p2(h)}" rx="7"/>`
    + `<rect x="${p2(x - 26)}" y="${p2(y - h * 0.62)}" width="11" height="${p2(h * 0.36)}" rx="5.5"/>`
    + `<rect x="${p2(x - 26)}" y="${p2(y - h * 0.62)}" width="24" height="11" rx="5.5"/>`
    + `<rect x="${p2(x + 15)}" y="${p2(y - h * 0.78)}" width="11" height="${p2(h * 0.44)}" rx="5.5"/>`
    + `<rect x="${p2(x + 4)}" y="${p2(y - h * 0.44)}" width="22" height="11" rx="5.5"/></g>`;
}
function railing(x, y, w) {
  let s = `<rect x="${p2(x)}" y="${p2(y - 26)}" width="${p2(w)}" height="3.4" fill="var(--rail,#4E2E60)"/>`;
  for (let i = 0; i <= 3; i++) s += `<rect x="${p2(x + (w / 3) * i)}" y="${p2(y - 26)}" width="3" height="26" fill="var(--rail,#4E2E60)"/>`;
  return s;
}
function lamp(x, y, side) {
  const s2 = side > 0 ? 1 : -1;
  return `<g><rect x="${p2(x)}" y="${p2(y - 168)}" width="4" height="168" fill="var(--pole,#241432)"/>`
    + `<path d="M${p2(x + 2)},${p2(y - 168)} q0,${p2(-26)} ${p2(30 * s2)},${p2(-26)}" fill="none" stroke="var(--pole,#241432)" stroke-width="4"/>`
    + `<ellipse class="lamp-glow" cx="${p2(x + 2 + 30 * s2)}" cy="${p2(y - 190)}" rx="8" ry="4.5" fill="var(--lamp,#EFAE43)"/>`
    + `<path class="lamp-cone" d="M${p2(x + 2 + 30 * s2 - 7)},${p2(y - 188)} L${p2(x + 2 + 30 * s2 - 62)},${p2(y + 14)} L${p2(x + 2 + 30 * s2 + 62)},${p2(y + 14)} L${p2(x + 2 + 30 * s2 + 7)},${p2(y - 188)} Z" fill="url(#lampGrad)"/></g>`;
}

/* ════════════ THE COACH ════════════
   origin (0,0) sits where the tyres meet the tarmac. */
function bus() {
  const L = 240, HALF = 120, TOP = -74, BOT = -16;
  const AX1 = -HALF + 48, AX2 = HALF - 52, WR = 14;

  let win = '';
  for (let i = 0; i < 8; i++) {
    const wx = -HALF + 30 + i * 25;
    win += `<rect x="${wx}" y="${TOP + 10}" width="19" height="25" rx="3" fill="var(--glass-w,#0B1417)" opacity=".9"/>`;
    win += `<rect class="pax" x="${wx + 4}" y="${TOP + 19}" width="11" height="16" rx="5.5" fill="var(--pax,#4E2E60)" opacity="${i % 3 === 0 ? 0.9 : 0.45}"/>`;
    win += `<rect class="win-lit" style="--k:${i % 3 === 0 ? 0.45 : 0.85}" x="${wx}" y="${TOP + 10}" width="19" height="25" rx="3" fill="var(--win-lit,#FFD07A)"/>`;
  }

  return `<g id="bus-pos">
  <g id="bus-tilt">
    <ellipse id="bus-shadow" cx="0" cy="4" rx="126" ry="7" fill="#000" opacity=".4"/>
    <g id="bus-body">
      <path id="bus-beam" d="M${HALF - 2},${-34} L${HALF + 340},${-104} L${HALF + 340},${26} Z" fill="url(#beamGrad)"/>
      <!-- shell -->
      <path d="M${-HALF},${TOP + 6} q0,${-6} 6,${-6} h${L - 44} q38,0 38,34 v${BOT - TOP - 34} q0,4 -4,4 h${-L + 8} q-4,0 -4,-4 Z" fill="var(--bus-body,#F4EEE3)"/>
      <!-- livery band -->
      <path d="M${-HALF},${BOT - 16} h${L} v12 q0,4 -4,4 h${-L + 8} q-4,0 -4,-4 Z" fill="var(--bus-band,#38BFA2)"/>
      <!-- roof rack + luggage -->
      <rect x="${-HALF + 18}" y="${TOP - 8}" width="${L - 82}" height="8" rx="2.5" fill="var(--bus-roof,#2C1738)"/>
      <rect x="${-HALF + 26}" y="${TOP - 16}" width="30" height="8" rx="2" fill="var(--bus-roof,#4E2E60)"/>
      <rect x="${-HALF + 64}" y="${TOP - 14}" width="22" height="6" rx="2" fill="var(--bus-roof,#4E2E60)"/>
      ${win}
      <!-- windscreen -->
      <path d="M${HALF - 42},${TOP + 10} h24 q20,0 20,20 v5 h-44 Z" fill="var(--glass-w,#0B1417)" opacity=".9"/>
      <!-- door -->
      <rect x="${-HALF + 8}" y="${TOP + 8}" width="13" height="${BOT - TOP - 8}" rx="2.5" fill="var(--bus-door,#2C1738)" opacity=".5"/>
      <!-- destination board -->
      <rect x="${HALF - 58}" y="${TOP + 1}" width="46" height="9" rx="1.5" fill="#0B0410"/>
      <text x="${HALF - 35}" y="${TOP + 8.2}" font-family="Space Mono, monospace" font-size="6.6" letter-spacing=".6" fill="var(--ochre)" text-anchor="middle">NOCTIS</text>
      <!-- wordmark -->
      <text x="${-HALF + 36}" y="${BOT - 5}" font-family="Archivo, sans-serif" font-weight="800" font-size="11" letter-spacing="2.4" fill="var(--void)">TRAVELLER</text>
      <!-- lamps -->
      <rect id="bus-head" x="${HALF - 6}" y="${BOT - 30}" width="7" height="8" rx="2" fill="var(--ochre-2,#FFD07A)"/>
      <rect id="bus-tail" x="${-HALF - 1}" y="${BOT - 30}" width="5" height="7" rx="1.6" fill="#C96B4E"/>
      <!-- wheel arches -->
      <circle cx="${AX1}" cy="${-WR}" r="${WR + 4}" fill="var(--bus-arch,#1F1028)"/>
      <circle cx="${AX2}" cy="${-WR}" r="${WR + 4}" fill="var(--bus-arch,#1F1028)"/>
    </g>
    ${wheel(AX1, -WR, WR)}
    ${wheel(AX2, -WR, WR)}
  </g>
</g>`;
}

function wheel(cx, cy, r) {
  return `<g class="wheel">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#0B0410"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.46}" fill="var(--bus-rim,#AC98B8)"/>
    <g stroke="#0B0410" stroke-width="2.4" stroke-linecap="round">
      <line x1="${cx - r * 0.34}" y1="${cy}" x2="${cx + r * 0.34}" y2="${cy}"/>
      <line x1="${cx}" y1="${cy - r * 0.34}" x2="${cx}" y2="${cy + r * 0.34}"/>
    </g>
  </g>`;
}

/* ════════════ svg shell ════════════ */
function svg(w, inner, name) {
  const defs = name === 'road' ? `<defs>
    <linearGradient id="beamGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFD07A" stop-opacity=".6"/>
      <stop offset="100%" stop-color="#FFD07A" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="lampGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFD07A" stop-opacity=".55"/>
      <stop offset="100%" stop-color="#FFD07A" stop-opacity="0"/>
    </linearGradient>
  </defs>` : '';
  return `<svg viewBox="0 0 ${w} ${H}" preserveAspectRatio="none" data-layer="${name}" data-w="${w}">${defs}${inner}</svg>`;
}
