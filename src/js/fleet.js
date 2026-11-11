/* ══════════════════════════════════════════════════════════════
   FLEET — three coaches, one silhouette.

   One coach, three fit-outs. The body, the wheels and the glazing
   run never change: switching variants cross-fades what is inside
   the shell and runs a light down the flank, so the proportions
   stay put and only the specification moves.
   ══════════════════════════════════════════════════════════════ */
import { gsap, ScrollTrigger, reduced } from './core.js';
import { revealChars, revealFade, countTo } from './util.js';

const GROUND = 272;

/* Longhaul · Daylight · Basin Runner.
   One envelope, three fit-outs. Earlier the three variants had
   different lengths and ride heights, so the coach visibly grew and
   shrank as you scrolled — which reads as a glitch, not a feature.
   The body is now identical in every variant and only what is inside
   it changes: how many window bays, a glass roof, or shade louvres. */
const BODY = {
  x0: 44, x1: 686, roof: 86, head: 106, sill: 168, belt: 176, bay: 196, skirt: 236,
  axR: 150, axF: 566, wr: 34, arch: 44, roofPod: [232, 452]
};
const V = [
  { ...BODY, pillars: 9, fit: 'rack' },
  { ...BODY, pillars: 8, fit: 'glassroof' },
  { ...BODY, pillars: 7, fit: 'louvres' }
];

const r1 = (n) => Math.round(n * 10) / 10;

/* the one body every variant shares */
function shell(v) {
  const { x0, x1, roof, skirt } = v;
  return `M${x0},${skirt}`
    + `L${x0},${roof + 26}`
    + `Q${x0},${roof} ${x0 + 28},${roof}`
    + `L${x1 - 96},${roof}`
    + `Q${x1 - 26},${roof} ${x1 - 14},${roof + 34}`
    + `L${x1},${skirt - 78}`
    + `Q${r1(x1 + 6)},${skirt} ${x1 - 34},${skirt}`
    + `Z`;
}

/* the livery: a skirt band that lifts into a chevron at the nose */
function band(v) {
  const { x0, x1, skirt, belt } = v;
  const mid = x0 + (x1 - x0) * 0.42;
  return `M${x0},${skirt}`
    + `L${x0},${skirt - 40}`
    + `L${r1(mid)},${skirt - 40}`
    + `C${r1(mid + 72)},${skirt - 40} ${r1(x1 - 130)},${belt + 12} ${x1 - 40},${belt + 12}`
    + `L${x1},${belt + 12}`
    + `L${x1},${skirt - 78}`
    + `Q${r1(x1 + 6)},${skirt} ${x1 - 34},${skirt}`
    + `Z`;
}

/* the glazing run, as one continuous band */
function glaze(v) {
  const { x0, x1, head, sill } = v;
  const a = x0 + 22, b = x1 - 118, h = sill - head;
  return `M${r1(a + 10)},${head}`
    + `L${r1(b - 10)},${head}`
    + `Q${b},${head} ${b},${r1(head + 10)}`
    + `L${b},${r1(sill - 10)}`
    + `Q${b},${sill} ${r1(b - 10)},${sill}`
    + `L${r1(a + 10)},${sill}`
    + `Q${a},${sill} ${a},${r1(sill - 10)}`
    + `L${a},${r1(head + 10)}`
    + `Q${a},${head} ${r1(a + 10)},${head}`
    + `Z${h ? '' : ''}`;
}

/* everything that is redrawn rather than morphed */
function trim(i) {
  const v = V[i];
  const { x0, x1, roof, head, sill, belt, bay, skirt, axR, axF, wr, arch } = v;
  const a = x0 + 22, b = x1 - 118;
  let s = '';

  /* window pillars */
  const step = (b - a) / v.pillars;
  for (let k = 1; k < v.pillars; k++) {
    s += `<rect x="${r1(a + k * step - 3)}" y="${head - 2}" width="6" height="${sill - head + 4}" fill="var(--bone)"/>`;
  }
  if (v.fit === 'glassroof') s += `<rect x="${a + 16}" y="${roof + 5}" width="${b - a - 32}" height="9" rx="4.5" fill="#12181A" opacity=".75"/>`;
  if (v.fit === 'louvres') for (let k = 0; k < v.pillars; k++) {
    s += `<rect x="${r1(a + 6 + k * step)}" y="${head + 6}" width="${r1(step - 12)}" height="5" rx="2.5" fill="var(--ochre)" opacity=".85"/>`;
  }
  if (v.fit === 'rack') s += `<rect x="${a + 40}" y="${roof - 20}" width="${b - a - 120}" height="7" rx="3.5" fill="var(--plum-2)" opacity=".9"/>`;

  /* driver's window + entrance door */
  s += `<path d="M${x1 - 104},${head} L${x1 - 62},${head} L${x1 - 54},${sill} L${x1 - 104},${sill} Z" fill="url(#flGlass)"/>`;
  s += `<rect x="${b + 10}" y="${head}" width="34" height="${skirt - head - 4}" rx="6"
          fill="none" stroke="var(--plum-2)" stroke-width="2.4" opacity=".7"/>`;

  /* chrome beltline + luggage bays */
  s += `<rect x="${x0}" y="${belt - 4}" width="${x1 - x0}" height="4" fill="url(#flChrome)" opacity=".55"/>`;
  s += `<rect x="${axR + arch + 12}" y="${bay}" width="${r1((axF - arch) - (axR + arch) - 34)}" height="${skirt - bay - 6}" rx="5" fill="#191614" opacity=".22"/>`;

  /* roof pod + aerial */
  s += `<rect x="${v.roofPod[0]}" y="${roof - 14}" width="${v.roofPod[1] - v.roofPod[0]}" height="15" rx="6" fill="var(--plum-2)"/>`;
  s += `<path d="M${x1 - 130},${roof} L${x1 - 124},${roof - 34}" stroke="var(--plum-2)" stroke-width="3" stroke-linecap="round" fill="none"/>`;

  /* mirror, lamps, bumpers */
  s += `<path d="M${x1 - 12},${head + 2} q22,-6 28,-16" fill="none" stroke="var(--plum-2)" stroke-width="4" stroke-linecap="round"/>`;
  s += `<rect x="${x1 + 12}" y="${head - 32}" width="12" height="26" rx="4" fill="var(--plum-2)"/>`;
  s += `<rect x="${x1 - 24}" y="${skirt - 62}" width="26" height="19" rx="6" fill="var(--ochre-2)"/>`;
  s += `<rect x="${x0 - 2}" y="${skirt - 62}" width="15" height="18" rx="5" fill="var(--clay)"/>`;

  /* destination board */
  s += `<rect x="${x1 - 116}" y="${roof + 4}" width="66" height="16" rx="3" fill="#080510"/>`;
  s += `<text x="${x1 - 83}" y="${roof + 16}" font-family="JetBrains Mono, monospace" font-size="10"
          letter-spacing="1" fill="var(--ochre-2)" text-anchor="middle">NOCTIS</text>`;

  /* wheel arches + alloys */
  [axR, axF].forEach((cx) => {
    s += `<path d="M${cx - arch},${skirt} a${arch},${arch} 0 0 1 ${arch * 2},0 Z" fill="var(--void-2)"/>`;
    s += `<path d="M${cx - arch},${skirt} a${arch},${arch} 0 0 1 ${arch * 2},0" fill="none" stroke="var(--bone)" stroke-width="4" opacity=".45"/>`;
  });
  return s;
}

function alloys(i) {
  const v = V[i];
  return [v.axR, v.axF].map((cx) => {
    const cy = GROUND - v.wr, r = v.wr;
    let spokes = '';
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      spokes += `<path d="M${r1(cx + Math.cos(ang) * r * 0.22)},${r1(cy + Math.sin(ang) * r * 0.22)} `
        + `L${r1(cx + Math.cos(ang) * r * 0.58)},${r1(cy + Math.sin(ang) * r * 0.58)}" `
        + `stroke="#191614" stroke-width="${r1(r * 0.17)}" stroke-linecap="round"/>`;
    }
    return `<g class="fb-wheel">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#090807"/>
      <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.92)}" fill="none" stroke="#2E2A26" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.66)}" fill="var(--bone-2)"/>
      <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.66)}" fill="none" stroke="#F5F1EA" stroke-width="1" opacity=".4"/>
      ${spokes}
      <circle cx="${cx}" cy="${cy}" r="${r1(r * 0.2)}" fill="#221F1C"/>
    </g>`;
  }).join('');
}

export default function initFleet() {
  const sec = document.getElementById('fleet');
  const svg = document.getElementById('fleet-bus');
  if (!sec || !svg) return;

  revealChars(sec.querySelector('.fleet__left'));
  revealFade(sec.querySelector('.fleet__left'));

  svg.innerHTML = `
    <defs>
      <linearGradient id="flShell" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fff" stop-opacity=".3"/>
        <stop offset="30%" stop-color="#fff" stop-opacity=".05"/>
        <stop offset="100%" stop-color="#000" stop-opacity=".24"/>
      </linearGradient>
      <linearGradient id="flGlass" x1="0" y1="0" x2=".3" y2="1">
        <stop offset="0%" stop-color="#1B3340"/><stop offset="50%" stop-color="#0A1216"/>
        <stop offset="100%" stop-color="#16262E"/>
      </linearGradient>
      <linearGradient id="flChrome" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fff" stop-opacity=".8"/>
        <stop offset="100%" stop-color="#4A3355" stop-opacity=".7"/>
      </linearGradient>
      <linearGradient id="flSweep" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#fff" stop-opacity="0"/>
        <stop offset="45%" stop-color="#fff" stop-opacity=".5"/>
        <stop offset="55%" stop-color="#fff" stop-opacity=".62"/>
        <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="flClip"><path d="${shell(BODY)}"/></clipPath>
    </defs>
    <ellipse id="fb-shadow" cx="360" cy="${GROUND + 8}" rx="290" ry="12" fill="#000" opacity=".45"/>
    <path id="fb-shell" d="${shell(V[0])}" fill="var(--bone)"/>
    <path id="fb-band"  d="${band(V[0])}"  fill="var(--patina)"/>
    <path id="fb-glaze" d="${glaze(V[0])}" fill="url(#flGlass)"/>
    <g id="fb-trim">${trim(0)}</g>
    <path id="fb-sheen" d="${shell(V[0])}" fill="url(#flShell)" style="mix-blend-mode:soft-light"/>
    <text id="fb-word" x="${V[0].axR + V[0].arch + 26}" y="${V[0].skirt - 14}" font-family="Instrument Sans, sans-serif"
          font-weight="800" font-size="25" letter-spacing="6" fill="var(--void)" opacity=".85">TRAVELLER</text>
    <g id="fb-wheels">${alloys(0)}</g>
    <g clip-path="url(#flClip)"><rect id="fb-sweep" x="-260" y="60" width="150" height="220"
       fill="url(#flSweep)" transform="skewX(-14)" opacity="0"/></g>
  `;

  const wheelsG = svg.querySelector('#fb-wheels');
  const trimG = svg.querySelector('#fb-trim');

  if (!reduced) {
    gsap.ticker.add(() => {
      const rot = (performance.now() / 1000) * 170;
      wheelsG.querySelectorAll('.fb-wheel').forEach((w) => {
        w.style.transformBox = 'fill-box';
        w.style.transformOrigin = 'center';
        w.style.transform = `rotate(${rot}deg)`;
      });
    });
    gsap.to('#fb-shadow', { attr: { rx: 300 }, scaleY: 0.9, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: 'center' });
    gsap.to(svg, { y: -6, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }

  const items = [...sec.querySelectorAll('.fleet__item')];
  const tabs = [...sec.querySelectorAll('[data-ftab]')];
  let cur = -1, swap = null;

  const paintStatic = (i) => {
    trimG.innerHTML = trim(i);
  };

  function show(i) {
    if (i === cur) return;
    const prev = cur; cur = i;
    tabs.forEach((t, n) => {
      t.classList.toggle('is-on', n === i);
      t.setAttribute('aria-selected', String(n === i));
    });

    /* one timeline owns the swap — scrolling fast used to leave the
       coach stripped of its trim because a half-finished fade was
       replaced before its onComplete could repaint. */
    swap?.kill();
    gsap.killTweensOf('#fb-trim, #fb-wheels, #fb-word');
    items.forEach((it, n) => it.classList.toggle('is-on', n === i));

    if (reduced) {
      paintStatic(i);
      gsap.set(items, { opacity: (t) => (items.indexOf(t) === i ? 1 : 0) });
      items[i].querySelectorAll('[data-num]').forEach((el) => { el.textContent = el.dataset.num; });
      return;
    }

    /* The trim is repainted synchronously and never animated to zero.
       Fading it out first meant that interrupting the swap mid-fade left
       the coach as a bare box with no wheels — the morph alone carries
       the motion, so nothing needs to disappear for it to read. */
    paintStatic(i);
    gsap.set('#fb-trim', { opacity: 1 });
    gsap.set('#fb-word', { opacity: 0.85 });

    swap = gsap.timeline({ defaults: { overwrite: 'auto' } });
    items.forEach((it, n) => swap.to(it, {
      opacity: n === i ? 1 : 0, y: n === i ? 0 : 12,
      duration: 0.45, ease: 'travel'
    }, 0));
    swap
      .fromTo('#fb-trim', { opacity: 0.1, y: -5 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'brake' }, 0)
      .fromTo('#fb-word', { opacity: 0.1 }, { opacity: 0.85, duration: 0.5, ease: 'travel' }, 0)
      /* the light travels the length of the coach as the fit-out changes */
      .fromTo('#fb-sweep', { x: 0, opacity: 0 },
        { x: 940, opacity: 1, duration: 0.85, ease: 'power2.inOut' }, 0)
      .to('#fb-sweep', { opacity: 0, duration: 0.3 }, 0.6)
      .add(() => items[i].querySelectorAll('[data-num]').forEach((el, k) =>
        countTo(el, +el.dataset.num, { duration: 1.2 + k * 0.12 })), 0.15);

    if (prev !== -1) swap.fromTo(svg, { x: 14 }, { x: 0, duration: 0.9, ease: 'arrive' }, 0);
  }

  tabs.forEach((t) => t.addEventListener('click', () => show(+t.dataset.ftab)));
  show(0);

  if (!reduced && window.innerWidth > 960) {
    ScrollTrigger.create({
      trigger: sec, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => show(gsap.utils.clamp(0, 2, Math.floor(self.progress * 2.94)))
    });
    gsap.from(svg, {
      x: -260, opacity: 0, duration: 1.4, ease: 'arrive',
      scrollTrigger: { trigger: sec, start: 'top 65%', once: true }
    });
  }
}
