const root = document.documentElement;
const content = document.getElementById('page-content');
const status = document.getElementById('page-status');
const tabs = [...document.querySelectorAll('.nav-link')];
const language = document.querySelector('#lang-switch button');
const theme = document.getElementById('theme-toggle');
const pages = new Map([['system', content.firstElementChild]]);
const routes = new Set(['system', 'network', 'files', 'terminal', 'automation', 'commands', 'security', 'ota']);
const english = new WeakMap();
let chinese = new URLSearchParams(location.search).get('lang')?.startsWith('zh') ?? false;

function translate(container) {
  for (const element of container.querySelectorAll('[data-zh], [data-zh-title], [data-zh-label], [data-zh-placeholder]')) {
    for (const [data, attribute] of [['zh', null], ['zhTitle', 'title'], ['zhLabel', 'aria-label'], ['zhPlaceholder', 'placeholder']]) {
      if (!(data in element.dataset)) continue;
      if (!english.has(element)) english.set(element, {});
      const original = english.get(element);
      original[data] ??= attribute ? element.getAttribute(attribute) : element.textContent;
      const value = chinese ? element.dataset[data] : original[data];
      if (attribute) element.setAttribute(attribute, value);
      else element.textContent = value;
    }
  }
}

function setLanguage() {
  root.lang = chinese ? 'zh-CN' : 'en-US';
  language.textContent = chinese ? '中文' : 'EN';
  language.title = chinese ? 'Switch to English' : '切换到中文 / Switch to Chinese';
  language.setAttribute('aria-label', language.title);
  translate(document);
}

function currentRoute() {
  const route = location.hash.slice(2);
  return routes.has(route) ? route : 'system';
}

async function loadPage(route) {
  const response = await fetch('./pages/' + route + '.txt');
  if (!response.ok) throw new Error('Page unavailable');
  const template = document.createElement('template');
  template.innerHTML = await response.text();
  const page = template.content.firstElementChild;
  if (!page?.classList.contains('page-' + route)) throw new Error('Invalid page');
  return page;
}

async function showPage() {
  const route = currentRoute();
  status.hidden = true;
  if (!pages.has(route)) pages.set(route, loadPage(route));
  try {
    const page = await pages.get(route);
    if (route !== currentRoute()) return;
    translate(page);
    if (content.firstElementChild !== page) {
      content.replaceChildren(page);
      window.scrollTo(0, 0);
    }
    for (const tab of tabs) {
      const current = tab.hash === '#/' + (route === 'system' ? '' : route);
      tab.classList.toggle('active', current);
      if (current) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
  } catch {
    pages.delete(route);
    if (route === currentRoute()) status.hidden = false;
  }
}

language.addEventListener('click', () => {
  chinese = !chinese;
  setLanguage();
});
theme.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
});
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.dialog) document.getElementById(button.dataset.dialog).showModal();
  if (button.hasAttribute('data-close')) button.closest('dialog').close();
  if (button.dataset.route) location.hash = '#/' + button.dataset.route;
  if (button.id === 'page-retry') showPage();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && parent !== window && !document.querySelector('dialog[open]')) {
    parent.postMessage({type: 'tianshanos-demo-close'}, location.origin);
  }
});

addEventListener('hashchange', showPage);
setLanguage();
showPage();
