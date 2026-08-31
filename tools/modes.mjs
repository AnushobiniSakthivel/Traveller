import { chromium } from 'playwright';
const OUT = process.env.OUT || 'shots';
const b = await chromium.launch();

/* ── reduced motion ── */
{
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const errs = [];
  p.on('pageerror', e => errs.push('RM PAGEERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('RM CONSOLE: ' + m.text()); });
  await p.goto('http://127.0.0.1:5188/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/G1-rm-hero.png` });
  await p.evaluate(() => window.scrollTo(0, document.getElementById('plan').offsetTop + 200));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/G2-rm-book.png` });
  console.log('reduced-motion:', errs.length ? errs.join('\n') : 'clean');
  await p.close();
}

/* ── mobile ── */
{
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = [];
  p.on('pageerror', e => errs.push('M PAGEERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('M CONSOLE: ' + m.text()); });
  await p.goto('http://127.0.0.1:5188/', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => !document.body.classList.contains('is-loading'), { timeout: 20000 }).catch(()=>errs.push('loader stuck'));
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${OUT}/H1-m-hero.png` });
  for (const [name, sel, frac] of [['H2-m-ch1', '#journey', 0.12], ['H3-m-pass', '#brk-pass', 0.35], ['H4-m-book', '#plan', 0.12]]) {
    await p.evaluate(([s, f]) => {
      const el = document.querySelector(s);
      window.__app.lenis.scrollTo(el.offsetTop + f * el.offsetHeight, { immediate: true });
    }, [sel, frac]);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/${name}.png` });
  }
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log('mobile horizontal overflow px:', overflow);
  console.log('mobile:', errs.length ? errs.join('\n') : 'clean');
  await p.close();
}
await b.close();
