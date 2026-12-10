import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync,mkdtempSync,rmSync,cpSync} from 'node:fs';
import {dirname,resolve,extname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
import {parse} from 'parse5';
import postcss from 'postcss';
import {readJsonc} from './config.mjs';
import {navigationPath} from './routes.mjs';

export function markup(source) {
  const elements=[];
  function visit(node) {if(node.tagName) elements.push(node);for(const child of node.childNodes||[])visit(child);if(node.content)visit(node.content);}
  visit(parse(source));return elements;
}
const assetRoot=file=>file.match(/^(services\/case-demos\/cases\/[a-z0-9-]+\/public)\//)?.[1]||'website';
const attr=(node,key)=>node.attrs?.find(a=>a.name===key)?.value;
function navigationURL(file,reference) {
  if(!file.startsWith('website/')||!reference||reference.startsWith('#'))return null;
  return navigationPath(reference,new URL('/'+file.slice('website/'.length),'https://ci.invalid'));
}

export function resourceFile(root,from,reference,{navigation=false}={}) {
  if(!reference||/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(reference)) return null;
  const directory=assetRoot(from),base=resolve(root,directory);
  const url=new URL(reference,new URL('/'+from.slice(directory.length+1),'https://ci.invalid'));
  if(url.pathname==='/visitor-language.js'||url.pathname.startsWith('/api/')) return null;
  if(navigation)return null; // Navigation is an HTTP contract, independent of the URL's suffix or producer.
  let file=resolve(base,'.'+decodeURIComponent(url.pathname));
  if(file!==base&&!file.startsWith(base+'/'))throw new Error(`${from}: reference outside deployed assets: ${reference}`);
  if(existsSync(file)&&statSync(file).isDirectory())file=join(file,'index.html');
  if(!existsSync(file)&&!extname(file))file+='.html';
  if(!existsSync(file))throw new Error(`${from}: missing local resource ${reference}`);
  return file;
}

export function syntax(source,file,type='classic') {
  if(type==='json'){JSON.parse(source);return;}
  try {execFileSync(process.execPath,['--check',`--input-type=${type==='module'?'module':'commonjs'}`],{input:source,encoding:'utf8',stdio:['pipe','pipe','pipe']});}
  catch(e){throw new Error(`${file}: ${e.stderr||e.message}`);}
}

export function checkHtml(root,file) {
  const source=readFileSync(join(root,file),'utf8'),navigation=new Set();
  for(const node of markup(source)) {
    for(const key of ['src','href','poster']) {
      const reference=attr(node,key),link=key==='href'&&['a','area'].includes(node.tagName);
      resourceFile(root,file,reference,{navigation:link});
      const target=link&&navigationURL(file,reference);if(target)navigation.add(target);
    }
    if(node.tagName==='script'&&!attr(node,'src')) {
      const type=attr(node,'type');const body=(node.childNodes||[]).map(child=>child.value||'').join('');
      if(type==='application/ld+json'||type==='application/json') syntax(body,file,'json');
      else if(!type||type==='text/javascript'||type==='module')syntax(body,file,type==='module'?'module':'classic');
    }
    if(node.tagName==='style')postcss.parse((node.childNodes||[]).map(child=>child.value||'').join(''),{from:file});
    if(attr(node,'style'))postcss.parse(`x{${attr(node,'style')}}`,{from:file});
    const prefix=attr(node,'data-frame-prefix');
    if(prefix) {
      const ext=attr(node,'data-frame-ext')||'.jpg';
      const pad=Number(attr(node,'data-frame-pad'))||3;
      const count=Number(attr(node,'data-frame-count'))||120;
      resourceFile(root,file,prefix+String(1).padStart(pad,'0')+ext);
      resourceFile(root,file,prefix+String(count).padStart(pad,'0')+ext);
    }
  }
  return [...navigation];
}

export function checkCss(root,file) {
  const css=readFileSync(join(root,file),'utf8');postcss.parse(css,{from:file});
  for(const match of css.matchAll(/url\(\s*(['"]?)([^)'"\s]+)\1\s*\)/g))resourceFile(root,file,match[2]);
}

const sharedAssets = new Set([
  '/assets/brand.css', '/assets/styles.css', '/assets/navigation.css', '/assets/footer.css', '/assets/guides.css',
  '/assets/case-ui.css', '/assets/i18n.js', '/assets/site-data.js', '/assets/open-day-current.js',
  '/assets/fonts/noto-sans-sc.css', '/assets/translations/'
]);

export function checkSharedAssetVersions(root) {
  const site = 'https://rminte.com';
  const observed = new Map();
  function check(reference, file) {
    if (!reference) return;
    const from = file.startsWith('website/') ? file.slice('website'.length) : '/';
    const url = new URL(reference, site + from);
    if (url.origin !== site || !sharedAssets.has(url.pathname)) return;
    const version = url.searchParams.get('v');
    assert.ok(version, `${file}: missing ?v= for ${url.pathname}`);
    const first = observed.get(url.pathname);
    if (first) assert.equal(version, first.version, `${url.pathname}: ${first.file} uses ${first.version}, ${file} uses ${version}`);
    else observed.set(url.pathname, {version, file});
  }
  function checkDynamic(source, file) {
    // The bootstrap and the two standalone clients load a literal Noto stylesheet URL.
    for (const [, reference] of source.matchAll(/['"]((?:https:\/\/rminte\.com)?[./]*assets\/fonts\/noto-sans-sc\.css[^'"]*)['"]/g)) {
      check(reference, file);
    }
    const catalog = source.match(/RM_CATALOG\s*=\s*\{\s*base:\s*up\s*\+\s*['"]assets\/translations\/['"]\s*,\s*v:\s*['"]([^'"]*)['"]/);
    if (catalog) check('/assets/translations/?v=' + catalog[1], file);
  }

  for (const relative of readdirSync(join(root, 'website'), {recursive:true}).sort()) {
    if (!relative.endsWith('.html') || relative.startsWith('tianshanos-demo/')) continue;
    const file = 'website/' + relative;
    for (const node of markup(readFileSync(join(root, file), 'utf8'))) {
      if (node.tagName === 'link') check(attr(node, 'href'), file);
      else if (node.tagName === 'script') {
        check(attr(node, 'src'), file);
        checkDynamic((node.childNodes || []).map(child => child.value || '').join(''), file);
      }
    }
  }
  const siteStyles = 'website/assets/styles.css';
  if (existsSync(join(root, siteStyles))) {
    postcss.parse(readFileSync(join(root, siteStyles), 'utf8')).walkAtRules('import', rule => {
      const reference = rule.params.match(/^url\(\s*(['"]?)([^)'"\s]+)\1\s*\)/)?.[2]
        ?? rule.params.match(/^(['"])(.*?)\1/)?.[2];
      check(reference, siteStyles);
    });
  }
  for (const file of ['website/tools/emoji2pixel/ui.js', 'services/tianshanos-ota/src/page.js', 'services/tianshanos-ota/src/browser.js']) {
    if (existsSync(join(root, file))) checkDynamic(readFileSync(join(root, file), 'utf8'), file);
  }
}

export function checkOfficialKnowledgeAssets(root) {
  const dir = join(root, 'docs/official-knowledge');
  if (!existsSync(dir)) return;
  const websiteRoot = resolve(root, 'website');
  for (const rel of readdirSync(dir, { recursive: true }).sort()) {
    if (!rel.endsWith('.md') && !rel.endsWith('.json')) continue;
    const file = 'docs/official-knowledge/' + rel;
    const source = readFileSync(join(root, file), 'utf8');
    for (const match of source.matchAll(/https:\/\/rminte\.com(\/assets\/[^\s)"'<>]+)/g)) {
      const cleanPath = match[1].replace(/[.,;:]+$/, '');
      const url = new URL(cleanPath, 'https://rminte.com');
      const target = resolve(websiteRoot, '.' + decodeURIComponent(url.pathname));
      if (!target.startsWith(websiteRoot + '/') || !existsSync(target)) {
        throw new Error(`${file}: missing production asset referenced by official knowledge: ${match[0]}`);
      }
    }
  }
}

function canonicalNavTarget(reference, pagePath = '/') {
  const url = new URL(reference, 'https://rminte.com' + pagePath);
  let pathname = url.pathname.replace(/\/(?:index|en)\.html$|\/en$/, '/');
  if (!pathname.endsWith('/') && !extname(pathname)) pathname += '/';
  if (pathname === '/' && url.hash) return '/' + url.hash;
  return pathname;
}

function classTokens(node) {
  return (attr(node, 'class') || '').trim().split(/\s+/).filter(Boolean);
}

function collectAnchors(node, out = []) {
  for (const child of node.childNodes || []) {
    if (child.tagName === 'a') out.push(child);
    else collectAnchors(child, out);
  }
  return out;
}

export function checkNavigationConsistency(root) {
  const siteDataPath = join(root, 'website/assets/site-data.js');
  if (!existsSync(siteDataPath)) return;
  const siteCtx = { window: {} };
  runInNewContext(readFileSync(siteDataPath, 'utf8'), siteCtx);
  const rawNav = siteCtx.window.RM_SOFT?.nav;
  assert.ok(Array.isArray(rawNav) && rawNav.length > 0, 'website/assets/site-data.js: expected non-empty RM_SOFT.nav');
  const expected = Array.from(rawNav, ([id, , options]) => ({
    target: canonicalNavTarget(options?.href || ('#' + id), '/'),
    className: options?.className || null
  }));
  const expectedTargets = expected.map(item => item.target);

  for (const relative of readdirSync(join(root, 'website'), { recursive: true }).sort()) {
    if (!relative.endsWith('.html') || relative.startsWith('tianshanos-demo/')) continue;
    const file = 'website/' + relative;
    const pagePath = '/' + relative;
    const nodes = markup(readFileSync(join(root, file), 'utf8'));
    const desktopNav = nodes.find(node => node.tagName === 'nav' && classTokens(node).includes('nav-island'));
    const mobileNav = nodes.find(node => node.tagName === 'nav' && classTokens(node).includes('mobile-links'));
    if (!desktopNav && !mobileNav) continue;
    assert.ok(desktopNav && mobileNav, `${file}: expected both .nav-island and .mobile-links navigation containers`);

    const desktopLinks = collectAnchors(desktopNav);
    const mobileLinks = collectAnchors(mobileNav);
    if (file === 'website/index.html' && desktopLinks.length === 0 && mobileLinks.length === 0) continue;

    for (const [label, links] of [['desktop (.nav-island)', desktopLinks], ['mobile (.mobile-links)', mobileLinks]]) {
      const actualTargets = links.map(link => canonicalNavTarget(attr(link, 'href') || '', pagePath));
      assert.deepEqual(actualTargets, expectedTargets, `${file} ${label} navigation targets diverge from website/assets/site-data.js`);
      expected.forEach((item, index) => {
        if (item.className) {
          assert.ok(classTokens(links[index]).includes(item.className), `${file} ${label} item ${index + 1} (${item.target}) is missing required class "${item.className}"`);
        }
      });
    }
    const desktopCurrent = desktopLinks.findIndex(link => attr(link, 'aria-current') === 'page');
    const mobileCurrent = mobileLinks.findIndex(link => attr(link, 'aria-current') === 'page');
    assert.equal(mobileCurrent, desktopCurrent, `${file}: desktop and mobile aria-current="page" nav items do not match`);
  }

  const otaPagePath = join(root, 'services/tianshanos-ota/src/page.js');
  if (existsSync(otaPagePath)) {
    const source = readFileSync(otaPagePath, 'utf8');
    const match = source.match(/(?:export\s+)?const\s+navigation\s*=\s*(\[[\s\S]*?\]);/);
    assert.ok(match, 'services/tianshanos-ota/src/page.js: could not locate navigation array');
    const otaNav = Array.from(runInNewContext(`(${match[1]})`, {}));
    const otaTargets = otaNav.map(([, path]) => canonicalNavTarget(path, '/'));
    assert.deepEqual(otaTargets, expectedTargets, 'services/tianshanos-ota/src/page.js navigation targets diverge from website/assets/site-data.js');
    expected.forEach((item, index) => {
      if (item.className) {
        const classes = String(otaNav[index][2] || '').trim().split(/\s+/).filter(Boolean);
        assert.ok(classes.includes(item.className), `services/tianshanos-ota/src/page.js item ${index + 1} (${item.target}) is missing required class "${item.className}"`);
      }
    });

    const otaTranslationsPath = join(root, 'services/tianshanos-ota/src/translations.js');
    if (existsSync(otaTranslationsPath)) {
      const tSource = readFileSync(otaTranslationsPath, 'utf8')
        .replace(/^export\s+const\s+/gm, 'const ')
        .replace(/^export\s+function\s+/gm, 'function ');
      const tCtx = {};
      runInNewContext(tSource + '\nthis.__translations = translations;', tCtx);
      const translations = tCtx.__translations;
      for (const lang of ['zh', 'en', 'ja', 'ko', 'es', 'fr']) {
        assert.ok(translations?.[lang], `services/tianshanos-ota/src/translations.js: missing locale "${lang}"`);
        for (const [key] of otaNav) {
          assert.ok(typeof translations[lang][key] === 'string' && translations[lang][key].trim().length > 0, `services/tianshanos-ota/src/translations.js: missing "${key}" in locale "${lang}"`);
        }
      }
    }
  }
}

export function staticChecks(root,scope) {
  checkSharedAssetVersions(root);
  checkOfficialKnowledgeAssets(root);
  checkNavigationConsistency(root);
  const files=new Set(scope.files.filter(file=>existsSync(join(root,file)))),navigation=new Set();
  const sourcePages=scope.pages.filter(page=>page.file&&page.sourceExists?.after!==false);
  for(const page of sourcePages)files.add(page.file);
  for(const page of sourcePages) {
    for(const node of markup(readFileSync(join(root,page.file),'utf8'))) {
      for(const key of ['src','href']) {
        const target=resourceFile(root,page.file,attr(node,key),{navigation:key==='href'&&['a','area'].includes(node.tagName)});
        if(target&&/\.(?:js|mjs|css|json)$/.test(target))files.add(target.slice(root.length+1));
      }
    }
  }
  for(const file of scope.navigationFiles||[])for(const node of markup(readFileSync(join(root,file),'utf8')))if(['a','area'].includes(node.tagName)) {
    const target=navigationURL(file,attr(node,'href'));if(target)navigation.add(target);
  }
  let checked=0;
  for(const file of [...files].sort()) {
    if(/\.html?$/i.test(file))for(const link of checkHtml(root,file))navigation.add(link);
    else if(file.endsWith('.css'))checkCss(root,file);
    else if(/\.(?:js|mjs|cjs)$/.test(file)) {
      const source=readFileSync(join(root,file),'utf8');
      syntax(source,file,file.endsWith('.cjs')?'classic':'module');
    }
    else if(file.endsWith('.json'))syntax(readFileSync(join(root,file),'utf8'),file,'json');
    else if(/\.jsonc$/i.test(file))readJsonc(root,file);
    else if(file.endsWith('.md')) {
      const source=readFileSync(join(root,file),'utf8');
      for(const link of source.matchAll(/\]\(([^)]+)\)/g)) {
        const reference=link[1].replace(/^<|>$/g,'').split('#')[0];
        if(!reference||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference))continue;
        if(!existsSync(resolve(dirname(join(root,file)),decodeURIComponent(reference))))throw new Error(`${file}: missing document link ${reference}`);
      }
    }
    else continue;
    checked++;
  }
  return {checked,navigation:[...navigation].sort()};
}

export function generatedCheck(root,script,outputs) {
  const temporary=mkdtempSync(join(tmpdir(),'rminte-generated-'));
  try {
    cpSync(join(root,'website'),join(temporary,'website'),{recursive:true});
    execFileSync(process.execPath,[script],{cwd:temporary,encoding:'utf8',stdio:'pipe'});
    for(const file of outputs)if(!readFileSync(join(root,file)).equals(readFileSync(join(temporary,file))))throw new Error(`${file}: stale generated output; run node ${script}`);
    return {outputs:outputs.length};
  } finally {rmSync(temporary,{recursive:true,force:true});}
}
