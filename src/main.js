import './styles/tokens.css';
import './styles/base.css';
import './styles/chrome.css';
import './styles/hero.css';
import './styles/world.css';
import './styles/sections.css';
import './styles/booking.css';
import './styles/cinema.css';

import { gsap, ScrollTrigger, lenis } from './js/core.js';
import { wireButtons, drawRules, reveal } from './js/util.js';
import runLoader from './js/loader.js';
import initCursor from './js/cursor.js';
import initNav from './js/nav.js';
import initHero from './js/hero.js';
import initRide from './js/ride.js';
import initDestinations from './js/destinations.js';
import initFleet from './js/fleet.js';
import initNumbers from './js/numbers.js';
import initVoices from './js/voices.js';
import initBooking from './js/booking.js';
import initFooter from './js/footer.js';

if (import.meta.env.DEV) window.__app = { gsap, ScrollTrigger, lenis };

function boot() {
  const cursor = initCursor();
  initNav();
  wireButtons();
  drawRules();

  const hero = initHero();

  /* the world first: every other section is measured against it */
  const ride = initRide();

  initDestinations();
  initFleet();
  initNumbers();
  initVoices();
  initBooking();
  initFooter();

  /* one entrance for every piece of supporting copy the sections
     did not claim themselves */
  reveal();

  /* anything the sections injected still needs a cursor */
  cursor?.bind();

  ScrollTrigger.refresh();
  ride?.remap();
  return { hero, ride, cursor };
}

const app = boot();
runLoader().then(() => {
  app.hero?.intro?.play?.();
  ScrollTrigger.refresh();
  app.ride?.remap();
});
document.fonts?.ready.then(() => {
  ScrollTrigger.refresh();
  app.ride?.remap();
});

/* keep triggers honest when the layout settles */
window.addEventListener('load', () => {
  ScrollTrigger.refresh();
});
