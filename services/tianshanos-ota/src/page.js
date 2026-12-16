import { brandCSS, brandLogo, footerCSS, footerTranslations, i18nJS, navigationCSS, navigationJS, otaBrowserJS } from './brand.generated.js';
import { pageCSS } from './page-styles.js';
import { localeCodes, translations } from './translations.js';

const site = 'https://rminte.com';
export const navigation = [
  ['openDay', '/open-day/', 'nav-open-day'],
  ['gallery', '/gallery/'], ['models', '/models/'], ['product', '/#cartridge', 'rm-mark'],
  ['cases', '/cases/'], ['guides', '/guides/', 'active', true], ['about', '/about/']
];

const svg = (path, size = 14) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
const arrow = svg('M7 17 17 7M8 7h9v9');
const documentIcon = svg('M13 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9zM13 3v6h6M9 13h6m-6 4h6');
const closeIcon = svg('m6 6 12 12M18 6 6 18', 20);
const copyIcon = "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"9\" y=\"9\" width=\"11\" height=\"11\" rx=\"2\"/><path d=\"M5 15V6a2 2 0 0 1 2-2h9\"/></svg>";
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const markedText = value => String(value).split(/(RMinte(?:\s+AI\b)?|RM-01)/g).map(part => {
  const safe = escape(part);
  return /^(RMinte(?:\s+AI\b)?|RM-01)$/.test(part) ? `<span class="rm-mark">${safe}</span>` : safe;
}).join('');
const scriptData = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const contactArrow = '<svg class="contact-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>';

export function homePage(origin, lang, release) {
  const copy = translations[lang];
  const footerCopy = footerTranslations[lang];
  const currentYear = String(Math.max(2026, new Date().getFullYear()));
  const text = key => `data-ota-text="${key}">${escape(copy[key])}`;
  const footerText = key => {
    const raw = key === 'footer' ? footerCopy[key].replace(/\b2026\b/, currentYear) : footerCopy[key];
    return `data-ota-footer-text="${key}">${markedText(raw)}`;
  };
  const label = key => `data-ota-label="${key}" aria-label="${escape(copy[key])}"`;
  const siteLink = path => {
    const url = new URL(path, site);
    url.searchParams.set('lang', lang);
    return url.href;
  };
  const navLinks = navigation.map(([key, path, cls, current]) => `<a${cls ? ` class="${cls}"` : ''} href="${siteLink(path)}"${current ? ' aria-current="page"' : ''} data-ota-site-link ${text(key)}</a>`).join('');
  const guide = `${site}/guides/admin#${lang}-section-43`;
  const [version, build = ''] = String(release.version).split('+');
  const notesURL = `/release-notes?release=${encodeURIComponent(release.snapshot)}`;
  const sourceURL = `https://github.com/RMinte/TianshanOS/releases/tag/${encodeURIComponent(release.tag)}`;
  const file = (labelHTML, data) => `<div>${labelHTML}<dd class="file">${escape(data.name)}</dd><dd class="size">${(data.size / 1024 / 1024).toFixed(1)} MB</dd></div>`;

  return `<!doctype html>
<html lang="${localeCodes[lang]}" class="support-theme">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#0d0f12">
  <title>${escape(copy.pageTitle)} · RMinte</title>
  <link rel="icon" type="image/png" sizes="512x512" href="${site}/assets/images/favicon.png?v=20261009">
  <link rel="icon" type="image/svg+xml" sizes="any" href="${site}/assets/images/favicon.svg?v=20261009">
  <link rel="preload" href="${site}/assets/fonts/Geist-latin-v1800.woff2" as="font" type="font/woff2" crossorigin>
  <script>
const RM_OTA = (() => {
${otaBrowserJS}
  return { prepareLanguage, bindOTA };
})();
RM_OTA.prepareLanguage(${scriptData(lang)}, ${scriptData(Object.keys(translations))});
  </script>
  <style>${brandCSS}\n${navigationCSS}\n${footerCSS}\n${pageCSS}</style>
</head>
<body class="brand-page guide-body">
  <header class="site-shell">
    <a class="brand-mark" href="${siteLink('/#hero')}" data-ota-site-link aria-label="RMinte">${brandLogo}</a>
    <nav class="nav-island" data-bevel ${label('mainNav')}>${navLinks}</nav>
    <div class="nav-actions">
      <button class="language-toggle" type="button" data-ota-language>${localeCodes[lang]}</button>
      <button class="menu-button" type="button" data-service-menu aria-haspopup="dialog" aria-controls="serviceMenu" aria-expanded="false" ${label('menu')}><span></span><span></span></button>
    </div>
  </header>
  <dialog class="mobile-overlay" id="serviceMenu" ${label('mainNav')}>
    <div class="mobile-overlay-panel">
      <div class="mobile-overlay-top">
        <img class="mobile-menu-logo" src="${site}/assets/images/logo-white.svg" alt="RMinte">
        <button class="menu-close" type="button" ${label('close')}>${closeIcon}</button>
      </div>
      <nav class="mobile-links" ${label('mainNav')}>${navLinks}</nav>
    </div>
  </dialog>
  <main class="ota-main">
    <section class="ota-hero">
      <h1 ${text('pageTitle')}</h1>
      <p class="ota-lead" data-ota-html="lead">${copy.lead}</p>
    </section>
    <section class="ota-address brand-card" aria-labelledby="addressLabel">
      <label id="addressLabel" ${text('address')}</label>
      <div class="ota-url">
        <code id="serviceUrl">${escape(origin)}</code>
        <button id="copyButton" class="brand-button primary" type="button"><span ${text('copy')}</span>${copyIcon}</button>
      </div>
      <p class="copy-feedback" id="copyFeedback" role="status"></p>
    </section>
    <div class="ota-columns">
      <section>
        <h2 ${text('setup')}</h2>
        <ol class="ota-steps">
          ${['step1', 'step2', 'step3', 'step4'].map(key => `<li><span data-ota-html="${key}">${copy[key]}</span></li>`).join('')}
        </ol>
        <a class="brand-button ghost ota-guide" id="otaGuide" href="${guide}"><span ${text('readGuide')}</span>${arrow}</a>
      </section>
      <section id="current-release">
        <h2 ${text('release')}</h2>
        <span class="release-label" ${text('version')}</span>
        <p class="release-version">${escape(version)}${build ? `<span class="build">+${escape(build)}</span>` : ''}</p>
        <dl class="release-list">
          ${file(`<dt ${text('firmware')}</dt>`, release.firmware)}
          ${file('<dt>WebUI</dt>', release.www)}
        </dl>
        <div class="ota-links">
          <a href="/version"><span class="link-underline" ${text('versionInfo')}</span>${arrow}</a>
          <a href="/health"><span class="link-underline" ${text('health')}</span>${arrow}</a>
          <button type="button" id="releaseNotesTrigger" data-notes-url="${notesURL}" aria-haspopup="dialog" aria-controls="releaseNotes">
            <span class="link-underline" ${text('readNotes')}</span>${documentIcon}
          </button>
        </div>
      </section>
    </div>
  </main>
  <dialog class="release-notes" id="releaseNotes" aria-labelledby="releaseNotesTitle" aria-describedby="releaseNotesVersion">
    <header class="release-notes-head">
      <div><h2 id="releaseNotesTitle" ${text('notes')}</h2><p id="releaseNotesVersion">TianshanOS ${escape(release.tag)}</p></div>
      <button class="contact-close" id="releaseNotesClose" type="button" ${label('close')}>${closeIcon}</button>
    </header>
    <div class="release-notes-scroll" role="region" aria-labelledby="releaseNotesTitle" tabindex="0">
      <p class="release-notes-status" id="releaseNotesStatus" role="status" hidden></p>
      <div class="release-notes-actions" id="releaseNotesActions" hidden>
        <button class="brand-button ghost" id="releaseNotesRetry" type="button" ${text('retry')}</button>
        <a href="${sourceURL}"><span class="link-underline" ${text('viewOnGitHub')}</span></a>
      </div>
      <article lang=""></article>
    </div>
  </dialog>
  <footer class="footer footer--standard" role="contentinfo">
    <div class="footer-inner">
      <div class="footer-brand">
        <img src="${site}/assets/images/logo-white.svg" alt="RMinte">
        <div>
          <p ${footerText('footer')}</p>
          <span ${footerText('copyright')}</span>
        </div>
      </div>
      <a class="inception-membership" href="https://www.nvidia.com/en-us/startups/" target="_blank" rel="noopener noreferrer">
        <span class="inception-logo"><img src="${site}/assets/images/nvidia-inception-white.png" width="1221" height="662" alt="NVIDIA Inception Program"></span>
      </a>
      <div class="footer-actions">
        <button class="footer-contact" type="button" aria-expanded="false" aria-controls="contactPopover" data-contact-toggle>
          <span ${footerText('contactButton')}</span>
          <svg class="footer-contact-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </button>
        <a class="footer-account footer-icon-link" href="${siteLink('/#login')}" data-ota-site-link data-ota-footer-label="accountSignIn" aria-label="${escape(footerCopy.accountSignIn)}">
          <svg class="footer-account-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8.25" r="3.75"/><path d="M5 19.75c0-3.45 3.13-5.75 7-5.75s7 2.3 7 5.75"/></svg>
          <span class="footer-account-dot" aria-hidden="true"></span>
        </a>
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
  <div class="contact-popover" id="contactPopover" role="dialog" aria-labelledby="contactTitle" aria-hidden="true" data-contact-popover>
    <div class="contact-card" data-bevel>
      <div class="contact-card-core">
        <div class="contact-top">
          <div>
            <h2 id="contactTitle" ${footerText('contactTitle')}</h2>
          </div>
          <button class="contact-close" type="button" ${label('close')} data-contact-close>${closeIcon}</button>
        </div>
        <div class="contact-links">
          <a href="mailto:sales@rminte.com">
            <span ${footerText('salesContact')}</span>
            <strong>sales@rminte.com</strong>${contactArrow}
          </a>
          <a href="mailto:support@rminte.com">
            <span ${footerText('supportContact')}</span>
            <strong>support@rminte.com</strong>${contactArrow}
          </a>
          <a href="mailto:supply@rminte.com">
            <span ${footerText('manufacturingContact')}</span>
            <strong>supply@rminte.com</strong>${contactArrow}
          </a>
          <a href="mailto:press@rminte.com">
            <span ${footerText('pressContact')}</span>
            <strong>press@rminte.com</strong>${contactArrow}
          </a>
          <a href="https://github.com/orgs/RMinte/discussions" target="_blank" rel="noopener noreferrer">
            <span ${footerText('communityContact')}</span>
            <strong>GitHub Discussions</strong>${contactArrow}
          </a>
          <a href="${siteLink('/sample-loan/#apply')}" data-ota-site-link>
            <span ${footerText('sampleLoan')}</span>
            <strong ${footerText('sampleApply')}</strong>${contactArrow}
          </a>
        </div>
      </div>
    </div>
  </div>
  <script>${i18nJS}\n${navigationJS}\nRM_OTA.bindOTA(${scriptData(translations)}, ${scriptData(footerTranslations)});</script>
</body>
</html>`;
}
