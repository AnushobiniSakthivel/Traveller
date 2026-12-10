import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=process.env.TRAVELLER_ORIGIN||'http://127.0.0.1:5188/';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const [w,h] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900],[844,390]]){
 const page=await browser.newPage({viewport:{width:w,height:h}});
 const faults=[];page.on('pageerror',e=>faults.push(e.message));
 await page.goto(origin,{waitUntil:'domcontentloaded'});
 const scene=page.locator('.coach-stage');
 await page.waitForFunction(()=>document.querySelector('.coach-stage').dataset.motion);
 for(const [n,body,vehicle,theme,palette] of [[12,'weekender','traveller-12','violet','rgb(34, 26, 50)'],[17,'explorer','traveller-17','forest','rgb(27, 50, 42)'],[26,'grand','mini-coach-26','amber','rgb(57, 35, 25)']]){
  await page.locator('[data-fleet-choice="'+n+'"]').click();
  await page.waitForFunction(([n,v])=>{
   const stage=document.querySelector('.coach-stage');
   return stage.dataset.body===v && stage.dataset.motion?.split(',')[4]===String(n);
  },[n,body]);
  assert.equal(await page.locator('#quote select[name="vehicle"]').inputValue(),vehicle);
  assert.equal(await page.locator('html').getAttribute('data-fleet'),theme);
  assert.equal(await scene.getAttribute('data-fleet'),theme);
  assert.equal(await page.locator('.tours__card').evaluate(el=>getComputedStyle(el).backgroundColor),palette);
  assert.equal(await page.locator('.cabin-panel').evaluate(el=>getComputedStyle(el).backgroundColor),palette);
 }
 const btn=page.locator('[data-date-field="departure"]');
 const panel=page.locator('#trip-calendar');
 await btn.click();await panel.waitFor();
 assert.equal(await panel.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(57, 35, 25)');
 const a=await btn.boundingBox(), b=await panel.boundingBox();
 assert(Math.abs(b.y-(a.y+a.height)-6)<=2,'calendar opens under field, not centered: '+w);
 assert(b.x>=0 && b.x+b.width<=w && b.y+b.height<=h+7);
 const before=await page.locator('input[name="departure"]').inputValue();
 const future=String(Number(before.slice(0,4))+3);
 await panel.getByRole('combobox',{name:'Year'}).selectOption(future);
 await panel.getByRole('combobox',{name:'Month'}).selectOption('6');
 const expected=future+'-07-20';
 await panel.locator('[data-date="'+expected+'"]').click();
 assert.equal(await page.locator('input[name="departure"]').inputValue(),expected);
 assert.equal(await btn.getAttribute('aria-expanded'),'false');
 await page.locator('input[name="trip"][value="return"] + span').click();
 const r=page.locator('[data-date-field="returning"]');await r.click();
 const enabled=await panel.locator('button[data-date]:not(:disabled)').first().getAttribute('data-date');
 assert.equal(enabled,expected);
 await page.keyboard.press('Escape');assert.equal(await r.getAttribute('aria-expanded'),'false');
 await r.click();
 await page.locator('select[name="pickup"]').click();
 assert.equal(await r.getAttribute('aria-expanded'),'false');
 await page.keyboard.press('Escape');
 await page.locator('.charter-submit').click();
 assert.match(await page.locator('#quote output:not([hidden])').innerText(),/₹/);
 await page.locator('.tours__card [name=party]').selectOption('2');
 await page.getByRole('button',{name:'Preview tour plan'}).click();
 assert.match(await page.locator('.tours__result').innerText(),/2 travellers.+₹3,180/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
 assert.deepEqual(faults,[]);
 console.log(w+'×'+h,'3 body models, site-wide coach palettes, anchored dropdown, future month/year, return guard and estimate');
 await page.close();
}
} finally {await browser.close();}
