(function () {
  const scriptSrc = document.currentScript?.src || new URL('assets/footer.js', location.href).href;
  const authUrl = new URL('./case-auth.js?v=account-portal-1', scriptSrc).href;
  const portalUrl = new URL('./account-portal.mjs?v=account-portal-1', scriptSrc).href;
  const popover = document.querySelector('[data-contact-popover]');
  const toggle = document.querySelector('[data-contact-toggle]');
  const close = document.querySelector('[data-contact-close]');
  const links = popover?.querySelector('.contact-links');
  const accountToggle = document.querySelector('[data-account-toggle]');
  const HINT_KEY = 'rm-auth-hint';
  const SYNC_KEY = 'rm-auth-sync';
  let authPromise = null;
  let portalPromise = null;
  let openSeq = 0;

  function hasHint() {
    try { return localStorage.getItem(HINT_KEY) === '1'; } catch { return false; }
  }

  // Single Auth Store loader: every page shares the exact same CASE_AUTH singleton (serialized writeSession + generation guard).
  function ensureAuth() {
    if (window.CASE_AUTH) return Promise.resolve(window.CASE_AUTH);
    if (!authPromise) {
      authPromise = new Promise((resolve, reject) => {
        const existing = document.querySelector('script[data-rm-auth-store]');
        if (existing) {
          existing.addEventListener('load', () => (window.CASE_AUTH ? resolve(window.CASE_AUTH) : reject(new Error('Auth store unavailable'))), { once: true });
          existing.addEventListener('error', () => { authPromise = null; reject(new Error('Auth store failed to load')); }, { once: true });
          return;
        }
        const script = document.createElement('script');
        script.src = authUrl;
        script.dataset.rmAuthStore = '1';
        script.onload = () => (window.CASE_AUTH ? resolve(window.CASE_AUTH) : reject(new Error('Auth store unavailable')));
        script.onerror = () => { script.remove(); authPromise = null; reject(new Error('Auth store failed to load')); };
        document.head.appendChild(script);
      });
    }
    return authPromise;
  }

  function isSignedIn() {
    return !!window.CASE_AUTH?.user;
  }

  function accountLabel(lang) {
    return RM_I18N.text(
      isSignedIn()
        ? { zh: '专属账号（已登录）', en: 'Account (signed in)' }
        : { zh: '授权登录', en: 'Sign in' },
      lang
    );
  }

  function syncAccountIcon() {
    if (!accountToggle) return;
    if (isSignedIn()) accountToggle.dataset.signedIn = 'true';
    else delete accountToggle.dataset.signedIn;
    const lang = document.documentElement.lang.split('-')[0];
    accountToggle.setAttribute('aria-label', accountLabel(lang));
  }

  function updateLanguage() {
    const lang = document.documentElement.lang.split('-')[0];
    const currentYear = String(Math.max(2026, new Date().getFullYear()));
    document.querySelectorAll('[data-footer-text]').forEach((element) => {
      const key = element.dataset.footerText;
      let value = RM_I18N.text({ zh: window.RM_SOFT.ui.zh[key], en: window.RM_SOFT.ui.en[key] }, lang);
      if (key === 'privacy') element.href = `/privacy/?lang=${lang}`;
      if (key === 'footer') value = value.replace(/\b2026\b/, currentYear);
      element.replaceChildren(...value.split(/(RMinte(?:\s+AI\b)?|RM-01)/g).filter(Boolean).map((part) => {
        if (!/^(RMinte(?:\s+AI\b)?|RM-01)$/.test(part)) return document.createTextNode(part);
        const span = document.createElement('span');
        span.className = 'rm-mark';
        span.textContent = part;
        return span;
      }));
    });
    close.setAttribute('aria-label', RM_I18N.text({ zh: '关闭', en: 'Close' }, lang));
    if (accountToggle) accountToggle.setAttribute('aria-label', accountLabel(lang));
  }

  // The contact panel is modal: dims background, sets inert, traps focus cleanly.
  popover.setAttribute('aria-modal', 'true');
  popover.inert = true;
  const scrim = document.createElement('div');
  scrim.className = 'contact-scrim';
  scrim.setAttribute('aria-hidden', 'true');
  popover.before(scrim);
  let behind = [];

  function setBehind(inert) {
    if (!inert) {
      behind.forEach((element) => { element.inert = false; });
      behind = [];
      return;
    }
    for (let node = popover; node && node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling === node || sibling === scrim || sibling.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(sibling.tagName)) continue;
        sibling.inert = true;
        behind.push(sibling);
      }
    }
  }

  function setOpen(open) {
    if (open === popover.classList.contains('active')) return;
    const focused = document.activeElement;
    const restoreFocus = !open && (popover.contains(focused) || focused === document.body || !focused);
    popover.inert = !open;
    popover.classList.toggle('active', open);
    scrim.classList.toggle('active', open);
    popover.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    setBehind(open);
    if (open) {
      if (links) links.scrollTop = 0;
      close.focus({ preventScroll: true });
    } else if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  function loadPortal() {
    if (!portalPromise) {
      portalPromise = import(portalUrl).catch((error) => {
        portalPromise = null;
        throw error;
      });
    }
    return portalPromise;
  }

  async function openAccount(options = {}) {
    const ticket = ++openSeq;
    setOpen(false);
    const mod = await loadPortal();
    if (ticket !== openSeq) return;
    if (options.isCurrent && !options.isCurrent()) return;
    await mod.openAccountPortal({ trigger: accountToggle, ...options });
  }

  async function refreshSession(force = false) {
    if (!force && !window.CASE_AUTH && !hasHint()) {
      syncAccountIcon();
      return null;
    }
    try {
      const auth = await ensureAuth();
      return await auth.refresh();
    } catch {
      return window.CASE_AUTH?.user ?? null;
    }
  }

  window.RM_ACCOUNT = {
    ensureAuth,
    refreshSession,
    open: openAccount,
    openLogin: (options = {}) => openAccount({ mode: 'login', ...options })
  };

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(!popover.classList.contains('active'));
  });
  popover.addEventListener('click', (event) => event.stopPropagation());
  // Keep non-Escape keystrokes inside the open contact dialog from leaking to host-page global shortcuts.
  popover.addEventListener('keydown', (event) => {
    if (popover.classList.contains('active') && event.key !== 'Escape') event.stopPropagation();
  });
  close.addEventListener('click', () => setOpen(false));

  accountToggle?.addEventListener('click', (event) => {
    event.stopPropagation();
    openAccount({ trigger: accountToggle }).catch(() => {});
  });

  window.addEventListener('case-auth-render', syncAccountIcon);
  window.addEventListener('case-auth-change', syncAccountIcon);
  window.addEventListener('storage', (event) => {
    if (event.key !== SYNC_KEY && event.key !== HINT_KEY) return;
    if (window.CASE_AUTH || hasHint()) refreshSession(true);
    else syncAccountIcon();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (!window.CASE_AUTH && !hasHint()) return;
    // Skip redundant refresh if a page-specific controller (like /cases/) owns auth and user already has active state;
    // otherwise safely refresh under CASE_AUTH's generation guard.
    if (!document.querySelector('#cases')) refreshSession(false);
  });

  const applicationLink = popover.querySelector('[data-sample-loan-open]');
  const applicationError = popover.querySelector('[data-sample-load-error]');
  popover.querySelector('[data-sample-reload]').addEventListener('click', () => location.reload());
  applicationLink.addEventListener('click', async (event) => {
    event.preventDefault();
    if (applicationLink.getAttribute('aria-disabled') === 'true') return;
    applicationError.hidden = true;
    applicationLink.setAttribute('aria-disabled', 'true');
    try {
      const { openApplication } = await import('/sample-loan/application.mjs?v=privacy-1');
      await openApplication(toggle);
      setOpen(false);
    } catch {
      applicationError.hidden = false;
    } finally {
      applicationLink.removeAttribute('aria-disabled');
    }
  });
  document.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });
  new MutationObserver(updateLanguage).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  updateLanguage();
  syncAccountIcon();

  // Only probe silently on non-case pages when a previous login hint exists (zero Worker/D1 requests for anonymous visitors).
  if (!window.CASE_AUTH && hasHint()) {
    const schedule = window.requestIdleCallback || ((fn) => setTimeout(fn, 120));
    schedule(() => refreshSession(false));
  }

  // Direct login link support (?login=1 or #login) on any main-site page.
  const params = new URLSearchParams(location.search);
  if (params.get('login') === '1' || location.hash === '#login') {
    params.delete('login');
    const cleanQuery = params.toString();
    const cleanHash = location.hash === '#login' ? '' : location.hash;
    history.replaceState(null, '', location.pathname + (cleanQuery ? '?' + cleanQuery : '') + cleanHash);
    setTimeout(() => openAccount({ trigger: accountToggle }).catch(() => {}), 60);
  }
})();
