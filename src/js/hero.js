import { gsap, ScrollTrigger, reduced, velo } from './core.js';
import { splitChars, revealFade } from './util.js';

export default function initHero() {
  const hero = document.getElementById('hero');
  if (!hero) return;

  /* compass ticks, drawn rather than hand-authored */
  const ticks = hero.querySelector('.cmp-ticks');
  if (ticks) {
    let s = '';
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const long = i % 6 === 0;
      const r1 = long ? 74 : 82, r2 = 88;
      s += `<line x1="${120 + Math.cos(a) * r1}" y1="${120 + Math.sin(a) * r1}" x2="${120 + Math.cos(a) * r2}" y2="${120 + Math.sin(a) * r2}"/>`;
    }
    ticks.innerHTML = s;
  }

  const title = hero.querySelector('.hero__title');
  const chars = [...title.querySelectorAll('[data-split]')].flatMap((el) => splitChars(el).chars);

  if (!reduced) {
    gsap.set(chars, { yPercent: 120, opacity: 0 });
    const intro = gsap.timeline({ paused: true });
    intro
      .to(chars, {
        yPercent: 0, opacity: 1, duration: 1.25, ease: 'travel',
        stagger: { each: 0.026, from: 'start' }
      })
      .from('.hero__eyebrow', { y: 20, opacity: 0, duration: 0.9, ease: 'travel' }, 0.15)
      .from('.hero__eyebrow i', { scaleX: 0, transformOrigin: 'left center', duration: 1, ease: 'travel' }, 0.2)
      .from('.hero__lede', { y: 28, opacity: 0, duration: 1, ease: 'travel' }, 0.55)
      .from('.hero__foot .btn', { y: 28, opacity: 0, duration: 1, ease: 'travel' }, 0.65)
      .from('.hero__coords span', { opacity: 0, y: 10, duration: 0.7, stagger: 0.08, ease: 'travel' }, 0.7)
      .from('.hero__compass', { opacity: 0, scale: 0.86, rotate: -18, duration: 1.6, ease: 'arrive' }, 0.1)
      .from('.hero__sun', { y: 120, opacity: 0, duration: 1.8, ease: 'arrive' }, 0)
      .from('.hero__ridge', { yPercent: 26, opacity: 0, duration: 1.5, ease: 'arrive', stagger: 0.09 }, 0.05)
      .from('.ticker', { opacity: 0, duration: 0.8 }, 0.9);

    /* slow compass drift */
    gsap.to('.cmp-rot', { rotation: 360, duration: 90, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
    gsap.to('.cmp-ring--dash', { rotation: -360, duration: 60, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });

    /* pointer parallax on the sky furniture */
    const par = [...hero.querySelectorAll('[data-par]')];
    const qs = par.map((el) => ({
      el,
      x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3' }),
      k: parseFloat(el.dataset.par)
    }));
    hero.addEventListener('pointermove', (e) => {
      const cx = (e.clientX / window.innerWidth - 0.5) * 2;
      const cy = (e.clientY / window.innerHeight - 0.5) * 2;
      qs.forEach((q) => { q.x(-cx * 60 * q.k); q.y(-cy * 34 * q.k); });
    });

    /* scroll-out: the hero sinks away rather than simply scrolling off */
    gsap.timeline({
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 }
    })
      .to('.hero__inner', { yPercent: -22, opacity: 0, ease: 'none' }, 0)
      .to('.hero__ridge--1', { yPercent: 14, ease: 'none' }, 0)
      .to('.hero__ridge--2', { yPercent: 26, ease: 'none' }, 0)
      .to('.hero__ridge--3', { yPercent: 40, ease: 'none' }, 0)
      .to('.hero__sun', { yPercent: 70, scale: 0.86, ease: 'none' }, 0)
      .to('.hero__compass', { rotate: 40, opacity: 0, ease: 'none' }, 0);

    return { intro };
  }

  gsap.set(chars, { yPercent: 0, opacity: 1 });
  return { intro: { play: () => {} } };
}

/* ── infinite tickers, nudged by scroll velocity ── */
export function initTickers() {
  document.querySelectorAll('[data-ticker]').forEach((row) => {
    const set = row.querySelector('.ticker__set');
    if (!set) return;
    const dir = parseFloat(row.dataset.dir || '1');

    /* the row keeps its borders; only an inner track moves */
    const move = document.createElement('div');
    move.className = 'ticker__move';
    row.appendChild(move);
    move.appendChild(set);

    const fill = () => {
      [...move.querySelectorAll('.ticker__set')].slice(1).forEach((n) => n.remove());
      const one = set.getBoundingClientRect().width;
      if (!one) return 0;
      const need = Math.ceil((window.innerWidth * 2) / one) + 1;
      for (let i = 0; i < need; i++) move.appendChild(set.cloneNode(true));
      return one;
    };
    let unit = fill();
    if (!unit) return;

    const state = { x: dir > 0 ? 0 : -unit };
    gsap.ticker.add(() => {
      const speed = 0.62 + Math.abs(velo.norm) * 5.2;
      state.x -= dir * speed;
      if (dir > 0 && state.x <= -unit) state.x += unit;
      if (dir < 0 && state.x >= 0) state.x -= unit;
      move.style.transform = `translate3d(${state.x.toFixed(2)}px,0,0)`;
    });

    let rt;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { unit = fill() || unit; }, 200);
    });
  });
}
