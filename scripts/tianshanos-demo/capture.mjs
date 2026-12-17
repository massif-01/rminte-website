// Capture the native dashboard for the first paint while its runtime downloads.
// Run against a local server rooted at website/ after building the demo.
import {writeFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:8000');
if (!['127.0.0.1', 'localhost'].includes(origin.hostname)) {
  throw new Error('Use a local demo server');
}
const browser = await chromium.launch();
try {
  for (const language of ['en', 'zh']) {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
    await page.clock.setFixedTime(new Date('2026-12-18T02:00:00+08:00'));
    await page.goto(new URL('/tianshanos-demo/interface.html?lang=' + language, origin).href);
    await page.locator('#quick-action-model-0 .service-lamp[data-state=ready]').waitFor();
    await page.waitForFunction(() => document.querySelector('#voltage')?.textContent === '28.0 V');
    const markup = await page.locator('#page-content > .page-system').evaluate(node => {
      const snapshot = node.cloneNode(true);
      snapshot.removeAttribute('id');
      snapshot.querySelectorAll('.loading, .modal, .page-error, .led-grid').forEach(element => element.remove());
      for (const element of snapshot.querySelectorAll('*')) {
        for (const attr of [...element.attributes]) {
          if (/^on|^data-(?!i18n)|^tabindex$/.test(attr.name)) element.removeAttribute(attr.name);
        }
      }
      // Keep the first two dashboard rows. The complete native page replaces
      // these cards once its scripts and selected language have arrived.
      snapshot.querySelector('#system-led-cc-btn')?.closest('.card').remove();
      return snapshot.outerHTML.replace(/>\s+</g, '><').trim();
    });
    await writeFile(new URL('./dashboard-' + language + '.html', import.meta.url), markup + '\n');
    await page.close();
  }
} finally {
  await browser.close();
}
