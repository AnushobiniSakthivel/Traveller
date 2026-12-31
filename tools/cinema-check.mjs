import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const origin = process.env.TRAVELLER_ORIGIN || 'http://127.0.0.1:5188/';
try {
  for (const [label, viewport, reducedMotion] of [
    ['desktop', { width: 1440, height: 900 }, 'no-preference'],
    ['mobile', { width: 390, height: 844 }, 'no-preference'],
    ['reduced-motion', { width: 390, height: 844 }, 'reduce']
  ]) {
    const page = await browser.newPage({ viewport, reducedMotion, hasTouch: label === 'mobile' });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.body.classList.contains('is-loading'));
    await page.waitForFunction(() => [...document.querySelectorAll('.cinema__frame')].filter(img => img.naturalWidth > 0).length === 4);
    const gotoScene = async (id, fraction, scene) => {
      await page.evaluate(([id, fraction]) => {
        const e = document.getElementById(id), r = e.getBoundingClientRect();
        const top = r.top + window.scrollY + r.height * fraction - innerHeight / 2;
        if (window.__app) window.__app.lenis.scrollTo(top, { immediate: true, force: true });
        else window.scrollTo(0, top);
      }, [id, fraction]);
      await page.waitForFunction(scene => document.querySelector('#cinema').dataset.active === scene
        && +document.querySelector(`[data-scene="${scene}"]`).style.opacity > .98, scene);
      return +await page.locator('#hud-km').innerText();
    };
    assert.equal(await page.locator('#cinema').getAttribute('data-active'), 'coast');
    if (process.env.OUT && label !== 'reduced-motion') {
      await page.waitForTimeout(1250);
      await page.screenshot({ path: `${process.env.OUT}/${label}-hero.jpg`, type: 'jpeg', quality: 87 });
    }
    const coast = await gotoScene('journey', .27, 'coast');
    if (reducedMotion === 'no-preference') {
      await page.evaluate(() => {
        const r = document.getElementById('journey').getBoundingClientRect();
        const y = r.top + scrollY + r.height * .4878 - innerHeight / 2;
        window.__app?.lenis.scrollTo(y, { immediate: true, force: true });
        if (!window.__app) window.scrollTo(0, y);
      });
      await page.waitForFunction(() => {
        const a = +document.querySelector('[data-scene="basin"]').style.opacity;
        return a > .28 && a < .7 && document.querySelector('[data-scene="coast"]').style.opacity === '1';
      });
    }
    const basin = await gotoScene('journey', .76, 'basin');
    const pass = await gotoScene('brk-pass', .72, 'pass');
    if (process.env.OUT && label !== 'reduced-motion') {
      await page.waitForFunction(() => +document.querySelector('.chapter[data-ch="2"]').style.opacity > .65);
      await page.screenshot({ path: `${process.env.OUT}/${label}-pass.jpg`, type: 'jpeg', quality: 87 });
    }
    const city = await gotoScene('brk-city', .65, 'city');
    assert(coast < basin && basin < pass && pass < city, 'Odometer must increase forward');
    assert((await gotoScene('journey', .27, 'coast')) < basin, 'The story must scrub backward');
    await page.evaluate(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    });
    await page.waitForFunction(() => document.querySelector('#hud-km').textContent === '1240');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    if (reducedMotion === 'reduce') {
      assert.equal(await page.locator('[data-scene="city"]').evaluate(e => getComputedStyle(e).transform), 'none');
    }
    assert.deepEqual(errors, []);
    console.log(label + ': four scenes, forward/reverse progress, no overflow or runtime errors');
    await page.close();
  }

  const fallback = await browser.newPage();
  await fallback.route('**/cinema/*.webp', route => route.abort());
  await fallback.goto(origin, { waitUntil: 'domcontentloaded' });
  await fallback.waitForFunction(() => !document.body.classList.contains('is-loading'));
  assert.equal(await fallback.locator('#world').getAttribute('data-cinema'), null);
  assert.equal(await fallback.locator('#wcam').evaluate(x => getComputedStyle(x).visibility), 'visible');
  console.log('Asset failure: original world still visible');
} finally {
  await browser.close();
}
