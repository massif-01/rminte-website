(function () {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  let lang = RM_I18N.initial();
  let currentRelease;
  let refreshIndex = () => {};
  let applyFilter = () => {};

  // Multi-language merged rows: selecting a language updates spec/size/date and the single right-aligned download link.
  const VARIANTS = {
    'hardware-security': [
      { lang: 'zh', label: '中文', href: '../assets/downloads/rm01-hardware-security-zh.pdf', download: 'RM-01-硬件安全说明-ZH.pdf', pages: 11, size: '350 KB', date: '2026-09-11' },
      { lang: 'en', label: 'EN', href: '../assets/downloads/rm01-hardware-security-en.pdf', download: 'RM-01-Hardware-Security-EN.pdf', pages: 13, size: '93 KB', date: '2026-09-11' }
    ],
    'security-guide': [
      { lang: 'zh', label: '中文', href: '../assets/downloads/tianshanos-security-page-guide-zh.pdf?v=guides-064-20261103', download: 'TianShanOS-Security-Page-Guide-Chinese.pdf', pages: 16, size: '520 KB', date: '2026-11-03' },
      { lang: 'en', label: 'EN', href: '../assets/downloads/tianshanos-security-page-guide-en.pdf?v=guides-064-20261103', download: 'TianShanOS-Security-Page-Guide-English.pdf', pages: 19, size: '242 KB', date: '2026-11-03' }
    ],
    'api-guide': [
      { lang: 'zh', label: '中文', href: '../assets/downloads/tianshanos-api-user-guide-zh.pdf?v=api-20261107', download: 'TianshanOS-API-User-Guide-Chinese.pdf', pages: 321, size: '1.7 MB', date: '2026-11-07' },
      { lang: 'en', label: 'EN', href: '../assets/downloads/tianshanos-api-user-guide-en.pdf?v=api-20261107', download: 'TianshanOS-API-User-Guide-English.pdf', pages: 311, size: '1.2 MB', date: '2026-11-07' }
    ],
    'intro-2026': [
      { lang: 'zh', label: '中文', href: 'https://downloads.rminte.com/materials/rminte-introduction-2026-zh-20260907.pdf', download: 'RMinte-产品介绍-2026-ZH.pdf', pages: 24, size: '23.3 MB', date: '' },
      { lang: 'en', label: 'EN', href: 'https://downloads.rminte.com/materials/rminte-introduction-2026-en-20260907.pdf', download: 'RMinte-Introduction-2026-EN.pdf', pages: 24, size: '23.2 MB', date: '' },
      { lang: 'ja', label: '日本語', href: 'https://downloads.rminte.com/materials/rminte-introduction-2026-ja-20260907.pdf', download: 'RMinte-Introduction-2026-JA.pdf', pages: 24, size: '23.3 MB', date: '' },
      { lang: 'ko', label: '한국어', href: 'https://downloads.rminte.com/materials/rminte-introduction-2026-ko-20260907.pdf', download: 'RMinte-Introduction-2026-KO.pdf', pages: 24, size: '23.2 MB', date: '' },
      { lang: 'es', label: 'Español', href: 'https://downloads.rminte.com/materials/rminte-introduction-2026-es-20260907.pdf', download: 'RMinte-Introduction-2026-ES.pdf', pages: 24, size: '23.2 MB', date: '' }
    ]
  };

  function formatPages(count, currentLang) {
    if (!count) return '';
    const unit = { zh: `${count} 页`, en: `${count} pages`, ja: `${count} ページ`, ko: `${count} 페이지`, es: `${count} páginas`, fr: `${count} pages` };
    return unit[currentLang] || unit.en;
  }

  function pickDefaultVariant(list, currentLang) {
    return list.find((item) => item.lang === currentLang) || list.find((item) => item.lang === 'en') || list[0];
  }

  function renderFields(row, spec, size, meta) {
    let fields = $('.download-fields', row);
    if (!fields) {
      fields = document.createElement('div');
      fields.className = 'download-fields';
      const copy = $('.download-copy', row);
      if (copy) copy.after(fields);
    }
    const items = [
      ['is-spec', spec],
      ['is-size', size],
      ['is-meta', meta]
    ];
    fields.replaceChildren(...items.map(([cls, value]) => {
      const span = document.createElement('span');
      const empty = !value;
      span.className = `download-field ${cls}${empty ? ' is-empty' : ''}`;
      if (empty) span.setAttribute('aria-hidden', 'true');
      span.textContent = empty ? '—' : value;
      return span;
    }));
  }

  function applyVariant(row, variantLang, isManual = false) {
    const key = row.dataset.variantGroup;
    const list = VARIANTS[key];
    if (!list) return;
    const chosen = list.find((item) => item.lang === variantLang) || pickDefaultVariant(list, lang);
    row.dataset.selectedVariant = chosen.lang;
    if (isManual) row.dataset.manualVariant = 'true';
    $$('.download-variant', row).forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.variantLang === chosen.lang));
    });
    const link = $('.download-action', row);
    if (link) {
      link.href = chosen.href;
      link.setAttribute('download', chosen.download);
    }
    renderFields(row, formatPages(chosen.pages, lang), chosen.size, chosen.date);
  }

  function buildVariantRows() {
    $$('[data-variant-group]').forEach((row) => {
      const key = row.dataset.variantGroup;
      const list = VARIANTS[key];
      if (!list) return;
      const copy = $('.download-copy', row);
      let bar = $('.download-variants', copy);
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'download-variants';
        bar.setAttribute('role', 'group');
        bar.setAttribute('aria-label', RM_I18N.text({ zh: '文档语言版本', en: 'Document language' }, lang));
        list.forEach((item) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'download-variant';
          btn.dataset.variantLang = item.lang;
          btn.textContent = item.label;
          btn.addEventListener('click', () => applyVariant(row, item.lang, true));
          bar.appendChild(btn);
        });
        copy.appendChild(bar);
      } else {
        bar.setAttribute('aria-label', RM_I18N.text({ zh: '文档语言版本', en: 'Document language' }, lang));
      }
      const nextLang = row.dataset.manualVariant ? row.dataset.selectedVariant : pickDefaultVariant(list, lang).lang;
      applyVariant(row, nextLang, false);
    });
  }

  function renderStaticRowFields() {
    $$('.download-row[data-spec], .download-row[data-size], .download-row[data-meta], .download-row[data-pages]').forEach((row) => {
      if (row.dataset.variantGroup) return;
      const pages = row.dataset.pages ? formatPages(Number(row.dataset.pages), lang) : '';
      const spec = pages || (row.dataset.specZh ? RM_I18N.text({ zh: row.dataset.specZh, en: row.dataset.specEn || row.dataset.specZh }, lang) : (row.dataset.spec || ''));
      const size = row.dataset.size || '';
      const meta = row.dataset.meta || '';
      renderFields(row, spec, size, meta);
    });
  }

  function applyRelease() {
    if (!currentRelease) return;
    $$('[data-tianshan-file]').forEach((link) => {
      const kind = link.dataset.tianshanFile;
      const row = link.closest('.download-row');
      link.href = `https://ota.rminte.com/${kind}?release=${currentRelease.snapshot}`;
      if (row && currentRelease[kind]) {
        const mb = `${(currentRelease[kind].size / 1024 / 1024).toFixed(1)} MB`;
        row.dataset.size = mb;
        row.dataset.meta = currentRelease.tag;
        renderFields(row, '', mb, currentRelease.tag);
      }
    });
  }

  async function loadRelease() {
    try {
      const response = await fetch('https://ota.rminte.com/release', { cache: 'no-store' });
      if (!response.ok) throw new Error(`Release lookup: ${response.status}`);
      currentRelease = await response.json();
      applyRelease();
    } catch (error) {
      console.warn('TianShanOS release metadata unavailable', error);
    }
  }

  function applyBrandFonts(root = document.body) {
    const textNodes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.closest('.rm-mark, [data-brand-font="ui"], script, style')) continue;
      if (/(?:RM-01|TianShanOS|TianshanOS|RMinte(?:\s+AI\b)?)(?![A-Za-z0-9_-]|\.[A-Za-z0-9])/.test(node.nodeValue)) textNodes.push(node);
    }
    textNodes.forEach((textNode) => {
      const parts = textNode.nodeValue.split(/(RM-01|TianShanOS|TianshanOS|RMinte(?:\s+AI\b)?)(?![A-Za-z0-9_-]|\.[A-Za-z0-9])/g);
      const fragment = document.createDocumentFragment();
      parts.forEach((part) => {
        if (/^(RM-01|TianShanOS|TianshanOS|RMinte(?:\s+AI\b)?)$/.test(part)) {
          const mark = document.createElement('span');
          mark.className = 'rm-mark';
          mark.textContent = part;
          fragment.appendChild(mark);
        } else if (part) {
          fragment.appendChild(document.createTextNode(part));
        }
      });
      textNode.replaceWith(fragment);
    });
  }

  function nameActions() {
    $$('.download-row, .download-release-row').forEach((row, index) => {
      const title = $('h3', row), action = $('.download-action, .download-release-link', row), label = action && $('[data-download-text]', action);
      if (!title || !label) return;
      title.id = title.id || `download-title-${index}`;
      label.id = label.id || `download-action-${index}`;
      action.setAttribute('aria-labelledby', `${label.id} ${title.id}`);
    });
  }

  function setupIndex() {
    const links = $$('.download-overview-item');
    const sections = links.map((link) => $(link.getAttribute('href'))).filter(Boolean);
    if (!links.length || !sections.length) return;
    const mark = (id) => links.forEach((link) => {
      const on = Boolean(id) && link.getAttribute('href') === `#${id}`;
      link.classList.toggle('is-current', on);
      if (on) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
    let queued = false;
    const update = () => {
      queued = false;
      const visible = sections.filter((section) => !section.hidden);
      if (!visible.length) { mark(null); return; }
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const line = window.innerHeight * 0.4;
      const current = atEnd ? visible[visible.length - 1] : visible.filter((section) => section.getBoundingClientRect().top <= line).pop() || visible[0];
      mark(current.id);
    };
    const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    refreshIndex = schedule;
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    links.forEach((link) => link.addEventListener('click', () => {
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target?.hidden) {
        const input = $('[data-download-filter-input]');
        if (input && input.value) {
          input.value = '';
          applyFilter();
        }
      }
      mark(id);
    }));
    update();
  }

  function setupFilter() {
    const form = $('[data-download-filter-form]');
    const input = $('[data-download-filter-input]');
    const empty = $('#downloadFilterEmpty');
    const kbd = $('[data-download-kbd]');
    if (!input) return;
    if (kbd && !/mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '')) {
      kbd.textContent = 'Ctrl K';
    }
    const sections = $$('.download-section');
    const normalize = (text) => (text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const collectGroups = (list) => {
      const groups = [];
      let current = null;
      Array.from(list ? list.children : []).forEach((child) => {
        if (child.classList.contains('download-release-row')) {
          current = { header: child, rows: [] };
          groups.push(current);
        } else if (child.classList.contains('download-row')) {
          if (!current) {
            current = { header: null, rows: [] };
            groups.push(current);
          }
          current.rows.push(child);
        }
      });
      return groups;
    };
    const matchesTokens = (haystack, tokens) => !tokens.length || tokens.every((token) => haystack.includes(token));
    const run = () => {
      const tokens = normalize(input.value).split(' ').filter(Boolean);
      let totalVisible = 0;
      sections.forEach((section) => {
        const headingText = normalize($('.download-section-head h2', section)?.textContent);
        const groups = collectGroups($('.download-list', section));
        const hasRows = groups.some((group) => group.rows.length > 0);
        if (!hasRows) {
          const match = matchesTokens(normalize(section.textContent), tokens);
          section.hidden = !match;
          if (match) totalVisible += 1;
          return;
        }
        let visibleInSection = 0;
        groups.forEach((group) => {
          const groupContext = `${headingText} ${normalize(group.header?.textContent)}`.trim();
          let visibleInGroup = 0;
          group.rows.forEach((row) => {
            const match = matchesTokens(`${groupContext} ${normalize(row.textContent)}`, tokens);
            row.hidden = !match;
            if (match) visibleInGroup += 1;
          });
          if (group.header) group.header.hidden = visibleInGroup === 0;
          visibleInSection += visibleInGroup;
        });
        section.hidden = visibleInSection === 0;
        totalVisible += visibleInSection;
      });
      if (empty) empty.hidden = totalVisible > 0;
      refreshIndex();
    };
    applyFilter = run;
    form?.addEventListener('submit', (event) => event.preventDefault());
    input.addEventListener('input', run);
    document.addEventListener('keydown', (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.focus();
        input.select();
      }
    });
  }

  function applyLanguage(nextLang) {
    lang = nextLang;
    RM_I18N.apply(lang);

    $$('[data-download-text]').forEach((element) => {
      const value = RM_I18N.text(element.dataset, lang);
      if (value !== undefined) element.textContent = value;
    });
    $$('[data-download-placeholder]').forEach((element) => {
      const value = RM_I18N.text(element.dataset, lang);
      if (value !== undefined) element.placeholder = value;
    });
    // Reset manual selection when visitor switches site language so default document matches new language.
    $$('[data-variant-group]').forEach((row) => { delete row.dataset.manualVariant; });
    buildVariantRows();
    renderStaticRowFields();
    applyRelease();
    applyBrandFonts();
    applyFilter();

    const menuButton = $('[data-menu-toggle]');
    if (menuButton) {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-label', RM_I18N.text({ zh: open ? '关闭菜单' : '打开菜单', en: open ? 'Close menu' : 'Open menu' }, lang));
    }

    window.dispatchEvent(new CustomEvent('download-language-change', { detail: lang }));
  }

  function setupLanguage() {
    RM_I18N.mount('[data-download-lang-toggle]', (next) => applyLanguage(next));
    applyLanguage(lang);
  }

  function setupMenu() {
    const overlay = $('#mobileOverlay');
    const button = $('[data-menu-toggle]');
    if (!overlay || !button) return;

    overlay.inert = true;
    const pageParts = ['.skip-link', '.site-shell', 'main', 'body > .footer'].map((selector) => $(selector)).filter(Boolean);
    function setOpen(open) {
      const restoreFocus = !open && overlay.contains(document.activeElement);
      overlay.inert = !open;
      pageParts.forEach((part) => { part.inert = open; });
      if (open) requestAnimationFrame(() => $('[data-menu-close]')?.focus({ preventScroll: true }));
      else if (restoreFocus) button.focus({ preventScroll: true });
      overlay.classList.toggle('active', open);
      overlay.setAttribute('aria-hidden', open ? 'false' : 'true');
      button.classList.toggle('active', open);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      button.setAttribute('aria-label', RM_I18N.text({ zh: open ? '关闭菜单' : '打开菜单', en: open ? 'Close menu' : 'Open menu' }, lang));
    }

    button.addEventListener('click', () => setOpen(!button.classList.contains('active')));
    $('[data-menu-close]')?.addEventListener('click', () => setOpen(false));
    $$('.mobile-links a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
    });
  }

  window.addEventListener('download-resources-change', () => {
    nameActions();
    applyBrandFonts(document.querySelector('#dealer-list'));
    applyFilter();
  });
  nameActions();
  setupLanguage();
  setupMenu();
  setupIndex();
  setupFilter();
  loadRelease();
})();
