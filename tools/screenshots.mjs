/* Visual regression helper.
   npm run dev, then:
   SHOTS='[{"name":"hero","abs":0},{"name":"pass","sel":"#journey","frac":0.6}]' node tools/screenshots.mjs
   VW / VH override the viewport, OUT the output directory. */
import { chromium } from 'playwright';

const OUT = process.env.OUT || 'shots';
const W = +(process.env.VW || 1440), Hh = +(process.env.VH || 900);
const shots = JSON.parse(process.env.SHOTS || '[]'); // [{name, y}] y = absolute px or {sel, frac}

const browser = await chromium.launch({ args: ['--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: W, height: Hh }, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });

await page.goto('http://127.0.0.1:5188/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => !document.body.classList.contains('is-loading'), { timeout: 20000 }).catch(()=>errs.push('loader never finished'));
await page.waitForTimeout(2600);

for (const s of shots) {
  const y = await page.evaluate(({ sel, frac, abs }) => {
    let target = abs;
    if (sel != null) {
      const el = document.querySelector(sel);
      target = el.offsetTop + (frac || 0) * el.offsetHeight;
    }
    window.__app.lenis.scrollTo(target, { immediate: true });
    return target;
  }, s);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/${s.name}.png` });
  process.stdout.write(`${s.name} @${Math.round(y)}\n`);
}
if (errs.length) console.log('--- ERRORS ---\n' + errs.join('\n'));
else console.log('no console/page errors');
await browser.close();
