import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,cpSync,readFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {changedPaths,classify,checkDescription,readDemos,git,context as getContext} from './scope.mjs';
import {checkHtml,checkCss,syntax,generatedCheck,staticChecks,checkSharedAssetVersions,checkOfficialKnowledgeAssets,checkNavigationConsistency} from './static.mjs';
import {validateEvidence,gateResult} from './report.mjs';
import {workerPageManifest,workerPages} from './pages.mjs';
import {observeRoute,routeEvidence,checkNavigation} from './routes.mjs';
import {createServer} from 'node:http';
import {comFooterPages} from '../../website/scripts/footer-template.mjs';
import {englishPages} from '../../website/scripts/seo.mjs';

test('shared cache versions follow the asset URL across static and dynamic references',()=>{
  const root=mkdtempSync(join(tmpdir(),'rminte-shared-cache-'));
  try {
    const site=join(root,'website'),tools=join(site,'tools','emoji2pixel');
    mkdirSync(tools,{recursive:true});
    mkdirSync(join(site,'assets'));
    const styles=join(site,'assets','styles.css');
    writeFileSync(styles,'@import url("navigation.css?v=nav-1");');
    writeFileSync(join(site,'index.html'),`<link href="assets/brand.css?v=1">
      <script>window.RM_CATALOG = { base: up + 'assets/translations/', v: '1' }</script>
      <link href="/assets/fonts/noto-sans-sc.css?v=font-1">`);
    const page=join(tools,'index.html'),dynamic=join(tools,'ui.js');
    writeFileSync(page,'<link href="../../assets/brand.css?v=1"><link href="styles.css?v=unrelated"><link href="../../assets/navigation.css?v=nav-1">');
    writeFileSync(dynamic,"link.href = '../../assets/fonts/noto-sans-sc.css?v=font-1';");
    checkSharedAssetVersions(root);
    writeFileSync(styles,'@import "navigation.css?v=nav-2";');
    assert.throws(()=>checkSharedAssetVersions(root),/navigation\.css:.*uses nav-1.*uses nav-2/);
    writeFileSync(styles,'@import url("navigation.css?v=nav-1");');
    writeFileSync(page,'<link href="/assets/brand.css?v=2">');
    assert.throws(()=>checkSharedAssetVersions(root),/brand\.css:.*uses 1.*uses 2/);
    writeFileSync(page,`<script>window.RM_CATALOG = { base: up + 'assets/translations/', v: '2' }</script>`);
    assert.throws(()=>checkSharedAssetVersions(root),/translations\/:.*uses 1.*uses 2/);
    writeFileSync(page,'');
    writeFileSync(dynamic,"link.href = '../../assets/fonts/noto-sans-sc.css';");
    assert.throws(()=>checkSharedAssetVersions(root),/missing \?v=.*noto-sans-sc\.css/);
  } finally { rmSync(root,{recursive:true,force:true}); }
});

test('navigation consistency enforces matching top-bar items across site pages, Emoji2Pixel, and OTA',()=>{
  checkNavigationConsistency(process.cwd());
  const root=mkdtempSync(join(tmpdir(),'rminte-nav-sync-'));
  try {
    mkdirSync(join(root,'website/assets'),{recursive:true});
    mkdirSync(join(root,'website/tools/emoji2pixel'),{recursive:true});
    mkdirSync(join(root,'services/tianshanos-ota/src'),{recursive:true});
    writeFileSync(join(root,'website/assets/site-data.js'),`window.RM_SOFT = {
      nav: [
        ['openDay', { zh: '技术开放日', en: 'Open Day' }, { href: 'open-day/index.html', className: 'nav-open-day' }],
        ['cartridge', { zh: '产品', en: 'Product' }],
        ['guides', { zh: '支持', en: 'Support' }, { href: 'guides/index.html' }]
      ]
    };`);
    const validTool='<nav class="nav-island"><a class="nav-open-day" href="../../open-day/">A</a><a href="../../index.html#cartridge">B</a><a class="active" aria-current="page" href="../../guides/">C</a></nav><nav class="mobile-links"><a class="nav-open-day" href="../../open-day/">A</a><a href="../../index.html#cartridge">B</a><a class="active" aria-current="page" href="../../guides/">C</a></nav>';
    const toolFile=join(root,'website/tools/emoji2pixel/index.html');
    const otaFile=join(root,'services/tianshanos-ota/src/page.js');
    const otaTrans=join(root,'services/tianshanos-ota/src/translations.js');
    const validOta="export const navigation = [['openDay', '/open-day/', 'nav-open-day'], ['product', '/#cartridge'], ['guides', '/guides/', 'active', true]];";
    const validTrans="export const translations = { zh:{openDay:'a',product:'b',guides:'c'}, en:{openDay:'a',product:'b',guides:'c'}, ja:{openDay:'a',product:'b',guides:'c'}, ko:{openDay:'a',product:'b',guides:'c'}, es:{openDay:'a',product:'b',guides:'c'}, fr:{openDay:'a',product:'b',guides:'c'} };";
    writeFileSync(toolFile,validTool);
    writeFileSync(otaFile,validOta);
    writeFileSync(otaTrans,validTrans);
    checkNavigationConsistency(root);

    // Extra stale link in Emoji2Pixel desktop/mobile nav fails.
    writeFileSync(toolFile,validTool.replaceAll('href="../../guides/">C</a>','href="../../guides/">C</a><a href="../../downloads/">D</a>'));
    assert.throws(()=>checkNavigationConsistency(root),/emoji2pixel\/index\.html.*diverge from website\/assets\/site-data\.js/);

    // Missing required nav-open-day class fails.
    writeFileSync(toolFile,validTool.replace('class="nav-open-day" ',''));
    assert.throws(()=>checkNavigationConsistency(root),/missing required class "nav-open-day"/);

    // Mismatched desktop vs mobile active state fails.
    writeFileSync(toolFile,validTool.replace('aria-current="page" ',''));
    assert.throws(()=>checkNavigationConsistency(root),/desktop and mobile aria-current="page" nav items do not match/);
    writeFileSync(toolFile,validTool);

    // Stale link in OTA navigation fails.
    writeFileSync(otaFile,"export const navigation = [['openDay', '/open-day/', 'nav-open-day'], ['product', '/#cartridge'], ['guides', '/guides/'], ['downloads', '/downloads/']];");
    assert.throws(()=>checkNavigationConsistency(root),/services\/tianshanos-ota\/src\/page\.js.*diverge from website\/assets\/site-data\.js/);
    writeFileSync(otaFile,validOta);

    // Missing translation key in any of the 6 OTA locales fails.
    writeFileSync(otaTrans,validTrans.replace("fr:{openDay:'a',product:'b',guides:'c'}","fr:{openDay:'a',product:'b'}"));
    assert.throws(()=>checkNavigationConsistency(root),/missing "guides" in locale "fr"/);
  } finally { rmSync(root,{recursive:true,force:true}); }
});

test('footer CLI checks parsed class tokens rather than HTML quote style or text lookalikes',()=>{
  const root=mkdtempSync(join(tmpdir(),'rminte-footer-'));
  try {
    const localizedPages=Object.values(englishPages).map(page=>page.file);
    const scripts=['build-footer.mjs','footer-template.mjs','build-search-locales.mjs','seo.mjs','seo-metadata.json'];
    for(const file of [...comFooterPages,...localizedPages,...scripts.map(file=>'scripts/'+file),'assets/site-data.js','assets/styles.css','models/page-shell.css']) {
      const target=join(root,'website',file);mkdirSync(dirname(target),{recursive:true});cpSync(join('website',file),target);
    }
    symlinkSync(resolve('node_modules'),join(root,'node_modules'),'dir');
    const check=()=>spawnSync(process.execPath,['website/scripts/build-footer.mjs','--check'],{cwd:root,encoding:'utf8'});
    const baseline=check();assert.equal(baseline.status,0,baseline.stderr);
    const page=join(root,'website/new-page.html');
    for(const source of [
      '<footer class="footer">Old footer</footer>',
      "<footer class='footer'>Old footer</footer>",
      '<footer class=footer>Old footer</footer>',
      '<FOOTER CLASS="other footer\tcompact">Old footer</FOOTER>'
    ]) {
      writeFileSync(page,source);const result=check();
      assert.equal(result.status,1,source);assert.match(result.stderr,/new-page\.html: standard footer is not registered/);
    }
    for(const source of [
      '<footer class="brand-footer">Independent footer</footer>',
      '<!-- <footer class="footer">Example</footer> -->',
      '<script>const example = \'<footer class="footer">Example</footer>\';</script>'
    ]) {
      writeFileSync(page,source);const result=check();assert.equal(result.status,0,result.stderr);
    }
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('real divergent history classifies only the PR change, including renames and deletion',()=>{
  const root=mkdtempSync(join(tmpdir(),'rminte-git-'));
  try {
    git(root,'init','-b','main');git(root,'config','user.name','CI Fixture');git(root,'config','user.email','ci@example.invalid');
    writeFileSync(join(root,'README.md'),'initial\n');mkdirSync(join(root,'website/assets'),{recursive:true});writeFileSync(join(root,'website/assets/brand.css'),'a{color:white}\n');
    git(root,'add','README.md','website');git(root,'commit','-m','base');const common=git(root,'rev-parse','HEAD').trim();
    writeFileSync(join(root,'website/assets/main.js'),'console.log("main only")');git(root,'add','website');git(root,'commit','-m','main advances');const base=git(root,'rev-parse','HEAD').trim();
    git(root,'switch','-c','contributor',common);writeFileSync(join(root,'README.md'),'docs PR\n');git(root,'add','README.md');git(root,'commit','-m','docs');
    const changes=changedPaths(root,base,'HEAD');assert.deepEqual(changes,[{status:'M',paths:['README.md']}]);assert.equal(classify(changes).pages.length,0);
    git(root,'mv','website/assets/brand.css','website/assets/other.css');git(root,'commit','-m','rename');
    const renamed=changedPaths(root,base,'HEAD');assert.ok(renamed.some(c=>c.status.startsWith('R')&&c.paths.includes('website/assets/brand.css')));assert.equal(classify(renamed).brand,true);
    git(root,'rm','website/assets/other.css');git(root,'commit','-m','delete');assert.equal(classify(changedPaths(root,base,'HEAD')).brand,true);
    assert.throws(()=>changedPaths(root,'missing-ref','HEAD'));
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('production Markdown, shared dependencies and new production files cannot use the documentation exemption',()=>{
  assert.equal(classify([{status:'M',paths:['website/guides/content/admin.md']}]).guides,true);
  const brand=classify([{status:'M',paths:['website/assets/brand.css']}]);
  assert.equal(brand.pages.length,15);assert.equal(brand.suites.homeMotion,true);assert.equal(brand.suites.layout,true);
  assert.equal(classify([{status:'M',paths:['website/assets/navigation.css']}]).suites.homeMotion,true);
  assert.equal(classify([{status:'M',paths:['website/assets/site-data.js']}]).suites.homeMotion,true);
  assert.equal(classify([{status:'M',paths:['website/assets/footer.js']}]).suites.homeMotion,true);
  assert.equal(classify([{status:'M',paths:['website/assets/styles.css']}]).suites.homeMotion,true);
  assert.equal(classify([{status:'M',paths:['website/assets/images/nvidia-inception-white.png']}],{workerRoutes:workerPages(readFileSync(workerPageManifest,'utf8'))}).ota,true);
  const caseDemoJs=classify([{status:'M',paths:['website/assets/case-demo.js']}]);
  assert.deepEqual(caseDemoJs.pages.map(p=>p.id),['cases','admin']);assert.equal(caseDemoJs.caseService,true);assert.equal(caseDemoJs.suites.caseDemo,true);assert.equal(caseDemoJs.suites.accountLifecycle,true);
  const designDoc=classify([{status:'M',paths:['DESIGN.md']}]);
  assert.equal(designDoc.pages.length,0);assert.equal(designDoc.suites.layout,false);assert.equal(designDoc.suites.operations,false);
  assert.equal(classify([{status:'M',paths:['website/DESIGN.md']}]).pages.length,0);
  const seoOnly=classify([{status:'M',paths:['website/sitemap.xml']}]);
  assert.equal(seoOnly.seo,true);assert.equal(seoOnly.navigationAll,true);assert.equal(seoOnly.pages.length,0);
  const englishMirror=classify([{status:'M',paths:['website/en.html']}]).pages.find(page=>page.file==='website/en.html');
  assert.deepEqual(englishMirror.languages,['en']);
  const dealerJs=classify([{status:'M',paths:['website/assets/dealer-downloads.js']}]);
  assert.deepEqual(dealerJs.pages.map(p=>p.id),['downloads']);assert.equal(dealerJs.caseService,true);assert.equal(dealerJs.suites.accountPermissions,true);assert.equal(dealerJs.suites.accountLifecycle,false);
  const portalJs=classify([{status:'M',paths:['website/assets/account-portal.mjs']}]);
  assert.deepEqual(portalJs.pages.map(p=>p.id),['home','cases','downloads']);assert.equal(portalJs.caseService,true);assert.equal(portalJs.suites.accountPermissions,true);assert.equal(portalJs.suites.caseDemo,true);
  const sample=classify([{status:'M',paths:['services/sample-loan/commands.mjs']}]);
  assert.equal(sample.sampleLoan,true);assert.ok(sample.pages.some(p=>p.id==='sample-admin'));
  const openDayPage=classify([{status:'M',paths:['website/open-day/open-day.js']}]);
  assert.equal(openDayPage.caseService,true);assert.deepEqual(openDayPage.pages.map(p=>p.id),['open-day']);
  const openDayApi=classify([{status:'M',paths:['services/case-access/open-day.mjs']}]);
  assert.equal(openDayApi.caseService,true);assert.ok(['home','open-day','cases','admin'].every(id=>openDayApi.pages.some(p=>p.id===id)));
  const unknown=classify([{status:'A',paths:['website/new-feature/unknown.js']}]);
  assert.equal(unknown.pages.length,15);assert.equal(unknown.homeMotion,true);
  const translated=classify([{status:'M',paths:['website/assets/translations/fr.js']}]);
  assert.ok(translated.languages.includes('fr'));
  assert.deepEqual(translated.pages.find(page=>page.id==='lamp').languages,['zh','en']);
  const standalone=classify([{status:'M',paths:['website/tianshanos-demo/system.html']}]).pages.find(page=>page.file==='website/tianshanos-demo/system.html');
  assert.deepEqual(standalone.languages,['zh','en']);assert.equal(standalone.contentRoot,'body');
  assert.equal(classify([{status:'M',paths:['docs/example.md']}]).pages.length,0);
  assert.equal(classify([{status:'M',paths:['services/case-access/README.md']}]).pages.length,0);
  assert.equal(classify([{status:'M',paths:['services/case-demos/cases/example/public/app.js']}]).caseService,true);
  assert.equal(classify([{status:'M',paths:['services/case-demos/README.md']}]).pages.length,0);
  assert.equal(classify([{status:'M',paths:['scripts/ci/README.md']}]).infrastructure,false);
  assert.equal(classify([{status:'A',paths:['scripts/build-site-variant.mjs']}]).variants,true);
  assert.equal(classify([{status:'M',paths:['website/scripts/site-variants.json']}]).variants,true);
  assert.equal(classify([],{all:true}).variants,true);
  assert.throws(()=>classify([{status:'A',paths:['unclassified-code.py']}]),/No CI scope/);
});

test('Owner has no mandatory review material; an empty contributor description is rejected',()=>{
  assert.doesNotThrow(()=>checkDescription({author:'massif-01',body:''}));
  assert.throws(()=>checkDescription({author:'contributor',body:'## 问题与原因\n<!-- comment only -->'}),/missing/);
  assert.doesNotThrow(()=>checkDescription({author:'contributor',body:['问题与原因','影响范围','验证结果','依据与限制'].map(s=>`## ${s}\n真实说明\n`).join('\n')}));
});

test('actual malformed JavaScript, CSS and missing referenced resources are rejected',()=>{
  assert.throws(()=>syntax('function broken(', 'bad.js'));
  const root=mkdtempSync(join(tmpdir(),'rminte-resources-'));
  try {
    mkdirSync(join(root,'website'));writeFileSync(join(root,'website/index.html'),'<script src="missing.js"></script>');assert.throws(()=>checkHtml(root,'website/index.html'),/missing local resource/);
    writeFileSync(join(root,'website/index.html'),'<script>function broken(</script>');assert.throws(()=>checkHtml(root,'website/index.html'));
    writeFileSync(join(root,'website/bad.css'),'a { color: red;');assert.throws(()=>checkCss(root,'website/bad.css'));
    writeFileSync(join(root,'operational.jsonc'),'{"d1_databases": [');
    assert.throws(()=>staticChecks(root,{files:['operational.jsonc'],pages:[]}),/invalid JSONC/);
    writeFileSync(join(root,'operational.jsonc'),'{ /* JSONC uses comments and trailing commas */ "value": 1, }');
    assert.doesNotThrow(()=>staticChecks(root,{files:['operational.jsonc'],pages:[]}));
    writeFileSync(join(root,'website/index.html'),'<main><a href="/dynamic/">Relative</a><a href="https://rminte.com/dynamic/">Canonical origin</a><a href="https://example.invalid/dynamic/">External</a><a href="/portal.php">Worker</a><a href="/report.v2">Versioned route</a><a href="/guide.pdf" download>Download</a></main>');
    assert.deepEqual(checkHtml(root,'website/index.html'),['/dynamic/','/portal.php','/report.v2','/guide.pdf']);
    writeFileSync(join(root,'website/index.html'),'<img src="/portal.php">');
    assert.throws(()=>checkHtml(root,'website/index.html'),/missing local resource/);
    mkdirSync(join(root,'services/case-demos/cases/example/public'),{recursive:true});
    writeFileSync(join(root,'services/case-demos/cases/example/public/index.html'),'<main><a href="./">Demo</a></main><script type="module" src="./app.js"></script>');
    writeFileSync(join(root,'services/case-demos/cases/example/public/app.js'),'const value=1;export{value};');
    assert.deepEqual(checkHtml(root,'services/case-demos/cases/example/public/index.html'),[]);
    mkdirSync(join(root,'docs/official-knowledge/zh'),{recursive:true});
    mkdirSync(join(root,'website/assets/images'),{recursive:true});
    writeFileSync(join(root,'website/assets/images/ok.webp'),'ok');
    writeFileSync(join(root,'docs/official-knowledge/zh/sample.md'),'![ok](https://rminte.com/assets/images/ok.webp?v=1)\n');
    assert.doesNotThrow(()=>checkOfficialKnowledgeAssets(root));
    writeFileSync(join(root,'docs/official-knowledge/zh/sample.md'),'![broken](https://rminte.com/assets/images/deleted.jpg)\n');
    assert.throws(()=>checkOfficialKnowledgeAssets(root),/missing production asset referenced by official knowledge/);
    assert.throws(()=>staticChecks(root,{files:[],pages:[]}),/missing production asset referenced by official knowledge/);
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('the real font checker rejects a newly introduced Chinese character',()=>{
  const root=mkdtempSync(join(tmpdir(),'rminte-font-'));
  try {
    mkdirSync(join(root,'website/scripts'),{recursive:true});mkdirSync(join(root,'website/assets'),{recursive:true});
    cpSync('website/assets/fonts',join(root,'website/assets/fonts'),{recursive:true});cpSync('website/scripts/build-fonts.py',join(root,'website/scripts/build-fonts.py'));
    for(const file of [
      'website/index.html','website/models/index.html','website/en.html','website/models/en.html',
      'website/scripts/build-guides.mjs','website/tools/emoji2pixel/ui.js',
      'website/sample-loan/application.mjs','services/tianshanos-ota/src/browser.js'
    ]){
      const target=join(root,file);
      mkdirSync(dirname(target),{recursive:true});
      cpSync(file,target);
    }
    const check=()=>spawnSync('python3',['website/scripts/build-fonts.py','--check'],{cwd:root,encoding:'utf8'});
    const clean=check();
    assert.equal(clean.status,0,clean.stdout+clean.stderr);
    const english=join(root,'website/models/en.html');
    const source=readFileSync(english,'utf8');
    writeFileSync(english,source.replace(/noto-sans-sc-body\.css\?v=[\w.-]+/,'noto-sans-sc-body.css?v=stale'));
    const stale=check();
    assert.equal(stale.status,1);
    assert.match(stale.stdout,/Stale font reference in website\/models\/en.html/);
    writeFileSync(english,source);
    const have=readFileSync('website/assets/fonts/noto-sans-sc.chars.txt','utf8');let cp=0x4e00;while(have.includes(String.fromCodePoint(cp)))cp++;
    writeFileSync(join(root,'website/new.html'),`<p>${String.fromCodePoint(cp)}</p>`);
    const result=check();
    assert.equal(result.status,1);assert.match(result.stdout,/not in the subset/);assert.ok(result.stdout.includes(String.fromCodePoint(cp)));
    rmSync(join(root,'website/new.html'));mkdirSync(join(root,'tests/browser'),{recursive:true});
    writeFileSync(join(root,'page.mjs'),`export const text="${String.fromCodePoint(cp)}";`);writeFileSync(join(root,workerPageManifest),JSON.stringify([{path:'/generated',dependencies:['page.mjs']}]));
    const worker=check();
    assert.equal(worker.status,1);assert.match(worker.stdout,/used in page.mjs but not in the subset/);
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('generated-output check detects stale files without changing the checkout',()=>{
  const root=mkdtempSync(join(tmpdir(),'rminte-derived-'));
  try {
    mkdirSync(join(root,'website'));writeFileSync(join(root,'website/generate.mjs'),'import {writeFileSync} from "node:fs";writeFileSync(new URL("output.js",import.meta.url),"fresh");');
    writeFileSync(join(root,'website/output.js'),'stale');
    assert.throws(()=>generatedCheck(root,'website/generate.mjs',['website/output.js']),/stale generated/);assert.equal(readFileSync(join(root,'website/output.js'),'utf8'),'stale');
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('default verify gate and on-demand WebP evidence gate reject mismatched Head, missing checks and altered files',()=>{
  const root=mkdtempSync(join(tmpdir(),'rminte-evidence-')),directory=join(root,'output/ci/evidence');
  try {
    mkdirSync(join(directory,'records'),{recursive:true});
    const browserOk=JSON.stringify({stats:{skipped:0,unexpected:0,flaky:0},suites:[{title:'operations gallery en 390px',specs:[{tests:[{expectedStatus:'passed',results:[{status:'passed'}]}]}]}]});
    writeFileSync(join(root,'output/ci/browser-results.json'),browserOk);

    // 1. Default fast verify mode (no archival screenshots required; requires after route + layout check + operations)
    const verifyCtx={evidence:false,baseSha:'base',headSha:'head',testSha:'merge',scope:{pages:[{id:'gallery',regions:['main'],expected:{before:true,after:true}}],languages:['en'],widths:[390]}};
    writeFileSync(join(directory,'manifest.json'),JSON.stringify({...verifyCtx,headSha:'old'}));assert.throws(()=>validateEvidence(root,verifyCtx),/headSha/);
    writeFileSync(join(directory,'manifest.json'),JSON.stringify(verifyCtx));assert.throws(()=>validateEvidence(root,verifyCtx),/Required route\/layout check missing/);
    const verifyRec=[{kind:'page',status:200,phase:'after',page:'gallery',language:'en',width:390,region:'main',layoutChecked:true}];
    writeFileSync(join(directory,'records/gallery.json'),JSON.stringify(verifyRec));
    assert.equal(validateEvidence(root,verifyCtx).layoutChecks,1);
    verifyCtx.scope.pages[0].expected.after=false;assert.throws(()=>validateEvidence(root,verifyCtx),/Undeclared HTML page/);
    verifyCtx.scope.pages[0].expected.after=true;
    writeFileSync(join(root,'output/ci/browser-results.json'),JSON.stringify({stats:{skipped:1},suites:[]}));assert.throws(()=>validateEvidence(root,verifyCtx),/without skips/);
    writeFileSync(join(root,'output/ci/browser-results.json'),browserOk);

    // 2. On-demand WebP evidence mode (before + after WebP checksums, dimensions & sampled ultra-tall pages)
    const evidenceCtx={...verifyCtx,evidence:true};
    writeFileSync(join(directory,'manifest.json'),JSON.stringify(evidenceCtx));
    // Minimal valid 1x1 lossless WebP container
    const webp=Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=','base64');
    writeFileSync(join(directory,'image.webp'),webp);
    const records=['before','after'].map(phase=>({kind:'page',status:200,phase,page:'gallery',language:'en',width:390,region:'main',sampled:false,canvas:{width:1,height:1},images:[{file:'image.webp',y:0,width:1,height:1,sha256:createHash('sha256').update(webp).digest('hex')}]}));
    const save=()=>writeFileSync(join(directory,'records/gallery.json'),JSON.stringify(records));
    save();
    assert.equal(validateEvidence(root,evidenceCtx).screenshots,2);

    // Coverage gap/overlap, missing file, non-WebP and altered bytes all fail
    writeFileSync(join(directory,'last.webp'),webp);
    for(const record of records){record.canvas.height=2;record.images.push({...record.images[0],file:'last.webp',y:1});}
    save();assert.equal(validateEvidence(root,evidenceCtx).screenshots,2);
    records[1].images[1].y=2;save();assert.throws(()=>validateEvidence(root,evidenceCtx),/gap or overlap/);
    records[1].images[1].y=0;save();assert.throws(()=>validateEvidence(root,evidenceCtx),/gap or overlap/);
    records[1].images[1].y=1;records[1].images.pop();save();assert.throws(()=>validateEvidence(root,evidenceCtx),/Incomplete screenshot/);
    records[1].images.push({...records[0].images[1]});save();
    rmSync(join(directory,'last.webp'));assert.throws(()=>validateEvidence(root,evidenceCtx),/Missing screenshot/);
    writeFileSync(join(directory,'last.webp'),Buffer.concat([webp,Buffer.from('altered')]));assert.throws(()=>validateEvidence(root,evidenceCtx),/checksum/);
    const fakePng=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK1cAAAAASUVORK5CYII=','base64');
    writeFileSync(join(directory,'last.webp'),fakePng);
    records[1].images[1].sha256=createHash('sha256').update(fakePng).digest('hex');save();
    assert.throws(()=>validateEvidence(root,evidenceCtx),/Invalid WebP screenshot/);
    writeFileSync(join(directory,'last.webp'),webp);
    records[1].images[1].sha256=createHash('sha256').update(webp).digest('hex');
    // Sampled ultra-tall documents (top/mid/bottom viewport WebP) pass cleanly
    for(const record of records){record.sampled=true;record.canvas.height=20000;record.images[1].y=19100;}
    save();assert.equal(validateEvidence(root,evidenceCtx).screenshots,2);

    assert.throws(()=>gateResult([{name:'browser',required:true,status:'cancelled'}]),/did not pass/);
    assert.throws(()=>gateResult([{name:'browser',required:true,status:'skipped'}]),/did not pass/);
    assert.doesNotThrow(()=>gateResult([{name:'browser',required:false,status:'not-applicable'}]));
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('scope retains the Base/Head page inventory and Worker inputs across additions and removals',()=>{
  const root=mkdtempSync(join(tmpdir(),'rminte-pages-'));
  try {
    git(root,'init','-b','main');git(root,'config','user.name','CI Fixture');git(root,'config','user.email','ci@example.invalid');
    writeFileSync(join(root,'README.md'),'base');git(root,'add','README.md');git(root,'commit','-m','base');const base=git(root,'rev-parse','HEAD').trim();
    for(const directory of ['website/new-feature','services/case-access','tests/browser'])mkdirSync(join(root,directory),{recursive:true});
    writeFileSync(join(root,'services/case-access/resources.mjs'),'export const resources = {};');
    writeFileSync(join(root,'website/new-feature/index.html'),'<main>New</main>');
    const input='services/case-access/page.mjs',entry={path:'/page.php',dependencies:[input]};
    writeFileSync(join(root,input),'export const text="Page"');writeFileSync(join(root,workerPageManifest),JSON.stringify([entry]));
    git(root,'add','website','services','tests');git(root,'commit','-m','add static and Worker pages');
    const added=getContext(root,{base,head:'HEAD'}).scope;
    assert.deepEqual(added.pages.find(page=>page.path==='/new-feature/').expected,{before:false,after:true});
    assert.deepEqual(added.pages.find(page=>page.path==='/page.php').expected,{before:false,after:true});
    const previous=git(root,'rev-parse','HEAD').trim();
    writeFileSync(join(root,input),'export const text="Changed"');git(root,'add',input);git(root,'commit','-m','change Worker content');
    const changed=getContext(root,{base:previous,head:'HEAD'}).scope;
    assert.equal(changed.fonts,true);assert.ok(changed.pages.some(page=>page.path==='/page.php'));
    assert.ok(classify([{status:'M',paths:['website/assets/brand.css']}],{workerRoutes:workerPages(JSON.stringify([entry]))}).pages.some(page=>page.path==='/page.php'));
    git(root,'rm','website/new-feature/index.html');writeFileSync(join(root,workerPageManifest),'[]');git(root,'add',workerPageManifest);git(root,'commit','-m','remove pages');
    const removed=getContext(root,{base:previous,head:'HEAD'}).scope;
    for(const path of ['/new-feature/','/page.php'])assert.deepEqual(removed.pages.find(page=>page.path===path).expected,{before:true,after:false});
    assert.ok(removed.pages.some(page=>page.id==='home'),'Removing a route also checks navigation rendered by unchanged pages.');
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('HTTP navigation distinguishes reachable pages, removals, dead links and external redirects',async()=>{
  const server=createServer((request,response)=>{
    if(request.url==='/external')response.writeHead(302,{Location:'http://127.0.0.2:1/unavailable'}).end();
    else if(request.url==='/internal')response.writeHead(302,{Location:'/page'}).end();
    else if(request.url==='/loop')response.writeHead(302,{Location:'/loop'}).end();
    else if(request.url==='/page')response.writeHead(200,{'Content-Type':'text/html'}).end('<main>Page</main>');
    else response.writeHead(404).end();
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));const base=`http://127.0.0.1:${server.address().port}`;
  const request=async url=>{
    assert.equal(new URL(url).origin,base);const response=await fetch(url,{redirect:'manual'});await response.body?.cancel();
    return {status:response.status,location:response.headers.get('location')};
  };
  try {
    const external=await observeRoute(base+'/external',request);
    assert.equal(routeEvidence(undefined,external).kind,'redirect');assert.throws(()=>routeEvidence(true,external),/direct HTTP 200/);
    const internal=await observeRoute(base+'/internal',request);
    assert.throws(()=>routeEvidence(true,internal),/direct HTTP 200/);
    assert.equal(routeEvidence(false,internal).kind,'redirect');assert.equal(routeEvidence(true,internal,'before').kind,'redirect');
    await assert.doesNotReject(checkNavigation(base,['/internal'],['/page']));
    assert.equal(routeEvidence(false,{status:404}).kind,'absent');assert.throws(()=>routeEvidence(true,{status:404}),/direct HTTP 200/);
    assert.throws(()=>routeEvidence(false,{status:200},'after'),/Undeclared/);
    await assert.rejects(checkNavigation(base,['/missing'],[]),/HTTP 404/);await assert.rejects(checkNavigation(base,['/page'],[]),/no page declaration/);
    await assert.rejects(observeRoute(base+'/loop',request),/redirect loop/);
  }finally{await new Promise(done=>server.close(done));}
});

// A website-only registry must not require private Worker assets or headers.
test('website previews participate in operation scope without a private Worker',()=>{
 const root=mkdtempSync(join(tmpdir(),'rminte-website-demo-'));
 try{
  mkdirSync(join(root,'services/case-access'),{recursive:true});mkdirSync(join(root,'tests/browser/demos'),{recursive:true});
  writeFileSync(join(root,'services/case-access/resources.mjs'),"export const resources={'example':{demoUrl:'https://preview.example.invalid/'}};");
  const demos=readDemos(root);assert.equal(demos.length,1);assert.equal(demos[0].kind,'website');assert.deepEqual(demos[0].files,[]);assert.equal(demos[0].directory,undefined);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('official knowledge runtime and original corpus select offline checks without exposing HTML routes',()=>{
  for(const file of ['services/official-knowledge-mcp/.gitignore','services/official-knowledge-mcp/src/worker.ts','docs/official-knowledge/zh/product-overview.md']) {
    const scope=classify([{status:'M',paths:[file]}]);assert.equal(scope.knowledgeMcp,true);assert.equal(scope.pages.length,0);
  }
  for(const name of ['admin.md','root.md','network.md','security.zh.md','security.en.md'])assert.equal(classify([{status:'M',paths:['website/guides/content/'+name]}]).knowledgeMcp,true);
  for(const path of ['zh/quickstart.md','en/reference/temp.md','zh/reference/new-module.md','en/examples/new.js'])assert.equal(classify([{status:'M',paths:['website/guides/content/api/'+path]}]).knowledgeMcp,true);
  for(const language of ['ja','ko','es','fr'])assert.equal(classify([{status:'M',paths:[`website/guides/content/api/${language}/README.md`]}]).knowledgeMcp,false);
  for(const name of ['admin.ja.md','security.fr.md'])assert.equal(classify([{status:'M',paths:['website/guides/content/'+name]}]).knowledgeMcp,false);
  assert.equal(classify([{status:'M',paths:['docs/knowledge-mcp/README.md']}]).knowledgeMcp,false);
  assert.equal(classify([{status:'M',paths:['services/official-knowledge-mcp/wrangler.jsonc']}]).configurationFiles.length,1);
});
