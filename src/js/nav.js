import { gsap, ScrollTrigger, scrollTo, reduced } from './core.js';

export default function initNav() {
  const head = document.getElementById('head');
  const burger = document.getElementById('burger');
  const menu = document.getElementById('menu');
  const bg = menu.querySelector('.menu__bg');
  const lines = [...menu.querySelectorAll('[data-mline]')];
  const nums = [...menu.querySelectorAll('.menu__list i')];
  const side = [...menu.querySelectorAll('.menu__block')];
  const burgerLines = [...burger.querySelectorAll('.head__burger-lines i')];
  const bTxt = [...burger.querySelectorAll('.head__burger-txt em')];
  let open = false;

  gsap.set(lines, { yPercent: 118 });
  gsap.set(bTxt[1], { yPercent: 110, opacity: 1 });
  gsap.set(nums, { opacity: 0 });
  gsap.set(side, { opacity: 0, y: 14 });

  const panel = menu.querySelector('.menu__grid');
  gsap.set(panel, { opacity: 0, y: 22, scale: 0.97 });

  const tl = gsap.timeline({ paused: true })
    .to(bg, { opacity: 1, duration: 0.42, ease: 'coast' })
    .to(panel, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'brake' }, 0.06)
    .to(lines, { yPercent: 0, duration: 0.6, ease: 'travel', stagger: 0.04 }, 0.14)
    .to(nums, { opacity: 1, duration: 0.4, stagger: 0.035 }, '<0.06')
    .to(side, { opacity: 1, y: 0, duration: 0.55, ease: 'travel', stagger: 0.06 }, '<0.05')
    .to(burgerLines[0], { rotate: 45, y: 3.2, duration: 0.4, ease: 'travel' }, 0)
    .to(burgerLines[1], { rotate: -45, y: -3.2, width: '100%', marginLeft: 0, duration: 0.4, ease: 'travel' }, 0)
    .to(bTxt[0], { yPercent: -110, duration: 0.4, ease: 'travel' }, 0)
    .to(bTxt[1], { yPercent: 0, duration: 0.4, ease: 'travel' }, 0);

  const toggle = (force) => {
    open = force !== undefined ? force : !open;
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    if (reduced) { tl.progress(open ? 1 : 0).pause(); return; }
    open ? tl.timeScale(1).play() : tl.timeScale(1.7).reverse();
  };

  /* hover nudge is driven by gsap so it never fights the reveal tween */
  menu.querySelectorAll('.menu__list a').forEach((a) => {
    const span = a.querySelector('[data-mline]');
    const qx = gsap.quickTo(span, 'x', { duration: 0.55, ease: 'travel' });
    a.addEventListener('pointerenter', () => qx(16));
    a.addEventListener('pointerleave', () => qx(0));
  });

  burger.addEventListener('click', () => toggle());
  menu.querySelector('.menu__bg').addEventListener('click', () => toggle(false));
  menu.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      toggle(false);
      setTimeout(() => scrollTo(a.getAttribute('href'), -60), 420);
    });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) toggle(false); });

  document.querySelectorAll([
    '.head__links a[href^="#"]', '.head__cta[href^="#"]', '.foot__col a[href^="#"]',
    '.hero__foot a[href^="#"]', '.dest__end a[href^="#"]', '.rail__go[href^="#"]'
  ].join(',')).forEach((a) => {
    a.addEventListener('click', (e) => { e.preventDefault(); scrollTo(a.getAttribute('href'), -60); });
  });

  /* ── which part of the journey you are in ──
     The header link for the section under the top third of the screen
     lights up, so the nav doubles as a position indicator on a page
     that is otherwise one continuous take. */
  const links = [...document.querySelectorAll('.head__links a[href^="#"]')];
  links.forEach((a) => {
    const sec = document.querySelector(a.getAttribute('href'));
    if (!sec) return;
    const mark = (on) => {
      if (!on) return a.classList.remove('is-active');
      links.forEach((l) => l.classList.toggle('is-active', l === a));
    };
    ScrollTrigger.create({
      trigger: sec, start: 'top 34%', end: 'bottom 34%',
      onToggle: (self) => mark(self.isActive)
    });
  });

  /* the booking rail rides along once the hero is gone, and steps
     out of the way while you are actually inside the form */
  const rail = document.getElementById('rail');
  if (rail && !reduced) {
    const showRail = (on) => gsap.to(rail, {
      y: on ? 0 : '140%', opacity: on ? 1 : 0, duration: 0.65, ease: on ? 'brake' : 'travel',
      overwrite: true, onStart: () => rail.classList.toggle('is-on', on)
    });
    gsap.set(rail, { y: '140%', opacity: 0 });
    let past = false, inForm = false;
    const update = () => showRail(past && !inForm);
    ScrollTrigger.create({
      trigger: '#hero', start: 'bottom 60%',
      onEnter: () => { past = true; update(); },
      onLeaveBack: () => { past = false; update(); }
    });
    ScrollTrigger.create({
      trigger: '#plan', start: 'top 80%', end: 'bottom 20%',
      onToggle: (self) => { inForm = self.isActive; update(); }
    });
  }

  const bar = document.getElementById('progress-bar');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      head.classList.toggle('is-stuck', self.scroll() > 80);
      const pct = (self.progress * 100).toFixed(2);
      if (bar) bar.style.width = `${pct}%`;
    }
  });

  /* header hides on the way down, returns on the way up */
  if (!reduced) {
    let last = 0;
    ScrollTrigger.create({
      onUpdate: (self) => {
        const y = self.scroll();
        if (open) return;
        if (y > 420 && y > last + 4) gsap.to(head, { yPercent: -100, duration: 0.5, ease: 'travel', overwrite: true });
        else if (y < last - 4) gsap.to(head, { yPercent: 0, duration: 0.5, ease: 'travel', overwrite: true });
        last = y;
      }
    });
  }

  /* live clocks */
  const clocks = [...document.querySelectorAll('[data-clock]')];
  const footClock = document.getElementById('foot-clock');
  const tick = () => {
    const now = new Date();
    clocks.forEach((c) => {
      const off = parseFloat(c.dataset.clock) || 0;
      const d = new Date(now.getTime() + off * 3600e3);
      c.textContent = d.toISOString().substr(11, 8);
    });
    if (footClock) footClock.textContent = now.toTimeString().substr(0, 8);
  };
  tick(); setInterval(tick, 1000);

  return { toggle };
}
