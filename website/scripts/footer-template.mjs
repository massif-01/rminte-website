import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Read the same copy used by footer.js; static HTML must not carry another text source.
const context={window:{}};
runInNewContext(readFileSync(new URL('../assets/site-data.js',import.meta.url),'utf8'),context);
const ui=context.window.RM_SOFT.ui.zh;
function markedText(key) {
  return ui[key].split(/(RMinte(?:\s+AI\b)?|RM-01)/g).map(part=>{
    const text=part.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    return /^(RMinte(?:\s+AI\b)?|RM-01)$/.test(part)?`<span class="rm-mark">${text}</span>`:text;
  }).join('');
}

// Static HTML source for the main site footer and its contact panel.
// Keep placement in each page; all internal markup is generated here.
export const footerPages = [
  'index.html', 'open-day/index.html', 'open-day/feedback/index.html', 'gallery/index.html', 'models/index.html', 'cases/index.html',
  'downloads/index.html', 'about/index.html', 'guides/index.html',
  'guides/admin.html', 'guides/root.html', 'guides/security.html', 'guides/network.html',
  'guides/api.html', 'guides/warranty.html', 'guides/care.html',
  'tools/emoji2pixel/index.html'
];
export const comFooterPages = [...footerPages, 'privacy/index.html'];
export const guidePages = footerPages.filter(page => /^guides\/(admin|root|security|network|api)\.html$/.test(page));

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function renderFilingRow(assetPrefix, filing) {
  const items = [];
  const icp = filing?.icp?.trim();
  const mps = filing?.mps?.trim();
  const mpsIcon = filing?.mpsIcon?.trim();
  if (icp) {
    const href = escapeHtml(filing.icpUrl || 'https://beian.miit.gov.cn/');
    items.push(`<a class="footer-filing-link" href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(icp)}</a>`);
  }
  if (mps) {
    const href = escapeHtml(filing.mpsUrl || 'https://beian.mps.gov.cn/');
    const badge = mpsIcon
      ? `<img class="footer-filing-badge" src="${escapeHtml(assetPrefix + mpsIcon)}" width="14" height="14" alt="" aria-hidden="true">`
      : '';
    items.push(`<a class="footer-filing-link footer-filing-mps" href="${href}" target="_blank" rel="noopener noreferrer">${badge}<span>${escapeHtml(mps)}</span></a>`);
  }
  if (!items.length) return '';
  return `\n      <div class="footer-filing" aria-label="备案信息">${items.join('<span class="footer-filing-sep" aria-hidden="true">·</span>')}</div>`;
}

export function renderFooter(assetPrefix, { filing, lang = 'zh', target = 'com' } = {}) {
  const copy = context.window.RM_SOFT.ui[lang] || ui;
  const localizedMarked = key => copy[key].split(/(RMinte(?:\s+AI\b)?|RM-01)/g).map(part => {
    const text = part.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return /^(RMinte(?:\s+AI\b)?|RM-01)$/.test(part) ? `<span class="rm-mark">${text}</span>` : text;
  }).join('');
  const copyright = `<span data-footer-text="copyright">${localizedMarked('copyright')}</span>`;
  const legal = target === 'com'
    ? `<span>${copyright} <a class="footer-privacy" data-footer-text="privacy" href="/privacy/">${localizedMarked('privacy')}</a></span>`
    : copyright;
  return `<!-- shared-footer:start -->
<footer class="footer footer--standard" role="contentinfo">
  <div class="footer-inner">
    <div class="footer-brand">
      <img src="${assetPrefix}assets/images/logo-white.svg" alt="RMinte">
      <div>
      <p data-footer-text="footer">${localizedMarked('footer')}</p>
      ${legal}${renderFilingRow(assetPrefix, filing)}
      </div>
    </div>
    <a class="inception-membership" href="https://www.nvidia.com/en-us/startups/" target="_blank" rel="noopener noreferrer">
      <span class="inception-logo"><img src="${assetPrefix}assets/images/nvidia-inception-white.png" width="1221" height="662" alt="NVIDIA Inception Program"></span>
    </a>
    <div class="footer-actions">
      <button class="footer-contact" type="button" aria-expanded="false" aria-controls="contactPopover" data-contact-toggle>
        <span data-footer-text="contactButton">${localizedMarked('contactButton')}</span>
        <svg class="footer-contact-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7M7 7h10v10"/></svg>
      </button>
      <button class="footer-account footer-icon-link" type="button" aria-label="授权登录" aria-expanded="false" data-account-toggle>
        <svg class="footer-account-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8.25" r="3.75"/><path d="M5 19.75c0-3.45 3.13-5.75 7-5.75s7 2.3 7 5.75"/></svg>
        <span class="footer-account-dot" aria-hidden="true"></span>
      </button>
      <span class="footer-divider" aria-hidden="true"></span>
      <a class="footer-github footer-icon-link" href="https://github.com/RMinte" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
        <svg class="github" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true" focusable="false" style="display:inline-block;width:18px;height:18px;flex:none;vertical-align:middle"><path d="M12 0c6.63 0 12 5.276 12 11.79-.001 5.067-3.29 9.567-8.175 11.187-.6.118-.825-.25-.825-.56 0-.398.015-1.665.015-3.242 0-1.105-.375-1.813-.81-2.181 2.67-.295 5.475-1.297 5.475-5.822 0-1.297-.465-2.344-1.23-3.169.12-.295.54-1.503-.12-3.125 0 0-1.005-.324-3.3 1.209a11.32 11.32 0 00-3-.398c-1.02 0-2.04.133-3 .398-2.295-1.518-3.3-1.209-3.3-1.209-.66 1.622-.24 2.83-.12 3.125-.765.825-1.23 1.887-1.23 3.169 0 4.51 2.79 5.527 5.46 5.822-.345.294-.66.81-.765 1.577-.69.31-2.415.81-3.495-.973-.225-.354-.9-1.223-1.845-1.209-1.005.015-.405.56.015.781.51.28 1.095 1.327 1.23 1.666.24.663 1.02 1.93 4.035 1.385 0 .988.015 1.916.015 2.196 0 .31-.225.664-.825.56C3.303 21.374-.003 16.867 0 11.791 0 5.276 5.37 0 12 0z"/></svg>
      </a>
      <a class="footer-x footer-icon-link" href="https://x.com/rminteai" target="_blank" rel="noopener noreferrer" aria-label="X (@rminteai)">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
      </a>
    </div>
  </div>
</footer>
<!-- shared-footer:end -->`;
}

export function renderContactPanel() {
  return `<!-- shared-contact:start -->
<div class="contact-popover" id="contactPopover" role="dialog" aria-labelledby="contactTitle" aria-hidden="true" data-contact-popover>
  <div class="contact-card" data-bevel>
    <div class="contact-card-core">
      <div class="contact-top">
        <div>

          <h2 id="contactTitle" data-footer-text="contactTitle">${markedText('contactTitle')}</h2>
        </div>
        <button class="contact-close" type="button" aria-label="关闭" data-contact-close data-i18n-aria-label-zh="关闭" data-i18n-aria-label-en="Close"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;flex-shrink:0;pointer-events:none" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </div>
      <div class="contact-links">
        <a href="mailto:sales@rminte.com">
          <span data-footer-text="salesContact">${markedText('salesContact')}</span>
          <strong>sales@rminte.com</strong><svg class="contact-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </a>
        <a href="mailto:support@rminte.com">
          <span data-footer-text="supportContact">${markedText('supportContact')}</span>
          <strong>support@rminte.com</strong><svg class="contact-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </a>
        <a href="mailto:supply@rminte.com">
          <span data-footer-text="manufacturingContact">${markedText('manufacturingContact')}</span>
          <strong>supply@rminte.com</strong><svg class="contact-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </a>
        <a href="mailto:press@rminte.com">
          <span data-footer-text="pressContact">${markedText('pressContact')}</span>
          <strong>press@rminte.com</strong><svg class="contact-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </a>
        <a href="https://github.com/orgs/RMinte/discussions" target="_blank" rel="noopener noreferrer">
          <span data-footer-text="communityContact">${markedText('communityContact')}</span>
          <strong>GitHub Discussions</strong><svg class="contact-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </a>
        <a href="/sample-loan/#apply" data-sample-loan-open>
          <span data-footer-text="sampleLoan">${markedText('sampleLoan')}</span>
          <strong data-footer-text="sampleApply">${markedText('sampleApply')}</strong><svg class="contact-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </a>
      </div>
      <div class="contact-load-error" data-sample-load-error role="alert" hidden>
        <p data-footer-text="sampleLoadError">${markedText('sampleLoadError')}</p>
        <button class="ghost-button" type="button" data-sample-reload data-footer-text="sampleReload">${markedText('sampleReload')}</button>
      </div>
    </div>
  </div>
</div>
<!-- shared-contact:end -->`;
}
