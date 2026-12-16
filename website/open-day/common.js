(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const brandPattern = /(RMinte(?:\s+AI\b)?|RM-01|TianshanOS)/g;
  const brandExact = /^(RMinte(?:\s+AI\b)?|RM-01|TianshanOS)$/;

  function writeMarkedText(el, value) {
    el.replaceChildren();
    String(value ?? '').split(brandPattern).forEach((part) => {
      if (!part) return;
      if (brandExact.test(part)) {
        const mark = document.createElement('span');
        mark.className = 'rm-mark';
        mark.textContent = part;
        el.append(mark);
      } else {
        el.append(document.createTextNode(part));
      }
    });
  }

  function mount(onLanguage) {
    let siteLang = RM_I18N.initial();
    const overlay = $('#mobileOverlay');
    const menuButton = $('[data-menu-toggle]');
    const closeButton = $('[data-menu-close]');

    function applyLanguage(nextLang) {
      siteLang = nextLang;
      RM_I18N.apply(siteLang);
      document.body.dataset.odLang = siteLang;

      $$('[data-od-nav]').forEach((el) => {
        const value = RM_I18N.text(el.dataset, siteLang);
        if (value !== undefined) el.textContent = value;
      });

      onLanguage(siteLang);

      if (menuButton) {
        const open = menuButton.getAttribute('aria-expanded') === 'true';
        menuButton.setAttribute(
          'aria-label',
          RM_I18N.text(open ? { zh: '关闭菜单', en: 'Close menu' } : { zh: '打开菜单', en: 'Open menu' }, siteLang)
        );
      }

      window.RM_FOOTER?.setLanguage(siteLang);
      window.dispatchEvent(new CustomEvent('rm:languagechange', { detail: { lang: siteLang } }));
    }

    const pageParts = ['.skip-link', '.site-shell', 'main', 'body > .footer']
      .map((selector) => $(selector))
      .filter(Boolean);

    if (overlay) overlay.inert = true;

    function setMenuOpen(open) {
      if (!overlay || !menuButton) return;
      const restoreFocus = !open && overlay.contains(document.activeElement);
      overlay.inert = !open;
      pageParts.forEach((part) => { part.inert = open; });
      if (open) requestAnimationFrame(() => closeButton?.focus({ preventScroll: true }));
      else if (restoreFocus) menuButton.focus({ preventScroll: true });
      overlay.classList.toggle('active', open);
      overlay.setAttribute('aria-hidden', String(!open));
      menuButton.classList.toggle('active', open);
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute(
        'aria-label',
        RM_I18N.text(open ? { zh: '关闭菜单', en: 'Close menu' } : { zh: '打开菜单', en: 'Open menu' }, siteLang)
      );
      document.body.style.overflow = open ? 'hidden' : '';
    }

    menuButton?.addEventListener('click', () => {
      setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
    });
    closeButton?.addEventListener('click', () => setMenuOpen(false));
    overlay?.addEventListener('click', (event) => {
      if (event.target === overlay) setMenuOpen(false);
    });
    $$('.mobile-links a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && overlay?.classList.contains('active')) {
        setMenuOpen(false);
      }
    });

    RM_I18N.mount('[data-od-lang-toggle]', applyLanguage);
    applyLanguage(siteLang);
  }

  // Only re-query at a schedule boundary or when returning to a suspended tab.
  function watchSchedule(render) {
    let timer, sequence = 0;
    async function refresh() {
      clearTimeout(timer);
      const request = ++sequence;
      let data;
      try {
        const response = await fetch('/api/open-day/current', { cache: 'no-store' });
        if (!response.ok) throw new Error('schedule');
        data = await response.json();
      } catch {
        if (request === sequence) render(null);
        return;
      }
      if (request !== sequence) return;
      if (data.refreshAt) {
        const delay = Math.min(data.refreshAt - data.serverTime, 2147483647);
        timer = setTimeout(refresh, delay);
      }
      render(data);
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh();
    });
    window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
    refresh();
  }

  window.RM_OPEN_DAY_PAGE = { mount, watchSchedule, writeMarkedText };
}());
