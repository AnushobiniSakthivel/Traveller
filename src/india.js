import { cabins } from './cabin-data.js';
import initCharter from './charter.js';
import { initSharedTours } from './shared-tours.js';

initSharedTours(document.querySelector('#tours'));


function route(detail) {
  document.dispatchEvent(new CustomEvent('traveller:route', { detail }));
}

document.addEventListener('click', event => {
  const link = event.target.closest('[data-pickup][data-destination]');
  const menu = event.target.closest('.mobile-nav');
  if (menu && event.target.closest('a')) menu.open = false;
  const social = event.target.closest('[data-demo-social]');
  if (social) document.querySelector('#social-demo-status').textContent =
    social.dataset.demoSocial + ' is a demo icon. No live profile or contact is connected.';
  if (link) route({ pickup: link.dataset.pickup, destination: link.dataset.destination });
});

const seatMap = document.querySelector('#seat-map');
const tab = [...document.querySelectorAll('[data-cabin]')];
const quote = document.querySelector('#cabin-quote');
const heroChoices=[...document.querySelectorAll('[data-fleet-choice]')];
const fleetIcons = document.querySelectorAll('[data-fleet-icon]');
let selected = cabins[12];
let countSelected = 12;

function selectCabin(count) {
  selected = cabins[count];
  document.documentElement.dataset.fleet = selected.theme;
  fleetIcons.forEach(icon => {
    const property = icon instanceof HTMLImageElement ? 'src' : 'href';
    const next = new URL('t-trail-' + selected.theme + '.' + icon.dataset.fleetIcon, icon[property]).href;
    if (icon[property] !== next) icon[property] = next;
  });
  document.querySelector('meta[name="theme-color"]').content = selected.sky;
  countSelected = count;
  heroChoices.forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.fleetChoice)===count)));
  document.querySelector('[data-hero-model]').textContent=count+'-seat '+selected.label;
  route({vehicle:selected.vehicle});
  tab.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cabin === String(count))));
  document.querySelector('#cabin-name').textContent = selected.name;
  document.querySelector('#cabin-copy').textContent = selected.copy;
  seatMap.replaceChildren(...selected.rows.map((count,index) => {
    const row = document.createElement('div');
    row.className = 'seat-map__row';
    for (const [side, quantity] of selected.columns.entries()) {
      const group = document.createElement('span');
      group.className = 'seat-map__group';
      const before = side === 0 ? 0 : selected.columns[0];
      for (let i = 0; i < quantity; i++) {
        const present = i + before < count;
        const seat = document.createElement(present ? 'button' : 'span');
        if (present) {
          const number = String.fromCharCode(65 + i + before);
          seat.type = 'button';
          seat.className = 'seat seat-picker';
          seat.dataset.seat = 'Row ' + (index + 1) + ' ' + number;
          seat.textContent = (index + 1) + number;
          seat.setAttribute('aria-label', seat.dataset.seat);
        } else {
          seat.className = 'seat seat--blank seat-picker--empty';
          seat.setAttribute('aria-hidden','true');
        }
        group.append(seat);
      }
      row.append(group);
    }
    return row;
  }));
  document.dispatchEvent(new CustomEvent('traveller:cabin',{detail:count}));
}

tab.forEach(button => button.addEventListener('click', () => selectCabin(Number(button.dataset.cabin))));
heroChoices.forEach(button=>button.addEventListener('click',()=>selectCabin(Number(button.dataset.fleetChoice))));
quote?.addEventListener('click', () => route({ vehicle: selected.vehicle }));
selectCabin(12);
const story = document.querySelector('.coach-story');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let loadingScene = false;
function loadScene() {
  if (motion.matches || loadingScene) return;
  story.dataset.renderer = 'pending';
  loadingScene = true;
  import('./coach-stage.js').then(({ default: start }) => {
    // The pending scene already reserves the final layout. Don't override native scroll restoration.
    if (story.dataset.renderer !== 'fallback') start(story,countSelected);
  }).catch(() => { story.dataset.renderer = 'fallback'; });
}
loadScene();
motion.addEventListener('change', loadScene, { once: true });
const viewer = document.querySelector('.cabin-view');
seatMap.addEventListener('click', e => {
  const seat=e.target.closest('[data-seat]');
  if (!seat || viewer.dataset.viewer==='webgl') return;
  seatMap.querySelector('[aria-current]')?.removeAttribute('aria-current');
  seat.setAttribute('aria-current','true');
  document.querySelector('#active-seat').textContent=seat.dataset.seat+' highlighted on the plan. Preview only.';
});
const lazyViewer = new IntersectionObserver(([entry]) => {
  if(!entry.isIntersecting) return;
  lazyViewer.disconnect();
  import('./cabin-view.js').then(({default: mount}) => mount(viewer,countSelected)).catch(() => { viewer.dataset.viewer = 'fallback'; });
}, {rootMargin:'250px'});
lazyViewer.observe(viewer);
initCharter();
document.querySelector('#quote select[name=vehicle]').addEventListener('change',e=>{
  const match=Object.keys(cabins).find(id=>cabins[id].vehicle===e.target.value);
  if(match&&Number(match)!==countSelected)selectCabin(Number(match));
});
