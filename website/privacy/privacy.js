(() => {
  const article = document.querySelector('.policy-layout article');
  const list = document.querySelector('#chapters');
  const button = document.querySelector('#contents button');
  const summary = document.querySelector('#summary');
  const expand = open => button.setAttribute('aria-expanded', String(open));
  button.addEventListener('click', () => expand(button.getAttribute('aria-expanded') !== 'true'));
  list.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    expand(false);
    document.getElementById(link.hash.slice(1)).focus({ preventScroll: true });
  });
  list.parentElement.addEventListener('keydown', event => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      expand(false);
      button.focus();
    }
  });

  function paragraph(text) {
    const p = document.createElement('p');
    for (const part of text.split(/(support@rminte\.com|privacyquestions@cloudflare\.com|\[[^\]]+\])/)) {
      if (part.startsWith('[') || part.startsWith('support@') || part.startsWith('privacyquestions@')) {
        const link = document.createElement('a');
        const external = part.startsWith('[');
        link.textContent = external ? part.slice(1, -1) : part;
        link.href = external ? 'https://www.cloudflare.com/privacypolicy/' : 'mailto:' + part;
        p.append(link);
      } else p.append(part);
    }
    return p;
  }

  let current;
  function highlight() {
    const sections = [...article.children];
    if (!sections.length) return;
    const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const visible = bottom ? sections.at(-1) :
      sections.findLast(s => s.getBoundingClientRect().top <= 185) || sections[0];
    if (current === visible) return;
    current = visible;
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    list.querySelector(`[href="#${current.id}"]`).setAttribute('aria-current', 'location');
  }
  window.addEventListener('scroll', highlight, { passive: true });
  window.addEventListener('resize', highlight);

  RM_OPEN_DAY_PAGE.mount(async lang => {
    const title = RM_I18N.text({ zh: RM_SOFT.ui.zh.privacy, en: RM_SOFT.ui.en.privacy }, lang);
    document.title = title + ' · RMinte';
    document.querySelector('.policy-head h1').textContent = title;
    const response = await fetch(`./locales/${lang}.json?v=1`);
    const copy = await response.json();
    if (lang !== RM_I18N.current()) return;
    const anchor = location.hash.slice(1);
    summary.textContent = copy.summary;
    list.parentElement.setAttribute('aria-label', copy.contents);
    button.textContent = copy.contents;
    expand(false);
    article.replaceChildren();
    list.replaceChildren();
    for (const [id, [heading, ...body]] of Object.entries(copy.sections)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + id;
      link.textContent = heading;
      item.append(link);
      list.append(item);
      const section = document.createElement('section');
      section.id = id;
      section.tabIndex = -1;
      const h2 = document.createElement('h2');
      h2.textContent = heading;
      section.append(h2, ...body.map(paragraph));
      article.append(section);
    }
    if (Object.hasOwn(copy.sections, anchor)) document.getElementById(anchor).scrollIntoView();
    highlight();
  });
})();
