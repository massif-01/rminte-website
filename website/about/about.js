(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const overlay = $('#mobileOverlay');
  const menuButton = $('[data-menu-toggle]');
  const closeButton = $('[data-menu-close]');
  let lang = RM_I18N.initial();

  const tokenPattern = /(RMinte(?:\s+AI\b)?|RM-01|TianshanOS|Realm of Mind Intelligence|Lingjing)/g;
  const brandPattern = /^(RMinte(?:\s+AI\b)?|RM-01|TianshanOS)$/;
  const italicPattern = /^(Realm of Mind Intelligence|Lingjing)$/;

  function writeFormattedText(element, value) {
    const isManifesto = element.hasAttribute('data-about-manifesto');
    element.replaceChildren();
    String(value).split(tokenPattern).forEach((part) => {
      if (!part) return;
      if (brandPattern.test(part)) {
        const mark = document.createElement('span');
        mark.className = 'rm-mark';
        mark.textContent = part;
        element.append(mark);
      } else if (isManifesto && italicPattern.test(part)) {
        const em = document.createElement('em');
        em.textContent = part;
        element.append(em);
      } else {
        element.append(document.createTextNode(part));
      }
    });
  }

  function applyLanguage(nextLang) {
    lang = nextLang;
    RM_I18N.apply(lang);
    $$('[data-about-text]').forEach((element) => {
      const value = RM_I18N.text(element.dataset, lang);
      if (value !== undefined) writeFormattedText(element, value);
    });
    if (menuButton) {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute(
        'aria-label',
        RM_I18N.text(open ? { zh: '关闭菜单', en: 'Close menu' } : { zh: '打开菜单', en: 'Open menu' }, lang)
      );
    }
    window.RM_FOOTER?.setLanguage(lang);
    window.dispatchEvent(new CustomEvent('rm:languagechange', { detail: { lang } }));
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
      RM_I18N.text(open ? { zh: '关闭菜单', en: 'Close menu' } : { zh: '打开菜单', en: 'Open menu' }, lang)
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

  // Entrance reveal
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    $$('.ab-reveal').forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.ab-reveal').forEach((el) => io.observe(el));
  }

  RM_I18N.mount('[data-about-lang-toggle]', (nextLang) => {
    applyLanguage(nextLang);
  });
  applyLanguage(lang);
}());
