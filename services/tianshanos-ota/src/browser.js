function prepareLanguage(defaultLanguage, languages) {
  const fontURLs = {
    zh: 'https://rminte.com/assets/fonts/noto-sans-sc.css?v=open-day-20261208',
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

function bindOTA(translations, footerTranslations) {
  const byId = id => document.getElementById(id);
  const dialog = byId('releaseNotes');
  const trigger = byId('releaseNotesTrigger');
  const close = byId('releaseNotesClose');
  const sourceActions = byId('releaseNotesActions');
  const status = byId('releaseNotesStatus');
  const scroller = dialog.querySelector('.release-notes-scroll');
  const article = dialog.querySelector('article');
  const feedback = byId('copyFeedback');
  const popover = document.querySelector('[data-contact-popover]');
  const contactToggle = document.querySelector('[data-contact-toggle]');
  const contactClose = document.querySelector('[data-contact-close]');
  const contactLinks = popover?.querySelector('.contact-links');
  let currentLanguage, notesState = 'idle', backdropPressed = false, contactBehind = [];

  function setMarkedText(el, value) {
    el.replaceChildren(...String(value).split(/(RMinte(?:\s+AI\b)?|RM-01)/g).filter(Boolean).map(part => {
      if (!/^(RMinte(?:\s+AI\b)?|RM-01)$/.test(part)) return document.createTextNode(part);
      const span = document.createElement('span');
      span.className = 'rm-mark';
      span.textContent = part;
      return span;
    }));
  }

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
    const footerCopy = footerTranslations[lang];
    const currentYear = String(Math.max(2026, new Date().getFullYear()));
    document.querySelectorAll('[data-ota-text]').forEach(el => { el.textContent = copy[el.dataset.otaText]; });
    document.querySelectorAll('[data-ota-html]').forEach(el => { el.innerHTML = copy[el.dataset.otaHtml]; });
    document.querySelectorAll('[data-ota-label]').forEach(el => { el.setAttribute('aria-label', copy[el.dataset.otaLabel]); });
    document.querySelectorAll('[data-ota-footer-text]').forEach(el => {
      const key = el.dataset.otaFooterText;
      let value = footerCopy[key];
      if (key === 'footer') value = value.replace(/\b2026\b/, currentYear);
      setMarkedText(el, value);
    });
    document.querySelectorAll('[data-ota-footer-label]').forEach(el => { el.setAttribute('aria-label', footerCopy[el.dataset.otaFooterLabel]); });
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

  if (popover && contactToggle && contactClose) {
    popover.setAttribute('aria-modal', 'true');
    popover.inert = true;
    const scrim = document.createElement('div');
    scrim.className = 'contact-scrim';
    scrim.setAttribute('aria-hidden', 'true');
    popover.before(scrim);
    const setBehind = inert => {
      if (!inert) {
        contactBehind.forEach(el => { el.inert = false; });
        contactBehind = [];
        return;
      }
      for (let node = popover; node && node !== document.body; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling === node || sibling === scrim || sibling.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(sibling.tagName)) continue;
          sibling.inert = true;
          contactBehind.push(sibling);
        }
      }
    };
    const setContactOpen = open => {
      if (open === popover.classList.contains('active')) return;
      const focused = document.activeElement;
      const restoreFocus = !open && (popover.contains(focused) || focused === document.body || !focused);
      popover.inert = !open;
      popover.classList.toggle('active', open);
      scrim.classList.toggle('active', open);
      popover.setAttribute('aria-hidden', String(!open));
      contactToggle.setAttribute('aria-expanded', String(open));
      setBehind(open);
      if (open) {
        if (contactLinks) contactLinks.scrollTop = 0;
        contactClose.focus({ preventScroll: true });
      } else if (restoreFocus) {
        contactToggle.focus({ preventScroll: true });
      }
    };
    contactToggle.addEventListener('click', event => {
      event.stopPropagation();
      setContactOpen(!popover.classList.contains('active'));
    });
    popover.addEventListener('click', event => event.stopPropagation());
    popover.addEventListener('keydown', event => {
      if (popover.classList.contains('active') && event.key !== 'Escape') event.stopPropagation();
    });
    contactClose.addEventListener('click', () => setContactOpen(false));
    document.addEventListener('click', () => setContactOpen(false));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') setContactOpen(false);
    });
  }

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
