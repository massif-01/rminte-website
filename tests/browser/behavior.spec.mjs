import {caseIds} from '../../website/assets/case-catalog.mjs';
import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {operationName,operationLanguages,navigationPath,checkNavigation} from '../../scripts/ci/routes.mjs';
import {run,setup,openPage,inspectRoute,layout,afterURL,createBrowserAccount,loginFixture} from './helpers.mjs';

// Deduplicate runtime navigation HTTP checks by normalized URL key within each worker,
// while still collecting DOM links across every page, language and viewport (catching language-specific dynamic links).
const verifiedNavigationLinks=new Set();

if(run.scope.suites.operations)for(const descriptor of run.scope.pages)for(const language of operationLanguages(descriptor,run.scope.languages))for(const width of [1440,390]) {
  test.describe(operationName(descriptor,language,width),()=>{
    test.use({viewport:{width,height:900},hasTouch:width===390,locale:language==='zh'?'zh-CN':'en'});
    test('navigation, language and page operation remain usable',async({page,context},testInfo)=>{
      const audit=await setup(page,language);
      // Only replace the external document. Login, permissions and /preview stay real.
      for(const item of run.scope.demos.filter(item=>item.kind==='website')){
        const entry=new URL(item.src);entry.hash='';
        await page.route(entry.href,route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><h1>Local website preview fixture</h1><button id="act">Count</button><output>0</output><script>
          document.querySelector('#act').onclick=()=>document.querySelector('output').textContent=+document.querySelector('output').textContent+1;
        </script></body></html>`}));
      }
      const route=await inspectRoute(page,descriptor,language,afterURL,'after');
      if(route.kind!=='page') {
        await testInfo.attach('HTTP route transition',{body:Buffer.from(JSON.stringify(route)),contentType:'application/json'});
        return;
      }
      if(descriptor.id==='sample-admin')await loginFixture(page,afterURL,'after');
      await openPage(page,descriptor,language);
      await layout(page);
      const links=(await page.locator('a[href],area[href]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')))).map(link=>navigationPath(link,page.url())).filter(Boolean);
      const pendingLinks=[...new Set(links)].filter(link=>!verifiedNavigationLinks.has(link));
      if(pendingLinks.length) {
        await checkNavigation(afterURL,pendingLinks,run.scope.pagePaths);
        for(const link of pendingLinks)verifiedNavigationLinks.add(link);
      }
      if(descriptor.generic) {
        expect(audit.problems).toEqual([]);return;
      }
      if(descriptor.id==='sample-admin') {
        await expect(page.locator('#admin-view')).toBeVisible();
        await page.locator('[data-admin-tab=machines]').click();
        await expect(page.locator('#inventory-view')).toBeVisible();
        await page.locator('#new-machine').click();
        await page.locator('#machine-form button[type=submit]').click();
        await expect(page.locator('#machine-form [aria-invalid=true]')).toHaveCount(2);
        await page.keyboard.press('Escape');await expect(page.locator('#machine-dialog')).not.toBeVisible();
      } else if(descriptor.id==='admin') {
        await expect(page.locator('#admin-login')).toBeVisible();
        const credentials=readFileSync(join(process.env.RMINTE_AFTER_FIXTURE,'services/case-access/.local/admin-login.txt'),'utf8');
        await page.locator('#admin-login input[name=username]').fill('admin');
        await page.locator('#admin-login input[name=password]').fill(credentials.match(/密码：(.*)/)[1]);
        await page.locator('#admin-login button[type=submit]').click();
        await expect(page.locator('#create-user')).toBeVisible();
        await page.locator('#change-password').click();await expect(page.locator('#password-dialog')).toBeVisible();
        await page.keyboard.press('Escape');await expect(page.locator('#password-dialog')).not.toBeVisible();
        await page.locator('#tab-open-day').click();await expect(page.locator('#open-day-panel')).toBeVisible();
        await page.locator('#add-open-day').click();await expect(page.locator('#open-day-editor')).toBeVisible();
        await page.keyboard.press('Escape');await expect(page.locator('#open-day-editor')).not.toBeVisible();
        await page.locator('#tab-inbox').click();await expect(page.locator('#inbox-panel')).toBeVisible();
        await page.locator('#logout').click();await expect(page.locator('#admin-login')).toBeVisible();
      } else if(descriptor.id==='lamp') {
        if(width===390) {
          const menu = page.locator('[data-service-menu]');
          const overlay = page.locator('#' + await menu.getAttribute('aria-controls'));
          await expect(menu).toHaveCSS('transition-property','none');
          await menu.click();
          await expect(menu).toHaveAttribute('aria-expanded','true');
          await expect(overlay).toBeVisible();
          await expect(overlay).toHaveCSS('transition-property','none');
          await expect(overlay.getByRole('link')).toHaveCount(7);
          await expect(overlay.locator('a[aria-current="page"]')).toHaveText(language==='zh'?'支持':'Support');
          await expect(overlay.getByRole('link',{name:language==='zh'?'我们':'About',exact:true})).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(overlay).toBeHidden();
          await expect(menu).toHaveAttribute('aria-expanded','false');
          await expect(menu).toBeFocused();
        } else {
          await expect(page.locator('.nav-island a')).toHaveCount(7);
          await expect(page.locator('.nav-island a[aria-current="page"]')).toHaveText(language==='zh'?'支持':'Support');
        }
        const membership=page.locator('.footer .inception-membership');
        await expect(membership).toHaveCount(1);
        await expect(membership).toHaveAttribute('href','https://www.nvidia.com/en-us/startups/');
        await expect(membership.locator('img')).toHaveJSProperty('naturalWidth',1221);
        const markSize=await membership.locator('.inception-logo').boundingBox();
        const expectedMark=width<=520?{width:74,height:26}:width<=820?{width:80,height:28}:{width:96,height:34};
        expect(markSize.width).toBe(expectedMark.width);expect(markSize.height).toBe(expectedMark.height);
        await expect(page.locator('.footer .footer-github')).toHaveAttribute('href','https://github.com/RMinte');
        await expect(page.locator('.footer .footer-x')).toHaveAttribute('href','https://x.com/rminteai');
        const contact=page.locator('[data-contact-toggle]');
        await contact.scrollIntoViewIfNeeded();await contact.click();await expect(page.locator('[data-contact-popover]')).toHaveAttribute('aria-hidden','false');
        await expect(page.locator('[data-contact-popover] a[href^="mailto:"]').first()).toBeVisible();
        await page.keyboard.press('Escape');await expect(page.locator('[data-contact-popover]')).toHaveAttribute('aria-hidden','true');await expect(contact).toBeFocused();
        await page.evaluate(()=>scrollTo(0,0));
        const other=language==='zh'?'en-US':'zh-CN';await page.locator('#langSelect').selectOption(other);await expect(page.locator('#langSelect')).toHaveValue(other);
        const copyrightYear=String(Math.max(2026,new Date().getFullYear()));
        await expect(page.locator('.footer [data-footer-text=footer]')).toHaveText(other==='zh-CN'?`© ${copyrightYear} 泛灵（成都）人工智能科技有限公司及其关联公司 保留所有权利。`:`© ${copyrightYear} RMinte and its affiliates. All rights reserved.`);
        await expect(page.locator('.footer [data-footer-text=copyright]')).toHaveText(other==='zh-CN'?'RMinte 及相关标识为泛灵人工智能及其关联公司的商标或注册商标。':'RMinte and the RMinte logo are trademarks or registered trademarks of RMinte and/or its affiliates.');
        await expect(page.locator('.footer [data-footer-text=contactButton]')).toHaveText(other==='zh-CN'?'联系我们':'Contact');
        await page.locator('#boardSettingsBtn').click();await expect(page.locator('#boardDialog')).toBeVisible();
        await expect(page.locator('#displayWidthInput')).toHaveCSS('padding-right','36px');
        await page.keyboard.press('Escape');await expect(page.locator('#boardDialog')).not.toBeVisible();
        if(width===1440) {
          await page.locator('.source-tabs [data-source="emoji"]').click();
          await expect(page.locator('#emojiSearchInput')).toHaveCSS('padding-left','44px');
          await page.locator('#emojiGrid .emoji-btn').first().click();
          await expect(page.locator('#selectToggleBtn')).toBeEnabled();
          await contact.scrollIntoViewIfNeeded();await contact.click();
          await expect(page.locator('[data-contact-popover]')).toHaveAttribute('aria-hidden','false');
          await page.keyboard.press('a');
          await expect(page.locator('#selectToggleBtn')).toHaveAttribute('aria-pressed','false');
          await page.locator('[data-sample-loan-open]').click();
          const loanApp=page.locator('[data-sample-loan-host]');
          await loanApp.locator('#application-dialog').waitFor({state:'visible'});
          const company=loanApp.locator('[name=company]');
          await company.click();await page.keyboard.type('aif');await page.keyboard.press('Backspace');
          await expect(company).toHaveValue('ai');
          await expect(page.locator('#selectToggleBtn')).toHaveAttribute('aria-pressed','false');
          await expect(page.locator('#colorSelectBtn')).toHaveAttribute('aria-pressed','false');
          await page.keyboard.press('Escape');
          await expect(loanApp.locator('#application-dialog')).not.toBeVisible();
        }
      } else {
        if(width===390) {
          const menu=page.locator(descriptor.id==='models'?'#menuToggle':'[data-menu-toggle]');await expect(menu).toBeVisible();await menu.click();
          const overlay=page.locator('#'+await menu.getAttribute('aria-controls'));
          if(descriptor.id==='models')await expect(overlay).toHaveAttribute('open','');else await expect(overlay).toHaveAttribute('aria-hidden','false');
          await page.keyboard.press('Escape');
          if(descriptor.id==='models')await expect(overlay).not.toHaveAttribute('open','');else await expect(overlay).toHaveAttribute('aria-hidden','true');
          await expect(menu).toBeFocused();
          const focus=await menu.evaluate(el=>{const s=getComputedStyle(el);return s.outlineStyle!=='none'||s.boxShadow!=='none';});expect(focus).toBe(true);
        }
        const membership=page.locator('.footer .inception-membership');
        await expect(membership).toHaveCount(1);
        await expect(membership).toHaveAttribute('href','https://www.nvidia.com/en-us/startups/');
        await expect(membership.locator('img')).toHaveJSProperty('naturalWidth',1221);
        const markSize=await membership.locator('.inception-logo').boundingBox();
        const expectedMark=width<=520?{width:74,height:26}:width<=820?{width:80,height:28}:{width:96,height:34};
        expect(markSize.width).toBe(expectedMark.width);expect(markSize.height).toBe(expectedMark.height);
        await expect(page.locator('.footer .footer-github')).toHaveAttribute('href','https://github.com/RMinte');
        await expect(page.locator('.footer .footer-x')).toHaveAttribute('href','https://x.com/rminteai');
        const contact=page.locator('[data-contact-toggle]');
        await contact.scrollIntoViewIfNeeded();await contact.click();await expect(page.locator('[data-contact-popover]')).toHaveAttribute('aria-hidden','false');
        await expect(page.locator('[data-contact-popover] a[href^="mailto:"]').first()).toBeVisible();
        await page.keyboard.press('Escape');await expect(page.locator('[data-contact-popover]')).toHaveAttribute('aria-hidden','true');await expect(contact).toBeFocused();
        await page.evaluate(()=>scrollTo(0,0));
        const other=language==='zh'?'en':'zh';
        await page.locator('.language-toggle').first().click();await page.locator(`[data-language="${other}"]`).first().click();
        await expect(page.locator('html')).toHaveAttribute('lang',other==='zh'?'zh-CN':'en');
        const copyrightYear=String(Math.max(2026,new Date().getFullYear()));
        await expect(page.locator('.footer [data-footer-text=footer]')).toHaveText(other==='zh'?`© ${copyrightYear} 泛灵（成都）人工智能科技有限公司及其关联公司 保留所有权利。`:`© ${copyrightYear} RMinte and its affiliates. All rights reserved.`);
        await expect(page.locator('.footer [data-footer-text=copyright]')).toHaveText(other==='zh'?'RMinte 及相关标识为泛灵人工智能及其关联公司的商标或注册商标。':'RMinte and the RMinte logo are trademarks or registered trademarks of RMinte and/or its affiliates.');
        await expect(page.locator('.footer [data-footer-text=contactButton]')).toHaveText(other==='zh'?'联系我们':'Contact');
        await page.locator('.language-toggle').first().click();await page.locator(`[data-language="${language}"]`).first().click();
        await expect(page.locator('html')).toHaveAttribute('lang',language==='zh'?'zh-CN':'en');
      }
      if(descriptor.id==='open-day') {
        await expect(page.locator('#dialStage')).toHaveClass(/is-ready/);
        await expect(page.locator('#privateMailLink')).toHaveAttribute('href',/^mailto:support@rminte\.com\?subject=.+&body=.+/);
      }
      if(descriptor.id==='gallery') {
        const stage=page.locator('.visual-stage');
        const settled=async()=>{
          await page.locator('.product-image').evaluate(image=>image.decode());
          await expect(stage).not.toHaveClass(/is-changing/);
          // The gallery releases its input lock 420ms after the decoded image is shown.
          await page.waitForTimeout(450);
        };
        const count=page.locator('.gallery-count strong');await expect(count).toHaveText('01');
        await page.locator('[data-gallery-next]').click();await expect(count).toHaveText('02');
        await settled();await page.keyboard.press('ArrowLeft');await expect(count).toHaveText('01');
        await settled();
        const total=(await page.locator('.gallery-count span').last().textContent()).trim();
        await page.locator('[data-gallery-previous]').click();await expect(count).toHaveText(total);
        await settled();await layout(page);
        await page.locator('[data-gallery-next]').click();await expect(count).toHaveText('01');
        await settled();
        if(width===390) {
          await stage.scrollIntoViewIfNeeded();const box=await stage.boundingBox();
          const cdp=await context.newCDPSession(page),y=box.y+box.height/2;
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width*.8,y}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width*.3,y}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await expect(count).toHaveText('02');
        }
        expect(await page.locator('.product-image').evaluate(e=>getComputedStyle(e).objectFit)).toBe('contain');
      }
      if(descriptor.id==='guides') {
        const input=page.locator('[data-guide-search-input]').first();await input.fill('OTA');
        const result=page.locator('[data-guide-search-result-list] a').first();await expect(result).toBeVisible();await result.click();
        await expect(page).toHaveURL(/\/guides\/(?:admin|root|network|security|api).*#/);
        await expect(page.locator(page.url().slice(page.url().indexOf('#')))).toBeVisible();
      }
      if(descriptor.id.startsWith('guide-')) {
        let toc=page.locator(`aside [data-lang-pane="${language}"] [data-toc-target]`).first();
        if(width===390) {await page.locator('.guide-mobile-toc summary').click();toc=page.locator('.guide-mobile-toc [data-lang-pane="'+language+'"] [data-toc-target]').first();}
        const target=await toc.getAttribute('href');await toc.click();await expect(page).toHaveURL(new RegExp(target+'$'));
        const copy=page.locator(`[data-lang-pane="${language}"] [data-copy-code]`).first();
        // Some articles have no code blocks; the source determines whether copying is applicable.
        if(await copy.count()) {
          await context.grantPermissions(['clipboard-read','clipboard-write']);await copy.click();await expect(copy).toHaveText(language==='zh'?'已复制':'Copied');
          const expected=await copy.locator('..').locator('code').textContent();expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(expected);
        }
      }
      if(descriptor.id==='downloads') {
        const section=page.locator('.download-overview-item').last();const hash=await section.getAttribute('href');await section.click();await expect(page).toHaveURL(new RegExp(hash+'$'));
        const file=page.locator('a[download][href*=".pdf"]').first();const downloaded=page.waitForEvent('download');await file.click();const download=await downloaded;
        expect(readFileSync(await download.path()).subarray(0,5).toString()).toBe('%PDF-');
        expect(await page.locator('[data-tianshan-file="firmware"]').getAttribute('href')).toContain('?release=ci-fixture');
      }
      if(descriptor.id==='models') {
        for (const name of ['RMQ3x', 'RMQ4']) {
          const sculpture = page.locator(`[data-visual-model="${name}"]`);
          const layers = sculpture.locator('img');
          await expect(layers).toHaveCount(3);
          await layers.evaluateAll(images => Promise.all(images.map(image => image.decode())));
          await sculpture.focus();
          await page.keyboard.press('Enter');
          await expect(sculpture).toHaveAttribute('aria-pressed', 'true');
          await page.keyboard.press('Escape');
          await expect(sculpture).toHaveAttribute('aria-pressed', 'false');
        }
        await page.locator('#tabVllm').click();await expect(page.locator('#tabVllm')).toHaveAttribute('aria-selected','true');
        // The manual architecture controls replace automatic cycling in reduced motion.
        await expect(page.locator('.timing-options')).toBeVisible();
        for (const path of ['dense', 'moe']) {
          const option = page.locator(`[data-timing-model="${path}"]`);
          await option.click();
          await expect(option).toHaveAttribute('aria-pressed', 'true');
          await expect(page.locator('#engineArt')).toHaveAttribute('data-path', path);
        }
        await page.locator('#tabCpp').click();await expect(page.locator('#tabCpp')).toHaveAttribute('aria-selected','true');
        await expect(page.locator('[data-model]').first()).toBeDisabled();
      }
      if(descriptor.id==='cases') {
        const card=page.locator('.cs-card').first();const more=card.locator('.cs-more');await more.click();await expect(more).toHaveAttribute('aria-expanded','true');
        const demo=page.locator('[data-action="demo"]').first();await demo.click();await expect(page.locator('dialog[open]')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('dialog[open]')).toHaveCount(0);
        const assetURLs=run.scope.demos.flatMap(item=>item.kind==='website'?[]:[item.route,...item.files.map(file=>item.route+'/'+file.split('/').map(encodeURIComponent).join('/'))]);
        for(const url of assetURLs)expect((await page.request.get(afterURL+url)).status(),url).toBe(401);
        for(const item of run.scope.demos.filter(item=>item.kind==='private'))expect((await page.request.get(afterURL+item.assetPath+'index.html')).status(),item.id+' stays private').toBe(404);
        const missing=afterURL+'/api/resources/ci-unregistered';
        const account=await createBrowserAccount();
        try {
          await account.setPermissions(caseIds);
          await page.locator('#access [data-action="login"]').click();
          await page.locator('#account').fill(account.username);await page.locator('#password').fill('intentionally-wrong-test-password');
          const denied=page.waitForResponse(r=>r.url()===afterURL+'/api/login'&&r.request().method()==='POST',{timeout:10000});
          await page.locator('#login-form [type=submit]').click();expect((await denied).status()).toBe(401);
          await expect(page.locator('#login-form [role=status]')).toContainText(language==='zh'?'用户名或密码不正确':'incorrect');
          await page.locator('#password').fill(account.password);
          const accepted=page.waitForResponse(r=>r.url()===afterURL+'/api/login'&&r.request().method()==='POST',{timeout:10000});
          await page.locator('#login-form [type=submit]').click();expect((await accepted).status()).toBe(200);
          await expect(page.locator('#access .who')).toHaveText(account.username);
          await expect(page.locator('#access li').first()).toHaveAttribute('data-state','ok');
          const visited=new Set(),casesURL=page.url();
          const previousURL=`${afterURL}/?lang=${language}`;
          await page.goto(previousURL,{waitUntil:'domcontentloaded'});await page.goto(casesURL,{waitUntil:'domcontentloaded'});
          await expect(page.locator('#access .who')).toHaveText(account.username);
          for(const trigger of await page.locator('[data-action="demo"]').all()) {
            const caseName=await trigger.locator('xpath=ancestor::article').getByRole('heading').innerText();
            const requested=page.waitForResponse(r=>r.request().method()==='GET'&&r.url().startsWith(afterURL+'/api/resources/')&&new URL(r.url()).pathname.endsWith('/preview'));
            const openedAt=Date.now();await trigger.click();const response=await requested,id=new URL(response.url()).pathname.split('/')[3];
            const item=run.scope.demos.find(item=>item.id===id);
            if(!item) {
              expect(response.status()).toBe(503);
              await expect(page.locator('#case-demo-modal [role=status]')).toContainText(language==='zh'?'演示或资料尚未接入':'not connected yet');

              await page.keyboard.press('Escape');await expect(trigger).toBeFocused();continue;
            }
            expect(response.status(),id).toBe(200);
            const modal=page.locator('#case-demo-modal'),close=page.locator('[data-case-demo-close]');
            const exercise=item.kind==='private'?(await import(pathToFileURL(join(process.cwd(),item.scenario)).href)).default:null;
            for(const url of assetURLs.filter(url=>url===item.route||url.startsWith(item.route+'/'))) {
              const asset=await page.request.head(afterURL+url);expect(asset.status(),url).toBe(200);
              expect(asset.headers()['cache-control'],url).toContain('no-store');expect(asset.headers()['x-frame-options'],url).toBe('SAMEORIGIN');
            }
            if(item.kind==='private')expect((await page.request.get(afterURL+item.route+'/ci-missing.js')).status()).toBe(404);
            for(const attempt of [0,1]) {
              if(attempt)await trigger.click();
              await expect(modal).toBeVisible();await expect(page).toHaveURL(casesURL);
              const frame=page.frameLocator('#case-demo-frame'),surface=modal;
              await expect(modal).toHaveAttribute('data-state','ready');if(item.kind==='private')await expect(page.locator('#case-demo-frame')).toHaveAttribute('src',new RegExp(item.route+'/'));
              await expect(frame.locator('body')).toBeVisible();
              if(!attempt&&item.kind==='private')await testInfo.attach(id+' ready timing',{body:Buffer.from(JSON.stringify({readyMilliseconds:Date.now()-openedAt,limitMilliseconds:30000})),contentType:'application/json'});
              if(!attempt)await testInfo.attach(`${id} initial`,{body:await surface.screenshot(),contentType:'image/png'});
              if(exercise)await test.step(`${id}: ${attempt?'reopen':'main click flow'}`,()=>exercise({page,frame,caseName,reopen:!!attempt,language,width,testInfo}));
              else{
                await expect(frame.locator('h1')).toHaveText('Local website preview fixture');
                await expect(frame.locator('output')).toHaveText('0');await frame.locator('#act').click();await expect(frame.locator('output')).toHaveText('1');
              }
              expect(await frame.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),id).toBe(true);
              if(!attempt)await testInfo.attach(`${id} result`,{body:await surface.screenshot(),contentType:'image/png'});
              if(attempt){await close.focus();await page.keyboard.press('Escape');}else await close.click();
              await expect(modal).not.toBeVisible();await expect(page.locator('#case-demo-frame')).toHaveCount(0);
              await expect(page.locator('body')).not.toHaveClass(/case-demo-open/);await expect(trigger).toBeFocused();
              await page.goBack({waitUntil:'domcontentloaded'});await expect(page).toHaveURL(previousURL);
              await page.goForward({waitUntil:'domcontentloaded'});await expect(page).toHaveURL(casesURL);await expect(page.locator('#access .who')).toHaveText(account.username);
            }
            expect((await page.request.get(afterURL+item.route.replace(/demo$/,'download'))).status()).toBe(503);
            visited.add(id);
          }
          expect([...visited].sort()).toEqual(run.scope.demos.map(item=>item.id).sort());
          expect((await page.request.get(missing+'/demo')).status()).toBe(403);
          expect((await page.request.get(missing+'/download')).status()).toBe(403);
          await account.setPermissions([]);
          await demo.click();await expect(page.locator('#case-demo-modal [role=status]')).toContainText(language==='zh'?'暂未开通演示体验权限':'does not yet have demo access');
          await expect(page.locator('#access li').first()).not.toHaveAttribute('data-state','ok');
          for(const url of assetURLs)expect((await page.request.get(afterURL+url)).status(),url).toBe(403);
          expect((await page.request.get(missing+'/demo')).status()).toBe(403);
          expect((await page.request.get(missing+'/download')).status()).toBe(403);
          await page.keyboard.press('Escape');await page.locator('#access button.txt').click();
          await expect(page.locator('#access [data-action="login"]')).toBeVisible();
          expect((await page.request.get(missing+'/demo')).status()).toBe(401);
        } finally {await account.remove();}
      }
      expect(audit.problems).toEqual([]);
      await testInfo.attach('operation environment',{body:Buffer.from(JSON.stringify({data:'Temporary local D1 and OTA test response',externalFontIssues:audit.external})),contentType:'application/json'});
    });
  });
}

// The demo executes the upstream renderer against local data. No device transport is used.
if (run.scope.suites.tianshanosDemo) {
  const routes = ['system','network','files','terminal','automation','commands','security','ota'];
  for (const language of ['zh','en']) for (const width of [1440,768]) {
    test(`TianshanOS demo uses device layouts and local data ${language} ${width}px`, async ({page}) => {
      await page.setViewportSize({width,height:900});
      const audit = await setup(page,language);
      const path = language === 'zh' ? 'interface-zh' : 'interface';
      const traffic = [];
      page.on('request', request => traffic.push(request.url()));
      page.on('websocket', socket => traffic.push(socket.url()));
      await page.goto(`${afterURL}/tianshanos-demo/${path}`);
      const mode = name => page.locator(`#fans-grid button[data-mode="${name}"]`);
      await expect(mode('tti')).toHaveAttribute('aria-pressed','true');
      await expect(page.locator('#voltage')).toHaveText('28.0 V');
      await expect(page.locator('#quick-action-model-0 .service-lamp')).toHaveAttribute('data-state','ready');
      await expect(page.locator('#quick-action-model-1 .service-lamp')).toHaveAttribute('data-state','stopped');
      await expect(page.locator('#fans-grid .fan-card')).toHaveCount(1);
      expect(traffic.some(url => url.includes('/vendor/xterm/'))).toBe(false);
      expect(traffic.some(url => url.endsWith(language === 'zh' ? '/en-US.js' : '/zh-CN.js'))).toBe(false);

      await page.locator('#theme-toggle').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
      await mode('manual').click();
      await expect(mode('manual')).toHaveAttribute('aria-pressed','true');
      await page.locator('#fan-slider-0').fill('57');
      await expect(page.locator('#fans-grid')).toContainText('57');
      await page.locator('#quick-action-model-1 [data-quick-action="start"]').click();
      await expect(page.locator('#quick-action-model-1 .service-lamp')).toHaveAttribute('data-state','ready');

      await page.locator('#led-board-hue').fill('120');
      const saturation = page.locator('#led-board-sat');
      await saturation.fill('100');
      const previousSlider = await saturation.elementHandle();
      await page.locator('.led-refresh-btn').click();
      await expect.poll(() => previousSlider.evaluate(slider => slider.isConnected)).toBe(false);
      await previousSlider.dispose();
      await expect(page.locator('#led-board-hue-val')).toHaveText('120°');
      await expect(page.locator('#led-board-sat-val')).toHaveText('100%');
      await expect(saturation.locator('..')).toHaveCSS('--c','#00ff00');

      for (const route of routes) {
        const entry = await page.request.get(`${afterURL}/tianshanos-demo/${route}?lang=${language}`,{maxRedirects:0});
        expect(entry.status(),route).toBe(200);
        await entry.dispose();
        await page.evaluate(route => location.hash = '#/' + route, route);
        await expect(page.locator(`#page-content > .page-${route}`)).toBeVisible();
        await layout(page);
      }

      await page.locator('#ota-check-btn').click();
      await expect(page.locator('#ota-update-status')).toContainText('0.7.2-demo');
      await page.locator('.nav-link[href="#/commands"]').click();
      await page.locator('#host-selector [data-host-id="rm01"]').click();
      const commands = page.locator('#commands-list .btn-exec');
      const success = language === 'zh' ? '命令执行成功。' : 'The command completed successfully.';
      for (const [index, sample] of ['load average', 'NVIDIA Jetson'].entries()) {
        await commands.nth(index).click();
        await expect(page.locator('#exec-result')).toContainText(sample);
        await expect(page.locator('#match-final-status')).toHaveText(success);
        await expect(page.locator('#toast')).toContainText(success);
      }
      await page.locator('.nav-link[href="#/files"]').click();
      const files = page.locator('#file-list .file-row .fn');
      await expect(files).toHaveText(['config','logs','README.txt','system.json']);
      await page.locator('#file-list [data-name="config"] .file-name').click();
      await expect(files).toHaveText(['cooling.json']);

      const languageButton = page.locator('#lang-switch button');
      await languageButton.focus();
      await page.keyboard.press('Enter');
      await expect(languageButton).toHaveAttribute('aria-expanded','true');
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('menuitem',{name:language === 'zh' ? 'English' : '中文'})).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('html')).toHaveAttribute('lang',language === 'zh' ? 'en-US' : 'zh-CN');
      await expect(page.locator('html')).toHaveAttribute('data-theme','dark');

      await page.locator('.nav-link[href="#/automation"]').click();
      const rule = page.locator('#rules-list .tr').filter({hasText:'Thermal check'});
      const count = rule.locator(':scope > div').nth(5);
      await expect(count).toHaveText('12');
      await rule.locator('button[onclick^="triggerRule"]').click();
      await expect(count).toHaveText('13');
      await rule.getByRole('switch').click();
      await expect(rule.getByRole('switch')).toHaveAttribute('aria-checked','false');
      await expect(rule.locator('button[onclick^="triggerRule"]')).toBeDisabled();

      expect(traffic.filter(url => !url.startsWith(afterURL + '/tianshanos-demo/'))).toEqual([]);
      expect(audit.problems).toEqual([]);
    });
  }

  test.describe('TianshanOS demo initial language', () => {
    test.use({locale:'zh-CN',viewport:{width:1440,height:900}});

    test('standalone demo defaults to English in a Chinese browser', async ({page}) => {
      const audit = await setup(page,'zh');
      await page.addInitScript(() => localStorage.setItem('ts_language','zh-CN'));
      await page.goto(afterURL+'/tianshanos-demo/');
      const frame = page.frameLocator('#demo-preview');
      await expect(frame.locator('html')).toHaveAttribute('lang','en-US');
      await expect(frame.locator('#quick-action-model-0')).toBeVisible();
      await page.goto(afterURL+'/tianshanos-demo/?lang=zh');
      await expect(frame.locator('html')).toHaveAttribute('lang','zh-CN');
      await expect(audit.problems).toEqual([]);
    });
  });

  for (const width of [1440,390,320]) {
    test(`TianshanOS homepage preview ${width}px`, async ({page}) => {
      await page.setViewportSize({width,height:900});
      const audit = await setup(page,'zh');
      const requests = [];
      page.on('request', request => { if (request.url().includes('/tianshanos-demo/')) requests.push(request.url()); });
      await page.goto(afterURL+'/?lang=zh',{waitUntil:'domcontentloaded'});
      const trigger = page.locator('[data-demo-open]');
      expect(requests).toEqual([]);
      await trigger.click();
      const modal = page.locator('[data-demo-modal]');
      await expect(modal).toBeVisible();
      if (width === 1440) {
        const frame = page.frameLocator('#ts-demo');
        await expect(frame.locator('html')).toHaveAttribute('lang','en-US');
        await expect(frame.locator('#quick-action-model-0')).toBeVisible();
        await frame.locator('#lang-switch button').click();
        await frame.getByRole('menuitem',{name:'中文'}).click();
        await expect(frame.locator('html')).toHaveAttribute('lang','zh-CN');
        await frame.locator('#services-trigger').click();
        await expect(frame.locator('#services-modal')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(frame.locator('#services-modal')).toBeHidden();
        await expect(modal).toBeVisible();
      } else {
        await expect(modal.locator('.demo-mobile-message')).toBeVisible();
        expect(requests).toEqual([]);
      }
      await page.keyboard.press('Escape');
      await expect(modal).toBeHidden();
      await expect(trigger).toBeFocused();
      if (width === 1440) {
        await trigger.click();
        await expect(page.frameLocator('#ts-demo').locator('html')).toHaveAttribute('lang','en-US');
      }
      expect(audit.problems).toEqual([]);
    });
  }
}
