import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin=process.env.TRAVELLER_ORIGIN || 'http://127.0.0.1:5188/';
const browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  for(const [w,h] of [[1440,900],[390,844],[320,740]]) {
    const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<620});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    const scene=page.locator('.coach-stage');
    const nav=await page.locator('.topbar').boundingBox();
    const cta=await page.locator('.topbar__cta').boundingBox();
    assert(cta.height<=nav.height && cta.y>=0,'header CTA stays within the top bar');
    await page.locator('[data-renderer="webgl"]').waitFor();
    await page.waitForFunction(()=>document.querySelector('.coach-stage').dataset.motion);
    const sample=async(p,chapter)=>{
      await page.evaluate(p=>{
        const story=document.querySelector('.coach-story');
        scrollTo({top:Math.round(story.offsetTop+(story.offsetHeight-story.querySelector('.coach-stage').offsetHeight)*p),behavior:'instant'});
      },p);
      await page.waitForFunction(([p,chapter])=>{
        const stage=document.querySelector('.coach-stage');
        return stage.dataset.chapter===String(chapter)&&Math.abs(Number(stage.dataset.motion?.split(',')[0])-p)<.0015;
      },[p,chapter]);
      return (await scene.getAttribute('data-motion')).split(',').map(Number);
    };
    const street=await sample(.24,2), stop=await sample(.465,3), cabin=await sample(.623,4), layout=await sample(.824,5), arrival=await sample(.96,6);
    assert(street[1]>0 && street[1]<stop[1] && stop[1]===cabin[1] && arrival[1]>stop[1]);
    assert.equal(new Set([street,stop,cabin,layout,arrival].map(x=>x[7])).size,1,'the entire motion remains centered in one lane');
    assert(stop[2]<0 && cabin[2]<-1.6 && arrival[2]===0);
    assert(Math.abs(cabin[5]-cabin[7])<.5,'camera is centered on the aisle');
    assert.equal(layout[3],0);
    assert.equal(layout[4],12);
    assert.equal(arrival[3],1);
    assert.deepEqual(await sample(.24,2),street);
    await page.locator('.coach-dots a[href="#aisle"]').click();
    await page.waitForFunction(()=>document.querySelector('.coach-stage').dataset.chapter==='4');
    assert.equal(await page.locator('.coach-dots a[aria-current="step"]').getAttribute('href'),'#aisle');
    assert.equal(await page.locator('.route-card').count(),6);
    await page.locator('[data-pickup="Salem"][data-destination="Yercaud"]').click();
    const selects=page.locator('#quote select');
    const values=()=>selects.evaluateAll(xs=>xs.map(x=>x.value));
    assert((await values()).includes('Salem')&&(await values()).includes('Yercaud'));
    const viewer=page.locator('.cabin-view');
    await viewer.scrollIntoViewIfNeeded();
    await page.locator('.cabin-view[data-viewer="webgl"]').waitFor();
    assert.equal(await viewer.locator('img').count(),0);
    for(const count of [12,17,26]) {
      await page.locator('[data-cabin="'+count+'"]').click();
      await page.waitForFunction(c=>document.querySelector('.cabin-view').dataset.seats===String(c),count);
      assert.equal(await page.locator('.seat:not(.seat--blank)').count(),count);
      await page.locator('[data-angle="inside"]').click();
      assert.equal(await viewer.getAttribute('data-angle'),'inside');
      await page.locator('[data-angle="exterior"]').click();
      assert.equal(await viewer.getAttribute('data-angle'),'exterior');
      await page.locator('[data-seat="Row 1 B"]').click();
      assert.equal(await viewer.getAttribute('data-angle'),'plan');
      assert.equal(await viewer.getAttribute('data-focus'),'Row 1 B');
      assert.match(await page.locator('#active-seat').innerText(),/Row 1 B highlighted/);
    }
    // Try the actual canvas ray hit, not only the keyboard-friendly side diagram.
    await page.locator('[data-angle="inside"]').click();
    const canvas=viewer.locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    const box=await canvas.boundingBox();
    for(const [x,y] of [[.71,.60],[.26,.56],[.82,.63],[.17,.68],[.65,.55]]) {
      await canvas.click({position:{x:Math.round(box.width*x),y:Math.round(box.height*y)}});
      if((await viewer.getAttribute('data-focus'))!=='Row 1 B')break;
    }
    assert.match(await viewer.getAttribute('data-focus'),/^Row [1-7] [A-D]$/);
    assert.notEqual(await viewer.getAttribute('data-focus'),'Row 1 B');
    await page.locator('#cabin-quote').click();
    assert((await values()).includes('mini-coach-26'));
    const departure=page.locator('#quote [name="departure"]');
    await page.locator('[data-date-field="departure"]').click();
    await page.locator('#trip-calendar button[data-date="'+(await departure.getAttribute('min'))+'"]').click();
    await page.locator('#quote button[type="submit"]').click();
    const estimate=page.locator('#quote output:not([hidden])');
    await estimate.waitFor();
    assert.match(await estimate.innerText(),/₹/);
    assert.match(await estimate.innerText(),/whole[- ]vehicle/i);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
    assert.deepEqual(errors,[]);
    console.log(w+'px: fixed road lane, stop/door, aisle, 12-seat cutaway, reverse scroll, all three interactive cabin models, and actual INR form');
    await page.close();
  }
  const quiet=await browser.newPage({reducedMotion:'reduce',viewport:{width:320,height:740}});
  await quiet.goto(origin,{waitUntil:'domcontentloaded'});
  assert.equal(await quiet.locator('#coach-view').isVisible(),false);
  assert.equal(await quiet.locator('.coach-copy:not([inert])').count(),6);
  await quiet.locator('a[href="#aisle"]').last().click();
  assert.equal(await quiet.evaluate(()=>location.hash),'#aisle');
  console.log('Reduced motion: all six beats and cabin link remain available');
} finally {await browser.close();}
const off=await chromium.launch({args:['--disable-webgl']});
try {
  const page=await off.newPage();
  await page.goto(origin,{waitUntil:'domcontentloaded'});
  await page.locator('[data-renderer="fallback"]').waitFor();
  assert.equal(await page.locator('#coach-view').isVisible(),false);
  assert.equal(await page.locator('.coach-copy:not([inert])').count(),6);
  await page.locator('#cabins').scrollIntoViewIfNeeded();
  await page.locator('.cabin-view[data-viewer="fallback"]').waitFor();
  await page.locator('[data-cabin="26"]').click();
  assert.equal(await page.locator('.seat:not(.seat--blank)').count(),26);
  await page.locator('[data-seat="Row 1 B"]').click();
  assert.match(await page.locator('#active-seat').innerText(),/highlighted on the plan/);
  console.log('No WebGL: readable story, selectable seating plan, and estimator remain available');
} finally {await off.close();}
