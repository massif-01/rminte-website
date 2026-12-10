import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { readWorkerPages } from '../../../scripts/ci/pages.mjs';
import { CURRENT_KEY, snapshotKey } from '../src/releases.js';

const root = process.cwd();
const snapshot = '42-aaaaaaaaaaaa-bbbbbbbbbbbb';
const release = {
  snapshot, tag: 'v0.7.0', version: '0.7.0+fixture',
  firmware: { name: 'TianshanOS.bin', size: 2260848 },
  www: { name: 'www.bin', size: 3145728 }
};
const source = {
  id: 42, tag_name: release.tag, body: '# TianshanOS v0.7.0\n\n## Original\n\n- **原文**\n\n' + 'Details.\n\n'.repeat(32)
};

test('the Wrangler-built OTA page copies its address and opens matching notes in all six languages', { timeout: 90000 }, async t => {
  const bundle = await mkdtemp(join(tmpdir(), 'rminte-ota-browser-'));
  t.after(() => rm(bundle, { recursive: true, force: true }));
  execFileSync(process.execPath, [
    'node_modules/wrangler/bin/wrangler.js', 'deploy', '--dry-run',
    '--config', 'services/tianshanos-ota/wrangler.jsonc', '--outdir', bundle
  ], { cwd: root, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, timeout: 30000 });
  const { default: worker } = await import(pathToFileURL(join(bundle, 'index.js')).href);

  const routes = readWorkerPages(root).filter(route => route.runtime === 'ota');
  assert.deepEqual(routes.map(route => route.path), ['/']);
  const records = new Map([[CURRENT_KEY, release], [snapshotKey(snapshot), release]]);
  const env = { DOWNLOADS: { get: async key => records.has(key) ? { json: async () => structuredClone(records.get(key)) } : null } };
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, 'https://api.github.com/repos/RMinte/TianshanOS/releases/42');
    return ++calls === 1 ? Response.json({}, { status: 503 }) : Response.json(source);
  });
  const server = createServer(async (req, res) => {
    const response = await worker.fetch(new Request(new URL(req.url, 'http://' + req.headers.host), { headers: req.headers }), env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(done => server.close(done)));
  const browser = await chromium.launch();
  t.after(() => browser.close());

  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
  const scriptErrors = [];
  page.on('pageerror', error => scriptErrors.push(error.message));
  await page.route('https://**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === 'rminte.com' && url.pathname.startsWith('/assets/')
      ? route.fulfill({ path: resolve(root, 'website' + url.pathname), headers: { 'Access-Control-Allow-Origin': '*' } })
      : route.fulfill({ contentType: 'text/css', body: '' });
  });
  const url = 'http://127.0.0.1:' + server.address().port + routes[0].path;
  const result = await page.goto(url + '?lang=zh');
  assert.equal(result.status(), 200);
  assert.deepEqual(scriptErrors, [], 'Browser scripts emitted by the Wrangler bundle must initialize');
  await page.evaluate(() => document.fonts.ready);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin });
  await page.locator('#copyButton').click();
  await expect(page.locator('#copyFeedback')).toHaveText('已复制');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), new URL(url).origin);
  const picker = page.locator('[data-ota-language]');
  const entry = page.locator('#releaseNotesTrigger');
  const dialog = page.locator('#releaseNotes');
  const close = page.locator('#releaseNotesClose');
  await expect(page.locator('.nav-island a')).toHaveCount(7);
  await expect(page.locator('.nav-island a[aria-current="page"]')).toHaveText('支持');
  const chevron = picker.locator('svg');
  await expect(chevron).toHaveCSS('transition-property', 'none');
  await expect(picker).toHaveCSS('transition-property', 'none');
  await picker.hover();
  await expect(picker).toHaveCSS('transform', 'none');
  await picker.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitemradio')).toHaveCount(6);
  await expect(page.locator('.language-options')).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await expect(picker).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(chevron).toHaveCSS('transition-property', 'transform');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  const labels = {
    zh: ['zh-CN', '阅读更新说明', '更新说明', '关闭', '我们', '联系我们'],
    en: ['en', 'Read release notes', 'Release notes', 'Close', 'About', 'Contact'],
    ja: ['ja', '更新内容を読む', '更新内容', '閉じる', '私たち', 'お問い合わせ'],
    ko: ['ko', '릴리스 노트 읽기', '릴리스 노트', '닫기', '소개', '문의'],
    es: ['es-ES', 'Leer notas de la versión', 'Notas de la versión', 'Cerrar', 'Nosotros', 'Contacto'],
    fr: ['fr-FR', 'Lire les notes de version', 'Notes de version', 'Fermer', 'À propos', 'Contact']
  };
  const membership = page.locator('.footer.footer--standard .inception-membership');
  await expect(membership).toHaveCount(1);
  await expect(membership).toHaveAttribute('href', 'https://www.nvidia.com/en-us/startups/');
  await expect(membership.locator('img')).toHaveJSProperty('naturalWidth', 1221);
  const desktopMark = await membership.locator('.inception-logo').boundingBox();
  assert.equal(desktopMark.width, 96);
  assert.equal(desktopMark.height, 34);
  await expect(page.locator('.footer .footer-github')).toHaveAttribute('href', 'https://github.com/RMinte');
  await expect(page.locator('.footer .footer-x')).toHaveAttribute('href', 'https://x.com/rminteai');

  const contact = page.locator('[data-contact-toggle]');
  const contactPopover = page.locator('[data-contact-popover]');
  for (const [lang, [locale, read, title, closeLabel, about, contactLabel]] of Object.entries(labels)) {
    await picker.click();
    await page.locator('[data-language="' + lang + '"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('#otaGuide')).toHaveAttribute('href', 'https://rminte.com/guides/admin#' + lang + '-section-43');
    await expect(page.locator('.nav-island a').last()).toHaveText(about);
    await expect(contact.locator('[data-ota-footer-text="contactButton"]')).toHaveText(contactLabel);
    await expect(page.locator('.footer .footer-account')).toHaveAttribute('href', 'https://rminte.com/?lang=' + lang + '#login');
    await expect(entry).toHaveText(read);
    await entry.click();
    await expect(dialog.getByRole('heading', { name: title })).toBeVisible();
    await expect(close).toHaveAccessibleName(closeLabel);
    if (lang === 'zh') {
      await expect(dialog.getByText('暂时无法加载更新说明。')).toBeVisible();
      await dialog.getByRole('button', { name: '重试' }).click();
    }
    await expect(dialog.locator('article strong')).toHaveText('原文');
    await expect(dialog.locator('article h3')).toHaveText('Original');
    await expect(close).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(entry).toBeFocused();
  }
  await contact.scrollIntoViewIfNeeded();
  await contact.click();
  await expect(contactPopover).toHaveAttribute('aria-hidden', 'false');
  await expect(contactPopover.locator('a[href^="mailto:"]').first()).toBeVisible();
  await expect(contactPopover.locator('a[href*="sample-loan"]')).toHaveAttribute('href', 'https://rminte.com/sample-loan/?lang=fr#apply');
  await page.keyboard.press('Escape');
  await expect(contactPopover).toHaveAttribute('aria-hidden', 'true');
  await expect(contact).toBeFocused();
  assert.equal(calls, 2, 'Changing the UI language preserves the loaded release notes');

  await page.setViewportSize({ width: 320, height: 700 });
  const mobileMark = await membership.locator('.inception-logo').boundingBox();
  assert.equal(mobileMark.width, 74);
  assert.equal(mobileMark.height, 26);
  const menu = page.locator('#serviceMenu');
  const menuButton = page.locator('[data-service-menu]');
  await expect(menuButton).toHaveCSS('transition-property', 'none');
  await expect(menuButton.locator('span').first()).toHaveCSS('transition-property', 'none');
  await menuButton.click();
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS('transition-property', 'none');
  await expect(menu.getByRole('link')).toHaveCount(7);
  await expect(menu.locator('a[aria-current="page"]')).toHaveText('Assistance');
  await expect(menu.getByRole('link', { name: 'À propos' })).toHaveAttribute('href', 'https://rminte.com/about/?lang=fr');
  await expect(menu.getByRole('button', { name: 'Fermer' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menuButton).toBeFocused();
  await entry.click();
  const size = await dialog.boundingBox();
  assert.equal(size.x, 16);
  assert.equal(size.width, 288);
  await close.click();
  await expect(entry).toBeFocused();
  assert.deepEqual(scriptErrors, []);
});
