import {test,expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {active,run,setup,afterURL} from './helpers.mjs';

test.use({video:'retain-on-failure'});
// motion.spec.mjs is the only suite with reducedMotion:'no-preference' (hero video + WebGL2 engineGlass).
// Keep its cases in one worker so two SwiftShader WebGL2 instances do not contend on CI runners.
test.describe.configure({mode:'default'});

if(run.scope.suites.homeMotion)for(const language of ['zh','en'])for(const width of [1440,390]) {
  test.describe(`home motion ${language} ${width}px`,()=>{
    test.use({viewport:{width,height:900},reducedMotion:'no-preference',hasTouch:width===390});
    test('the product deep link clears the fixed header',async({page})=>{
      await setup(page,language);
      await page.goto(afterURL+(language==='en'?'/en':'/')+'?lang='+language+'#cartridge',{waitUntil:'domcontentloaded'});
      await page.evaluate(()=>document.fonts.ready);
      await expect.poll(()=>page.locator('#cartridge h2').evaluate(heading=>{
        const belowHeader=heading.getBoundingClientRect().top-document.querySelector('.site-shell').getBoundingClientRect().bottom;
        return belowHeader>=6&&belowHeader<=120;
      })).toBe(true);
    });
    test('video, decomposition, light and all craft steps follow actual scrolling',async({page},testInfo)=>{
      test.setTimeout(180_000);
      const audit=await setup(page,language);await page.goto(afterURL+'/?lang='+language,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
      const video=page.locator('#hero video').first();await expect.poll(()=>video.evaluate(v=>v.readyState>=2&&!v.paused)).toBe(true);
      // Observe a full second of actual playback before starting the scroll sequence.
      const initial=await video.evaluate(v=>v.currentTime);await expect.poll(()=>video.evaluate(v=>v.currentTime)).toBeGreaterThan(initial+1);
      const section=page.locator('#teardown'),canvas=page.locator('.teardown-canvas');
      const totalFrames=Number(await canvas.getAttribute('data-frame-count'))||32;
      const frames=[],images=[];
      if(width>900) {
        const callouts=page.locator('#teardownCallouts');
        for(const [fraction,expectedGroup] of [[0,'0'],[.17,'0'],[.45,'1'],[.67,'2'],[.90,'3'],[0,'0']]) {
          await section.evaluate((el,f)=>scrollTo({top:scrollY+el.getBoundingClientRect().top+(el.offsetHeight-innerHeight)*f,behavior:'instant'}),fraction);
          let observedFrame;
          const readFrame=async()=>observedFrame=Number(await canvas.getAttribute('data-current-frame'));
          if(fraction===0)await expect.poll(readFrame,{timeout:20000}).toBe(1);
          else if(fraction===.17)await expect.poll(async()=>await readFrame(),{timeout:20000}).toBeGreaterThan(10);
          else await expect.poll(readFrame,{timeout:20000}).toBe(totalFrames);
          await expect(callouts).toHaveAttribute('data-active-group',expectedGroup);
          frames.push(observedFrame);
          const image=await page.screenshot({type:'jpeg',quality:65});images.push(createHash('sha256').update(image).digest('hex'));
          if(run.evidence)await testInfo.attach('teardown '+fraction,{body:image,contentType:'image/jpeg'});
        }
        expect(frames[0]).toBeLessThan(frames[1]);expect(frames[1]).toBeLessThan(frames[2]);expect(frames[5]).toBe(frames[0]);
        expect(images[0]).not.toBe(images[1]);expect(images[2]).not.toBe(images[3]);expect(images[3]).not.toBe(images[4]);
      } else {
        const core=page.locator('.teardown-film-core'),callouts=page.locator('#teardownCallouts');
        await expect(section).toHaveClass(/is-compact-unfold/);
        for(const [topRatio,expectStage] of [[.86,'closed'],[.52,'mid'],[.20,'open']]) {
          await core.evaluate((el,r)=>scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight*r,behavior:'instant'}),topRatio);
          let observedFrame;
          const readFrame=async()=>observedFrame=Number(await canvas.getAttribute('data-current-frame'));
          if(expectStage==='closed') {
            await expect.poll(readFrame,{timeout:20000}).toBe(1);
            await expect(callouts).not.toHaveClass(/is-pins-visible/);
          } else if(expectStage==='mid') {
            await expect.poll(async()=>{const f=await readFrame();return f>8&&f<totalFrames;},{timeout:20000}).toBe(true);
            await expect(callouts).not.toHaveClass(/is-pins-visible/);
          } else {
            await expect.poll(readFrame,{timeout:20000}).toBe(totalFrames);
            await expect(callouts).toHaveClass(/is-pins-visible/);
          }
          frames.push(observedFrame);
        }
        expect(frames[0]).toBeLessThan(frames[1]);expect(frames[1]).toBeLessThan(frames[2]);
        await expect(page.locator('#teardownLegend li')).toHaveCount(5);
        await expect(page.locator('#teardownLegend')).toBeVisible();
      }
      const light=page.locator('.sapphire-light-image');await expect(light).toHaveCount(1);await light.scrollIntoViewIfNeeded();await light.evaluate(e=>e.decode());
      const values=[];
      for(const viewportFraction of [.95,.5,.03,.5]) {
        await page.evaluate(f=>{
          const image=document.querySelector('.sapphire-light-image');
          const rect=image.getBoundingClientRect(),scale=Math.max(rect.width/image.naturalWidth,rect.height/image.naturalHeight),position=parseFloat(getComputedStyle(image).objectPosition.split(' ')[1])/100;
          const center=scrollY+rect.top+(rect.height-image.naturalHeight*scale)*position+574*scale;scrollTo({top:center-innerHeight*f,behavior:'instant'});
        },viewportFraction);
        // CSS scroll positions round to pixels; the glow rounds to three decimals.
        // At 0.95/0.5 on 1440px, #engineArt's WebGL2 canvas still overlaps the top viewport edge under SwiftShader.
        let observedGlow;
        const readGlow=async()=>observedGlow=await page.evaluate(()=>Number(document.querySelector('.sapphire-light-image').style.getPropertyValue('--sapphire-glow')));
        if(viewportFraction===.5)await expect.poll(readGlow,{timeout:20000}).toBeGreaterThan(.995);
        else await expect.poll(readGlow,{timeout:20000}).toBe(0);
        values.push(observedGlow);
        if(run.evidence)await testInfo.attach('sapphire '+viewportFraction,{body:await page.screenshot({type:'jpeg',quality:70}),contentType:'image/jpeg'});
      }
      expect(values[1]).toBeGreaterThan(values[0]);expect(values[3]).toBeGreaterThan(values[2]);
      for(const index of [0,1,2,3,0]) {
        await page.locator('#craft').evaluate((el,i)=>scrollTo({top:scrollY+el.getBoundingClientRect().top+(el.offsetHeight-innerHeight)*(i+.1)/4,behavior:'instant'}),index);
        await expect(page.locator('.craft-story-panel').nth(index)).toHaveClass(/is-active/);
        const textVisibility=await page.locator('.craft-story-text').evaluateAll(items=>items.map(item=>getComputedStyle(item).visibility));
        expect(textVisibility).toEqual([0,1,2,3].map(i=>i===index?'visible':'hidden'));
        if(run.evidence)await testInfo.attach('craft '+index,{body:await page.screenshot({type:'jpeg',quality:70}),contentType:'image/jpeg'});
      }
      await expect(page.locator('.footer-contact')).toBeVisible();
      await page.emulateMedia({reducedMotion:'reduce'});
      await expect(page.locator('#craft')).not.toHaveClass(/is-scroll-story/);
      await expect(page.locator('#led-matrix')).not.toHaveClass(/is-scroll-led/);
      await expect(page.locator('#ledStageLayer')).not.toHaveAttribute('inert');
      await expect(page.locator('#teardown')).not.toHaveClass(/is-scroll-teardown/);
      await expect(page.locator('#teardown')).not.toHaveClass(/is-compact-unfold/);
      await expect(page.locator('#teardownSteps')).toHaveAttribute('inert');
      await expect.poll(async()=>Number(await canvas.getAttribute('data-current-frame')),{timeout:10000}).toBe(totalFrames);
      for(const panel of await page.locator('.craft-story-panel').all())await expect(panel).not.toHaveAttribute('aria-hidden','true');
      for(const text of await page.locator('.craft-story-text').all())await expect(text).toHaveCSS('visibility','visible');
      expect(audit.problems).toEqual([]);
      await testInfo.attach('scroll outcomes',{body:Buffer.from(JSON.stringify({frames,sapphire:values,craft:[0,1,2,3,0],reducedMotion:'all craft panels accessible'})),contentType:'application/json'});
    });
  });
}

if (run.scope.suites.homeMotion) {
  test('the engine poster owns its labels until WebGL redraws the latest selection', async ({page}) => {
    const audit = await setup(page, 'zh');
    await page.goto(afterURL + '/?lang=zh#engine', {waitUntil:'domcontentloaded'});
    const art = page.locator('#engineArt');
    const canvas = art.locator('canvas');
    const label = art.locator('.l0').first();
    await expect.poll(() => label.evaluate(el => el.style.transform)).not.toBe('');
    await page.locator('#engineToggle1').click();
    await expect(art).toHaveAttribute('data-scene', '1');

    const extension = await canvas.evaluateHandle(el => el.getContext('webgl2').getExtension('WEBGL_lose_context'));
    await extension.evaluate(ext => ext.loseContext());
    await expect(art.locator('img')).toBeVisible();
    await expect(canvas).toBeHidden();
    await expect(label).toHaveCSS('opacity', '1');
    expect(await label.evaluate(el => [el.style.transform, el.style.getPropertyValue('--engine-label-width')])).toEqual(['','']);
    expect(await art.evaluate(el => el.style.getPropertyValue('--lab'))).toBe('');

    await page.locator('#engineToggle2').click();
    await extension.evaluate(ext => ext.restoreContext());
    await expect(canvas).toBeVisible();
    await expect(art.locator('img')).toBeHidden();
    await expect(art).toHaveAttribute('data-scene', '2');
    await expect(art.locator('.l2').first()).toHaveCSS('opacity', '1');
    expect(await label.evaluate(el => el.style.transform)).not.toBe('');
    expect(audit.problems).toEqual([]);
  });
}

if (run.scope.suites.homeMotion) {
  test('the first specs click works and later scripts preserve the reader’s scroll', async ({page}) => {
    const audit = await setup(page, 'zh');
    const main = Promise.withResolvers();
    const last = Promise.withResolvers();
    await page.route('**/assets/main.js*', async route => { await main.promise; await route.continue(); });
    await page.route('**/assets/open-day-current.js*', async route => { await last.promise; await route.continue(); });
    const button = page.locator('[data-specs-open]');
    try {
      await page.goto(afterURL + '/?lang=zh', {waitUntil:'commit'});
      await expect(page.locator('.hero-lead')).toHaveCSS('opacity','1');
      await expect(button).toBeHidden();
      main.resolve();
      await button.click();
      await expect(page.locator('#specsModal')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(button).toBeFocused();
      await page.mouse.wheel(0, 600);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
    } finally {
      main.resolve();
      last.resolve();
    }
    await page.waitForLoadState('load');
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(500);
    expect(audit.problems).toEqual([]);
  });

  test('both graphics draw when preload starts more than one viewport ahead', async ({page}) => {
    const audit = await setup(page, 'zh');
    await page.setViewportSize({width:1440,height:960});
    // Exercise width-relative vertical margins even on Chromium versions that use height.
    await page.addInitScript(() => {
      window.IntersectionObserver = class extends IntersectionObserver {
        constructor(callback, options) {
          super(callback, options?.rootMargin === '100% 0px' ? {...options,rootMargin:'1440px 0px'} : options);
        }
      };
    });
    await page.goto(afterURL + '/?lang=zh', {waitUntil:'domcontentloaded'});
    await page.evaluate(() => document.fonts.ready);
    for (const [id, script] of [['networkGraph','home-architecture'],['engineArt','engine-glass']]) {
      const art = page.locator('#' + id);
      const response = page.waitForResponse(r => r.url().includes('/assets/' + script + '.js'));
      await art.evaluate(el => scrollBy({top:el.getBoundingClientRect().top-2100,behavior:'instant'}));
      await (await response).finished();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await art.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
      const canvas = art.locator('canvas');
      await expect.poll(() => canvas.evaluate(el => el.width)).toBeGreaterThan(300);
      const {channels} = await sharp(await canvas.screenshot()).stats();
      expect(channels[0].max).toBeGreaterThan(80);
    }
    expect(audit.problems).toEqual([]);
  });
}

for (const [id,path,selectors] of [
  ['home','/',['#networkGraph canvas','#engineGlass']],
  ['models','/models/',['.dense canvas.prism','.moe canvas.prism','.timing-score canvas']],
]) if (active(id)) {
  test(id + ' canvases follow pixel density at fixed CSS size', async ({page}) => {
    const audit = await setup(page, 'zh');
    const session = await page.context().newCDPSession(page);
    const viewport = {width:1440, height:960};
    await page.setViewportSize(viewport);
    await page.goto(afterURL + path + '?lang=zh', {waitUntil:'domcontentloaded'});
    await page.evaluate(() => document.fonts.ready);
    for (const selector of selectors) {
      const canvas = page.locator(selector);
      await canvas.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
      const width = await canvas.evaluate(el => el.clientWidth);
      for (const deviceScaleFactor of [1,2,1]) {
        const ratio = selector.includes('timing') ? deviceScaleFactor + 1 : deviceScaleFactor;
        await session.send('Emulation.setDeviceMetricsOverride', {...viewport,mobile:false,deviceScaleFactor:ratio});
        // CDP changes DPR without notifying media queries. Reevaluate them at the same motion setting.
        await page.emulateMedia({media:'screen',reducedMotion:'reduce'});
        await expect.poll(() => canvas.evaluate(el => el.width)).toBe(
          await canvas.evaluate((el,dpr) => Math.round(el.clientWidth * (el.matches('.prism')
            ? Math.min(dpr, Math.sqrt(100000 / (el.clientWidth * el.clientHeight))) : dpr)), ratio));
        expect(await canvas.evaluate(el => el.clientWidth)).toBe(width);
      }
    }
    expect(audit.problems).toEqual([]);
  });
}
