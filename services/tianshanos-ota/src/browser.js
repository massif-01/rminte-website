export function prepareLanguage(defaultLanguage, languages) {
  const fontURLs = {
    zh: 'https://rminte.com/assets/fonts/noto-sans-sc.css?v=about-20261130',
    ja: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&display=swap',
    ko: 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap'
  };
  function fonts(lang) {
    if (!Object.hasOwn(fontURLs, lang) || document.querySelector('link[data-cjk="' + lang + '"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontURLs[lang];
    link.dataset.cjk = lang;
    document.head.append(link);
  }
  let saved, legacy;
  try {
    saved = localStorage.getItem('rm-soft-lang');
    legacy = localStorage.getItem('rm-ota-lang');
  } catch { /* The language control works with storage disabled. */ }
  window.RM_DEFAULT_LANG = languages.includes(legacy) ? legacy : defaultLanguage;
  const explicit = new URLSearchParams(location.search).get('lang');
  fonts([explicit, saved, window.RM_DEFAULT_LANG].find(lang => languages.includes(lang)));

  // The OTA copy is bundled with its Worker, so the shared picker has no catalog to fetch.
  window.RM_TRANSLATIONS = Object.fromEntries(languages.map(lang => [lang, {}]));
  window.RM_CATALOG = { fonts };
}

export function bindOTA(translations) {
  const byId = id => document.getElementById(id);
  const dialog = byId('releaseNotes');
  const trigger = byId('releaseNotesTrigger');
  const close = byId('releaseNotesClose');
  const sourceActions = byId('releaseNotesActions');
  const status = byId('releaseNotesStatus');
  const scroller = dialog.querySelector('.release-notes-scroll');
  const article = dialog.querySelector('article');
  const feedback = byId('copyFeedback');
  let currentLanguage, notesState = 'idle', backdropPressed = false;

  function updateNotesStatus() {
    const messages = { loading: 'notesLoading', empty: 'notesEmpty', error: 'notesFailed' };
    const key = messages[notesState];
    status.hidden = !key;
    status.textContent = key ? translations[currentLanguage][key] : '';
    sourceActions.hidden = notesState !== 'error';
  }

  function applyLanguage(lang) {
    currentLanguage = lang;
    const copy = translations[lang];
    document.querySelectorAll('[data-ota-text]').forEach(el => { el.textContent = copy[el.dataset.otaText]; });
    document.querySelectorAll('[data-ota-html]').forEach(el => { el.innerHTML = copy[el.dataset.otaHtml]; });
    document.querySelectorAll('[data-ota-label]').forEach(el => { el.setAttribute('aria-label', copy[el.dataset.otaLabel]); });
    document.querySelectorAll('[data-ota-site-link]').forEach(link => {
      const url = new URL(link.href);
      url.searchParams.set('lang', lang);
      link.href = url.href;
    });
    byId('otaGuide').hash = lang + '-section-43';
    document.title = copy.pageTitle + ' · RMinte';
    feedback.textContent = '';
    updateNotesStatus();
  }

  async function loadNotes() {
    notesState = 'loading';
    updateNotesStatus();
    try {
      const response = await fetch(trigger.dataset.notesUrl);
      if (!response.ok) throw new Error('Release notes: ' + response.status);
      const { html } = await response.json();
      article.innerHTML = html;
      notesState = html ? 'ready' : 'empty';
    } catch {
      notesState = 'error';
    }
    updateNotesStatus();
  }

  function isBackdrop(event) {
    if (event.target !== dialog) return false;
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  }

  trigger.addEventListener('click', () => {
    backdropPressed = false;
    dialog.showModal();
    close.focus({ preventScroll: true });
    scroller.scrollTop = 0;
    if (notesState === 'idle' || notesState === 'error') loadNotes();
  });
  close.addEventListener('click', () => dialog.close());
  byId('releaseNotesRetry').addEventListener('click', () => {
    close.focus({ preventScroll: true });
    loadNotes();
  });
  dialog.addEventListener('pointerdown', event => { backdropPressed = isBackdrop(event); });
  dialog.addEventListener('click', event => {
    if (backdropPressed && isBackdrop(event)) dialog.close();
  });
  dialog.addEventListener('close', () => trigger.focus({ preventScroll: true }));

  byId('copyButton').addEventListener('click', async () => {
    let result;
    try {
      await navigator.clipboard.writeText(byId('serviceUrl').textContent);
      result = 'copied';
    } catch {
      result = 'copyFailed';
    }
    feedback.textContent = translations[currentLanguage][result];
  });
  RM_I18N.mount('[data-ota-language]', applyLanguage);
  applyLanguage(RM_I18N.initial());
}
