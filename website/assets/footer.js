(function () {
  const scriptSrc = document.currentScript?.src || new URL('assets/footer.js', location.href).href;
  const portalUrl = new URL('./account-portal.mjs?v=account-portal-1', scriptSrc).href;
  const popover = document.querySelector('[data-contact-popover]');
  const toggle = document.querySelector('[data-contact-toggle]');
  const close = document.querySelector('[data-contact-close]');
  const links = popover?.querySelector('.contact-links');
  const accountToggle = document.querySelector('[data-account-toggle]');
  const HINT_KEY = 'rm-auth-hint';
  const SYNC_KEY = 'rm-auth-sync';
  let signedIn = false;
  let portalModule = null;

  function accountLabel(lang) {
    return RM_I18N.text(
      signedIn
        ? { zh: '专属账号（已登录）', en: 'Account (signed in)' }
        : { zh: '授权登录', en: 'Sign in' },
      lang
    );
  }

  function setAccountState(user) {
    signedIn = !!user;
    if (!accountToggle) return;
    if (signedIn) accountToggle.dataset.signedIn = 'true';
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
      if (key === 'footer') value = value.replace(/\b2026\b/, currentYear);
      element.replaceChildren(...value.split(/(RMinte(?:\s+AI\b)?|RM-01)/g).filter(Boolean).map((part) => {
        if (!/^(RMinte(?:\s+AI\b)?|RM-01)$/.test(part)) return document.createTextNode(part);
        const span = document.createElement('span');
        span.className = 'rm-mark';
        span.textContent = part;
        return span;
      }));
    });
    close.setAttribute('aria-label', RM_I18N.text({zh: '关闭', en: 'Close'}, lang));
    if (accountToggle) accountToggle.setAttribute('aria-label', accountLabel(lang));
  }

  // The panel is modal. While it is open the page behind is dimmed by a layer (a click on it closes the panel) and made inert, so it
  // can neither be tabbed into nor clicked and is hidden from assistive technology. Focus lands on the close button and goes back to the
  // button that opened the panel.
  popover.setAttribute('aria-modal', 'true');
  popover.inert = true;
  const scrim = document.createElement('div');
  scrim.className = 'contact-scrim';
  scrim.setAttribute('aria-hidden', 'true');
  popover.before(scrim);
  let behind = [];

  // Everything outside the branch that leads to the panel; what was already inert is left alone and stays so afterwards.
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
    // A click on the dimming layer moves focus to the page body before the click arrives, so that counts as "still in the panel" too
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

  async function loadPortal() {
    if (!portalModule) portalModule = await import(portalUrl);
    return portalModule;
  }

  async function openAccount(options = {}) {
    setOpen(false);
    const mod = await loadPortal();
    await mod.openAccountPortal({ trigger: accountToggle, ...options });
  }

  window.RM_ACCOUNT = {
    open: openAccount,
    openLogin: (options = {}) => openAccount({ mode: 'login', ...options }),
    probeSession
  };

  function hasHint() {
    try { return localStorage.getItem(HINT_KEY) === '1'; } catch { return false; }
  }

  async function probeSession(force = false) {
    // Pages with CASE_AUTH (e.g. /cases/) manage /api/session themselves; never issue duplicate requests.
    if (window.CASE_AUTH && !force) {
      setAccountState(window.CASE_AUTH.user);
      return window.CASE_AUTH.user;
    }
    if (!force && !hasHint()) {
      setAccountState(null);
      return null;
    }
    try {
      const response = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return null;
      const data = await response.json();
      const user = data?.user || null;
      try {
        if (user) localStorage.setItem(HINT_KEY, '1');
        else localStorage.removeItem(HINT_KEY);
      } catch {}
      setAccountState(user);
      window.dispatchEvent(new CustomEvent('rm-account-state', { detail: { user } }));
      return user;
    } catch {
      return null;
    }
  }

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(!popover.classList.contains('active'));
  });
  popover.addEventListener('click', (event) => event.stopPropagation());
  close.addEventListener('click', () => setOpen(false));

  accountToggle?.addEventListener('click', (event) => {
    event.stopPropagation();
    openAccount({ trigger: accountToggle }).catch(() => {});
  });

  window.addEventListener('case-auth-render', (event) => setAccountState(event.detail?.user ?? window.CASE_AUTH?.user));
  window.addEventListener('case-auth-change', () => setAccountState(window.CASE_AUTH?.user ?? null));
  window.addEventListener('rm-account-state', (event) => setAccountState(event.detail?.user ?? null));
  window.addEventListener('storage', (event) => {
    if (event.key !== SYNC_KEY && event.key !== HINT_KEY) return;
    if (window.CASE_AUTH) window.CASE_AUTH.refresh().catch(() => {});
    else probeSession(hasHint());
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (!window.CASE_AUTH && hasHint()) probeSession(true);
  });

  const applicationLink = popover.querySelector('[data-sample-loan-open]');
  const applicationError = popover.querySelector('[data-sample-load-error]');
  popover.querySelector('[data-sample-reload]').addEventListener('click', () => location.reload());
  applicationLink.addEventListener('click', async event => {
    event.preventDefault();
    if (applicationLink.getAttribute('aria-disabled') === 'true') return;
    applicationError.hidden = true;
    applicationLink.setAttribute('aria-disabled', 'true');
    try {
      const {openApplication} = await import('/sample-loan/application.mjs?v=copy-20261125');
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

  // Only probe silently on non-case pages when a previous login hint exists (zero D1 cost for anonymous visitors).
  if (!window.CASE_AUTH && hasHint()) {
    const schedule = window.requestIdleCallback || ((fn) => setTimeout(fn, 120));
    schedule(() => probeSession(false));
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
