import { gsap, ScrollTrigger, reduced, velo } from './core.js';
import { revealChars, revealFade } from './util.js';
import paintCards from './cardart.js';

export default function initDestinations() {
  const sec = document.getElementById('destinations');
  const rail = document.getElementById('dest-rail');
  const bar = document.getElementById('dest-bar');
  if (!sec || !rail) return;

  revealChars(sec.querySelector('.dest__head'));
  revealFade(sec.querySelector('.dest__head'));

  paintCards();
  const cards = [...rail.querySelectorAll('.card')];

  /* hover light follows the pointer across each card */
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    });
    if (!reduced) {
      const qy = gsap.quickTo(card, 'y', { duration: 0.6, ease: 'power3' });
      const qr = gsap.quickTo(card, 'rotate', { duration: 0.7, ease: 'power3' });
      card.addEventListener('pointerenter', () => { qy(-14); qr(-0.7); });
      card.addEventListener('pointerleave', () => { qy(0); qr(0); });
    }
  });

  if (reduced) {
    document.querySelector('.dest__sticky').style.position = 'relative';
    document.querySelector('.dest__track').style.overflowX = 'auto';
    return;
  }

  let dist = 0;
  const measure = () => {
    dist = Math.max(0, rail.scrollWidth - window.innerWidth);
    sec.style.height = `${window.innerHeight + dist}px`;
  };
  measure();

  let railX = 0, lean = 0;
  const st = ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: () => `+=${dist}`,
    scrub: 0.7,
    invalidateOnRefresh: true,
    onRefreshInit: measure,
    onUpdate: (self) => {
      railX = -dist * self.progress;
      bar.style.width = `${(self.progress * 100).toFixed(2)}%`;
    }
  });

  /* the rail leans into the direction of travel — the faster you
     scroll, the harder the row banks */
  gsap.ticker.add(() => {
    const target = st.isActive ? gsap.utils.clamp(-4.5, 4.5, -velo.norm * 5.5) : 0;
    lean += (target - lean) * 0.1;
    rail.style.transform = `translate3d(${railX.toFixed(2)}px,0,0) skewY(${lean.toFixed(3)}deg)`;
  });

  window.addEventListener('resize', () => { measure(); ScrollTrigger.refresh(); });
}
