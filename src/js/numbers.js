import { gsap, ScrollTrigger, reduced } from './core.js';
import { revealChars, revealFade, countTo } from './util.js';

export default function initNumbers() {
  const sec = document.getElementById('numbers');
  if (!sec) return;
  revealChars(sec.querySelector('.nums__intro'));
  revealFade(sec);

  const cells = [...sec.querySelectorAll('.num')];
  cells.forEach((cell, i) => {
    const b = cell.querySelector('b');
    ScrollTrigger.create({
      trigger: cell, start: 'top 84%', once: true,
      onEnter() {
        if (reduced) { b.textContent = (+b.dataset.num).toLocaleString('en-US').replace(/,/g, ' ') + (b.dataset.suffix || ''); return; }
        gsap.from(cell, { y: 40, opacity: 0, duration: 1, ease: 'travel', delay: i * 0.08 });
        countTo(b, +b.dataset.num, { suffix: b.dataset.suffix || '', duration: 2.1, });
      }
    });
  });
}
