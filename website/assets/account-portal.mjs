import { enhancePasswords, refreshPasswordButtons } from './password-field.mjs';

const COPY = {
  eyebrow: { zh: '专属账号', en: 'Account' },
  signInTitle: { zh: '授权登录', en: 'Sign in' },
  signInLead: { zh: '请使用 RMinte 分发的专属账号登录，即可体验已授权的交互演示并下载相关资料。', en: 'Sign in with your RMinte-issued account to explore authorised interactive demos and download related materials.' },
  username: { zh: '用户名', en: 'Username' },
  password: { zh: '密码', en: 'Password' },
  submit: { zh: '登录', en: 'Sign in' },
  loginFailed: { zh: '未能登录', en: 'COULD NOT SIGN IN' },
  badLogin: { zh: '用户名或密码不正确', en: 'The username or password is incorrect' },
  serviceDown: { zh: '账号服务暂时不可用', en: 'The account service is temporarily unavailable' },
  casesLabel: { zh: '应用案例', en: 'Application cases' },
  dealerLabel: { zh: '经销商资料', en: 'Dealer resources' },
  allCases: { zh: '全部案例', en: 'All cases' },
  casesCount: { zh: '已授权 {n} 个案例', en: '{n} cases authorised' },
  changePassword: { zh: '请先修改初始密码', en: 'Change initial password first' },
  granted: { zh: '已授权', en: 'Authorised' },
  notGranted: { zh: '未开通', en: 'Not authorised' },
  admin: { zh: '管理后台', en: 'Admin console' },
  sample: { zh: '样机管理', en: 'Demo unit management' },
  signOut: { zh: '退出登录', en: 'Sign out' },
  close: { zh: '关闭', en: 'Close' }
};

const KNOWN = { '用户名或密码不正确': COPY.badLogin };
const CSS_URL = new URL('./case-ui.css?v=account-portal-1', import.meta.url).href;
const AUTH_URL = new URL('./case-auth.js?v=account-portal-1', import.meta.url).href;

let dialog = null;
let body = null;
let activeOp = null;
let opSeq = 0;
let stylePromise = null;
let authPromise = null;

function currentLang() {
  return (document.documentElement.lang || 'zh').split('-')[0];
}

function tr(pair, vars) {
  const lang = currentLang();
  let out = window.RM_I18N ? window.RM_I18N.text(pair, lang) : (lang === 'zh' ? pair.zh : pair.en);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v));
  }
  return out;
}

function esc(value) {
  return String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function markText(text) {
  return esc(text).replace(/(RMinte(?:\s+AI\b)?|RM-01)/g, '<span class="rm-mark">$1</span>');
}

function isActive(op) {
  return !!op && activeOp === op && (!op.options.isCurrent || op.options.isCurrent());
}

function isDialogActive(op) {
  return isActive(op) && !!dialog?.open;
}

async function ensureStylesheet() {
  if (document.querySelector('link[href*="case-ui.css"]')) return;
  if (!stylePromise) {
    stylePromise = new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = CSS_URL;
      link.onload = resolve;
      link.onerror = resolve;
      document.head.appendChild(link);
    });
  }
  await stylePromise;
}

// Always resolve the single serialized CASE_AUTH store (never issue parallel raw Cookie writes).
function ensureAuth() {
  if (window.CASE_AUTH) return Promise.resolve(window.CASE_AUTH);
  if (window.RM_ACCOUNT?.ensureAuth) return window.RM_ACCOUNT.ensureAuth();
  if (!authPromise) {
    authPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = AUTH_URL;
      script.dataset.rmAuthStore = '1';
      script.onload = () => (window.CASE_AUTH ? resolve(window.CASE_AUTH) : reject(new Error('Auth store unavailable')));
      script.onerror = () => { script.remove(); authPromise = null; reject(new Error('Auth store failed to load')); };
      document.head.appendChild(script);
    });
  }
  return authPromise;
}

function explain(error) {
  if (error?.unavailable) return tr(COPY.serviceDown);
  if (KNOWN[error?.message]) return tr(KNOWN[error.message]);
  return error?.message || tr(COPY.serviceDown);
}

function closePortal({ restore = true, cancelled = true } = {}) {
  const closing = activeOp;
  activeOp = null;
  closing?.controller.abort();
  if (closing?.trigger?.hasAttribute?.('aria-expanded')) {
    closing.trigger.setAttribute('aria-expanded', 'false');
  }
  if (dialog?.open) dialog.close();
  body?.replaceChildren();
  if (cancelled) closing?.options?.onCancel?.();
  if (restore) closing?.trigger?.focus({ preventScroll: true });
}

function ensureDialog() {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'cs-dialog rm-account-dialog';
  dialog.setAttribute('data-bevel', '');
  dialog.setAttribute('aria-labelledby', 'account-portal-title');
  dialog.innerHTML =
    '<div class="cs-dialog-core">' +
      '<div class="cs-dialog-top">' +
        '<span class="e"><span class="rm-mark">RMinte</span> · <span data-ap-eyebrow></span></span>' +
        '<button class="contact-close" type="button" data-ap-close aria-label="">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;flex-shrink:0;pointer-events:none" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>' +
        '</button>' +
      '</div>' +
      '<div id="account-portal-body"></div>' +
    '</div>';
  document.body.appendChild(dialog);
  body = dialog.querySelector('#account-portal-body');

  dialog.querySelector('[data-ap-close]').addEventListener('click', () => closePortal());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
      closePortal();
    }
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closePortal();
  });
  dialog.addEventListener('close', () => {
    if (activeOp) closePortal({ restore: false, cancelled: true });
  });
  // Keep keyboard interactions inside the open account dialog from leaking to host-page global shortcuts.
  dialog.addEventListener('keydown', (event) => {
    if (dialog.open) event.stopPropagation();
  });
  dialog.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target;
    const op = activeOp;
    if (!op || form.id !== 'account-portal-login' || form !== op.form) return;

    const btn = form.querySelector('[type="submit"]');
    const slot = form.querySelector('[role="status"]');
    btn.disabled = true;
    try {
      const auth = await ensureAuth();
      // Serialized through CASE_AUTH.writeSession: concurrent/sequential logins never race on Set-Cookie.
      const user = await auth.login(form.username.value, form.password.value);
      // If the user closed the dialog or opened another operation while in flight, discard UI continuation.
      if (!isDialogActive(op) || !form.isConnected || form !== op.form) return;
      const onSuccess = op.options.onSuccess;
      const restoreTrigger = op.trigger;
      form.reset();
      closePortal({ restore: false, cancelled: false });
      if (onSuccess) await onSuccess(user);
      else restoreTrigger?.focus({ preventScroll: true });
    } catch (error) {
      if (!isDialogActive(op) || !form.isConnected || form !== op.form) return;
      slot.innerHTML = `<div class="cs-msg"><b>${esc(tr(COPY.loginFailed))}</b><span>${esc(explain(error))}</span></div>`;
    } finally {
      if (form.isConnected) btn.disabled = false;
    }
  });
  return dialog;
}

function renderLogin(op) {
  dialog.querySelector('[data-ap-eyebrow]').textContent = tr(COPY.eyebrow);
  dialog.querySelector('[data-ap-close]').setAttribute('aria-label', tr(COPY.close));
  const contextTitle = op.options.contextTitle;
  body.innerHTML =
    `<h2 id="account-portal-title" tabindex="-1">${esc(tr(COPY.signInTitle))}</h2>` +
    (contextTitle ? `<p class="name">${esc(contextTitle)}</p>` : '') +
    `<p class="lead">${markText(tr(COPY.signInLead))}</p>` +
    '<form id="account-portal-login">' +
      `<label class="cs-field"><span>${esc(tr(COPY.username))}</span><input name="username" type="text" autocomplete="username" required></label>` +
      `<label class="cs-field"><span>${esc(tr(COPY.password))}</span><input name="password" type="password" autocomplete="current-password" required></label>` +
      `<div class="actions"><button class="cs-pill primary" type="submit">${esc(tr(COPY.submit))}</button></div>` +
      '<div role="status"></div>' +
    '</form>';
  op.form = body.querySelector('#account-portal-login');
  enhancePasswords(body);
  refreshPasswordButtons(body);
}

function renderAccount(op, user) {
  dialog.querySelector('[data-ap-eyebrow]').textContent = tr(COPY.eyebrow);
  dialog.querySelector('[data-ap-close]').setAttribute('aria-label', tr(COPY.close));
  op.form = null;
  const casesGranted = !user.must_change_password && (user.all_cases || (user.case_ids && user.case_ids.length > 0));
  const casesText = user.must_change_password
    ? tr(COPY.changePassword)
    : user.all_cases
      ? tr(COPY.allCases)
      : tr(COPY.casesCount, { n: (user.case_ids || []).length });
  const dealerGranted = !user.must_change_password && (user.role === 'admin' || !!user.can_download_dealer);
  const dealerText = user.must_change_password
    ? tr(COPY.changePassword)
    : dealerGranted ? tr(COPY.granted) : tr(COPY.notGranted);

  const links = [
    { href: '/cases/', label: tr(COPY.casesLabel) },
    { href: '/downloads/#dealer-materials', label: tr(COPY.dealerLabel) }
  ];
  if (user.role === 'admin') links.push({ href: '/admin/', label: tr(COPY.admin) });
  if (user.sampleAccess?.canManage) links.push({ href: '/sample-loan/#admin', label: tr(COPY.sample) });

  body.innerHTML =
    `<h2 id="account-portal-title" class="cs-account-who" tabindex="-1">${esc(user.username)}</h2>` +
    '<ul class="cs-account-perms">' +
      `<li${casesGranted ? ' data-state="ok"' : ''}><span>${esc(tr(COPY.casesLabel))}</span><span>${esc(casesText)}</span></li>` +
      `<li${dealerGranted ? ' data-state="ok"' : ''}><span>${esc(tr(COPY.dealerLabel))}</span><span>${esc(dealerText)}</span></li>` +
    '</ul>' +
    '<div class="cs-account-links">' +
      links.map((item) => `<a class="cs-pill ghost" href="${item.href}">${esc(item.label)}</a>`).join('') +
    '</div>' +
    `<div class="cs-account-foot"><button class="cs-account-signout" type="button" data-ap-signout>${esc(tr(COPY.signOut))}</button></div>` +
    '<div role="status"></div>';

  const signout = body.querySelector('[data-ap-signout]');
  signout.addEventListener('click', async () => {
    if (!isDialogActive(op)) return;
    signout.disabled = true;
    try {
      const auth = await ensureAuth();
      await auth.logout();
      if (!isDialogActive(op)) return;
      renderLogin(op);
      body.querySelector('#account-portal-title')?.focus({ preventScroll: true });
    } catch (error) {
      if (!isDialogActive(op)) return;
      const slot = body.querySelector('[role="status"]');
      if (slot) slot.innerHTML = `<div class="cs-msg"><span>${esc(explain(error))}</span></div>`;
    } finally {
      if (signout.isConnected) signout.disabled = false;
    }
  });
}

export async function openAccountPortal(options = {}) {
  if (options.isCurrent && !options.isCurrent()) return;
  const trigger =
    options.trigger ||
    (document.activeElement && document.activeElement !== document.body && document.activeElement.id !== 'main'
      ? document.activeElement
      : null);

  // Invalidate and abort any superseded portal operation before starting the new one.
  if (activeOp) {
    const previous = activeOp;
    activeOp = null;
    previous.controller.abort();
    if (previous.trigger?.hasAttribute?.('aria-expanded') && previous.trigger !== trigger) {
      previous.trigger.setAttribute('aria-expanded', 'false');
    }
    previous.options?.onCancel?.();
  }

  const op = { id: ++opSeq, options, trigger, controller: new AbortController(), form: null };
  activeOp = op;

  let auth;
  try {
    [, auth] = await Promise.all([ensureStylesheet(), ensureAuth()]);
  } catch {
    if (isActive(op)) activeOp = null;
    return;
  }
  if (!isActive(op)) return;

  ensureDialog();
  if (op.trigger?.hasAttribute?.('aria-expanded')) op.trigger.setAttribute('aria-expanded', 'true');

  let user = auth.user;
  if (options.mode !== 'login') {
    try {
      user = await auth.refresh({ isCurrent: () => isActive(op), signal: op.controller.signal });
    } catch {
      user = auth.user;
    }
    if (!isActive(op)) return;
  }

  if (user && options.mode !== 'login') renderAccount(op, user);
  else renderLogin(op);

  if (!dialog.open) dialog.showModal();
  body.querySelector('#account-portal-title')?.focus({ preventScroll: true });
}
