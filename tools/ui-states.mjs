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

console.log('keyboard pick →', to);
console.log(errs.length ? errs.join('\n') : 'no console/page errors');
await b.close();
