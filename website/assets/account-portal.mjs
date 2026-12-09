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

const HINT_KEY = 'rm-auth-hint';
const SYNC_KEY = 'rm-auth-sync';
const KNOWN = { '用户名或密码不正确': COPY.badLogin };
const CSS_URL = new URL('./case-ui.css?v=account-portal-1', import.meta.url).href;

let dialog = null;
let body = null;
let opener = null;
let currentOptions = {};
let stylePromise = null;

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

function setHint(user, broadcast = false) {
  try {
    if (user) localStorage.setItem(HINT_KEY, '1');
    else localStorage.removeItem(HINT_KEY);
    if (broadcast) localStorage.setItem(SYNC_KEY, String(Date.now()));
  } catch {}
}

function emitState(user, changed = false) {
  window.dispatchEvent(new CustomEvent('rm-account-state', { detail: { user } }));
  if (changed) window.dispatchEvent(new CustomEvent('rm-account-change', { detail: { user } }));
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

async function apiRequest(path, options = {}) {
  let response, data;
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers }
    });
    data = await response.json();
  } catch {
    const error = new Error(tr(COPY.serviceDown));
    error.unavailable = true;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(data?.error || tr(COPY.serviceDown));
    error.status = response.status;
    error.code = data?.code;
    throw error;
  }
  return data;
}

async function fetchUser() {
  if (window.CASE_AUTH) {
    try { return await window.CASE_AUTH.refresh(); } catch { return window.CASE_AUTH.user; }
  }
  try {
    const { user } = await apiRequest('/api/session');
    setHint(user);
    emitState(user);
    return user;
  } catch {
    return null;
  }
}

async function performLogin(username, password) {
  if (window.CASE_AUTH) {
    return await window.CASE_AUTH.login(username, password);
  }
  const { user } = await apiRequest('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  });
  setHint(user, true);
  emitState(user, true);
  return user;
}

async function performLogout() {
  if (window.CASE_AUTH) {
    await window.CASE_AUTH.logout();
    return;
  }
  await apiRequest('/api/logout', { method: 'POST' });
  setHint(null, true);
  emitState(null, true);
}

function explain(error) {
  if (error?.unavailable) return tr(COPY.serviceDown);
  if (KNOWN[error?.message]) return tr(KNOWN[error.message]);
  return error?.message || tr(COPY.serviceDown);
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
  dialog.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target;
    if (form.id !== 'account-portal-login') return;
    const btn = form.querySelector('[type="submit"]');
    const slot = form.querySelector('[role="status"]');
    btn.disabled = true;
    try {
      const user = await performLogin(form.username.value, form.password.value);
      const onSuccess = currentOptions.onSuccess;
      form.reset();
      closePortal(false);
      if (onSuccess) await onSuccess(user);
      else opener?.focus({ preventScroll: true });
    } catch (error) {
      slot.innerHTML = `<div class="cs-msg"><b>${esc(tr(COPY.loginFailed))}</b><span>${esc(explain(error))}</span></div>`;
    } finally {
      btn.disabled = false;
    }
  });
  return dialog;
}

function closePortal(restore = true) {
  if (!dialog) return;
  if (dialog.open) dialog.close();
  if (opener?.hasAttribute?.('aria-expanded')) opener.setAttribute('aria-expanded', 'false');
  body.replaceChildren();
  if (restore) opener?.focus({ preventScroll: true });
}

function renderLogin(contextTitle) {
  dialog.querySelector('[data-ap-eyebrow]').textContent = tr(COPY.eyebrow);
  dialog.querySelector('[data-ap-close]').setAttribute('aria-label', tr(COPY.close));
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
  enhancePasswords(body);
  refreshPasswordButtons(body);
}

function renderAccount(user) {
  dialog.querySelector('[data-ap-eyebrow]').textContent = tr(COPY.eyebrow);
  dialog.querySelector('[data-ap-close]').setAttribute('aria-label', tr(COPY.close));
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
    signout.disabled = true;
    try {
      await performLogout();
      renderLogin();
      body.querySelector('#account-portal-title')?.focus({ preventScroll: true });
    } catch (error) {
      const slot = body.querySelector('[role="status"]');
      slot.innerHTML = `<div class="cs-msg"><span>${esc(explain(error))}</span></div>`;
    } finally {
      signout.disabled = false;
    }
  });
}

export async function openAccountPortal(options = {}) {
  currentOptions = options;
  opener = options.trigger || document.activeElement;
  await ensureStylesheet();
  ensureDialog();
  if (opener?.hasAttribute?.('aria-expanded')) opener.setAttribute('aria-expanded', 'true');

  let user = null;
  if (options.mode !== 'login') {
    user = await fetchUser();
  }
  if (user && options.mode !== 'login') renderAccount(user);
  else renderLogin(options.contextTitle);

  if (!dialog.open) dialog.showModal();
  const title = body.querySelector('#account-portal-title');
  title?.focus({ preventScroll: true });
}
