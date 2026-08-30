import { gsap, reduced, isTouch } from './core.js';

export default function initCursor() {
  if (isTouch || reduced) return;
  const el = document.querySelector('.cursor');
  const dot = el.querySelector('.cursor__dot');
  const ring = el.querySelector('.cursor__ring');
  const label = el.querySelector('.cursor__label span');
  document.documentElement.classList.add('no-cursor');

  const xTo = gsap.quickTo(el, 'x', { duration: 0.12, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.12, ease: 'power3' });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });

  let shown = false;
  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX); yTo(e.clientY);
    rx(0); ry(0);
    if (!shown) { shown = true; gsap.to(el, { opacity: 1, duration: 0.4 }); }
  });
  window.addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.72, duration: 0.25, ease: 'power3' }));
  window.addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: 0.4, ease: 'brake' }));
  document.addEventListener('mouseleave', () => gsap.to(el, { opacity: 0, duration: 0.3 }));

  const setMode = (mode, text) => {
    if (mode === 'link') {
      gsap.to(ring, { scale: 1.55, opacity: 0.5, duration: 0.4, ease: 'travel' });
      gsap.to(dot, { scale: 0.4, duration: 0.4 });
      gsap.to(label.parentElement, { opacity: 0, duration: 0.2 });
    } else if (mode === 'drag') {
      label.textContent = text || 'drag';
      gsap.to(ring, { scale: 1.95, opacity: 1, duration: 0.4, ease: 'travel' });
      gsap.to(dot, { scale: 0, duration: 0.3 });
      gsap.to(label.parentElement, { opacity: 1, duration: 0.3 });
      gsap.to('.cursor__prog', { fill: '#F4EEE3', duration: 0.3 });
    } else {
      gsap.to(ring, { scale: 1, opacity: 1, duration: 0.45, ease: 'travel' });
      gsap.to(dot, { scale: 1, duration: 0.4 });
      gsap.to(label.parentElement, { opacity: 0, duration: 0.2 });
      gsap.to('.cursor__prog', { fill: 'transparent', duration: 0.2 });
    }
  };

  const bind = () => {
    document.querySelectorAll('[data-cursor]').forEach((n) => {
      if (n.__cb) return; n.__cb = 1;
      const m = n.dataset.cursor;
      n.addEventListener('pointerenter', () => setMode(m, n.dataset.cursorLabel));
      n.addEventListener('pointerleave', () => setMode(null));
    });
  };
  bind();
  return { bind };
}
