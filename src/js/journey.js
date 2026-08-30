/* ══════════════════════════════════════════════════════════════
   THE JOURNEY — one continuous, scroll-driven drive.
   Scroll progress moves the coach along a real SVG path; the
   world parallaxes past it, the sky is re-lit from dawn through
   night, and the four chapters cut in as the coach reaches them.
   ══════════════════════════════════════════════════════════════ */
import { gsap, ScrollTrigger, MotionPathPlugin, reduced } from './core.js';
import { mixHex, clamp01, map, splitChars } from './util.js';
import {
  H, W, XEND, ROAD_D, farLayer, midLayer, roadLayer, nearLayer
} from './world.js';

/* ── time-of-day palettes ───────────────────────────────────── */
const PH = [
  { t: 0.00, s: ['#120722', '#43203F', '#8A4358'], far: ['#2A1533', '#1C0E24'], haze: '#3A1738',
    mid: ['#231129', '#170B1D'], ground: '#150B1C', tarmac: '#241432', verge: '#1C0F26',
    near: '#0B0410', sea: '#153B4A', glint: '#4E7F8C', seaMid: '#102C38',
    snow: '#8E7E9C', pine: '#0E1A1B', rock: '#20122A', pole: '#1B0F24', city: ['#150B22', '#0E0718'],
    bus: '#CFC3D6', band: '#1B6D5C', dash: '#8A6E3C', win: '#EFAE43', winA: 0.5 },

  { t: 0.13, s: ['#2E1233', '#9E4450', '#F2B95E'], far: ['#4A2440', '#2E1630'], haze: '#5A2B44',
    mid: ['#3A1C33', '#241226'], ground: '#2A162A', tarmac: '#33203C', verge: '#2A1631',
    near: '#150A18', sea: '#1E5E66', glint: '#9ED7CE', seaMid: '#164A50',
    snow: '#E9D9D2', pine: '#12211F', rock: '#3A2038', pole: '#2A1734', city: ['#2A1633', '#1A0F26'],
    bus: '#F4EEE3', band: '#38BFA2', dash: '#EFAE43', win: '#EFAE43', winA: 0.12 },

  { t: 0.36, s: ['#2E6E86', '#86C7C2', '#F6E2B8'], far: ['#5D7F94', '#41637A'], haze: '#8FB4BC',
    mid: ['#8A5A44', '#6B3E33'], ground: '#7A4A34', tarmac: '#3E2F3C', verge: '#8A5A3A',
    near: '#2A1620', sea: '#2E8E86', glint: '#CFF3E6', seaMid: '#1E6E68',
    snow: '#FFFFFF', pine: '#1E4A3C', rock: '#8A5636', pole: '#4A3038', city: ['#6E7E92', '#4E5E74'],
    bus: '#FFFFFF', band: '#38BFA2', dash: '#F4EEE3', win: '#EFAE43', winA: 0.04 },

  { t: 0.62, s: ['#2D1236', '#8A3350', '#E5893F'], far: ['#4A2246', '#2C1330'], haze: '#5E2A44',
    mid: ['#432046', '#2A1330'], ground: '#33192E', tarmac: '#2C1738', verge: '#331A33',
    near: '#160A1B', sea: '#1E5A5E', glint: '#8ECFC2', seaMid: '#14454A',
    snow: '#E7CFCF', pine: '#132A26', rock: '#42233A', pole: '#2E1836', city: ['#3A1E3E', '#24132C'],
    bus: '#F0DFCE', band: '#38BFA2', dash: '#EFAE43', win: '#EFAE43', winA: 0.35 },

  { t: 0.82, s: ['#0C0616', '#241033', '#5A2340'], far: ['#221030', '#160A20'], haze: '#2A1338',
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

const CH = [
  { a: 0.020, b: 0.235 },
  { a: 0.270, b: 0.485 },
  { a: 0.530, b: 0.760 },
  { a: 0.815, b: 0.985 }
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

export default function initJourney() {
  const section = document.getElementById('journey');
  const stage = document.getElementById('jstage');
  if (!section || !stage) return;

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

  const busPos = stage.querySelector('#bus-pos');
  const busTilt = stage.querySelector('#bus-tilt');
  const busBody = stage.querySelector('#bus-body');
  const wheels = [...stage.querySelectorAll('.wheel')];
  const svgs = {};
  for (const k in L) svgs[k] = L[k].querySelector('svg');
  const skyGrad = stage.querySelector('.sky__grad');
  const skyBand = stage.querySelector('.sky__band');
  const sun = document.getElementById('sun');
  const moon = document.getElementById('moon');
  const hudKm = document.getElementById('hud-km');
  const hudClock = document.getElementById('hud-clock');
  const hudProg = document.getElementById('hud-prog');
  const hudProgWrap = hudProg.parentElement;
  const stops = [...stage.querySelectorAll('.hud__stops span')];
  const chapters = [...stage.querySelectorAll('.chapter')];

  /* ── path lookup: world x → path progress ── */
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

  /* ── viewport-dependent framing ── */
  const OVERSCAN = 1.24;
  let vw = 0, vh = 0, scale = 1, focusPx = 0, x0 = 0, p0 = 0, p1 = 0, vbW = 1000;

  function measure() {
    vw = stage.clientWidth; vh = stage.clientHeight;
    scale = (vh * OVERSCAN) / H;
    vbW = vw / scale;
    focusPx = vw * (vw < 760 ? 0.44 : 0.375);
    x0 = focusPx / scale;
    p0 = progressAtX(x0);
    p1 = progressAtX(XEND);
    drawStars();
  }

  /* ── starfield ── */
  const cv = document.getElementById('stars');
  const ctx = cv.getContext('2d');
  let starPts = [];
  function drawStars() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = stage.clientWidth * dpr; cv.height = stage.clientHeight * dpr;
    cv.style.width = stage.clientWidth + 'px'; cv.style.height = stage.clientHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    starPts = [];
    const n = Math.round((stage.clientWidth * stage.clientHeight) / 5200);
    for (let i = 0; i < n; i++) {
      starPts.push({
        x: Math.random() * stage.clientWidth,
        y: Math.random() * stage.clientHeight * 0.72,
        r: Math.random() * 1.25 + 0.25,
        a: Math.random() * 0.7 + 0.25,
        f: Math.random() * 0.02 + 0.004
      });
    }
  }
  let starPhase = 0;
  function paintStars() {
    ctx.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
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
  const state = { sp: 0, bob: 0 };
  let lastX = 0, wheelRot = 0, starsOn = 0;

  function render(sp) {
    state.sp = sp;
    const pp = p0 + (p1 - p0) * sp;
    const pos = MotionPathPlugin.getPositionOnPath(raw, pp, true);
    const t = pos.x / W;

    /* camera — pan the viewBox rather than the element */
    const minY = (pos.y - 706) * 0.30;
    for (const k in L) {
      const minX = (pos.x - x0) * depth[k];
      svgs[k].setAttribute('viewBox', `${minX.toFixed(1)} ${minY.toFixed(1)} ${vbW.toFixed(1)} ${H}`);
    }

    /* coach */
    const dx = pos.x - lastX; lastX = pos.x;
    wheelRot += (dx / (2 * Math.PI * 14)) * 360;
    const bob = Math.sin(pos.x * 0.055) * 1.5 + Math.sin(pos.x * 0.019) * 1.1;
    busPos.setAttribute('transform', `translate(${pos.x.toFixed(2)},${(pos.y + 20).toFixed(2)}) rotate(${pos.angle.toFixed(2)})`);
    busBody.setAttribute('transform', `translate(0,${bob.toFixed(2)})`);
    wheels.forEach((w) => w.style.transform = `rotate(${wheelRot.toFixed(1)}deg)`);

    /* light */
    const P = paletteAt(t);
    const st = stage.style;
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
    const sunT = clamp01(map(t, 0.02, 0.80, 0, 1));
    const sx = vw * (0.14 + sunT * 0.78);
    const sy = vh * (0.86 - Math.sin(sunT * Math.PI) * 0.74);
    sun.style.transform = `translate3d(${sx}px,${sy}px,0) scale(${(1 + (1 - Math.sin(sunT * Math.PI)) * 0.55).toFixed(3)})`;
    sun.style.opacity = String(clamp01(map(t, 0.74, 0.86, 1, 0)));
    const moonT = clamp01(map(t, 0.70, 1.0, 0, 1));
    moon.style.transform = `translate3d(${vw * (0.86 - moonT * 0.62)}px,${vh * (0.66 - Math.sin(moonT * 2.4) * 0.42)}px,0)`;
    moon.style.opacity = String(clamp01(map(t, 0.72, 0.88, 0, 1)));
    skyBand.style.setProperty('--sun-x', `${(sx / vw) * 100}%`);
    skyBand.style.setProperty('--glow', String(0.10 + Math.sin(clamp01(sunT) * Math.PI) * 0.34 * (1 - clamp01(map(t, 0.7, 0.9, 0, 1)))));

    /* night wiring */
    const night = clamp01(map(t, 0.60, 0.86, 0, 1));
    starsOn = night;
    cv.style.opacity = String(night);
    st.setProperty('--night', night.toFixed(3));
    st.setProperty('--win-a', P.winA.toFixed(3));

    /* HUD */
    const km = Math.round(t * 1305);
    hudKm.textContent = String(km).padStart(4, '0');
    const mins = 370 + t * 1080;
    hudClock.textContent = `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.floor(mins % 60)).padStart(2, '0')}`;
    hudProg.style.width = `${(sp * 100).toFixed(2)}%`;
    hudProgWrap.style.setProperty('--dot', `${(sp * 100).toFixed(2)}%`);
    const chI = CH.findIndex((c) => t >= c.a - 0.05 && t <= c.b + 0.05);
    stops.forEach((s, i) => s.classList.toggle('is-on', i === (chI < 0 ? -1 : chI)));

    /* chapter cards */
    chapters.forEach((el, i) => {
      const c = CH[i];
      const fadeIn = clamp01(map(t, c.a, c.a + 0.055, 0, 1));
      const fadeOut = clamp01(map(t, c.b - 0.055, c.b, 1, 0));
      const o = Math.min(fadeIn, fadeOut);
      el.style.opacity = String(o);
      el.style.transform = `translateY(${(-52 + (1 - o) * 4).toFixed(2)}%) translateX(${((1 - o) * -26).toFixed(1)}px)`;
      el.style.filter = o < 0.98 ? `blur(${((1 - o) * 5).toFixed(2)}px)` : 'none';
    });
  }

  measure();
  render(0);

  /* keep starfield alive only while the journey is on screen */
  let visible = false;
  gsap.ticker.add(() => { if (visible && starsOn > 0.02) paintStars(); });

  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    scrub: reduced ? true : 0.55,
    onUpdate: (self) => render(self.progress),
    onToggle: (self) => { visible = self.isActive; }
  });
  ScrollTrigger.create({
    trigger: section, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => { visible = self.isActive; }
  });

  /* the hint fades out once you actually start driving */
  const hint = document.getElementById('jhint');
  gsap.to(hint, {
    opacity: 0, y: -10, ease: 'none',
    scrollTrigger: { trigger: section, start: 'top top', end: 'top top-=340', scrub: true }
  });

  /* chapter headlines split for the char reveal, then driven by opacity */
  chapters.forEach((c) => c.querySelectorAll('[data-split]').forEach((el) => splitChars(el)));

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { measure(); render(state.sp); ScrollTrigger.refresh(); }, 180);
  });

  ScrollTrigger.addEventListener('refresh', () => measure());
  return { render };
}
