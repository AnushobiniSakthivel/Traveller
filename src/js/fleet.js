import { gsap, ScrollTrigger, reduced } from './core.js';
import MorphSVGPlugin from 'gsap/MorphSVGPlugin';
import { revealChars, revealFade, countTo } from './util.js';

gsap.registerPlugin(MorphSVGPlugin);

/* three silhouettes, morphed into one another */
const BODIES = [
  /* Longhaul — long, low, sleeper */
  'M56,238 L56,120 Q56,96 84,96 L560,96 Q664,96 664,168 L664,238 Q664,246 656,246 L64,246 Q56,246 56,238 Z',
  /* Daylight — glass roof, shorter nose */
  'M74,238 L74,104 Q74,78 106,78 L556,78 Q650,78 650,160 L650,238 Q650,246 642,246 L82,246 Q74,246 74,238 Z',
  /* Basin Runner — raised, stubby, louvred */
  'M104,224 L104,110 Q104,84 134,84 L534,84 Q620,84 620,158 L620,224 Q620,232 612,232 L112,232 Q104,232 104,224 Z'
];
const WHEELS = [
  [[142, 246, 30], [572, 246, 30]],
  [[158, 246, 28], [560, 246, 28]],
  [[178, 232, 38], [548, 232, 38]]
];
const BANDS = [
  'M56,196 L664,196 L664,238 Q664,246 656,246 L64,246 Q56,246 56,238 Z',
  'M74,192 L650,192 L650,238 Q650,246 642,246 L82,246 Q74,246 74,238 Z',
  'M104,182 L620,182 L620,224 Q620,232 612,232 L112,232 Q104,232 104,224 Z'
];

function windows(i) {
  const sets = [
    { x: 96, y: 118, w: 46, h: 44, gap: 54, n: 9 },
    { x: 112, y: 102, w: 52, h: 56, gap: 60, n: 8 },
    { x: 140, y: 108, w: 44, h: 42, gap: 52, n: 7 }
  ][i];
  let s = '';
  for (let k = 0; k < sets.n; k++) {
    s += `<rect x="${sets.x + k * sets.gap}" y="${sets.y}" width="${sets.w}" height="${sets.h}" rx="7" fill="#0B1417" opacity=".9"/>`;
    s += `<rect x="${sets.x + k * sets.gap + 8}" y="${sets.y + 12}" width="${sets.w - 16}" height="${sets.h - 12}" rx="12" fill="var(--mauve)" opacity=".55"/>`;
  }
  if (i === 1) s += `<rect x="112" y="72" width="440" height="14" rx="7" fill="#0B1417" opacity=".75"/>`;
  if (i === 2) for (let k = 0; k < 7; k++) s += `<rect x="${142 + k * 52}" y="98" width="40" height="5" rx="2.5" fill="var(--ochre)" opacity=".85"/>`;
  if (i === 0) s += `<rect x="96" y="86" width="380" height="12" rx="5" fill="var(--plum-3)"/>`;
  return s;
}

export default function initFleet() {
  const sec = document.getElementById('fleet');
  const svg = document.getElementById('fleet-bus');
  if (!sec || !svg) return;

  revealChars(sec.querySelector('.fleet__left'));
  revealFade(sec.querySelector('.fleet__left'));

  svg.innerHTML = `
    <ellipse id="fb-shadow" cx="360" cy="256" rx="290" ry="13" fill="#000" opacity=".45"/>
    <path id="fb-body" d="${BODIES[0]}" fill="var(--bone)"/>
    <path id="fb-band" d="${BANDS[0]}" fill="var(--patina)"/>
    <g id="fb-win">${windows(0)}</g>
    <g id="fb-arches"></g>
    <g id="fb-wheels"></g>
    <rect id="fb-head" x="654" y="176" width="16" height="16" rx="5" fill="var(--ochre-2)"/>
    <text x="150" y="228" font-family="Archivo, sans-serif" font-weight="800" font-size="26" letter-spacing="7" fill="var(--void)">TRAVELLER</text>
  `;

  const wheelsG = svg.querySelector('#fb-wheels');
  const archesG = svg.querySelector('#fb-arches');
  const drawWheels = (i) => {
    archesG.innerHTML = WHEELS[i].map(([x, y, r]) =>
      `<path d="M${x - r - 5},${y + 4} a${r + 5},${r + 5} 0 0 1 ${(r + 5) * 2},0 z" fill="var(--void-2)"/>`).join('');
    wheelsG.innerHTML = WHEELS[i].map(([x, y, r]) => `
      <g class="fb-wheel">
        <circle cx="${x}" cy="${y}" r="${r}" fill="#0B0410"/>
        <circle cx="${x}" cy="${y}" r="${r * 0.44}" fill="var(--mist)"/>
        <g stroke="#0B0410" stroke-width="4">
          <line x1="${x - r * 0.36}" y1="${y}" x2="${x + r * 0.36}" y2="${y}"/>
          <line x1="${x}" y1="${y - r * 0.36}" x2="${x}" y2="${y + r * 0.36}"/>
        </g>
      </g>`).join('');
  };
  drawWheels(0);

  /* wheels always turning */
  if (!reduced) {
    gsap.ticker.add(() => {
      const rot = (performance.now() / 1000) * 200;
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
  let cur = -1;

  function show(i) {
    if (i === cur) return;
    const prev = cur; cur = i;
    tabs.forEach((t, n) => t.classList.toggle('is-on', n === i));

    items.forEach((it, n) => {
      const on = n === i;
      it.classList.toggle('is-on', on);
      gsap.to(it, { opacity: on ? 1 : 0, y: on ? 0 : 14, duration: 0.55, ease: 'travel' });
      if (on) {
        it.querySelectorAll('[data-num]').forEach((el, k) => {
          countTo(el, +el.dataset.num, { duration: 1.5 + k * 0.15 });
        });
      }
    });

    if (reduced) {
      document.getElementById('fb-body').setAttribute('d', BODIES[i]);
      document.getElementById('fb-band').setAttribute('d', BANDS[i]);
      svg.querySelector('#fb-win').innerHTML = windows(i);
      drawWheels(i);
      return;
    }

    gsap.to('#fb-body', { morphSVG: BODIES[i], duration: 0.85, ease: 'arrive' });
    gsap.to('#fb-band', { morphSVG: BANDS[i], duration: 0.85, ease: 'arrive' });
    gsap.to('#fb-win', {
      opacity: 0, duration: 0.22, onComplete() {
        svg.querySelector('#fb-win').innerHTML = windows(i);
        gsap.fromTo('#fb-win', { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.12 });
      }
    });
    gsap.to('#fb-wheels, #fb-arches', {
      opacity: 0, duration: 0.2, onComplete() {
        drawWheels(i);
        gsap.to('#fb-wheels, #fb-arches', { opacity: 1, duration: 0.35, delay: 0.16 });
      }
    });
    if (prev !== -1) gsap.fromTo(svg, { x: 26 }, { x: 0, duration: 0.9, ease: 'arrive' });
  }

  tabs.forEach((t) => t.addEventListener('click', () => show(+t.dataset.ftab)));
  show(0);

  if (!reduced && window.innerWidth > 960) {
    ScrollTrigger.create({
      trigger: sec, start: 'top top', end: 'bottom bottom', scrub: false,
      onUpdate: (self) => {
        const i = Math.min(2, Math.floor(self.progress * 3.0));
        show(i);
      }
    });
    gsap.from(svg, {
      x: -260, opacity: 0, duration: 1.4, ease: 'arrive',
      scrollTrigger: { trigger: sec, start: 'top 65%', once: true }
    });
  }
}
