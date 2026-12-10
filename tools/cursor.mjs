import { chromium } from 'playwright';
const OUT = process.env.OUT || 'shots';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message));
await page.goto('http://127.0.0.1:5188/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => !document.body.classList.contains('is-loading'));
await page.waitForTimeout(2400);

const state = async () => page.evaluate(() => {
  const c = document.querySelector('.cursor');
  const r = c.querySelector('.cursor__ring');
  const box = c.querySelector('.cursor__box');
  return { mode: c.dataset.mode, w: box.getAttribute('width'), h: box.getAttribute('height'),
           rx: box.getAttribute('rx'), label: c.querySelector('.cursor__label span').textContent,
           labelOp: +getComputedStyle(c.querySelector('.cursor__label')).opacity.slice(0,4),
           icoOp: +getComputedStyle(c.querySelector('.cursor__ico')).opacity.slice(0,4) };
});

const hover = async (sel, name) => {
  const el = await page.$(sel);
  if (!el) { console.log(name, 'NOT FOUND'); return; }
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  const bb = await el.boundingBox();
  await page.mouse.move(bb.x + bb.width/2, bb.y + bb.height/2, { steps: 8 });
  await page.waitForTimeout(750);
  console.log(name.padEnd(22), JSON.stringify(await state()));
};

await page.mouse.move(700, 300); await page.waitForTimeout(500);
console.log('idle'.padEnd(22), JSON.stringify(await state()));
await hover('.head__links a', 'nav link');
await hover('.hero__foot .btn', 'hero CTA (magnetic)');
await hover('#bk-swap', 'swap button');
await hover('#bk-cal .cal__btn', 'date field');
await hover('.stepper button[data-d="1"]', 'stepper +');
await hover('.slot', 'departure slot');
await page.screenshot({ path: `${OUT}/I1-cursor-slot.png` });
console.log(errs.length ? errs.join('\n') : 'no page errors');
await b.close();
