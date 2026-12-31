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
      .from('.hero__foot', { y: 24, opacity: 0, duration: 1, ease: 'travel' }, 0.5)
      .from('.hero__lede', { y: 22, opacity: 0, duration: 1, ease: 'travel' }, 0.58)
      .from('.hero__watch', { y: 16, opacity: 0, duration: 0.9, ease: 'travel' }, 0.68)
      .from('.qs', { opacity: 0, y: 22, duration: 1, ease: 'travel' }, 0.78)
      /* the quick search fills in field by field, left to right */
      .from('.qs__f, .qs__sep, .qs__go', { opacity: 0, y: 10, duration: 0.6, ease: 'travel', stagger: 0.055 }, 0.9);

    /* scroll-out: the type sinks away and hands the frame to the world */
    gsap.timeline({
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 }
    })
      .to('.hero__inner', { yPercent: -24, opacity: 0, ease: 'none' }, 0)
      .to('.qs', { opacity: 0, y: -18, ease: 'none' }, 0)
      .to('.hero__haze', { opacity: 0.3, ease: 'none' }, 0)
      .to('.hero__watch', { opacity: 0, ease: 'none' }, 0);

    return { intro: intro.timeScale(1.75) };
  }

  gsap.set(chars, { yPercent: 0, opacity: 1 });
  return { intro: { play: () => {} } };
}
