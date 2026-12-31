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
import initCinema from './cinema.js';
import {
  H, W, XEND, ROAD_D, farLayer, midLayer, roadLayer, nearLayer
} from './world.js';

/* ── time of day, keyed to progress along the whole drive ────── */
const PH = [
  /* pre-dawn — the blue hour before the depot opens */
  { t: 0.00, s: ['#101520', '#2E3442', '#6E5C5C'], far: ['#343846', '#232733'], haze: '#454A58',
    mid: ['#2A282C', '#1B191D'], ground: '#24211F', tarmac: '#2A2724', verge: '#26221F',
    near: '#0B0B0C', sea: '#1E2A32', glint: '#5A7078', seaMid: '#16202A',
    snow: '#9AA0A4', pine: '#161C18', rock: '#2A2622', pole: '#221E1C', city: ['#1E1C22', '#141318'],
    bus: '#D8D2C8', band: '#5C7264', dash: '#8A6E52', win: '#E5AC81', winA: 0.42 },

  /* dawn on the coast */
  { t: 0.10, s: ['#242938', '#7A5654', '#E9B184'], far: ['#524B54', '#332E37'], haze: '#6A575A',
    mid: ['#3A322F', '#251F1D'], ground: '#332B26', tarmac: '#332C2A', verge: '#352C26',
    near: '#131010', sea: '#2A4048', glint: '#9CB7A4', seaMid: '#1E3038',
    snow: '#E8DED2', pine: '#1C2620', rock: '#3A302A', pole: '#2E2622', city: ['#302A30', '#1E1A20'],
    bus: '#F3EEE5', band: '#9CB7A4', dash: '#C98A5E', win: '#E5AC81', winA: 0.12 },

  /* high noon in the basin — bleached, not blue */
  { t: 0.36, s: ['#6C8A9A', '#B2C2C4', '#F2E8D4'], far: ['#96999A', '#70747A'], haze: '#CBC9BC',
    mid: ['#A8825E', '#7E5A3E'], ground: '#997049', tarmac: '#4E4844', verge: '#B08453',
    near: '#33281F', sea: '#4C7E80', glint: '#D8E8E0', seaMid: '#356466',
    snow: '#FFFFFF', pine: '#3E5A46', rock: '#A0703F', pole: '#5E524A', city: ['#8A8E90', '#66696E'],
    bus: '#FFFFFF', band: '#8FB09A', dash: '#F3EEE5', win: '#E5AC81', winA: 0.04 },

  /* dusk on the pass */
  { t: 0.63, s: ['#241F2E', '#7E4842', '#E08C4E'], far: ['#514653', '#332C38'], haze: '#6B5049',
    mid: ['#3E3230', '#271F1E'], ground: '#33282A', tarmac: '#2E2828', verge: '#382C28',
    near: '#130F12', sea: '#2A4448', glint: '#8FA89A', seaMid: '#1E3236',
    snow: '#E0D2CC', pine: '#1E2A22', rock: '#3E322C', pole: '#2C2422', city: ['#3A3038', '#241E24'],
    bus: '#EEE3D6', band: '#9CB7A4', dash: '#C98A5E', win: '#E5AC81', winA: 0.35 },

  /* night, coming down into the valley */
  { t: 0.84, s: ['#0B0E15', '#1A1D28', '#3A2E38'], far: ['#282A38', '#1A1C25'], haze: '#31303E',
    mid: ['#1E1C22', '#141318'], ground: '#171518', tarmac: '#1E1C1E', verge: '#1A1719',
    near: '#08080A', sea: '#182830', glint: '#4A6068', seaMid: '#121E26',
    snow: '#9A9AA2', pine: '#101812', rock: '#1E1A1C', pole: '#161416', city: ['#201E26', '#16151A'],
    bus: '#C8C2BA', band: '#5C7264', dash: '#8A6038', win: '#E5AC81', winA: 0.8 },

  /* Noctis, after midnight */
  { t: 1.00, s: ['#05060A', '#101219', '#22242F'], far: ['#1A1C24', '#111218'], haze: '#212430',
    mid: ['#16151A', '#0E0E12'], ground: '#100F12', tarmac: '#161519', verge: '#131215',
    near: '#050506', sea: '#101C24', glint: '#38484E', seaMid: '#0C1620',
    snow: '#8A8A92', pine: '#0A1010', rock: '#161418', pole: '#121114', city: ['#1A1820', '#101016'],
    bus: '#B6B0AA', band: '#4E6156', dash: '#6E4C2C', win: '#E5AC81', winA: 1 }
];

/* chapter windows, in progress-along-the-whole-drive.
   Each one is timed to land inside a section that opens the world. */
const CH = [
  { a: 0.070, b: 0.212 },   // Kalvari  — inside #journey
  { a: 0.258, b: 0.416 },   // Amber    — inside #journey
  { a: 0.590, b: 0.692 },   // Serrat   — inside #brk-pass
  { a: 0.858, b: 0.927 }    // Noctis   — inside #brk-city
];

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
  const cinema = initCinema(world, reduced);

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
      ctx.fillStyle = s.r > 1.1 ? '#E5AC81' : '#F5F1EA';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ── the render pass ── */
  let lastX = 0, wheelRot = 0, night = 0, curVeil = 1, wasHidden = false;
  let px = 0, py = 0, pxT = 0, pyT = 0;   // pointer sway

  function render(sp, veil, lift, focus) {
    curVeil = veil;
    const hasPhoto = cinema?.render(sp) ?? false;
    const open = clamp01(1 - veil * 1.45);
    veilEl.style.opacity = veil.toFixed(3);
    hud.style.opacity = (0.11 + open * 0.89).toFixed(3);
    hud.style.transform = reduced ? 'none' : `translateY(${((1 - open) * 14).toFixed(1)}px)`;
    hudKm.textContent = String(Math.round(sp * 1240)).padStart(4, '0');
    const mins = 370 + sp * 1080;
    hudClock.textContent = `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.floor(mins % 60)).padStart(2, '0')}`;
    hudProg.style.width = `${(sp * 100).toFixed(2)}%`;
    hudProgWrap.style.setProperty('--dot', `${(sp * 100).toFixed(2)}%`);
    chapters.forEach((el, i) => {
      const c = CH[i];
      const o = reduced ? (sp >= c.a && sp <= c.b ? open : 0) : Math.min(
        clamp01(map(sp, c.a, c.a + 0.022, 0, 1)),
        clamp01(map(sp, c.b - 0.022, c.b, 1, 0))
      ) * open;
      el.style.opacity = o.toFixed(3);
      el.style.transform = reduced ? '' : `translateY(${(-52 + (1 - o) * 3).toFixed(2)}%)`;
      el.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
    });
    if (hasPhoto) { night = 0; wasHidden = false; return; }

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
    st.setProperty('--bus-roof', P.rock); st.setProperty('--bus-door', P.pole);
    st.setProperty('--pax', P.pole); st.setProperty('--bus-arch', P.near);
    st.setProperty('--glass-w', P.seaMid);
    st.setProperty('--dash', P.dash); st.setProperty('--win', P.win);
    st.setProperty('--bird', P.far[1]);

    /* sun / moon arc */
    const sunT = clamp01(map(sp, 0.02, 0.80, 0, 1));
    const sx = vw * (0.14 + sunT * 0.78);
    const sy = vh * (0.86 - Math.sin(sunT * Math.PI) * 0.74);
    /* the sun whitens as it climbs: a disc that stays orange at noon is
       the tell that a sky was coloured in rather than lit */
    const alt = Math.sin(clamp01(sunT) * Math.PI);
    sun.style.setProperty('--sun-core', mixHex('#E9B184', '#FFFDF4', alt * 0.94));
    sun.style.setProperty('--sun-mid', mixHex('#C98A5E', '#FFEBC8', alt * 0.88));
    sun.style.transform = `translate3d(${sx}px,${sy}px,0) scale(${(1 + (1 - alt) * 0.55).toFixed(3)})`;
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


  }

  /* ── drive it ── */
  const S = { sp: 0, veil: 1, lift: 0, focus: 0.375 };
  const T = { sp: 0, veil: 1, lift: 0, focus: 0.375 };

  function sample() {
    const c = cursorY();
    // Font and responsive layout can settle after the scroll map was measured.
    // Snap genuine document-end scroll positions to the last kilometre.
    T.sp = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2 ? 1 : clamp01(roadAt(c));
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
  cinema?.onChange(draw);

  gsap.ticker.add(() => {
    const k = reduced ? 1 : 0.13;
    const d = Math.abs(T.sp - S.sp) + Math.abs(T.veil - S.veil)
      + Math.abs(T.lift - S.lift) + Math.abs(T.focus - S.focus);
    if (d > 0.00002 && reduced) { snap(); draw(); }
    else if (d > 0.00002) {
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
    if (night > 0.02 && curVeil < 0.8 && !reduced) paintStars();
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
