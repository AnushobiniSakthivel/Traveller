import { gsap, MotionPathPlugin, DrawSVGPlugin, reduced, lenis } from './core.js';

const WORDS = ['preparing the route', 'checking the coach', 'loading four thousand km', 'opening the doors'];

export default function runLoader() {
  return new Promise((resolve) => {
    const loader = document.getElementById('loader');
    const num = document.getElementById('loader-num');
    const bar = document.getElementById('loader-bar');
    const word = document.querySelector('[data-loader-word]');
    const road = document.querySelector('.loader__road--lit');
    const busG = document.querySelector('.loader__bus');
    const curtains = [...document.querySelectorAll('[data-curtain]')];

    lenis.stop();

    if (reduced) {
      loader.style.display = 'none';
      document.body.classList.remove('is-loading');
      lenis.start();
      resolve();
      return;
    }

    const raw = MotionPathPlugin.getRawPath(document.querySelector('.loader__road'));
    MotionPathPlugin.cacheRawPathMeasurements(raw);

    const counter = { v: 0 };
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      onComplete: () => {
        document.body.classList.remove('is-loading');
        lenis.start();
        lenis.scrollTo(0, { immediate: true });
        resolve();
      }
    });

    gsap.set(road, { drawSVG: '0%' });
    gsap.set(busG, { opacity: 1 });

    tl.to(counter, {
      v: 100, duration: 2.5, ease: 'coast',
      onUpdate() {
        const p = counter.v / 100;
        num.textContent = String(Math.round(counter.v)).padStart(2, '0');
        bar.style.width = `${counter.v}%`;
        gsap.set(road, { drawSVG: `0% ${counter.v}%` });
        const pos = MotionPathPlugin.getPositionOnPath(raw, Math.min(0.999, p), true);
        busG.setAttribute('transform', `translate(${pos.x},${pos.y}) rotate(${pos.angle}) scale(0.7) translate(-20,-13)`);
        const wi = Math.min(WORDS.length - 1, Math.floor(p * WORDS.length));
        if (word.textContent !== WORDS[wi]) {
          gsap.fromTo(word, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, ease: 'travel' });
          word.textContent = WORDS[wi];
        }
      }
    })
      .to('.loader__inner', { opacity: 0, y: -22, duration: 0.55, ease: 'travel' }, '+=0.15')
      .to(curtains, {
        scaleY: 0, duration: 1.05, ease: 'arrive', transformOrigin: 'top center',
        stagger: { each: 0.07, from: 'start' }
      }, '-=0.25')
      .set(loader, { display: 'none' });
  });
}
