import { chromium } from 'playwright';
const OUT = process.env.OUT || 'shots';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
await page.goto('http://127.0.0.1:5188/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => !document.body.classList.contains('is-loading'), { timeout: 20000 });
await page.waitForTimeout(2200);

// 0 — hero quick search
await page.mouse.move(300, 500);
await page.click('.qs__f[data-qs="from"] .qs__btn');
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/K0-quicksearch.png` });
await page.click('.qs__f[data-qs="from"] .qs__menu button[data-i="2"]');
await page.waitForTimeout(500);
await page.click('.qs__go');
await page.waitForTimeout(2000);
await page.screenshot({ path: `${OUT}/K1-step1.png` });

// 1 — pick a nearby date, then a slot
const nd = await page.$('#bk-nearby button:not([disabled])');
if (nd) { await nd.click(); await page.waitForTimeout(700); }
await page.click('#bk-slots .slot:not([disabled])');
await page.waitForTimeout(600);
await page.click('#bk-cabin button[data-cabin="0"]');
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/K2-route.png` });

// 2 — continue to the deck and pick places
await page.click('#bk-go');
await page.waitForTimeout(1200);
const free = await page.$$('#bk-grid .seat:not([disabled])');
await free[3].click(); await page.waitForTimeout(320);
await free[9].click(); await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/K3-seats.png` });

// 3 — review + extras
await page.click('#bk-go');
await page.waitForTimeout(1200);
await page.click('.xtra:nth-of-type(1)');
await page.click('.xtra:nth-of-type(3)');
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/K4-review.png` });

// 4 — hold
await page.click('#bk-go');
await page.waitForTimeout(2600);
await page.screenshot({ path: `${OUT}/K5-ticket.png` });

console.log(JSON.stringify(await page.evaluate(() => ({
  km: document.getElementById('plan-km').textContent,
  arr: document.getElementById('plan-arr').textContent,
  total: document.getElementById('plan-price').textContent,
  ref: document.getElementById('tk-ref').textContent,
  cabin: document.getElementById('tk-cabin').textContent,
  pax: document.getElementById('tk-pax').textContent,
  railFrom: document.getElementById('rail-from').textContent,
  railPrice: document.getElementById('rail-price').textContent
})), null, 1));
console.log(errs.length ? errs.join('\n') : 'no console/page errors');
await b.close();
