import { chromium } from 'playwright';
const OUT = process.env.OUT || 'shots';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
await page.goto('http://127.0.0.1:5188/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => !document.body.classList.contains('is-loading'));
await page.waitForTimeout(2400);

await page.click('#burger');
await page.waitForTimeout(1300);
await page.screenshot({ path: `${OUT}/L1-menu.png` });
await page.click('#burger');
await page.waitForTimeout(900);

await page.evaluate(() => { const e = document.getElementById('plan'); window.__app.lenis.scrollTo(e.offsetTop + 60, { immediate: true }); });
await page.waitForTimeout(1200);
await page.click('[data-sel="from"] .sel__btn');
await page.waitForTimeout(750);
await page.screenshot({ path: `${OUT}/L2-dropdown.png` });
// the listbox must scroll itself, not the page behind it
const scrollCheck = await page.evaluate(async () => {
  const menu = document.querySelector('[data-sel="from"] .sel__menu');
  const y0 = window.scrollY, t0 = menu.scrollTop;
  menu.dispatchEvent(new WheelEvent('wheel', { deltaY: 240, bubbles: true, cancelable: true }));
  menu.scrollTop += 120;
  await new Promise(r => setTimeout(r, 500));
  return { pageMoved: Math.abs(window.scrollY - y0) > 4, menuScrolled: menu.scrollTop > t0,
           hasPrevent: menu.hasAttribute('data-lenis-prevent'),
           overflow: getComputedStyle(menu).overflowY };
});
console.log('dropdown scroll →', JSON.stringify(scrollCheck));

await page.keyboard.press('Escape');
await page.waitForTimeout(400);

// keyboard-only path through the listbox
await page.focus('[data-sel="to"] .sel__btn');
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(500);
await page.keyboard.press('ArrowUp');
await page.keyboard.press('ArrowUp');
await page.keyboard.press('Enter');
await page.waitForTimeout(700);
const to = await page.textContent('[data-sel="to"] .sel__val');

// the rail, mid-page
await page.evaluate(() => { const e = document.getElementById('fleet'); window.__app.lenis.scrollTo(e.offsetTop + 200, { immediate: true }); });
await page.waitForTimeout(1600);
await page.screenshot({ path: `${OUT}/L3-rail.png` });

// scrub the fleet hard: the coach must never end up a bare box
await page.evaluate(() => { const e=document.getElementById('fleet'); window.__app.lenis.scrollTo(e.offsetTop, {immediate:true}); });
await page.waitForTimeout(900);
for (const f of [0.9, 0.1, 0.75, 0.2, 0.99, 0.05, 0.6]) {
  await page.evaluate((k) => { const e=document.getElementById('fleet');
    window.__app.lenis.scrollTo(e.offsetTop + k*e.offsetHeight, {immediate:true}); }, f);
  await page.waitForTimeout(90);
}
await page.waitForTimeout(1800);
const fleet = await page.evaluate(() => {
  const g = (s)=>+getComputedStyle(document.querySelector(s)).opacity.slice(0,4);
  return { trim: g('#fb-trim'), wheels: g('#fb-wheels'),
           wheelNodes: document.querySelectorAll('#fb-wheels .fb-wheel').length,
           trimNodes: document.querySelectorAll('#fb-trim *').length };
});
console.log('fleet after hard scrub →', JSON.stringify(fleet));
await page.screenshot({ path: `${OUT}/L4-fleet-scrub.png` });

console.log('keyboard pick →', to);
console.log(errs.length ? errs.join('\n') : 'no console/page errors');
await b.close();
