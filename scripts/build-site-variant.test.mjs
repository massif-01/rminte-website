import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildSiteVariant, formatLanguageNamesLine, readVariants } from './build-site-variant.mjs';
import { checkPage, checkRobots, checkSitemap } from './check-seo.mjs';
import { footerPages } from '../website/scripts/footer-template.mjs';
import { englishPages, pages } from '../website/scripts/seo.mjs';

const response = new Response();

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

test('com source language dropdown order matches site-variants.json', () => {
  const source = readFileSync(new URL('../website/assets/i18n.js', import.meta.url), 'utf8');
  const expectedLine = formatLanguageNamesLine(readVariants().com.languageOrder);
  assert.ok(source.split('\n').includes(expectedLine), `Expected website/assets/i18n.js to contain: ${expectedLine}`);
});

test('buildSiteVariant rejects output directories overlapping source, repo internals, symlinks, or ancestor paths without deleting anything', () => {
  const unsafeTargets = ['.', '..', '/', 'website', 'website/assets', 'scripts', 'output'];
  for (const outDir of unsafeTargets) {
    assert.throws(() => buildSiteVariant({ target: 'cn', outDir }), /Refusing/, `Should reject unsafe outDir "${outDir}"`);
  }
  const linkContainer = mkdtempSync(join(tmpdir(), 'rminte-cn-symlink-'));
  try {
    const linkToAssets = join(linkContainer, 'assets-link');
    symlinkSync(new URL('../website/assets', import.meta.url), linkToAssets, 'dir');
    assert.throws(() => buildSiteVariant({ target: 'cn', outDir: linkToAssets }), /Refusing/, 'Should reject symlink pointing inside website source');
  } finally {
    rmSync(linkContainer, { recursive: true, force: true });
  }
  assert.equal(existsSync(new URL('../website/assets/i18n.js', import.meta.url)), true);
});

test('cn variant builds static output with CN domains, zh-first menu, static visitor-language, and intact copyright/emails', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'rminte-cn-variant-'));
  try {
    const { variant } = buildSiteVariant({ target: 'cn', outDir });
    assert.equal(variant.origin, 'https://rminte.cn');

    for (const excluded of ['_worker.js', '_routes.json', '_headers', 'scripts', 'locales', 'guides/content', 'privacy', 'DESIGN.md']) {
      assert.equal(existsSync(join(outDir, excluded)), false, `${excluded} should be excluded from cn output`);
    }

    const i18n = readFileSync(join(outDir, 'assets/i18n.js'), 'utf8');
    assert.match(i18n, /^  const names = \{ zh: '中文', en: 'EN', ja: '日本語', ko: '한국어', es: 'Español', fr: 'Français' \};$/m);
    assert.equal(readFileSync(join(outDir, 'visitor-language.js'), 'utf8'), 'window.RM_DEFAULT_LANG = "zh";\n');

    for (const page of [...Object.values(pages), ...Object.values(englishPages)]) {
      const html = readFileSync(join(outDir, page.file), 'utf8');
      checkPage(page, html, response, 'production', variant.origin);
    }
    checkSitemap(readFileSync(join(outDir, 'sitemap.xml'), 'utf8'), variant.origin);
    checkRobots(readFileSync(join(outDir, 'robots.txt'), 'utf8'), variant.origin);

    const downloadsHtml = readFileSync(join(outDir, 'downloads/index.html'), 'utf8');
    assert.ok(downloadsHtml.includes('https://downloads.rminte.cn/materials/'));
    assert.ok(downloadsHtml.includes('https://ota.rminte.cn/firmware'));
    const downloadsJs = readFileSync(join(outDir, 'assets/downloads.js'), 'utf8');
    assert.ok(downloadsJs.includes('https://ota.rminte.cn/release'));
    const guidesHtml = readFileSync(join(outDir, 'guides/index.html'), 'utf8');
    assert.ok(guidesHtml.includes('https://mcp.rminte.cn/mcp'));
    const searchIndex = readFileSync(join(outDir, 'guides/search-index.json'), 'utf8');
    assert.ok(searchIndex.includes('https://ota.rminte.cn'));

    for (const file of walk(outDir)) {
      if (!/\.(?:html|js|mjs|json|xml|txt)$/i.test(file)) continue;
      const content = readFileSync(file, 'utf8');
      assert.doesNotMatch(content, /https:\/\/(?:(?:www|downloads|ota|mcp)\.)?rminte\.com\b/, `Unexpected .com URL in ${file}`);
    }

    // Output root, subdirectories, and files must have deterministic web-readable permissions (0755 / 0644),
    // never retaining mkdtempSync's 0700 mode.
    assert.equal(statSync(outDir).mode & 0o777, 0o755, 'Output root directory must be 0755');
    function checkModes(dir) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        const mode = statSync(full).mode & 0o777;
        if (entry.isDirectory()) {
          assert.equal(mode, 0o755, `Directory must be 0755: ${full}`);
          checkModes(full);
        } else if (entry.isFile()) {
          assert.equal(mode, 0o644, `File must be 0644: ${full}`);
        }
      }
    }
    checkModes(outDir);

    const homeHtml = readFileSync(join(outDir, 'index.html'), 'utf8');
    for (const expected of ['mailto:sales@rminte.com', 'mailto:support@rminte.com', 'mailto:supply@rminte.com', 'mailto:press@rminte.com', '© 2026 泛灵（成都）人工智能科技有限公司及其关联公司']) {
      assert.ok(homeHtml.includes(expected), `Expected ${expected} to stay unchanged`);
    }

    assert.equal(homeHtml.includes('footer-filing'), false);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('cn variant renders static bottom filing bar across all standard footer pages when configured', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'rminte-cn-filing-'));
  try {
    const variants = readVariants();
    variants.cn.filing = {
      icp: '蜀ICP备00000000号-1',
      icpUrl: 'https://beian.miit.gov.cn/',
      mps: '川公网安备00000000000000号',
      mpsUrl: 'https://beian.mps.gov.cn/',
    };
    buildSiteVariant({ target: 'cn', outDir, variantsOverride: variants });

    const allFiles = [...footerPages, ...Object.values(englishPages).map(page => page.file)];
    for (const relFile of allFiles) {
      const html = readFileSync(join(outDir, relFile), 'utf8');
      assert.ok(!html.includes('href="/privacy/'), `${relFile}: international policy linked from cn site`);
      assert.ok(html.includes('<div class="footer-filing"'), `${relFile}: missing static .footer-filing`);
      assert.ok(html.includes('href="https://beian.miit.gov.cn/"'), `${relFile}: missing MIIT link`);
      assert.ok(html.includes('蜀ICP备00000000号-1'), `${relFile}: missing ICP text`);
      assert.ok(html.includes('href="https://beian.mps.gov.cn/"'), `${relFile}: missing MPS link`);
      assert.ok(html.includes('川公网安备00000000000000号'), `${relFile}: missing MPS text`);
      // Filing row sits inside .footer-brand > div below copyright, preserving bottom-baseline alignment.
      assert.ok(html.includes('</span>\n      <div class="footer-filing"'), `${relFile}: .footer-filing should sit inside .footer-brand below copyright`);
    }

    const enHome = readFileSync(join(outDir, 'en.html'), 'utf8');
    assert.ok(enHome.includes('All rights reserved.'), 'English search page keeps English footer copyright copy');
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

test('international privacy notice covers every site language and the survey link', () => {
  const site = new URL('../website/', import.meta.url);
  const read = file => readFileSync(new URL(file, site), 'utf8');
  const policy = lang => JSON.parse(read(`privacy/locales/${lang}.json`));
  const reference = policy('en').sections;
  for (const lang of readVariants().com.languageOrder) {
    const { contents, sections } = policy(lang);
    assert.ok(contents.trim() && Object.keys(sections)[0] === 'browsing', lang);
    assert.deepEqual(Object.keys(sections), Object.keys(reference), lang);
    for (const [id, paragraphs] of Object.entries(sections)) {
      assert.ok(paragraphs.length > 1 && paragraphs.every(p => p.trim()), `${lang}: ${id}`);
    }
    // Languages can spell out question counts and one-hour windows differently.
    const periods = { accounts: [24, 90, 15], partnerships: [12], loans: [90, 3, 6], 'open-day': [12] };
    for (const [id, expected] of Object.entries(periods)) {
      const numbers = sections[id].join(' ').match(/\d+/g)?.map(Number) || [];
      for (const value of expected) assert.ok(numbers.includes(value), `${lang}: ${id} missing ${value}`);
    }
    assert.ok(sections['open-day'].join(' ').includes('support@rminte.com'), lang);
    assert.ok(sections.rights.join(' ').includes('support@rminte.com'), lang);
  }
  for (const file of [...footerPages, 'privacy/index.html', ...Object.values(englishPages).map(p => p.file)]) {
    assert.match(read(file), /data-footer-text="privacy" href="\/privacy\/"/, file);
  }
});
