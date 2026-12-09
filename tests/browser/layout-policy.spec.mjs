import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {run,layout,screenshotRegion,verifyRegion} from './helpers.mjs';

if(run.scope.suites.selfTest) {
  test('a hidden ancestor cannot conceal clipped text or gallery photography',async({page})=>{
    await page.setContent('<main><div style="width:90px;height:22px;overflow:hidden"><h1 style="width:320px;margin:0">Clipped product heading</h1></div></main>');
    await expect(layout(page)).rejects.toThrow(/text clipped/);
    await page.setContent('<main><figure class="visual-stage" style="width:100px;overflow:hidden;margin:0"><img class="product-image" width="300" height="150" alt="test fixture"></figure></main>');
    await expect(layout(page)).rejects.toThrow(/gallery image clipped/);
  });

  test('default verifyRegion decodes images and rejects corrupt HTTP-200 image bytes',async({page})=>{
    await page.route('https://ci.invalid/corrupt.webp',route=>route.fulfill({status:200,contentType:'image/webp',body:Buffer.from('not-a-valid-webp')}));
    await page.setContent('<main><img src="https://ci.invalid/corrupt.webp" loading="lazy" alt="corrupt"></main>');
    await expect(verifyRegion(page,{id:'fixture',path:'/'},'zh',1440,'after','main',{problems:[],external:[]})).rejects.toThrow();
  });

  test('intentional scrollable content remains accessible and is not classified as clipping',async({page})=>{
    await page.setContent('<main><div style="width:100px;overflow:auto"><h1 style="width:320px;margin:0">Scrollable product heading</h1></div></main>');
    await expect(layout(page)).resolves.toBeUndefined();
  });

  test('whole-page WebP capture includes fixed navigation and the footer outside main',async({page},testInfo)=>{
    await page.setContent('<body style="margin:0"><header style="position:fixed;top:0;height:100px">Fixed navigation</header><main style="height:1800px"><h1>Long page</h1></main><footer style="height:500px">Footer outside main</footer></body>');
    await page.evaluate(()=>scrollTo(0,1200));
    const file=testInfo.outputPath('whole-page.webp');
    const result=await screenshotRegion(page,'body',file);
    const bytes=readFileSync(file);
    expect(bytes.subarray(0,4).toString('ascii')).toBe('RIFF');
    expect(bytes.subarray(8,12).toString('ascii')).toBe('WEBP');
    expect(result.sampled).toBe(false);
    expect(result.images[0].height).toBe(await page.evaluate(()=>document.documentElement.scrollHeight));
    expect(result.images[0].height).toBeGreaterThan(await page.locator('main').evaluate(el=>el.offsetHeight));
    expect(await page.evaluate(()=>scrollY)).toBe(0);
  });

  test.describe('ultra-tall capture with viewport-height elements',()=>{
    test.use({deviceScaleFactor:2,hasTouch:true});
    test('ultra-tall pages sample top, middle and bottom as compact WebP without altering viewport height',async({page},testInfo)=>{
      await page.setViewportSize({width:390,height:900});
      await page.setContent('<body style="margin:0"><header style="position:fixed;top:0;width:100%;height:40px;background:#ff0000">Nav</header><section style="min-height:100vh;background:#111"></section><main style="height:20000px;background:#222"></main><footer style="height:40px;background:#0000ff">Footer</footer></body>');
      const before=await page.evaluate(()=>({width:innerWidth,height:innerHeight,documentHeight:document.documentElement.scrollHeight,scale:devicePixelRatio,scrollY}));
      const result=await screenshotRegion(page,'body',testInfo.outputPath('long-page.webp'));
      expect(result.sampled).toBe(true);
      expect(result.images).toHaveLength(3);
      expect(result.images[0].y).toBe(0);
      expect(result.images[2].y).toBe(before.documentHeight-900);
      for(const image of result.images) {
        const bytes=readFileSync(image.path);
        expect(bytes.subarray(0,4).toString('ascii')).toBe('RIFF');
        expect(bytes.subarray(8,12).toString('ascii')).toBe('WEBP');
        expect(image.width).toBe(390);
        expect(image.height).toBe(900);
      }
      expect(await page.evaluate(()=>({width:innerWidth,height:innerHeight,documentHeight:document.documentElement.scrollHeight,scale:devicePixelRatio,scrollY}))).toEqual(before);
    });
  });
}
