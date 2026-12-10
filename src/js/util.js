import { gsap, SplitText, ScrollTrigger, reduced } from './core.js';

/* ── split every [data-split] into chars once, cached ── */
const splits = new WeakMap();
export function splitChars(el) {
  if (splits.has(el)) return splits.get(el);
  const s = new SplitText(el, { type: 'chars,words', charsClass: 'char', wordsClass: 'wordx' });
  splits.set(el, s);
  return s;
}

/* the house reveal: characters rise out of a mask with a rolling stagger */
export function revealChars(scope, { trigger, start = 'top 82%', delay = 0, stagger = 0.028, once = true } = {}) {
  const targets = [...scope.querySelectorAll('[data-split]')];
  if (!targets.length) return null;
  const chars = targets.flatMap((t) => splitChars(t).chars);
  if (reduced) { gsap.set(chars, { y: 0, opacity: 1 }); return null; }
  gsap.set(chars, { yPercent: 118, opacity: 0 });
  return gsap.to(chars, {
    yPercent: 0, opacity: 1, duration: 1.05, ease: 'travel', delay,
    stagger: { each: stagger, from: 'start' },
    scrollTrigger: trigger === false ? undefined : { trigger: trigger || scope, start, once }
  });
}

/* ── the house reveal ──
   One entrance for every piece of supporting content on the site:
   it rises a short distance out of nothing on an exponential settle.
   Elements claim themselves with `__rv` so a section calling this on
   its own scope and the global pass can never animate the same node
   twice. Variants are declared in the markup, never in JS. */
const VARIANT = {
  fade:  { y: 24, x: 0, scale: 1 },
  up:    { y: 34, x: 0, scale: 1 },
  left:  { y: 0, x: -26, scale: 1 },
  right: { y: 0, x: 26, scale: 1 },
  scale: { y: 16, x: 0, scale: 0.97 }
};

export function reveal(scope = document, { start = 'top 86%', once = true } = {}) {
  const sel = '[data-reveal], .eyebrow, .chapter__meta li';
  const items = [...(scope.matches?.(sel) ? [scope] : []), ...scope.querySelectorAll(sel)];

  /* siblings that enter together travel together */
  const groups = new Map();
  items.forEach((el) => {
    if (el.__rv) return;
    el.__rv = 1;
    const key = el.closest('[data-reveal-group]') || el.parentElement;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(el);
  });

  groups.forEach((els) => {
    els.forEach((el, i) => {
      const v = VARIANT[el.dataset.reveal] || VARIANT.fade;
      if (reduced) { gsap.set(el, { opacity: 1, x: 0, y: 0, scale: 1 }); return; }
      gsap.fromTo(el,
        { y: v.y, x: v.x, scale: v.scale, opacity: 0 },
        {
          y: 0, x: 0, scale: 1, opacity: 1,
          duration: 0.95, ease: 'travel', delay: i * 0.07 + (+el.dataset.revealDelay || 0),
          scrollTrigger: { trigger: el, start, once }
        });
    });
  });
}

/* kept so the section modules read the way they always did */
export const revealFade = (scope, opts) => reveal(scope, opts);

/* draws the small rule inside .eyebrow when it enters */
export function drawRules(root = document) {
  root.querySelectorAll('.eyebrow i').forEach((i) => {
    if (reduced) return;
    gsap.from(i, {
      scaleX: 0, duration: 1.1, ease: 'travel',
      scrollTrigger: { trigger: i, start: 'top 92%', once: true }
    });
  });
}

/* magnetic hover for [data-magnetic] */
export function magnetise(el, strength = 0.32) {
  if (reduced) return;
  const qx = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3' });
  const qy = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3' });
  const inner = el.querySelector('.btn__label') || el.firstElementChild;
  const ix = inner ? gsap.quickTo(inner, 'x', { duration: 0.7, ease: 'power3' }) : null;
  const iy = inner ? gsap.quickTo(inner, 'y', { duration: 0.7, ease: 'power3' }) : null;

  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    qx(dx * strength); qy(dy * strength * 0.9);
    if (ix) { ix(dx * strength * 0.35); iy(dy * strength * 0.3); }
  });
  el.addEventListener('pointerleave', () => {
    qx(0); qy(0); if (ix) { ix(0); iy(0); }
  });
}

/* label roll on .btn */
export function wireButtons(root = document) {
  root.querySelectorAll('.btn').forEach((btn) => {
    const fill = btn.querySelector('.btn__fill');
    const labels = btn.querySelectorAll('.btn__label em');
    const arrow = btn.querySelector('.btn__arrow svg');
    if (labels.length === 2) gsap.set(labels[1], { yPercent: 100 });

    /* both fills are light, so the label always inverts to the ground */
    const ink = cssVar('--void');
    const rest = btn.classList.contains('btn--solid') ? cssVar('--void') : cssVar('--bone');

    const enter = () => {
      gsap.to(fill, { yPercent: 0, duration: 0.62, ease: 'travel' });
      gsap.to(btn, { color: ink, duration: 0.3 });
      if (labels.length === 2) {
        gsap.to(labels[0], { yPercent: -100, duration: 0.5, ease: 'travel' });
        gsap.to(labels[1], { yPercent: 0, duration: 0.5, ease: 'travel' });
      }
      if (arrow) gsap.fromTo(arrow, { x: 0 }, { x: 4, duration: 0.4, ease: 'travel', yoyo: true, repeat: 1 });
    };
    const leave = () => {
      gsap.to(fill, { yPercent: -101, duration: 0.55, ease: 'coast',
        onComplete: () => gsap.set(fill, { yPercent: 101 }) });
      gsap.to(btn, { color: rest, duration: 0.3 });
      if (labels.length === 2) {
        gsap.to(labels[0], { yPercent: 0, duration: 0.5, ease: 'travel' });
        gsap.to(labels[1], { yPercent: 100, duration: 0.5, ease: 'travel' });
      }
    };
    btn.addEventListener('pointerenter', enter);
    btn.addEventListener('pointerleave', leave);
  });
  root.querySelectorAll('[data-magnetic]').forEach((el) => magnetise(el));
}

/* number counter with odometer feel */
export function countTo(el, value, { suffix = '', duration = 2, pad = 0 } = {}) {
  const o = { v: 0 };
  return gsap.to(o, {
    v: value, duration, ease: 'arrive',
    onUpdate() {
      const n = Math.round(o.v);
      el.textContent = (pad ? String(n).padStart(pad, '0') : n.toLocaleString('en-US').replace(/,/g, ' ')) + suffix;
    }
  });
}

/* read a design token from the one place they are defined */
export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const map = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);

/* mix two hex colours */
export function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}

export { ScrollTrigger };
