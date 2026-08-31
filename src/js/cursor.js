/* ══════════════════════════════════════════════════════════════
   CURSOR — the pointer as an instrument.

   It leads with a dot, trails a ring, leans into its own velocity,
   picks up a verb when it lands on something, and snaps to the
   exact shape of any control worth pressing.
   ══════════════════════════════════════════════════════════════ */
import { gsap, reduced, isTouch } from './core.js';

/* what each mode looks like: ring size, dot scale, and a glyph */
const MODES = {
  default: { w: 42, h: 42, r: 21, dot: 1,   ring: 0.62, ico: '' },
  link:    { w: 62, h: 62, r: 31, dot: 0.3, ring: 0.9,  ico: '' },
  view:    { w: 78, h: 78, r: 39, dot: 0,   ring: 1,    ico: '' },
  drag:    { w: 92, h: 92, r: 46, dot: 0,   ring: 1,    ico: 'M9 8l-4 4 4 4M15 8l4 4-4 4M5 12h14' },
  select:  { w: 58, h: 58, r: 29, dot: 0,   ring: 1,    ico: 'M6 9.5l6 6 6-6' },
  date:    { w: 58, h: 58, r: 29, dot: 0,   ring: 1,    ico: 'M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4' },
  swap:    { w: 58, h: 58, r: 29, dot: 0,   ring: 1,    ico: 'M8 5v13M8 18l-3-3M8 18l3-3M16 19V6M16 6l-3 3M16 6l3 3' },
  plus:    { w: 52, h: 52, r: 26, dot: 0,   ring: 1,    ico: 'M12 6v12M6 12h12' },
  minus:   { w: 52, h: 52, r: 26, dot: 0,   ring: 1,    ico: 'M6 12h12' },
  go:      { w: 68, h: 68, r: 34, dot: 0,   ring: 1,    ico: 'M4 12h14M13 7l5 5-5 5' }
};

/* controls the ring wraps itself around instead of merely growing */
const SNAP = [
  '[data-magnetic]', '.swap', '.cal__nav', '.cal__d', '.voices__nav button',
  '.fleet__tabs button', '.seg__row button', '.slot', '.stepper button', '.head__burger'
].join(',');

export default function initCursor() {
  if (isTouch || reduced) return null;

  const el = document.querySelector('.cursor');
  const dot = el.querySelector('.cursor__dot');
  const ring = el.querySelector('.cursor__ring');
  const svg = ring.querySelector('svg');
  const box = ring.querySelector('.cursor__box');
  const arc = ring.querySelector('.cursor__arc');
  const labelWrap = el.querySelector('.cursor__label');
  const label = labelWrap.querySelector('span');
  const icoWrap = el.querySelector('.cursor__ico');
  const ico = el.querySelector('.cursor__ico-p');
  document.documentElement.classList.add('no-cursor');

  /* the ring's geometry lives in attributes so the stroke never distorts */
  const geo = { w: 42, h: 42, r: 21 };
  const paint = () => {
    svg.setAttribute('viewBox', `0 0 ${geo.w} ${geo.h}`);
    ring.style.width = `${geo.w}px`;
    ring.style.height = `${geo.h}px`;
    ring.style.margin = `${-geo.h / 2}px 0 0 ${-geo.w / 2}px`;
    for (const n of [box, arc]) {
      n.setAttribute('width', String(geo.w - 2));
      n.setAttribute('height', String(geo.h - 2));
      n.setAttribute('rx', String(Math.min(geo.r, geo.w / 2, geo.h / 2)));
    }
  };
  paint();

  const shape = (w, h, r, dur = 0.45) =>
    gsap.to(geo, { w, h, r, duration: dur, ease: 'travel', onUpdate: paint, overwrite: 'auto' });

  /* ── follow ── */
  const xTo = gsap.quickTo(el, 'x', { duration: 0.1, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.1, ease: 'power3' });
  const rxTo = gsap.quickTo(ring, 'x', { duration: 0.42, ease: 'power3' });
  const ryTo = gsap.quickTo(ring, 'y', { duration: 0.42, ease: 'power3' });
  const rotTo = gsap.quickTo(ring, 'rotation', { duration: 0.5, ease: 'power3' });
  const sxTo = gsap.quickTo(ring, 'scaleX', { duration: 0.5, ease: 'power3' });
  const syTo = gsap.quickTo(ring, 'scaleY', { duration: 0.5, ease: 'power3' });

  let shown = false, px = 0, py = 0;
  let snapEl = null;          // the control the ring is currently wearing

  window.addEventListener('pointermove', (e) => {
    const vx = e.clientX - px, vy = e.clientY - py;
    px = e.clientX; py = e.clientY;

    if (snapEl) {
      /* pinned: the dot still tracks, the ring stays on the control */
      const r = snapEl.getBoundingClientRect();
      xTo(e.clientX); yTo(e.clientY);
      rxTo(r.left + r.width / 2 - e.clientX);
      ryTo(r.top + r.height / 2 - e.clientY);
    } else {
      xTo(e.clientX); yTo(e.clientY);
      rxTo(0); ryTo(0);
      /* lean into the direction of travel, and stretch a little with speed */
      const sp = Math.min(1, Math.hypot(vx, vy) / 46);
      if (sp > 0.02) {
        rotTo((Math.atan2(vy, vx) * 180) / Math.PI);
        sxTo(1 + sp * 0.34); syTo(1 - sp * 0.24);
      } else { sxTo(1); syTo(1); }
    }

    if (!shown) { shown = true; gsap.to(el, { opacity: 1, duration: 0.4 }); }
  }, { passive: true });

  window.addEventListener('pointerdown', () => {
    gsap.to(ring, { scale: 0.82, duration: 0.22, ease: 'power3' });
    gsap.fromTo(arc, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.5, ease: 'travel' });
  });
  window.addEventListener('pointerup', () => {
    gsap.to(ring, { scale: 1, duration: 0.5, ease: 'brake' });
    gsap.to(arc, { drawSVG: '0% 0%', duration: 0.3, ease: 'coast' });
  });
  document.addEventListener('mouseleave', () => { shown = false; gsap.to(el, { opacity: 0, duration: 0.3 }); });
  gsap.set(arc, { drawSVG: '0% 0%' });

  /* ── modes ── */
  function setMode(next, text, target) {
    const m = MODES[next] || MODES.default;
    el.dataset.mode = next;

    snapEl = target || null;
    if (snapEl) {
      const r = snapEl.getBoundingClientRect();
      const cs = getComputedStyle(snapEl);
      const rad = parseFloat(cs.borderRadius) || 4;
      shape(Math.round(r.width) + 10, Math.round(r.height) + 10, Math.min(rad + 5, r.height / 2 + 5), 0.42);
      /* a ring wearing a control sits square on it — no velocity lean */
      rotTo(0); sxTo(1); syTo(1);
      gsap.to(ring, { opacity: 1, duration: 0.3 });
      gsap.to(dot, { scale: 0.35, duration: 0.35 });
    } else {
      shape(m.w, m.h, m.r);
      gsap.to(ring, { opacity: m.ring, duration: 0.35 });
      gsap.to(dot, { scale: m.dot, duration: 0.35 });
      rxTo(0); ryTo(0);
    }

    /* a word beats a glyph: never show both in the same 22px */
    if (text) {
      gsap.to(icoWrap, { opacity: 0, scale: 0.7, duration: 0.18 });
      label.textContent = text;
      gsap.fromTo(labelWrap, { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: 0.3, ease: 'travel' });
    } else {
      gsap.to(labelWrap, { opacity: 0, duration: 0.18 });
      if (m.ico) { ico.setAttribute('d', m.ico); gsap.to(icoWrap, { opacity: 1, scale: 1, duration: 0.3, ease: 'travel' }); }
      else gsap.to(icoWrap, { opacity: 0, scale: 0.7, duration: 0.2 });
    }
  }
  setMode('default');

  /* ── binding, re-runnable for anything injected later ── */
  function bind(root = document) {
    root.querySelectorAll('[data-cursor]').forEach((n) => {
      if (n.__cb) return; n.__cb = 1;
      const m = n.dataset.cursor;
      const snap = n.matches(SNAP) ? n : null;
      n.addEventListener('pointerenter', () => setMode(m, n.dataset.cursorLabel, snap));
      n.addEventListener('pointerleave', () => setMode('default'));
    });
    /* snap-worthy controls that carry no explicit mode */
    root.querySelectorAll(SNAP).forEach((n) => {
      if (n.__cb) return; n.__cb = 1;
      n.addEventListener('pointerenter', () => setMode(n.dataset.cursor || 'link', n.dataset.cursorLabel, n));
      n.addEventListener('pointerleave', () => setMode('default'));
    });
  }
  bind();

  /* keep the ring glued to a control while the page moves under it */
  gsap.ticker.add(() => {
    if (!snapEl) return;
    if (!snapEl.isConnected || !snapEl.offsetParent) { setMode('default'); return; }
    const r = snapEl.getBoundingClientRect();
    rxTo(r.left + r.width / 2 - px);
    ryTo(r.top + r.height / 2 - py);
  });

  return { bind, setMode };
}
