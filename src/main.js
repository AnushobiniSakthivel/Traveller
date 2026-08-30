import './styles/tokens.css';
import './styles/base.css';
import './styles/chrome.css';
import './styles/hero.css';
import './styles/journey.css';
import './styles/sections.css';

import { gsap, ScrollTrigger, lenis, reduced } from './js/core.js';
import { wireButtons, drawRules } from './js/util.js';
import runLoader from './js/loader.js';
import initCursor from './js/cursor.js';
import initNav from './js/nav.js';
import initHero, { initTickers } from './js/hero.js';
import initJourney from './js/journey.js';
import initDestinations from './js/destinations.js';
import initFleet from './js/fleet.js';
import initNumbers from './js/numbers.js';
import initVoices from './js/voices.js';
import initPlan from './js/plan.js';
import initFooter from './js/footer.js';

if (import.meta.env.DEV) window.__app = { gsap, ScrollTrigger, lenis };

function boot() {
  initCursor();
  initNav();
  wireButtons();
  drawRules();

  const hero = initHero();
  initTickers();
  initJourney();
  initDestinations();
  initFleet();
  initNumbers();
  initVoices();
  initPlan();
  initFooter();

  ScrollTrigger.refresh();
  return hero;
}

document.fonts?.ready.finally(() => {
  const hero = boot();
  runLoader().then(() => {
    hero?.intro?.play?.();
    ScrollTrigger.refresh();
  });
});

/* keep triggers honest when the layout settles */
window.addEventListener('load', () => ScrollTrigger.refresh());
