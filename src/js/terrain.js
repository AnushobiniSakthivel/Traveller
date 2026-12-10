/* ══════════════════════════════════════════════════════════════
   TERRAIN — the maths the landscape is made of.

   Sine humps read as cartoon because real ridgelines are
   self-similar: big shapes carrying smaller shapes carrying
   smaller ones again. These are seeded value-noise fBm variants —
   `soft` for hills and dunes, `ridged` for rock, which sharpens
   crests and rounds valleys the way erosion actually does.
   ══════════════════════════════════════════════════════════════ */

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 1-D value noise on a 1024-entry table, smoothstep-interpolated */
export function noise1(seed) {
  const r = rng(seed);
  const N = 1024;
  const tab = new Float64Array(N);
  for (let i = 0; i < N; i++) tab[i] = r();
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = tab[((i % N) + N) % N];
    const b = tab[(((i + 1) % N) + N) % N];
    const t = f * f * (3 - 2 * f);
    return a + (b - a) * t;
  };
}

/* rolling, organic — hills, dunes, water */
export function soft(n, x, oct = 4, gain = 0.5, lac = 2.07) {
  let amp = 1, f = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) { sum += n(x * f) * amp; norm += amp; amp *= gain; f *= lac; }
  return sum / norm;
}

/* sharp crests, wide valleys — rock */
export function ridged(n, x, oct = 5, gain = 0.52, lac = 2.13) {
  let amp = 1, f = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) {
    const v = 1 - Math.abs(n(x * f) * 2 - 1);
    sum += v * v * amp; norm += amp; amp *= gain; f *= lac;
  }
  return sum / norm;
}

export const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const p2 = (n) => Math.round(n * 10) / 10;

/* a sampled profile → a filled shape running to the bottom of the frame */
export function fillDown(pts, bottom) {
  let d = `M${p2(pts[0][0])},${p2(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += `L${p2(pts[i][0])},${p2(pts[i][1])}`;
  d += `L${p2(pts[pts.length - 1][0])},${bottom}L${p2(pts[0][0])},${bottom}Z`;
  return d;
}

export function profile(x0, x1, step, fn) {
  const pts = [];
  for (let x = x0; x <= x1; x += step) pts.push([x, fn(x)]);
  return pts;
}

/* ── snow fields ──
   Snow is not a triangle stuck on a peak: it is everything above a
   wobbling altitude line. Walk the ridge, and for every run that
   clears the snow line emit one polygon capped by that line. */
export function snowFields(pts, snowY, wobble) {
  const out = [];
  let run = null;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const line = snowY + wobble(x);
    if (y < line) {
      if (!run) run = { top: [], line: [] };
      run.top.push([x, y]);
      run.line.push([x, line]);
    } else if (run) {
      if (run.top.length > 2) out.push(run);
      run = null;
    }
  }
  if (run && run.top.length > 2) out.push(run);

  return out.map((r) => {
    let d = `M${p2(r.top[0][0])},${p2(r.top[0][1])}`;
    for (let i = 1; i < r.top.length; i++) d += `L${p2(r.top[i][0])},${p2(r.top[i][1])}`;
    for (let i = r.line.length - 1; i >= 0; i--) d += `L${p2(r.line[i][0])},${p2(r.line[i][1])}`;
    return d + 'Z';
  });
}

/* ── shadowed faces ──
   Light comes from the right. A face is in shadow where the ridge
   descends left-to-right; emitting those runs as a darker overlay
   is what stops a mountain reading as a flat cut-out. */
export function shadowFaces(pts, depth, bottom) {
  const out = [];
  let run = null;
  for (let i = 1; i < pts.length; i++) {
    const rising = pts[i][1] > pts[i - 1][1];   // y grows downward
    if (rising) {
      if (!run) run = [pts[i - 1]];
      run.push(pts[i]);
    } else if (run) {
      if (run.length > 2) out.push(run);
      run = null;
    }
  }
  if (run && run.length > 2) out.push(run);

  return out.map((r) => {
    let d = `M${p2(r[0][0])},${p2(r[0][1])}`;
    for (let i = 1; i < r.length; i++) d += `L${p2(r[i][0])},${p2(r[i][1])}`;
    for (let i = r.length - 1; i >= 0; i--) {
      d += `L${p2(r[i][0])},${p2(Math.min(bottom, r[i][1] + depth))}`;
    }
    return d + 'Z';
  });
}
