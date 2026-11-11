import { gsap, ScrollTrigger, scrollTo, reduced } from './core.js';

export default function initFooter() {
  const foot = document.getElementById('foot');
  const rect = document.getElementById('footRect');
  const bus = document.getElementById('foot-bus');
  const word = document.getElementById('foot-word');
  if (!foot) return;

  document.getElementById('totop')?.addEventListener('click', () => scrollTo(0));

  if (reduced) { rect?.setAttribute('y', '0'); return; }

  /* the wordmark fills as the coach drives across it */
  gsap.timeline({
    scrollTrigger: { trigger: foot, start: 'top 88%', end: 'bottom bottom', scrub: 0.8 }
  })
    .fromTo(rect, { attr: { y: 190 } }, { attr: { y: 0 }, ease: 'none' }, 0)
    .fromTo(bus, { opacity: 0, x: 0 }, { opacity: 1, duration: 0.05 }, 0)
    .fromTo(bus, { x: 0 }, { x: () => word.clientWidth - 56, ease: 'none' }, 0);

  gsap.fromTo('.foot__col', { y: 34, opacity: 0 }, {
    y: 0, opacity: 1, duration: 0.9, ease: 'travel', stagger: 0.08,
    scrollTrigger: { trigger: '.foot__top', start: 'top 88%', once: true }
  });

  gsap.ticker.add(() => {
    const svg = bus?.querySelector('svg');
    if (svg) svg.style.transform = `translateY(${Math.sin(performance.now() / 260) * 1.6}px)`;
  });
}
