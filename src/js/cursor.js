/* ══════════════════════════════════════════════════════════════
   CURSOR — quiet, and only as loud as it needs to be.

   A dot that tracks exactly, a ring that lags behind it, and one
   change of state over anything you can press. No glyphs, no
   velocity gymnastics, no snapping to element bounds: those read
   as busy, and busy is the opposite of what this should feel like.
   ══════════════════════════════════════════════════════════════ */
import { gsap, reduced, isTouch } from './core.js';

export default function initCursor() {
  if (isTouch || reduced) return null;

  const el = document.querySelector('.cursor');
  if (!el) return null;
  const dot = el.querySelector('.cursor__dot');
  const ring = el.querySelector('.cursor__ring');
  const labelWrap = el.querySelector('.cursor__label');
  const label = labelWrap.querySelector('span');
  document.documentElement.classList.add('no-cursor');

  /* the dot is immediate; the ring trails, which is the whole effect */
  const dx = gsap.quickTo(dot, 'x', { duration: 0.06, ease: 'none' });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.06, ease: 'none' });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });
  const lx = gsap.quickTo(labelWrap, 'x', { duration: 0.42, ease: 'power3' });
  const ly = gsap.quickTo(labelWrap, 'y', { duration: 0.42, ease: 'power3' });

  let shown = false;
  window.addEventListener('pointermove', (e) => {
    dx(e.clientX); dy(e.clientY);
    rx(e.clientX); ry(e.clientY);
    lx(e.clientX); ly(e.clientY);
    if (!shown) { shown = true; gsap.to(el, { opacity: 1, duration: 0.35 }); }
  }, { passive: true });

  window.addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.86, duration: 0.2, ease: 'power3' }));
  window.addEventListener('pointerup', () => gsap.to(ring, { scale: el.dataset.on ? 1.9 : 1, duration: 0.5, ease: 'brake' }));
  document.addEventListener('mouseleave', () => { shown = false; gsap.to(el, { opacity: 0, duration: 0.3 }); });

  const enter = (text) => {
    el.dataset.on = '1';
    gsap.to(ring, { scale: 1.9, duration: 0.45, ease: 'brake', overwrite: 'auto' });
    gsap.to(dot, { scale: 0, duration: 0.3, overwrite: 'auto' });
    if (text) {
      label.textContent = text;
      gsap.to(labelWrap, { opacity: 1, y: 0, duration: 0.3, ease: 'travel', overwrite: 'auto' });
    }
  };
  const leave = () => {
    delete el.dataset.on;
    gsap.to(ring, { scale: 1, duration: 0.5, ease: 'brake', overwrite: 'auto' });
    gsap.to(dot, { scale: 1, duration: 0.4, overwrite: 'auto' });
    gsap.to(labelWrap, { opacity: 0, duration: 0.2, overwrite: 'auto' });
  };
  gsap.set(labelWrap, { opacity: 0 });

  const SEL = 'a,button,[data-cursor],input,label,summary';
  function bind(root = document) {
    root.querySelectorAll(SEL).forEach((n) => {
      if (n.__cb || n.disabled) return;
      n.__cb = 1;
      n.addEventListener('pointerenter', () => enter(n.dataset.cursorLabel));
      n.addEventListener('pointerleave', leave);
    });
  }
  bind();

  return { bind };
}
