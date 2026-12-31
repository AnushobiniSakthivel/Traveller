import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const origin = process.env.TRAVELLER_ORIGIN || 'http://127.0.0.1:5188/';
try {
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844], ['narrow', 320, 740]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:width<600});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('response',r=>{if(r.url().startsWith(origin) && r.status()>=400) errors.push(r.status()+' '+r.url());});
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.locator('.story--ready').waitFor();
    if (process.env.OUT && name!=='narrow') { await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:`${process.env.OUT}/${name}-tamil-hero.jpg`,type:'jpeg',quality:86}); }
    const scrub=async (progress,scene)=>{
      await page.evaluate(progress=>{
        const s=document.querySelector('#road-story'), c=document.querySelector('#journey-film'), r=s.getBoundingClientRect();
        window.scrollTo({top:Math.round(scrollY+r.top+progress*(r.height-c.clientHeight)),behavior:'instant'});
      },progress);
      await page.waitForFunction(scene=>document.querySelector('#road-story').dataset.scene===scene,scene);
      await page.waitForTimeout(80);
      return await page.locator('#road-story').evaluate(e=>({pos:e.dataset.coachProgress,frame:+e.dataset.frame}));
    };
    const early=await scrub(.05,'erode');
    const later=await scrub(.20,'erode');
    assert(later.frame>early.frame);
    assert(+later.pos.split(',')[1] < +early.pos.split(',')[1]);
    await scrub(.38,'coonoor');
    await scrub(.62,'valparai');
    if (process.env.OUT && name!=='narrow') await page.screenshot({path:`${process.env.OUT}/${name}-valparai.jpg`,type:'jpeg',quality:86});
    await scrub(.89,'mamallapuram');
    assert.equal((await scrub(.05,'erode')).pos,early.pos);
    assert.equal(await page.locator('.route-card').count(),6);
    await page.locator('[data-pickup="Salem"][data-destination="Yercaud"]').click();
    const selects=page.locator('#quote select');
    const values=await selects.evaluateAll(xs=>xs.map(x=>x.value));
    assert(values.includes('Salem')&&values.includes('Yercaud'));
    for (const count of [17,26]) {
      await page.locator(`[data-cabin="${count}"]`).click();
      assert.equal(await page.locator('.seat:not(.seat--blank)').count(),count);
    }
    await page.locator('#cabin-quote').click();
    assert((await selects.evaluateAll(xs=>xs.map(x=>x.value))).includes('mini-coach-26'));
    const departure=page.locator('#quote [name="departure"]');
    await departure.fill(await departure.getAttribute('min'));
    await page.locator('#quote button[type="submit"]').click();
    await page.locator('#quote output:not([hidden])').waitFor();
    assert.match(await page.locator('#quote output').innerText(),/₹/);
    assert.match(await page.locator('#quote output').innerText(),/whole vehicle/i);
    if (process.env.OUT && name==='mobile') {
      await page.locator('#cabins').scrollIntoViewIfNeeded();
      await page.locator('#cabins .cabin-grid').screenshot({path:`${process.env.OUT}/mobile-cabin.jpg`,type:'jpeg',quality:85});
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth - document.documentElement.clientWidth),0);
    assert.deepEqual(errors,[]);
    console.log(name, '6 routes, an advancing/reversible coach, cabin and route prefill, exact seat counts, zero overflow');
    await page.close();
  }
  const rm=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await rm.goto(origin,{waitUntil:'domcontentloaded'});
  for (const name of ['Erode','Coonoor','Valparai','Mamallapuram']) assert(await rm.getByRole('heading',{name,exact:true}).isVisible());
  assert(!(await rm.locator('#journey-film').isVisible()));
  console.log('reduced motion: all four photographic chapters remain readable');
} finally { await browser.close(); }
