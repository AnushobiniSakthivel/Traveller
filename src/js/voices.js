import { gsap, ScrollTrigger, Draggable, reduced } from './core.js';
import { revealFade } from './util.js';

export default function initVoices() {
  const sec = document.getElementById('voices');
  const deck = document.getElementById('voices-deck');
  if (!sec || !deck) return;
  revealFade(sec);

  const cards = [...deck.querySelectorAll('.voice')];
  document.getElementById('v-tot').textContent = String(cards.length).padStart(2, '0');
  const cur = document.getElementById('v-cur');

  let step = 0, maxX = 0, idx = 0;
  const measure = () => {
    const r = cards[0].getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(deck).gap) || 24;
    step = r.width + gap;
    maxX = -(deck.scrollWidth - deck.clientWidth);
  };
  measure();

  const setIdx = (i) => {
    idx = gsap.utils.clamp(0, cards.length - 1, i);
    cur.textContent = String(idx + 1).padStart(2, '0');
    cards.forEach((c, n) => gsap.to(c, {
      opacity: n === idx ? 1 : 0.42, scale: n === idx ? 1 : 0.965,
      duration: 0.6, ease: 'travel'
    }));
  };

  const go = (i) => {
    setIdx(i);
    gsap.to(deck, { x: gsap.utils.clamp(maxX, 0, -idx * step), duration: 0.95, ease: 'arrive' });
  };

  document.getElementById('v-next').addEventListener('click', () => go(idx + 1));
  document.getElementById('v-prev').addEventListener('click', () => go(idx - 1));

  if (!reduced) {
    Draggable.create(deck, {
      type: 'x', inertia: true, edgeResistance: 0.82,
      bounds: { minX: () => maxX, maxX: 0 },
      snap: { x: (v) => Math.round(v / step) * step },
      onDrag() { setIdx(Math.round(-this.x / step)); },
      onThrowUpdate() { setIdx(Math.round(-this.x / step)); }
    });

    gsap.fromTo(cards, { y: 70, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1.15, ease: 'travel', stagger: 0.09,
      scrollTrigger: { trigger: sec, start: 'top 72%', once: true },
      onComplete: () => setIdx(0)
    });
  }

  setIdx(0);
  window.addEventListener('resize', () => { measure(); go(idx); });
}
