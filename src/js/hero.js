import { gsap, ScrollTrigger, reduced } from './core.js';
import { splitChars, revealFade } from './util.js';

export default function initHero() {
  const hero = document.getElementById('hero');
  if (!hero) return;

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
      .from('.qs', { opacity: 0, y: 18, duration: 0.9, ease: 'travel' }, 0.8)
      .from('.hero__watch', { opacity: 0, duration: 0.8 }, 0.95);

    /* scroll-out: the type sinks away and hands the frame to the world */
    gsap.timeline({
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 }
    })
      .to('.hero__inner', { yPercent: -24, opacity: 0, ease: 'none' }, 0)
      .to('.qs', { opacity: 0, y: -18, ease: 'none' }, 0)
      .to('.hero__haze', { opacity: 0.3, ease: 'none' }, 0)
      .to('.hero__watch', { opacity: 0, ease: 'none' }, 0);

    return { intro };
  }

  gsap.set(chars, { yPercent: 0, opacity: 1 });
  return { intro: { play: () => {} } };
}
