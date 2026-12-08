(function () {
  'use strict';

  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MONTHS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const HTML_LANG_MAP = { 'zh-CN': 'zh', en: 'en', ja: 'ja', ko: 'ko', 'es-ES': 'es', 'fr-FR': 'fr' };
  let pending = null;

  function load() {
    if (!pending) {
      pending = fetch('/api/open-day/current', { cache: 'no-store', headers: { Accept: 'application/json' } })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => (data && typeof data === 'object' ? data : { session: null, isCn: false, today: null }))
        .catch(() => ({ session: null, isCn: false, today: null }));
    }
    return pending;
  }

  function activeLang(override) {
    if (override) return override;
    if (typeof window.RM_I18N?.current === 'function') return window.RM_I18N.current();
    return HTML_LANG_MAP[document.documentElement.lang] || window.RM_I18N?.initial?.() || 'zh';
  }

  function formatShortDate(isoDate, lang) {
    if (typeof isoDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    const [, m, d] = isoDate.split('-').map(Number);
    if (m < 1 || m > 12 || d < 1 || d > 31) return '';
    if (lang === 'zh' || lang === 'ja') return `${m} 月 ${d} 日`;
    if (lang === 'ko') return `${m}월 ${d}일`;
    if (lang === 'es') return `${d} ${MONTHS_ES[m - 1]}`;
    if (lang === 'fr') return `${d} ${MONTHS_FR[m - 1]}`;
    return `${MONTHS_EN[m - 1]} ${d}`;
  }

  function syncHomeEntries(data, overrideLang) {
    const entries = document.querySelectorAll('[data-open-day-entry]');
    if (!entries.length) return;
    const lang = activeLang(overrideLang);
    const label = window.RM_I18N?.text
      ? window.RM_I18N.text({ zh: '技术开放日', en: 'Open Day' }, lang)
      : (lang === 'zh' ? '技术开放日' : 'Open Day');
    const session = data?.session || null;

    entries.forEach((link) => {
      const labelEl = link.querySelector('[data-open-day-label]');
      const sepEl = link.querySelector('[data-open-day-sep]');
      const dateEl = link.querySelector('[data-open-day-date]');
      if (labelEl) labelEl.textContent = label;
      if (session && dateEl) {
        const formatted = formatShortDate(session.eventDate, lang);
        if (formatted) {
          dateEl.textContent = formatted;
          dateEl.hidden = false;
          if (sepEl) sepEl.hidden = false;
          return;
        }
      }
      if (dateEl) {
        dateEl.textContent = '';
        dateEl.hidden = true;
      }
      if (sepEl) sepEl.hidden = true;
    });
  }

  window.RM_OPEN_DAY = { load, formatShortDate };

  function initHome() {
    if (!document.querySelector('[data-open-day-entry]')) return;
    let cached = null;
    syncHomeEntries(null);
    load().then((data) => {
      cached = data;
      syncHomeEntries(data);
    });
    window.addEventListener('rm:languagechange', (event) => {
      syncHomeEntries(cached, event?.detail?.lang);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHome, { once: true });
  } else {
    initHome();
  }
}());
