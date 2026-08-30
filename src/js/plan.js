import { gsap, MotionPathPlugin, DrawSVGPlugin, reduced } from './core.js';
import { revealChars, revealFade, countTo } from './util.js';

const STOPS = [
  { name: 'Kalvari', km: 0,    f: 0.02 },
  { name: 'Amber',   km: 240,  f: 0.34 },
  { name: 'Serrat',  km: 610,  f: 0.68 },
  { name: 'Noctis',  km: 1240, f: 0.985 }
];

export default function initPlan() {
  const sec = document.getElementById('plan');
  if (!sec) return;
  revealChars(sec.querySelector('.plan__left'));
  revealFade(sec);

  const base = document.getElementById('plan-base');
  const live = document.getElementById('plan-live');
  const nodes = document.getElementById('plan-nodes');
  const busG = document.getElementById('plan-bus');
  const raw = MotionPathPlugin.getRawPath(base);
  MotionPathPlugin.cacheRawPathMeasurements(raw);

  /* place the stop markers on the real path */
  nodes.innerHTML = STOPS.map((s, i) => {
    const p = MotionPathPlugin.getPositionOnPath(raw, s.f);
    return `<circle data-n="${i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6"/>`
      + `<text data-n="${i}" x="${p.x.toFixed(1)}" y="${(p.y - 16).toFixed(1)}">${s.name}</text>`;
  }).join('');

  let from = 0, to = 3;
  const groups = {
    from: [...sec.querySelectorAll('[data-group="from"] button')],
    to: [...sec.querySelectorAll('[data-group="to"] button')]
  };
  const out = {
    km: document.getElementById('plan-km'),
    time: document.getElementById('plan-time'),
    price: document.getElementById('plan-price')
  };

  let busTween;
  function apply(animate = true) {
    if (to <= from) to = Math.min(3, from + 1);
    groups.from.forEach((b) => b.classList.toggle('is-on', +b.dataset.stop === from));
    groups.to.forEach((b) => b.classList.toggle('is-on', +b.dataset.stop === to));
    nodes.querySelectorAll('[data-n]').forEach((n) => {
      const i = +n.dataset.n;
      n.classList.toggle('is-on', i >= from && i <= to);
    });

    const a = STOPS[from].f * 100, b = STOPS[to].f * 100;
    if (reduced || !animate) gsap.set(live, { drawSVG: `${a}% ${b}%` });
    else gsap.to(live, { drawSVG: `${a}% ${b}%`, duration: 0.9, ease: 'arrive' });

    const dist = STOPS[to].km - STOPS[from].km;
    const nights = Math.max(1, Math.round(dist / 300));
    countTo(out.km, dist, { suffix: ' km', duration: reduced ? 0 : 0.9 });
    out.time.textContent = `${nights} night${nights > 1 ? 's' : ''}`;
    countTo(out.price, Math.round(dist * 0.86 + 320), { suffix: '', duration: reduced ? 0 : 0.9 });
    gsap.delayedCall(reduced ? 0 : 0.9, () => { out.price.textContent = '€ ' + out.price.textContent; });

    /* run a small coach along the chosen leg, on a loop */
    busTween?.kill();
    if (reduced) return;
    const o = { p: STOPS[from].f };
    busTween = gsap.fromTo(o, { p: STOPS[from].f }, {
      p: STOPS[to].f, duration: 2.4 + (to - from) * 0.9, ease: 'none', repeat: -1, repeatDelay: 0.5,
      onUpdate() {
        const pos = MotionPathPlugin.getPositionOnPath(raw, o.p, true);
        busG.setAttribute('transform', `translate(${pos.x.toFixed(2)},${pos.y.toFixed(2)}) rotate(${pos.angle.toFixed(2)}) scale(0.62) translate(-20,-19)`);
      }
    });
  }

  groups.from.forEach((b) => b.addEventListener('click', () => { from = +b.dataset.stop; apply(); }));
  groups.to.forEach((b) => b.addEventListener('click', () => { to = +b.dataset.stop; apply(); }));
  apply(false);
}
