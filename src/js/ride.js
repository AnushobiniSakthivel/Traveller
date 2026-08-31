/* ══════════════════════════════════════════════════════════════
   THE RIDE — one drive, the length of the whole site.

   The world is a single fixed stage behind every section. Scroll
   position anywhere on the page maps to a point on one 1 240 km
   road, so the coach never resets and never restarts: it simply
   keeps going, and each section decides how much of the drive it
   lets you watch (`data-veil`) and how much ground you cover
   while you're there (`data-road`).
   ══════════════════════════════════════════════════════════════ */
import { gsap, ScrollTrigger, MotionPathPlugin, reduced, isTouch } from './core.js';
import { mixHex, clamp01, map, splitChars } from './util.js';
import {
  H, W, XEND, ROAD_D, farLayer, midLayer, roadLayer, nearLayer
} from './world.js';

/* ── time of day, keyed to progress along the whole drive ────── */
const PH = [
  { t: 0.00, s: ['#1B0C2E', '#5C2A46', '#B85A5E'], far: ['#3A1D46', '#26122F'], haze: '#4E2148',
    mid: ['#33183A', '#1F0F27'], ground: '#241432', tarmac: '#2E1B3C', verge: '#261430',
    near: '#120717', sea: '#1A4C5C', glint: '#6FA6AE', seaMid: '#143846',
    snow: '#B8A6BE', pine: '#122220', rock: '#2E1A38', pole: '#26142E', city: ['#1E1130', '#140A22'],
    bus: '#E2D8E2', band: '#2A8F7A', dash: '#B4864A', win: '#EFAE43', winA: 0.42 },

  { t: 0.10, s: ['#2E1233', '#9E4450', '#F2B95E'], far: ['#4A2440', '#2E1630'], haze: '#5A2B44',
    mid: ['#3A1C33', '#241226'], ground: '#2A162A', tarmac: '#33203C', verge: '#2A1631',
    near: '#150A18', sea: '#1E5E66', glint: '#9ED7CE', seaMid: '#164A50',
    snow: '#E9D9D2', pine: '#12211F', rock: '#3A2038', pole: '#2A1734', city: ['#2A1633', '#1A0F26'],
    bus: '#F4EEE3', band: '#38BFA2', dash: '#EFAE43', win: '#EFAE43', winA: 0.12 },

  { t: 0.36, s: ['#3C7E92', '#9FD0C8', '#F7E8C6'], far: ['#8A9492', '#66717A'], haze: '#C6C7B6',
    mid: ['#B07850', '#82492F'], ground: '#9A6238', tarmac: '#4C3B44', verge: '#BC8048',
    near: '#3A2429', sea: '#2E8E86', glint: '#CFF3E6', seaMid: '#1E6E68',
    snow: '#FFFFFF', pine: '#2A5240', rock: '#A4683C', pole: '#5A3E3C', city: ['#7E8A94', '#5A6672'],
    bus: '#FFFFFF', band: '#33B79A', dash: '#F4EEE3', win: '#EFAE43', winA: 0.04 },

  { t: 0.63, s: ['#2D1236', '#8A3350', '#E5893F'], far: ['#4A2246', '#2C1330'], haze: '#5E2A44',
    mid: ['#432046', '#2A1330'], ground: '#33192E', tarmac: '#2C1738', verge: '#331A33',
    near: '#160A1B', sea: '#1E5A5E', glint: '#8ECFC2', seaMid: '#14454A',
    snow: '#E7CFCF', pine: '#132A26', rock: '#42233A', pole: '#2E1836', city: ['#3A1E3E', '#24132C'],
    bus: '#F0DFCE', band: '#38BFA2', dash: '#EFAE43', win: '#EFAE43', winA: 0.35 },

  { t: 0.84, s: ['#0C0616', '#241033', '#5A2340'], far: ['#221030', '#160A20'], haze: '#2A1338',
    mid: ['#1C0E28', '#120820'], ground: '#130A1C', tarmac: '#1E1128', verge: '#170D20',
    near: '#080310', sea: '#123A44', glint: '#3E7A80', seaMid: '#0E2C34',
    snow: '#9C8FB0', pine: '#0C1A18', rock: '#1C1028', pole: '#160C20', city: ['#1A0F26', '#120820'],
    bus: '#C8BCC8', band: '#1B6D5C', dash: '#A76F1E', win: '#FFD07A', winA: 0.8 },

  { t: 1.00, s: ['#07040C', '#150B22', '#2A1740'], far: ['#180C24', '#100718'], haze: '#1E1030',
    mid: ['#140A1E', '#0C0616'], ground: '#0D0714', tarmac: '#170D20', verge: '#110818',
    near: '#050208', sea: '#0E2E38', glint: '#2E6068', seaMid: '#0A2028',
    snow: '#8A7E9E', pine: '#08140F', rock: '#150C1E', pole: '#110818', city: ['#150B22', '#0C0616'],
    bus: '#B6A9B8', band: '#1B6D5C', dash: '#8A5E22', win: '#FFD07A', winA: 1 }
];

/* chapter windows, in progress-along-the-whole-drive.
   Each one is timed to land inside a section that opens the world. */
const CH = [
  { a: 0.070, b: 0.212 },   // Kalvari  — inside #journey
  { a: 0.258, b: 0.416 },   // Amber    — inside #journey
  { a: 0.590, b: 0.692 },   // Serrat   — inside #brk-pass
  { a: 0.858, b: 0.927 }    // Noctis   — inside #brk-city
];

/* the four HUD stop lamps, as progress bands */
const STOP_BANDS = [[0, 0.22], [0.22, 0.55], [0.55, 0.86], [0.86, 1.01]];

function paletteAt(t) {
  let i = 0;
  while (i < PH.length - 2 && t > PH[i + 1].t) i++;
  const a = PH[i], b = PH[i + 1];
  const k = clamp01((t - a.t) / (b.t - a.t));
  const e = k * k * (3 - 2 * k);
  const mixArr = (x, y) => x.map((v, n) => mixHex(v, y[n], e));
  return {
    s: mixArr(a.s, b.s), far: mixArr(a.far, b.far), haze: mixHex(a.haze, b.haze, e),
    mid: mixArr(a.mid, b.mid), ground: mixHex(a.ground, b.ground, e),
    tarmac: mixHex(a.tarmac, b.tarmac, e), verge: mixHex(a.verge, b.verge, e),
    near: mixHex(a.near, b.near, e), sea: mixHex(a.sea, b.sea, e),
    glint: mixHex(a.glint, b.glint, e), seaMid: mixHex(a.seaMid, b.seaMid, e),
    snow: mixHex(a.snow, b.snow, e), pine: mixHex(a.pine, b.pine, e),
    rock: mixHex(a.rock, b.rock, e), pole: mixHex(a.pole, b.pole, e),
    city: mixArr(a.city, b.city), bus: mixHex(a.bus, b.bus, e),
    band: mixHex(a.band, b.band, e), dash: mixHex(a.dash, b.dash, e),
    win: mixHex(a.win, b.win, e), winA: a.winA + (b.winA - a.winA) * e
  };
}

/* piecewise-linear lookup with a smoothstep between control points */
function pieceAt(pts, y) {
  if (!pts.length) return 0;
  if (y <= pts[0].y) return pts[0].v;
  for (let i = 1; i < pts.length; i++) {
    if (y <= pts[i].y) {
      const a = pts[i - 1], b = pts[i];
      if (b.y === a.y) return b.v;
      const k = (y - a.y) / (b.y - a.y);
      return a.v + (b.v - a.v) * (k * k * (3 - 2 * k));
    }
  }
  return pts[pts.length - 1].v;
}

export default function initRide() {
  const world = document.getElementById('world');
  const cam = document.getElementById('wcam');
  const veilEl = document.getElementById('veil');
  if (!world || !cam) return;

  const L = {
    far: document.getElementById('lyr-far'),
    mid: document.getElementById('lyr-mid'),
    road: document.getElementById('lyr-road'),
    near: document.getElementById('lyr-near')
  };
  const depth = {
    far: +L.far.dataset.depth, mid: +L.mid.dataset.depth,
    road: +L.road.dataset.depth, near: +L.near.dataset.depth
  };

  L.far.innerHTML = farLayer(depth.far);
  L.mid.innerHTML = midLayer(depth.mid);
  L.road.innerHTML = roadLayer();
  L.near.innerHTML = nearLayer(depth.near);

  const busPos = world.querySelector('#bus-pos');
  const busScale = world.querySelector('#bus-scale');
  const busBody = world.querySelector('#bus-body');
  const busSheen = world.querySelector('#bus-sheen');
  const wheels = [...world.querySelectorAll('.wheel')];
  const svgs = {};
  for (const k in L) svgs[k] = L[k].querySelector('svg');
  const skyBand = world.querySelector('.sky__band');
  const sun = document.getElementById('sun');
  const moon = document.getElementById('moon');
  const hud = document.getElementById('hud');
  const hudKm = document.getElementById('hud-km');
  const hudClock = document.getElementById('hud-clock');
  const hudProg = document.getElementById('hud-prog');
  const hudProgWrap = hudProg.parentElement;
  const stopLamps = [...world.querySelectorAll('.hud__stops span')];
  const chapters = [...world.querySelectorAll('.chapter')];
  chapters.forEach((c) => c.querySelectorAll('[data-split]').forEach((el) => splitChars(el)));

  /* ── road lookup: world x → progress along the path ── */
  const raw = MotionPathPlugin.getRawPath(ROAD_D);
  MotionPathPlugin.cacheRawPathMeasurements(raw);
  const SAMPLES = 1400;
  const xs = new Float64Array(SAMPLES + 1);
  for (let i = 0; i <= SAMPLES; i++) xs[i] = MotionPathPlugin.getPositionOnPath(raw, i / SAMPLES).x;
  function progressAtX(x) {
    let lo = 0, hi = SAMPLES;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] < x) lo = m; else hi = m; }
    const span = xs[hi] - xs[lo] || 1;
    return (lo + (x - xs[lo]) / span) / SAMPLES;
  }

  /* ── framing ── */
  const OVERSCAN = 1.24;
  let vw = 0, vh = 0, scale = 1, x0 = 0, p0 = 0, p1 = 0, vbW = 1000, baseFocus = 0.375;

  function measure() {
    vw = world.clientWidth; vh = world.clientHeight;
    scale = (vh * OVERSCAN) / H;
    vbW = vw / scale;
    baseFocus = vw < 760 ? 0.50 : 0.42;
    /* a narrow frame wants a smaller coach, or it becomes the whole picture */
    busScale?.setAttribute('transform', `scale(${vw < 760 ? 0.72 : vw < 1100 ? 1 : 1.24})`);
    x0 = (vw * baseFocus) / scale;
    p0 = progressAtX(x0);
    p1 = progressAtX(XEND);
    drawStars();
  }

  /* ══ the page map: which stretch of road belongs to which section ══ */
  let legs = [], veilPts = [], liftPts = [], focusPts = [], docH = 1, maxScroll = 1;

  function buildMap() {
    const secs = [...document.querySelectorAll('[data-road]')];
    legs = secs.map((el) => {
      const r = el.getBoundingClientRect();
      const [a, b] = el.dataset.road.split(',').map(Number);
      return {
        top: r.top + window.scrollY, h: Math.max(1, r.height), a, b,
        veil: parseFloat(el.dataset.veil || '0'),
        lift: parseFloat(el.dataset.lift || '0'),
        focus: el.dataset.focus ? parseFloat(el.dataset.focus) : null
      };
    }).sort((x, y) => x.top - y.top);

    docH = Math.max(1, document.documentElement.scrollHeight);
    maxScroll = Math.max(1, docH - window.innerHeight);

    veilPts = []; liftPts = []; focusPts = [];
    const H_ = window.innerHeight;
    legs.forEach((s, i) => {
      const ramp = Math.min(s.h * 0.30, H_ * 0.45);
      const f = s.focus ?? baseFocus;
      if (i === 0) {
        veilPts.push({ y: 0, v: s.veil }); liftPts.push({ y: 0, v: s.lift }); focusPts.push({ y: 0, v: f });
      }
      veilPts.push({ y: s.top + ramp, v: s.veil }, { y: s.top + s.h - ramp, v: s.veil });
      liftPts.push({ y: s.top + ramp, v: s.lift }, { y: s.top + s.h - ramp, v: s.lift });
      focusPts.push({ y: s.top + ramp, v: f }, { y: s.top + s.h - ramp, v: f });
      if (i === legs.length - 1) {
        veilPts.push({ y: docH, v: s.veil }); liftPts.push({ y: docH, v: s.lift });
        focusPts.push({ y: docH, v: f });
      }
    });
  }

  function roadAt(y) {
    if (!legs.length) return 0;
    const last = legs.length - 1;
    const half = window.innerHeight / 2;
    for (let i = 0; i <= last; i++) {
      const s = legs[i];
      /* the first and last legs stretch to the ends of the scroll so the
         drive genuinely starts at km 000 and finishes at km 1240 */
      const a = i === 0 ? Math.min(half, s.top + s.h - 1) : s.top;
      const b = i === last ? Math.max(docH - half, a + 1) : s.top + s.h;
      if (y <= b || i === last) return s.a + (s.b - s.a) * clamp01((y - a) / (b - a));
    }
    return 1;
  }

  /* the world follows the middle of the viewport, so what you are
     looking at and where the coach is are always the same place */
  const cursorY = () => (window.scrollY || window.pageYOffset || 0) + window.innerHeight / 2;

  /* ── starfield ── */
  const cv = document.getElementById('stars');
  const ctx = cv.getContext('2d');
  let starPts = [];
  function drawStars() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = world.clientWidth * dpr; cv.height = world.clientHeight * dpr;
    cv.style.width = world.clientWidth + 'px'; cv.style.height = world.clientHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    starPts = [];
    const n = Math.round((world.clientWidth * world.clientHeight) / 5200);
    for (let i = 0; i < n; i++) {
      starPts.push({
        x: Math.random() * world.clientWidth,
        y: Math.random() * world.clientHeight * 0.72,
        r: Math.random() * 1.25 + 0.25,
        a: Math.random() * 0.7 + 0.25,
        f: Math.random() * 0.02 + 0.004
      });
    }
  }
  let starPhase = 0;
  function paintStars() {
    ctx.clearRect(0, 0, world.clientWidth, world.clientHeight);
    starPhase += 0.9;
    for (const s of starPts) {
      const tw = 0.66 + 0.34 * Math.sin(starPhase * s.f + s.x);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = s.r > 1.1 ? '#FFD07A' : '#F4EEE3';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ── the render pass ── */
  let lastX = 0, wheelRot = 0, night = 0, curVeil = 1, wasHidden = false;
  let px = 0, py = 0, pxT = 0, pyT = 0;   // pointer sway

  function render(sp, veil, lift, focus) {
    curVeil = veil;
    const pp = p0 + (p1 - p0) * sp;
    const pos = MotionPathPlugin.getPositionOnPath(raw, pp, true);

    /* camera — pan the viewBox, never translate the layer.
       `focus` is where in the frame the coach is allowed to sit, so a
       section can move it out from under its own headline. */
    const camX = (vw * focus) / scale;
    const minY = (pos.y - 706) * 0.30;
    for (const k in L) {
      const minX = (pos.x - camX) * depth[k];
      svgs[k].setAttribute('viewBox', `${minX.toFixed(1)} ${minY.toFixed(1)} ${vbW.toFixed(1)} ${H}`);
    }
    cam.style.transform = `translate3d(${px.toFixed(1)}px,${(lift * vh + py).toFixed(1)}px,0)`;

    /* coach */
    const dx = pos.x - lastX; lastX = pos.x;
    wheelRot += (dx / (2 * Math.PI * 17)) * 360;
    const bob = Math.sin(pos.x * 0.055) * 1.5 + Math.sin(pos.x * 0.019) * 1.1;
    busPos.setAttribute('transform', `translate(${pos.x.toFixed(2)},${(pos.y + 20).toFixed(2)}) rotate(${pos.angle.toFixed(2)})`);
    busBody.setAttribute('transform', `translate(0,${bob.toFixed(2)})`);
    wheels.forEach((w) => { w.style.transform = `rotate(${wheelRot.toFixed(1)}deg)`; });
    /* Behind a closed veil the world is a texture, not a picture: the
       camera keeps moving but the relighting — which restyles thousands
       of SVG nodes — is skipped until it can actually be seen. */
    const hidden = veil > 0.86;
    veilEl.style.opacity = veil.toFixed(3);
    const open = clamp01(1 - veil * 1.45);
    hud.style.opacity = (0.16 + open * 0.84).toFixed(3);
    hud.style.transform = `translateY(${((1 - open) * 14).toFixed(1)}px)`;
    hudKm.textContent = String(Math.round(sp * 1240)).padStart(4, '0');
    const mins = 370 + sp * 1080;
    hudClock.textContent = `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.floor(mins % 60)).padStart(2, '0')}`;
    hudProg.style.width = `${(sp * 100).toFixed(2)}%`;
    hudProgWrap.style.setProperty('--dot', `${(sp * 100).toFixed(2)}%`);
    stopLamps.forEach((s, i) => s.classList.toggle('is-on', sp >= STOP_BANDS[i][0] && sp < STOP_BANDS[i][1]));

    if (hidden && wasHidden) { wasHidden = hidden; return; }
    wasHidden = hidden;

    if (busSheen) busSheen.setAttribute('x', String(-260 + ((pos.x * 0.9) % 560)));

    /* light */
    const P = paletteAt(sp);
    const st = world.style;
    st.setProperty('--s-a', P.s[0]); st.setProperty('--s-b', P.s[1]); st.setProperty('--s-c', P.s[2]);
    st.setProperty('--far-a', P.far[0]); st.setProperty('--far-b', P.far[1]);
    st.setProperty('--far-haze', P.haze);
    st.setProperty('--mid-a', P.mid[0]); st.setProperty('--mid-b', P.mid[1]);
    st.setProperty('--dune-1', P.mid[0]); st.setProperty('--dune-2', P.rock); st.setProperty('--dune-3', P.verge);
    st.setProperty('--ground', P.ground); st.setProperty('--tarmac', P.tarmac); st.setProperty('--verge', P.verge);
    st.setProperty('--near-a', P.near); st.setProperty('--sea', P.sea);
    st.setProperty('--sea-glint', P.glint); st.setProperty('--sea-mid', P.seaMid);
    st.setProperty('--snow', P.snow); st.setProperty('--pine', P.pine);
    st.setProperty('--rock', P.rock); st.setProperty('--pole', P.pole);
    st.setProperty('--palm', P.pole); st.setProperty('--rail', P.pole);
    st.setProperty('--cactus', P.pine); st.setProperty('--bridge', P.rock);
    st.setProperty('--city-far', P.city[0]); st.setProperty('--city-mid', P.city[1]);
    st.setProperty('--bus-body', P.bus); st.setProperty('--bus-band', P.band);
    st.setProperty('--dash', P.dash); st.setProperty('--win', P.win);
    st.setProperty('--bird', P.far[1]);

    /* sun / moon arc */
    const sunT = clamp01(map(sp, 0.02, 0.80, 0, 1));
    const sx = vw * (0.14 + sunT * 0.78);
    const sy = vh * (0.86 - Math.sin(sunT * Math.PI) * 0.74);
    sun.style.transform = `translate3d(${sx}px,${sy}px,0) scale(${(1 + (1 - Math.sin(sunT * Math.PI)) * 0.55).toFixed(3)})`;
    sun.style.opacity = String(clamp01(map(sp, 0.74, 0.86, 1, 0)));
    const moonT = clamp01(map(sp, 0.70, 1.0, 0, 1));
    moon.style.transform = `translate3d(${vw * (0.86 - moonT * 0.62)}px,${vh * (0.66 - Math.sin(moonT * 2.4) * 0.42)}px,0)`;
    moon.style.opacity = String(clamp01(map(sp, 0.72, 0.88, 0, 1)));
    skyBand.style.setProperty('--sun-x', `${(sx / vw) * 100}%`);
    skyBand.style.setProperty('--glow', String(0.10 + Math.sin(clamp01(sunT) * Math.PI) * 0.34 * (1 - clamp01(map(sp, 0.7, 0.9, 0, 1)))));

    /* night wiring */
    night = clamp01(map(sp, 0.60, 0.86, 0, 1));
    cv.style.opacity = String(night * (1 - veil * 0.85));
    st.setProperty('--night', night.toFixed(3));
    st.setProperty('--win-a', P.winA.toFixed(3));

    /* chapter cards — only where the world is actually open */
    chapters.forEach((el, i) => {
      const c = CH[i];
      const o = Math.min(
        clamp01(map(sp, c.a, c.a + 0.022, 0, 1)),
        clamp01(map(sp, c.b - 0.022, c.b, 1, 0))
      ) * open;
      el.style.opacity = o.toFixed(3);
      el.style.transform = `translateY(${(-52 + (1 - o) * 4).toFixed(2)}%) translateX(${((1 - o) * -26).toFixed(1)}px)`;
      el.style.filter = o < 0.98 ? `blur(${((1 - o) * 5).toFixed(2)}px)` : 'none';
      el.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
    });
  }

  /* ── drive it ── */
  const S = { sp: 0, veil: 1, lift: 0, focus: 0.375 };
  const T = { sp: 0, veil: 1, lift: 0, focus: 0.375 };

  function sample() {
    const c = cursorY();
    T.sp = clamp01(roadAt(c));
    T.veil = pieceAt(veilPts, c);
    T.lift = pieceAt(liftPts, c);
    T.focus = focusPts.length ? pieceAt(focusPts, c) : baseFocus;
  }

  const snap = () => { S.sp = T.sp; S.veil = T.veil; S.lift = T.lift; S.focus = T.focus; };
  const draw = () => render(S.sp, S.veil, S.lift, S.focus);

  measure();
  buildMap();
  sample();
  snap();
  draw();

  gsap.ticker.add(() => {
    const k = reduced ? 1 : 0.13;
    const d = Math.abs(T.sp - S.sp) + Math.abs(T.veil - S.veil)
      + Math.abs(T.lift - S.lift) + Math.abs(T.focus - S.focus);
    if (d > 0.00002) {
      S.sp += (T.sp - S.sp) * k;
      S.veil += (T.veil - S.veil) * (k * 1.5);
      S.lift += (T.lift - S.lift) * k;
      S.focus += (T.focus - S.focus) * k;
      draw();
    }
    if (Math.abs(pxT - px) + Math.abs(pyT - py) > 0.05) {
      px += (pxT - px) * 0.07; py += (pyT - py) * 0.07;
      if (d <= 0.00002) draw();
    }
    if (night > 0.02 && curVeil < 0.8) paintStars();
  });

  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: sample, onRefresh: () => { buildMap(); sample(); } });
  window.addEventListener('scroll', sample, { passive: true });

  /* the world sways a little under the pointer — enough to feel alive */
  if (!reduced && !isTouch) {
    window.addEventListener('pointermove', (e) => {
      pxT = (0.5 - e.clientX / window.innerWidth) * 30;
      pyT = (0.5 - e.clientY / window.innerHeight) * 18;
    }, { passive: true });
  }

  let rt;
  const relayout = () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      measure(); buildMap(); sample(); snap(); draw();
      ScrollTrigger.refresh();
    }, 180);
  };
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', relayout);

  return { render, remap: () => { buildMap(); sample(); } };
}
