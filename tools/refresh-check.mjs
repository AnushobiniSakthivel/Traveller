import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const origin = process.env.TRAVELLER_ORIGIN || 'http://127.0.0.1:5188/';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const coachModule = /\/(?:src\/coach-stage\.js|assets\/coach-stage-[^/]+\.js)(?:\?.*)?$/;
const snapshot = p => p.locator('#top').evaluate(s => ({
  type: s.dataset.renderer,
  height: s.offsetHeight,
  paint: getComputedStyle(document.body).backgroundColor,
  visible: [...s.querySelectorAll('article')].filter(e => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility === 'visible').length,
  canvas: getComputedStyle(s.querySelector('canvas')).visibility
}));
try {
  for (const [width,height] of [[320,966],[390,844],[1440,900]]) {
    const p = await browser.newPage({ viewport: {width,height} });
    const errors = []; p.on('pageerror', e => errors.push(e.message));
    let release;
    let block = new Promise(resolve => { release = resolve; });
    await p.route(coachModule, async r => { await block; await r.continue(); });
    await p.goto(origin, { waitUntil: 'domcontentloaded' });
    for(let pass=0;pass<2;pass++){
      if(pass){
        block = new Promise(resolve => { release = resolve; });
        await p.reload({ waitUntil: 'domcontentloaded' });
      }
      const before = await snapshot(p);
      assert.equal(before.type,'pending');
      assert.equal(before.paint,'rgb(19, 16, 28)');
      assert.equal(before.visible,1);
      assert.equal(before.canvas,'hidden');
      release();
      await p.waitForFunction(() => document.querySelector('#top').dataset.renderer === 'webgl');
      const after = await snapshot(p);
      assert.equal(after.height,before.height,'the 3D scene must not change the document height');
      assert.equal(after.visible,1);
      assert.equal(after.canvas,'visible');
    }
    await p.goto(new URL('#layout',origin).href);
    await p.waitForFunction(() => document.querySelector('.coach-stage').dataset.chapter==='5');
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(() => document.querySelector('.coach-stage').dataset.chapter==='5');
    await p.goto(new URL('#quote',origin).href);
    await p.waitForFunction(() => document.querySelector('#quote').getBoundingClientRect().top<innerHeight/2);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(() => document.querySelector('#quote').getBoundingClientRect().top<innerHeight/2);
    assert.deepEqual(errors,[]);
    await p.close();
    console.log(width+'×'+height+': delayed startup, hard refresh, chapter and quote anchors');
  }
  const fallback = await browser.newPage({reducedMotion:'reduce'});
  await fallback.goto(origin);
  assert.equal((await snapshot(fallback)).visible,6);
  await fallback.close();
  const failed = await browser.newPage();
  await failed.route(coachModule,r=>r.abort());
  await failed.goto(origin);
  await failed.waitForFunction(() => document.querySelector('#top').dataset.renderer==='fallback');
  assert.equal((await snapshot(failed)).visible,6);
  await failed.close();
  console.log('Reduced motion and failed-3D fallbacks remain readable.');
} finally { await browser.close(); }
