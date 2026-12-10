import { gsap, ScrollTrigger, reduced } from './core.js';
import { revealChars, reveal, countTo } from './util.js';

export default function initNumbers() {
  const sec = document.getElementById('numbers');
  if (!sec) return;
  revealChars(sec.querySelector('.nums__intro'));
  /* the cells declare their own entrance in the markup; all this module
     still owns is the count. A `from()` here used to record whatever y
     the cell happened to be at when the trigger re-fired, which left the
     last two cards permanently a few pixels low. */
  reveal(sec);

  sec.querySelectorAll('.num b').forEach((b) => {
    ScrollTrigger.create({
      trigger: b, start: 'top 88%', once: true,
      onEnter() {
        const v = +b.dataset.num, suffix = b.dataset.suffix || '';
        if (reduced) { b.textContent = v.toLocaleString('en-US').replace(/,/g, ' ') + suffix; return; }
        countTo(b, v, { suffix, duration: 2.1 });
      }
    });
  });
}
