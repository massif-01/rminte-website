(function () {
  const data = window.RM_SOFT;
  let lang = RM_I18N.initial();
  let revealObserver;
  let activeNavCleanup;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const t = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return RM_I18N.text(value, lang);
  };
  const ui = (key) => RM_I18N.text({ zh: data.ui.zh[key], en: data.ui.en[key] }, lang);
  const markedTermPattern = /(?:RM-01|TianshanOS|EricLake|RMinte(?:\s+AI\b)?)/g;
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  function writeMarkedText(el, text) {
    const value = text == null ? '' : String(text);
    if (!value.includes('RM-01') && !value.includes('TianshanOS') && !value.includes('EricLake') && !value.includes('RMinte')) {
      el.textContent = value;
      return;
    }

    el.replaceChildren();
    let cursor = 0;
    value.replace(markedTermPattern, (match, index) => {
      if (index > cursor) el.append(document.createTextNode(value.slice(cursor, index)));
      const mark = document.createElement('span');
      mark.className = 'rm-mark';
      mark.textContent = match;
      el.append(mark);
      cursor = index + match.length;
      return match;
    });
    if (cursor < value.length) el.append(document.createTextNode(value.slice(cursor)));
  }

  function textEl(tag, text, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    writeMarkedText(el, text);
    return el;
  }

  function setUiText() {
    RM_I18N.apply(lang);
    $$('[data-ui]').forEach((el) => {
      const key = el.getAttribute('data-ui');
      const text = ui(key);
      const brandLine = key === 'productTitle' && text.match(/^TianshanOS\p{P}*/u)?.[0];
      if (brandLine) {
        el.replaceChildren(textEl('span', brandLine, 'system-title-brand'), text.slice(brandLine.length));
      } else {
        writeMarkedText(el, text);
      }
    });
    const title = $('[data-hero-title]');
    if (title) {
      title.replaceChildren(...ui('heroTitle').split('\n').map((line) => {
        const outer = document.createElement('span');
        outer.className = 'hero-title-line';
        outer.dataset.enter = 'line';
        outer.append(textEl('span', line, 'line-in'));
        return outer;
      }));
    }
  }

  function renderNav() {
    const desktop = $('#desktopNav');
    const mobile = $('#mobileNav');
    if (!desktop || !mobile) return;
    desktop.querySelectorAll(':scope > a').forEach((link) => link.remove());
    mobile.replaceChildren();

    data.nav.forEach(([id, label, options = {}]) => {
      const desktopLink = document.createElement('a');
      desktopLink.href = options.href || `#${id}`;
      desktopLink.textContent = t(label);
      if (options.className) desktopLink.className = options.className;
      if (!options.href) {
        desktopLink.dataset.navTarget = id;
        desktopLink.addEventListener('click', (event) => {
          event.preventDefault();
          goToSection(id);
        });
      }
      desktop.append(desktopLink);

      const mobileLink = document.createElement('a');
      mobileLink.href = options.href || `#${id}`;
      mobileLink.textContent = t(label);
      if (options.className) mobileLink.className = options.className;
      if (!options.href) {
        mobileLink.addEventListener('click', (event) => {
          event.preventDefault();
          closeMenu();
          goToSection(id);
        });
      }
      mobile.append(mobileLink);
    });
  }

  function goToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    if (history.pushState) history.pushState(null, '', `#${id}`);
    else location.hash = id;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $$('[data-nav-target]').forEach((link) => {
      link.classList.toggle('active', link.dataset.navTarget === id);
    });
  }

  function readingPosition() {
    const sections = $$('main > section');
    const section = sections.filter((item) => item.getBoundingClientRect().top <= 132).at(-1) || sections[0];
    const rect = section.getBoundingClientRect();
    const pinned = (section.classList.contains('is-scroll-teardown') || section.classList.contains('is-scroll-led') || section.classList.contains('is-scroll-story')) && rect.top <= 0 && rect.bottom >= innerHeight;
    return { section, pinned, progress: pinned ? -rect.top / (rect.height - innerHeight) : (132 - rect.top) / rect.height };
  }

  function restoreReadingPosition({ section, pinned, progress }) {
    const restore = () => {
      const rect = section.getBoundingClientRect();
      const offset = pinned ? progress * (rect.height - innerHeight) : progress * rect.height - 132;
      window.scrollTo({ top: rect.top + scrollY + offset, behavior: 'instant' });
    };
    restore();
    document.fonts.ready.then(() => requestAnimationFrame(restore));
  }

  function forceInitialTop() {
    const html = document.documentElement;
    const previousBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    const initialHash = window.location.hash;
    const restore = () => {
      if (window.location.hash === initialHash) window.scrollTo(0, 0);
    };
    restore();
    requestAnimationFrame(() => {
      restore();
      requestAnimationFrame(() => {
        restore();
        html.style.scrollBehavior = previousBehavior;
      });
    });
    [80, 240, 520].forEach((delay) => window.setTimeout(restore, delay));
  }

  function restoreInitialLocation() {
    const id = window.location.hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) {
      forceInitialTop();
      return;
    }

    const html = document.documentElement;
    const previousBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    const restore = () => {
      if (window.location.hash.slice(1) === id) target.scrollIntoView({ block: 'start' });
    };
    restore();
    requestAnimationFrame(() => {
      restore();
      requestAnimationFrame(() => {
        restore();
        html.style.scrollBehavior = previousBehavior;
      });
    });
    [140, 360, 700].forEach((delay) => window.setTimeout(restore, delay));
    $$('[data-nav-target]').forEach((link) => {
      link.classList.toggle('active', link.dataset.navTarget === id);
    });
  }

  function renderMetrics() {
    const root = $('#heroMetrics');
    if (!root) return;
    let glyphs = 0;
    root.replaceChildren(...data.metrics.map((metric, index) => {
      const item = document.createElement('div');
      item.className = 'metric';
      item.style.setProperty('--i', index);
      let [, number, unit] = /^(\d+)([A-Za-z]+)$/.exec(metric.value) || [];
      let label = t(metric.label);
      const counter = !unit && /^\d+$/.test(metric.value) ? /^[路个条台次]/.exec(label)?.[0] : undefined;
      if (counter) { number = metric.value; unit = counter; label = label.slice(1); }
      const value = document.createElement('strong');
      const glyph = (character, className) => {
        const el = document.createElement('span');
        el.className = `ch ${className}`.trim();
        el.style.setProperty('--ci', glyphs++);
        el.textContent = character;
        return el;
      };
      value.append(...[...(number || metric.value)].map((character) => glyph(character, '')));
      if (unit) {
        const wrap = document.createElement('span');
        wrap.className = 'unit';
        wrap.append(...[...unit].map((character) => glyph(character, 'is-unit')));
        value.append(wrap);
      }
      item.append(value, textEl('span', label));
      return item;
    }));
    root.classList.toggle('is-settled', Boolean(root.dataset.drawn));
    root.dataset.drawn = '1';
  }

  function renderCartridgePillars() {
    const root = $('#cartridgePillars');
    if (!root || !data.cartridgePillars) return;
    root.replaceChildren(...data.cartridgePillars.map((pillar) => {
      const card = document.createElement('article');
      card.className = 'cartridge-pillar';
      card.append(textEl('h3', t(pillar.title)), textEl('p', t(pillar.text)));
      return card;
    }));
  }

  function renderSpecsModal() {
    const tiersRoot = $('#specsTiers');
    const standardsRoot = $('#specsStandards');
    if (!tiersRoot || !standardsRoot || !data.specs) return;

    const infLabel = ui('specsInferenceLabel');
    const infTasksLabel = ui('specsInferenceTasksLabel');
    const appLabel = ui('specsAppLabel');
    const appTasksLabel = ui('specsAppTasksLabel');

    tiersRoot.replaceChildren(...data.specs.tiers.map((tier) => {
      const col = document.createElement('article');
      col.className = 'tier-col';

      const top = document.createElement('div');
      top.className = 'tier-top';
      top.append(textEl('h3', tier.name, 'tier-name'), textEl('p', t(tier.tagline), 'tier-tagline'));

      const infBlock = document.createElement('div');
      infBlock.className = 'tier-block';
      const vram = document.createElement('p');
      vram.className = 'tier-vram';
      vram.innerHTML = `${escapeHtml(tier.vram)} <small>GB VRAM</small>`;
      const infList = document.createElement('ul');
      infList.className = 'tier-workloads';
      tier.inferenceWorkloads.forEach((line) => {
        infList.append(textEl('li', t(line)));
      });
      infBlock.append(
        textEl('p', infLabel, 'tier-block-label'),
        vram,
        textEl('p', t(tier.compute), 'tier-compute'),
        textEl('p', infTasksLabel, 'tier-sub-label'),
        infList
      );

      const appBlock = document.createElement('div');
      appBlock.className = 'tier-block tier-block-app';
      appBlock.append(
        textEl('p', appLabel, 'tier-block-label'),
        textEl('p', t(tier.appCpu), 'tier-app-spec'),
        textEl('p', t(tier.appRam), 'tier-app-ram'),
        textEl('p', appTasksLabel, 'tier-sub-label'),
        textEl('p', t(tier.appWorkloads), 'tier-app-workloads')
      );

      col.append(top, infBlock, appBlock);
      return col;
    }));

    standardsRoot.replaceChildren(...data.specs.standards.map((std) => {
      const item = document.createElement('article');
      item.className = 'specs-standard-item';
      item.append(textEl('h4', t(std.title)), textEl('p', t(std.text)));
      return item;
    }));
  }

  function setupSpecsModal() {
    const dialog = $('#specsModal');
    if (!dialog) return;
    let lastTrigger = null;
    let backdropPressed = false;

    const isBackdrop = (event) => {
      if (event.target !== dialog) return false;
      const panel = $('.specs-panel', dialog);
      if (!panel) return true;
      const box = panel.getBoundingClientRect();
      return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    };

    const open = (trigger) => {
      lastTrigger = trigger || document.activeElement;
      backdropPressed = false;
      if (!dialog.open) {
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        dialog.showModal();
        const body = $('.specs-body', dialog);
        if (body) body.scrollTop = 0;
        if (scrollbarWidth > 0) document.documentElement.style.paddingRight = `${scrollbarWidth}px`;
        document.documentElement.style.overflow = 'hidden';
      }
    };

    const close = () => {
      if (dialog.open) dialog.close();
    };

    dialog.addEventListener('close', () => {
      document.documentElement.style.overflow = '';
      document.documentElement.style.paddingRight = '';
      lastTrigger?.focus?.({ preventScroll: true });
    });

    dialog.addEventListener('pointerdown', (event) => {
      backdropPressed = isBackdrop(event);
    });

    dialog.addEventListener('click', (event) => {
      if (backdropPressed && isBackdrop(event)) close();
      backdropPressed = false;
    });

    $$('[data-specs-open]').forEach((btn) => btn.addEventListener('click', () => open(btn)));
    $$('[data-specs-close]').forEach((btn) => btn.addEventListener('click', close));
  }

  // Spacious 3-stage orthogonal leader lines in 1000 x 562.5 (16:9) SVG space.
  // Group 1 (1+2), Group 2 (3+4), Group 3 (5 dual-branch) appear progressively so at most 1-2 callouts share the frame.
  const TEARDOWN_PATHS = {
    '1': ['M 515 432 L 515 380'],
    '2': ['M 215 148 L 215 190 L 515 190 L 515 284'],
    '3': ['M 315 162 L 315 190 L 588 190 L 588 211'],
    '4': ['M 680 408 L 680 358 L 578 318'],
    '5': [
      'M 140 176 L 140 208 L 305 208 L 305 315',
      'M 305 208 L 412 208 L 412 385 L 455 385'
    ]
  };
  const TEARDOWN_GROUP_PROGRESS = { 1: 0.45, 2: 0.67, 3: 0.90 };

  function scrollToTeardownGroup(groupId) {
    const section = $('#teardown');
    const targetProgress = TEARDOWN_GROUP_PROGRESS[groupId];
    if (!section || targetProgress == null) return;
    const scrollRange = section.offsetHeight - window.innerHeight;
    if (scrollRange <= 0) return;
    const top = section.getBoundingClientRect().top + window.scrollY + scrollRange * targetProgress;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  function renderTeardownCallouts() {
    const root = $('#teardownCallouts');
    const stepsRoot = $('#teardownSteps');
    const legend = $('#teardownLegend');
    if (!root || !data.teardownCallouts) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'teardown-callout-svg');
    svg.setAttribute('viewBox', '0 0 1000 562.5');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const groupSvgMap = new Map();
    [1, 2, 3].forEach((gid) => {
      const g = document.createElementNS(svgNS, 'g');
      g.setAttribute('class', 'callout-svg-group');
      g.setAttribute('data-group', String(gid));
      svg.appendChild(g);
      groupSvgMap.set(gid, g);
    });

    const frag = document.createDocumentFragment();
    const mobileDots = document.createDocumentFragment();

    data.teardownCallouts.forEach((item) => {
      const svgGroup = groupSvgMap.get(item.group) || svg;
      const paths = TEARDOWN_PATHS[item.num] || [];
      paths.forEach((d) => {
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', d);
        path.setAttribute('class', 'callout-line');
        svgGroup.appendChild(path);
      });

      item.anchors.forEach(([ax, ay]) => {
        const cx = (ax * 10).toFixed(1);
        const cy = (ay * 5.625).toFixed(1);

        const halo = document.createElementNS(svgNS, 'circle');
        halo.setAttribute('cx', cx);
        halo.setAttribute('cy', cy);
        halo.setAttribute('r', '7.5');
        halo.setAttribute('class', 'callout-halo');
        svgGroup.appendChild(halo);

        const dot = document.createElementNS(svgNS, 'circle');
        dot.setAttribute('cx', cx);
        dot.setAttribute('cy', cy);
        dot.setAttribute('r', '3.2');
        dot.setAttribute('class', 'callout-dot');
        svgGroup.appendChild(dot);

        const pin = document.createElement('span');
        pin.className = 'teardown-mobile-pin';
        pin.style.left = `${ax}%`;
        pin.style.top = `${ay}%`;
        pin.textContent = item.num;
        mobileDots.appendChild(pin);
      });

      const box = document.createElement('div');
      box.className = `teardown-callout-label callout-n-${item.num}`;
      box.dataset.group = String(item.group);
      box.style.left = `${item.label[0]}%`;
      box.style.top = `${item.label[1]}%`;

      const head = document.createElement('div');
      head.className = 'teardown-callout-head';
      const badge = document.createElement('span');
      badge.className = 'teardown-callout-num';
      badge.textContent = item.num;
      head.append(badge, textEl('strong', t(item.name)));
      box.append(head, textEl('p', t(item.summary)));
      frag.appendChild(box);
    });

    root.replaceChildren(svg, frag, mobileDots);

    if (stepsRoot && data.teardownGroups) {
      const currentGroup = root.dataset.activeGroup || '0';
      const stepsVisible = stepsRoot.classList.contains('is-visible') && currentGroup !== '0';
      stepsRoot.replaceChildren(...data.teardownGroups.map((group) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `teardown-step${String(group.id) === currentGroup ? ' is-active' : ''}`;
        btn.dataset.stepGroup = String(group.id);
        btn.setAttribute('aria-pressed', String(String(group.id) === currentGroup));
        const num = document.createElement('span');
        num.className = 'teardown-step-num';
        num.textContent = group.range;
        btn.append(num, textEl('span', t(group.label), 'teardown-step-label'));
        btn.addEventListener('click', () => scrollToTeardownGroup(group.id));
        return btn;
      }));
      stepsRoot.classList.toggle('is-visible', stepsVisible);
      stepsRoot.inert = !stepsVisible;
      if (stepsVisible) stepsRoot.removeAttribute('aria-hidden');
      else stepsRoot.setAttribute('aria-hidden', 'true');
    }

    if (legend) {
      legend.replaceChildren(...data.teardownCallouts.map((item) => {
        const li = document.createElement('li');
        const num = document.createElement('span');
        num.className = 'teardown-legend-num';
        num.textContent = item.num;
        const body = document.createElement('div');
        body.append(textEl('strong', t(item.name)), textEl('p', t(item.summary)));
        li.append(num, body);
        return li;
      }));
    }
  }

  let expandedEngine = 0;
  let activeSystem = 0;

  function updateEngine() {
    const scene = Math.max(0, expandedEngine);
    const art = $('#engineArt');
    const shown = art.classList.contains('is-still') ? 0 : scene;
    art.setAttribute('aria-label', ui('egAria' + shown));
    if (art.dataset.scene !== String(scene)) {
      art.dataset.scene = scene;
      art.dispatchEvent(new Event('scenechange'));
    }
    document.querySelectorAll('[data-engine-toggle]').forEach((button, index) => {
      button.setAttribute('aria-expanded', String(index === expandedEngine));
      document.getElementById(`engineDetail${index}`).hidden = index !== expandedEngine;
    });
  }

  function updateSystem() {
    const graph = $('#networkGraph');
    inspection.clearInspection();
    graph.dataset.focus = activeSystem;
    graph.setAttribute('aria-labelledby', 'productTitle systemTab' + activeSystem);
    graph.setAttribute('aria-describedby', 'systemTopology systemPanel' + activeSystem);
    graph.dispatchEvent(new Event('scenechange'));
    document.querySelectorAll('[data-system-tab]').forEach((button, index) => {
      const selected = index === activeSystem;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      document.getElementById(`systemPanel${index}`).hidden = !selected;
    });
  }

  function setupInspection() {
    const stage = $('#networkGraph');
    const canvas = stage.querySelector('canvas');
    let selection = -1;
    const legends = [
      { zh: "TianshanOS\n独立带外管理计算机\nESP32-S3 · SPI · W5500\n独立配置存储", en: "TianshanOS\nOut-of-band computer\nESP32-S3 \u00b7 SPI \u00b7 W5500\nConfiguration storage" },
      { zh: "ARM + CUDA\n推理计算机\nCFe 独立存储\nPCIe · MAC/PHY", en: "ARM + CUDA\nInference computer\nCFe storage\nPCIe \u00b7 MAC/PHY" },
      { zh: "Intel x86\n应用计算机\nNVMe 独立存储\nPCIe · MAC/PHY", en: "Intel x86\nApplication computer\nNVMe storage\nPCIe \u00b7 MAC/PHY" },
      { zh: "Ethernet\n板载交换机\nRTL8367RB\n三路千兆以太网", en: "Ethernet\nOnboard switch\nRTL8367RB\n3 Gigabit Ethernet links" },
    ];
    let pinned = -1,
      hover = -1,
      tabbed = -1,
      buttons,
      note;
    function show() {
      const next = tabbed !== -1 ? tabbed : pinned !== -1 ? pinned : hover;
      if (next !== selection) {
        selection = next;
        stage.dataset.inspect = selection;
        stage.dispatchEvent(new Event('scenechange'));
      }
      const text =
        selection < 0
          ? ''
          : [...buttons[selection].querySelectorAll('small,em')].map((el) => el.textContent).join('  ·  ');
      if (note.textContent !== text) note.textContent = text;
      buttons.forEach((btn, i) => {
        btn.setAttribute('aria-pressed', String(i === pinned));
        btn.classList.toggle('is-lit', selection === i);
        btn.classList.toggle('is-quiet', selection !== -1 && selection !== i);
      });
    }
    function clearInspection() {
      if (selection === -1) return;
      hover = pinned = tabbed = -1;
      show();
    }
    function setLegend() {
      clearInspection();
      buttons.forEach((btn, i) => {
        const [title, subtitle, line1, line2] = t(legends[i]).split('\n');
        btn.querySelector('b').textContent = title;
        btn.querySelector('span').textContent = subtitle;
        btn.querySelector('small').textContent = line1;
        if (i === 0) btn.querySelector('small').dataset.pair = line1 + '  ·  ' + line2;
        btn.querySelector('em').textContent = line2;
        btn.setAttribute('aria-label', [title, subtitle, line1, line2].join(lang === 'zh' ? '，' : ', '));
      });
    }
    function bind() {
      const panel = canvas.closest('.network-scene');
      note = document.createElement('div');
      note.className = 'ts-note';
      note.setAttribute('aria-hidden', 'true');
      panel.append(note);
      // A node's label and its canvas hit area resolve to the same button.
      const areas = [
        [0.5, 0.316, 0.113, 0.135],
        [0.266, 0.38, 0.17, 0.22],
        [0.742, 0.405, 0.18, 0.205],
        [0.5, 0.62, 0.116, 0.129],
      ];
      buttons = areas.map((_, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ts-legend ts-pos-' + i;
        btn.innerHTML = '<b></b><span></span><small></small><em></em>';
        panel.append(btn);
        btn.addEventListener('focus', () => {
          if (btn.matches(':focus-visible')) {
            tabbed = i;
            show();
          }
        });
        btn.addEventListener('blur', () => {
          tabbed = -1;
          show();
        });
        btn.onclick = () => toggle(i);
        return btn;
      });
      function toggle(i) {
        pinned = pinned === i ? -1 : i;
        hover = tabbed = -1;
        show();
      }
      function nearest(e) {
        const label = e.target.closest('.ts-legend');
        if (label) return buttons.indexOf(label);
        const box = canvas.parentElement.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width,
          y = (e.clientY - box.top) / box.height;
        return areas.findIndex(([u, v, w, h]) => ((x - u) / w) ** 2 + ((y - v) / h) ** 2 < 1);
      }
      panel.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const active = nearest(e);
        if (hover !== active) {
          hover = active;
          panel.classList.toggle('near-light', active >= 0);
          show();
        }
      });
      panel.addEventListener('pointerleave', () => {
        hover = -1;
        panel.classList.remove('near-light');
        show();
      });
      panel.addEventListener('click', (e) => {
        if (!e.target.closest('.ts-legend')) toggle(nearest(e));
      });
      document.addEventListener('pointerdown', (e) => {
        if (!panel.contains(e.target)) clearInspection();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') clearInspection();
      });
      show();
    }

    bind();
    return { setLegend, clearInspection };
  }
  let inspection;

  // Controls own the state. Imported renderers own only GPU resources.
  function observeArtwork(stage, load, onPoster) {
    const canvas = stage.querySelector('canvas');
    const poster = stage.querySelector('img');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let pending,
      module,
      scene,
      gl,
      frame = 0,
      visible = false,
      last = 0;
    let lost = false,
      failed = false,
      sizeDirty = true,
      scrollDirty = true;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    function request() {
      if (!frame && scene && visible && !document.hidden) frame = requestAnimationFrame(paint);
    }
    function paint(now) {
      frame = 0;
      try {
        if (sizeDirty) {
          if (!canvas.clientWidth || !canvas.clientHeight) return;
          scene.resize();
          sizeDirty = false;
        }
        if (scrollDirty) scene.scroll?.();
        scrollDirty = false;
        const dt = Math.min(0.06, Math.max(0, now - last) / 1000);
        last = now;
        scene.draw(now, dt, motion.matches);
        if (stage.classList.contains('is-still')) {
          stage.classList.remove('is-still');
          onPoster?.();
        }
        if (!motion.matches) request();
      } catch (error) {
        fail(error);
      }
    }
    function showPoster() {
      if (!poster.hasAttribute('src')) poster.src = poster.dataset.src;
      stage.classList.add('is-still');
      stage.style.removeProperty('--lab');
      for (const label of stage.querySelectorAll('.engine-label')) {
        label.style.removeProperty('transform');
        label.style.removeProperty('--engine-label-width');
      }
      onPoster?.();
    }
    function fail(error) {
      if (failed || lost || gl?.isContextLost()) return;
      failed = true;
      stop();
      scene = null;
      near.disconnect();
      view.disconnect();
      resize.disconnect();
      events.abort();
      showPoster();
      if (error) console.error('[' + stage.id + '] artwork initialization or rendering failed', error);
    }
    function build() {
      // Both shaders fill opaque RGBA. Keep the native alpha channel to avoid
      // an extra opaque-surface conversion, and use depth only for the plates.
      gl ??= canvas.getContext('webgl2', {
        depth: stage.id === 'engineArt',
        antialias: devicePixelRatio < 2,
        powerPreference: 'high-performance',
      });
      if (!gl) {
        fail();
        return;
      }
      scene = module.create(stage, canvas, gl);
      sizeDirty = scrollDirty = true;
      last = performance.now();
      request();
    }
    async function mount() {
      if (pending || scene || lost || failed) return;
      const attempt = new AbortController();
      pending = attempt;
      try {
        const renderer = await load();
        if (attempt.signal.aborted) return;
        await renderer.prepare?.();
        if (attempt.signal.aborted || lost) return;
        // A dynamic import can finish before the next observer notification.
        const r = stage.getBoundingClientRect();
        if (r.bottom < -innerHeight || r.top > 2 * innerHeight) return;
        module = renderer;
        build();
        near.disconnect();
      } catch (error) {
        if (!attempt.signal.aborted) fail(error);
      } finally {
        if (pending === attempt) pending = null;
      }
    }
    function abortPending() {
      pending?.abort();
      pending = null;
    }
    const events = new AbortController(),
      options = { signal: events.signal };
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.at(-1).isIntersecting) mount();
        else abortPending();
      },
      { rootMargin: '100% 0px' },
    );
    const view = new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting;
      last = performance.now();
      scrollDirty = true;
      if (visible) request();
      else stop();
    });
    const resize = new ResizeObserver(() => {
      sizeDirty = scrollDirty = true;
      request();
    });
    stage.addEventListener('scenechange', request, options);
    stage.addEventListener(
      'pointermove',
      (e) => {
        if (scene && !motion.matches && e.pointerType !== 'touch') scene.point(e);
      },
      options,
    );
    stage.addEventListener('pointerleave', () => scene?.point(null), options);
    if (stage.id === 'engineArt') {
      addEventListener(
        'scroll',
        () => {
          if (!visible || motion.matches) return;
          scrollDirty = true;
          request();
        },
        { passive: true, signal: events.signal },
      );
    }
    motion.addEventListener(
      'change',
      () => {
        scrollDirty = true;
        scene?.point(null);
        request();
      },
      options,
    );
    document.addEventListener(
      'visibilitychange',
      () => {
        last = performance.now();
        if (document.hidden) stop();
        else request();
      },
      options,
    );
    canvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        lost = true;
        stop();
        abortPending();
        scene = null;
        showPoster();
      },
      options,
    );
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        lost = false;
        try {
          build();
        } catch (error) {
          fail(error);
        }
      },
      options,
    );
    near.observe(stage);
    view.observe(stage);
    resize.observe(stage);
    if (location.hash === '#' + stage.closest('section').id) mount();
  }

  function watchGraphics() {
    observeArtwork($('#networkGraph'), () => import('./home-architecture.js?v=stability-1'));
    observeArtwork($('#engineArt'), () => import('./engine-glass.js?v=stability-1'), updateEngine);
  }

  function renderExperience() {
    document.getElementById('engineReading').innerHTML = data.engine.map((item, index) => `<article class="engine-topic">
      <h3><button class="engine-topic-toggle" type="button" id="engineToggle${index}" data-engine-toggle="${index}" aria-expanded="${index === expandedEngine}" aria-controls="engineDetail${index}">${escapeHtml(t(item.title))}<svg class="topic-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></button></h3>
      <div class="engine-detail" id="engineDetail${index}" role="region" aria-labelledby="engineToggle${index}" ${index === expandedEngine ? '' : 'hidden'}><p>${escapeHtml(t(item.text))}</p></div>
    </article>`).join('');
    document.querySelectorAll('[data-engine-toggle]').forEach((button) => button.addEventListener('click', () => {
      const index = Number(button.dataset.engineToggle);
      expandedEngine = expandedEngine === index ? -1 : index;
      updateEngine();
    }));
    document.getElementById('systemReading').innerHTML = `<div class="system-tabs" role="tablist" aria-label="${escapeHtml(RM_I18N.text({ zh: 'TianshanOS 功能', en: 'TianshanOS capabilities' }, lang))}">${data.pillars.map((item, index) => `<button type="button" role="tab" id="systemTab${index}" data-system-tab="${index}" aria-controls="systemPanel${index}" aria-selected="${index === activeSystem}" tabindex="${index === activeSystem ? 0 : -1}">${escapeHtml(t(item.title))}</button>`).join('')}</div><div class="system-panels">${data.pillars.map((item, index) => `<div role="tabpanel" tabindex="0" class="system-panel" id="systemPanel${index}" aria-labelledby="systemTab${index}" ${index === activeSystem ? '' : 'hidden'}><p>${escapeHtml(t(item.text))}</p></div>`).join('')}</div>`;
    const tabs = Array.from(document.querySelectorAll('[data-system-tab]'));
    tabs.forEach((button, index) => {
      button.addEventListener('click', () => { activeSystem = index; updateSystem(); });
      button.addEventListener('keydown', (event) => {
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next === undefined) return;
        event.preventDefault();
        activeSystem = next;
        updateSystem();
        tabs[next].focus();
      });
    });
    updateEngine();
    inspection.setLegend();
    updateSystem();
  }

  function setupLedMatrix() {
    const section = $('#led-matrix');
    const sticky = $('.led-sticky', section);
    const introLayer = $('.led-intro-layer', section);
    const introHead = $('.led-intro-head', section);
    const chassisStage = $('#ledChassisStage');
    const frontCanvas = $('#ledFrontCanvas');
    const stageLayer = $('#ledStageLayer');
    const stageCanvas = $('#ledStageCanvas');
    if (!section || !stageCanvas || !frontCanvas) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const N = 32;
    const modes = ['logo', 'pulse', 'face', 'wave'];
    const cycleDuration = 3.8;

    const logoGrid = new Float32Array(N * N);
    const RMINTE_PATH = 'M600.2470 291.1110 C571.3830 307.8450 476.7520 362.5150 476.7520 362.5150 L476.7520 362.5150 C467.6320 366.7890 465.1600 367.2590 455.9610 362.8350 L455.9610 362.8350 C400.1720 336.0050 347.1980 277.4420 280.6460 313.9390 L280.6460 313.9390 C224.7150 344.6100 231.9340 401.9990 231.7640 456.7370 L231.7640 456.7370 C231.7100 474.1270 231.4810 520.0960 231.5430 537.0590 L231.5430 537.0590 C231.6050 553.7760 233.0690 555.9260 243.6210 564.0170 L243.6210 564.0170 C261.2290 575.1100 282.3990 587.3330 304.8490 601.7740 L304.8490 601.7740 C312.9570 606.9900 314.9810 613.4030 307.4310 620.4550 L307.4310 620.4550 C278.7570 637.6970 267.5530 643.6730 241.5000 659.1780 L241.5000 659.1780 C233.8980 663.7010 232.4670 665.4560 241.0660 670.6540 L241.0660 670.6540 C259.5330 681.8170 271.4890 688.3030 291.4970 700.1190 L291.4970 700.1190 C300.9640 705.7100 309.5870 710.5900 321.7980 717.6590 L321.7980 717.6590 C326.7870 720.5470 331.4400 716.7920 331.4400 716.7920 L331.4400 716.7920 C384.3220 686.1290 400.5970 676.4470 441.9230 652.4430 L441.9230 652.4430 C451.7720 646.7200 462.1790 638.0110 473.8690 643.8170 L473.8690 643.8170 C551.2620 686.7000 594.8380 734.7200 660.6560 685.5440 L660.6560 685.5440 C680.6460 670.6080 695.6870 645.2710 698.3490 620.9940 L698.3490 620.9940 L698.3490 456.2200 C696.8280 443.0250 673.3150 435.7960 659.3850 427.6460 L659.3850 427.6460 C650.8030 422.6240 624.1750 408.2880 619.7710 401.1660 L619.7710 401.1660 C615.1390 393.6780 621.6840 388.5450 627.1560 384.5480 L627.1560 384.5480 C646.2370 370.6080 671.6030 360.4950 691.6010 347.4490 L691.6010 347.4490 C693.3790 346.0050 696.4300 343.6150 693.1240 340.7810 L693.1240 340.7810 L611.6680 291.9970 C611.6680 291.9970 608.1750 290.0740 604.4320 290.0740 L604.4320 290.0740 C603.0140 290.0740 601.5600 290.3500 600.2470 291.1110 M327.2810 593.1170 C326.2190 532.5570 327.7800 470.7180 326.6050 409.7120 L326.6050 409.7120 C326.6050 406.3890 326.8020 403.8540 328.8750 402.5800 L328.8750 402.5800 C331.1770 401.1650 336.0890 403.9430 338.1850 404.9280 L338.1850 404.9280 C361.5100 418.8650 385.8920 432.3340 408.5830 445.6580 L408.5830 445.6580 C417.7390 451.0340 416.6300 452.4110 417.6830 458.5910 L417.6830 458.5910 C417.8810 504.5910 417.8920 520.9580 417.6840 547.7330 L417.6840 547.7330 C417.6270 555.0410 412.1820 559.6640 406.4550 563.3270 L406.4550 563.3270 C391.3260 573.0040 371.8230 584.3210 348.7040 596.5850 L348.7040 596.5850 C344.9160 598.5950 339.5960 600.7770 335.1980 600.7760 L335.1980 600.7760 C331.0830 600.7760 327.7730 598.8660 327.2810 593.1170 M591.9920 602.3340 C553.8740 581.0390 552.2860 579.6770 518.1710 559.8270 L518.1710 559.8270 C514.6300 557.1710 512.9480 556.5510 512.9850 551.4260 L512.9850 551.4260 C512.8850 523.7870 512.0420 495.5470 512.4650 461.4550 L512.4650 461.4550 C512.5540 454.3630 512.3480 450.5700 520.8130 445.8530 L520.8130 445.8530 C551.6330 427.8730 554.7670 424.5990 578.9150 411.9890 L578.9150 411.9890 C592.0430 405.1340 603.3470 400.6360 603.5430 420.2610 L603.5430 420.2610 C604.1130 477.7220 604.5850 512.6650 603.5470 599.4800 L603.5470 599.4800 C603.4340 600.9800 603.3920 603.3830 602.3190 604.4710 L602.3190 604.4710 C601.5830 605.2160 600.6820 605.5080 599.7040 605.5080 L599.7040 605.5080 C597.0930 605.5080 593.9430 603.4240 591.9920 602.3340';
    (() => {
      const c = document.createElement('canvas');
      c.width = N;
      c.height = N;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#000';
      g.fillRect(0, 0, N, N);
      const scale = 26.0 / 466.8;
      g.save();
      g.translate(N / 2 - 464.9 * scale, N / 2 - 505.3 * scale);
      g.scale(scale, scale);
      g.fillStyle = '#fff';
      g.fill(new Path2D(RMINTE_PATH), 'evenodd');
      g.restore();
      const px = g.getImageData(0, 0, N, N).data;
      for (let i = 0; i < N * N; i += 1) logoGrid[i] = px[i * 4] / 255;
    })();

    function sampleMode(x, y, time, mode) {
      const cx = (N - 1) / 2;
      const cy = (N - 1) / 2;
      if (mode === 'logo') {
        const base = logoGrid[y * N + x];
        if (base < 0.14) return 0.02;
        const shimmer = 0.84 + 0.16 * Math.sin((x + y) * 0.22 - time * 2.2);
        return Math.min(1, base * shimmer);
      }
      if (mode === 'pulse') {
        const d = Math.hypot(x - cx, y - cy);
        const ring = Math.sin(d * 0.55 - time * 3.0) * 0.5 + 0.5;
        const core = Math.exp(-d * 0.125);
        return Math.min(1, ring * 0.62 * core + core * 0.38);
      }
      if (mode === 'face') {
        const blink = (time % 3.6) > 3.42;
        const lx = 10.5;
        const rx = 21.5;
        const ey = 12;
        const dL = Math.hypot(x - lx, y - ey);
        const dR = Math.hypot(x - rx, y - ey);
        if (blink) {
          if (Math.abs(y - ey) <= 0.7 && ((x >= 8 && x <= 13) || (x >= 19 && x <= 24))) return 0.92;
        } else if (dL <= 2.4 || dR <= 2.4) {
          return 0.94;
        }
        const mx = x - cx;
        const my = y - 18.5;
        const md = Math.hypot(mx, my);
        if (my > 0.5 && Math.abs(md - 6.2) < 1.05 && Math.abs(mx) < 6.4) return 0.88;
        return 0.02;
      }
      const v = Math.sin(x * 0.28 - time * 2.6 + Math.sin(y * 0.2) * 1.35) * 0.5 + 0.5;
      return Math.pow(v, 2.3);
    }

    function drawMatrix(ctx, ox, oy, size, time, alphaScale, drawBg, forceMode) {
      if (drawBg) {
        ctx.fillStyle = '#020305';
        ctx.fillRect(ox, oy, size, size);
      }
      const pad = size * 0.065;
      const step = (size - pad * 2) / (N - 1);
      const radius = step * 0.34;

      let mA = forceMode;
      let mB = forceMode;
      let mix = 0;
      if (!forceMode) {
        const totalIdx = time / cycleDuration;
        const idxA = Math.floor(totalIdx) % modes.length;
        const idxB = (idxA + 1) % modes.length;
        const local = totalIdx - Math.floor(totalIdx);
        const fadeStart = 0.84;
        mix = local > fadeStart ? (local - fadeStart) / (1 - fadeStart) : 0;
        mix = mix * mix * (3 - 2 * mix);
        mA = modes[idxA];
        mB = modes[idxB];
      }

      for (let y = 0; y < N; y += 1) {
        for (let x = 0; x < N; x += 1) {
          const bA = sampleMode(x, y, time, mA);
          const b = mix > 0 ? bA * (1 - mix) + sampleMode(x, y, time, mB) * mix : bA;
          const px = ox + pad + x * step;
          const py = oy + pad + y * step;
          if (drawBg) {
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            ctx.beginPath();
            ctx.arc(px, py, radius, 0, Math.PI * 2);
            ctx.fill();
          }
          if (b > 0.06) {
            const isSapphire = (mA === 'pulse' && mix < 0.5) && Math.hypot(x - 15.5, y - 15.5) > 6.5;
            const a = (b * 0.96 * alphaScale).toFixed(3);
            ctx.fillStyle = isSapphire ? `rgba(168, 184, 240, ${a})` : `rgba(242, 244, 246, ${a})`;
            ctx.beginPath();
            ctx.arc(px, py, radius * (0.74 + b * 0.3), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    let cleanChassis = null;
    let frontLoadState = 'idle';
    let frontRetries = 0;
    let frontWarmupCleanup = null;
    let lastScrollMode = null;
    let lazyObs = null;
    const maxFrontRetries = 2;
    const glassBox = {
      x: 0.0,
      y: (1017 - 843) / 1609,
      w: (1355 - 476) / 1062,
      h: (1898 - 1017) / 1609
    };
    let currentUnderGlow = 0;
    let currentIntroAlpha = 1;
    let lastDrawnFrontGlow = -1;

    // Lazily pre-rendered radial sprites + static frosted-glass scatter map for #ledFrontCanvas.
    // Built on first lit frame (avoiding eager allocation in reduced-motion / short viewports)
    // and avoids per-frame ctx.filter blur (Safari jank + edge-box clipping).
    const BLOOM_MARGIN = 0.16; // relative to gSize on each side (total 1.32x gSize, inside glassBox)
    let frontGlowAssets = null;
    let frontGlowInitFailed = false;

    const makeDotSprite = (size, stops) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      if (!g) return null;
      const r = size / 2;
      const grad = g.createRadialGradient(r, r, 0, r, r, r);
      for (const [offset, alpha] of stops) {
        grad.addColorStop(offset, `rgba(255, 255, 255, ${alpha})`);
      }
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    };

    const ensureFrontGlowAssets = () => {
      if (frontGlowAssets || frontGlowInitFailed) return frontGlowAssets;
      const softDotSprite = makeDotSprite(48, [
        [0, 1],
        [0.34, 0.94],
        [0.58, 0.46],
        [0.80, 0.12],
        [1, 0]
      ]);
      const coreDotSprite = makeDotSprite(32, [
        [0, 1],
        [0.48, 0.96],
        [0.78, 0.34],
        [1, 0]
      ]);
      const haloSprite = makeDotSprite(64, [
        [0, 0.42],
        [0.28, 0.19],
        [0.62, 0.05],
        [1, 0]
      ]);
      const bloomBuf = document.createElement('canvas');
      bloomBuf.width = 320;
      bloomBuf.height = 320;
      const bctx = bloomBuf.getContext('2d');
      if (!softDotSprite || !coreDotSprite || !haloSprite || !bctx) {
        frontGlowInitFailed = true;
        return null;
      }

      const activeCells = [];
      for (let y = 0; y < N; y += 1) {
        for (let x = 0; x < N; x += 1) {
          const base = logoGrid[y * N + x];
          if (base >= 0.14) activeCells.push({ x, y, base, diag: (x + y) * 0.22 });
        }
      }

      const span = bloomBuf.width;
      const innerSize = span / (1 + BLOOM_MARGIN * 2);
      const innerOrigin = (span - innerSize) / 2;
      const pad = innerSize * 0.065;
      const step = (innerSize - pad * 2) / (N - 1);
      // Use screen accumulation so dense strokes stay silky without clipping to flat white blobs.
      bctx.globalCompositeOperation = 'screen';
      const midDiam = step * 3.1;
      const wideDiam = step * 6.8;
      for (let i = 0; i < activeCells.length; i += 1) {
        const cell = activeCells[i];
        const px = innerOrigin + pad + cell.x * step;
        const py = innerOrigin + pad + cell.y * step;
        bctx.globalAlpha = cell.base * 0.17;
        bctx.drawImage(haloSprite, px - midDiam / 2, py - midDiam / 2, midDiam, midDiam);
        bctx.globalAlpha = cell.base * 0.05;
        bctx.drawImage(haloSprite, px - wideDiam / 2, py - wideDiam / 2, wideDiam, wideDiam);
      }
      bctx.globalAlpha = 1;
      bctx.globalCompositeOperation = 'source-over';

      frontGlowAssets = {
        softDotSprite,
        coreDotSprite,
        bloomBuf,
        activeCells,
        brightBuf: new Float32Array(activeCells.length)
      };
      return frontGlowAssets;
    };

    let stickyFitsViewport = true;

    const getNavSafe = () => parseFloat(window.getComputedStyle(section).getPropertyValue('--led-nav-safe')) || 68;

    const measureStickyFit = () => {
      if (motion.matches || window.innerHeight < 620) {
        stickyFitsViewport = false;
        return;
      }
      if (!sticky) {
        stickyFitsViewport = true;
        return;
      }
      const wasScroll = section.classList.contains('is-scroll-led');
      if (!wasScroll) section.classList.add('is-scroll-led');
      const stickyH = sticky.offsetHeight;
      stickyFitsViewport = stickyH <= window.innerHeight - getNavSafe() + 2;
      if (stickyFitsViewport) {
        section.style.setProperty('--led-h', `${stickyH}px`);
      } else if (!wasScroll) {
        section.classList.remove('is-scroll-led');
      }
    };

    const isScrollLed = () => !motion.matches && window.innerHeight >= 620 && stickyFitsViewport;

    const cancelFrontWarmup = () => {
      if (!frontWarmupCleanup) return;
      frontWarmupCleanup();
      frontWarmupCleanup = null;
    };

    const loadFrontChassis = (allowRetry = false) => {
      if (!isScrollLed() || frontLoadState === 'loading' || frontLoadState === 'loaded') return;
      if (frontLoadState === 'failed' && (!allowRetry || frontRetries >= maxFrontRetries)) return;
      cancelFrontWarmup();
      frontLoadState = 'loading';
      const frontImg = new Image();
      frontImg.decoding = 'async';
      frontImg.onload = () => {
        // Keep full cropped native resolution (1062 x 1609) so hairline seams stay crisp.
        cleanChassis = frontImg;
        frontLoadState = 'loaded';
        lazyObs?.disconnect();
        frontCanvas.width = frontImg.naturalWidth;
        frontCanvas.height = frontImg.naturalHeight;
        lastDrawnFrontGlow = -1;
        chassisStage.style.aspectRatio = `${frontImg.naturalWidth} / ${frontImg.naturalHeight}`;

        const gcx = glassBox.x + glassBox.w / 2;
        const gcy = glassBox.y + glassBox.h / 2;
        chassisStage.style.transformOrigin = `${(gcx * 100).toFixed(2)}% ${(gcy * 100).toFixed(2)}%`;
        renderFrameOnce(performance.now());
      };
      frontImg.onerror = () => {
        frontRetries += 1;
        frontLoadState = 'failed';
      };
      frontImg.src = 'assets/images/led-front-chassis.webp';
    };

    // Warm the 64 KB front chassis photo right after hero video starts playing—ahead of
    // teardown's 2.6 MB frame warmup—so scrolling into #led-matrix on a cold cache never flashes blank.
    const scheduleFrontWarmup = () => {
      if (frontLoadState !== 'idle' || frontWarmupCleanup || !isScrollLed()) return;
      if (navigator.connection?.saveData) return;
      const runWarmup = () => {
        frontWarmupCleanup = null;
        if (isScrollLed()) loadFrontChassis();
      };
      const heroVideo = $('.hero-video');
      if (!heroVideo || heroVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        runWarmup();
        return;
      }
      const fallbackTimer = window.setTimeout(runWarmup, 1200);
      heroVideo.addEventListener('playing', runWarmup, { once: true });
      frontWarmupCleanup = () => {
        window.clearTimeout(fallbackTimer);
        heroVideo.removeEventListener('playing', runWarmup);
      };
    };

    const syncStageInteractivity = (interactive) => {
      stageLayer.classList.toggle('is-interactive', interactive);
      stageLayer.inert = !interactive;
      if (interactive) stageLayer.removeAttribute('aria-hidden');
      else stageLayer.setAttribute('aria-hidden', 'true');
    };

    const clearInlineScrollStyles = () => {
      section.style.removeProperty('--led-h');
      chassisStage.style.transform = '';
      introHead.style.opacity = '';
      introHead.style.transform = '';
      introLayer.style.opacity = '';
      stageLayer.style.opacity = '';
      stageLayer.style.transform = '';
    };

    const syncStickyHeight = () => {
      if (!sticky) return;
      section.style.setProperty('--led-h', `${sticky.offsetHeight}px`);
    };

    const updateScroll = () => {
      const scrollMode = isScrollLed();
      const modeChanged = scrollMode !== lastScrollMode;
      lastScrollMode = scrollMode;
      section.classList.toggle('is-scroll-led', scrollMode);
      if (!scrollMode) {
        cancelFrontWarmup();
        clearInlineScrollStyles();
        syncStageInteractivity(true);
        return;
      }
      if (modeChanged) {
        syncStickyHeight();
        if (isVisible) loadFrontChassis(true);
        else scheduleFrontWarmup();
      }
      const rect = section.getBoundingClientRect();
      const stickyH = sticky ? sticky.offsetHeight : window.innerHeight;
      const stickyTop = sticky ? (parseFloat(window.getComputedStyle(sticky).top) || 0) : 0;
      const range = Math.max(1, section.offsetHeight - stickyH);
      const p = Math.min(1, Math.max(0, (stickyTop - rect.top) / range));

      const zoomP = Math.min(1, p / 0.68);
      const easedZoom = 1 - Math.pow(1 - zoomP, 2.2);
      chassisStage.style.transform = `scale(${(1 + easedZoom * 2.1).toFixed(3)})`;

      const headAlpha = 1 - Math.min(1, p / 0.12);
      introHead.style.opacity = headAlpha.toFixed(3);
      introHead.style.transform = `translateY(${(-p * 60).toFixed(1)}px)`;

      const rawGlow = Math.min(1, Math.max(0, (p - 0.02) / 0.34));
      currentUnderGlow = rawGlow * rawGlow * (3 - 2 * rawGlow);

      const introAlpha = 1 - Math.min(1, Math.max(0, (p - 0.50) / 0.22));
      currentIntroAlpha = introAlpha;
      introLayer.style.opacity = introAlpha.toFixed(3);

      const stageAlpha = Math.min(1, Math.max(0, (p - 0.58) / 0.24));
      stageLayer.style.opacity = stageAlpha.toFixed(3);
      stageLayer.style.transform = `translateY(${((1 - stageAlpha) * 16).toFixed(1)}px)`;
      syncStageInteractivity(stageAlpha > 0.55);

      if (modeChanged && cleanChassis && !rafId) renderFrameOnce(performance.now());
    };

    const fctx = frontCanvas.getContext('2d');
    const sctx = stageCanvas.getContext('2d');

    let rafId = 0;
    let isVisible = false;

    const renderFrameOnce = (now) => {
      const time = motion.matches ? 0.5 : now * 0.001;
      drawMatrix(sctx, 0, 0, stageCanvas.width, time, 1, true, motion.matches ? 'logo' : null);
      if (cleanChassis && fctx && isScrollLed() && currentIntroAlpha > 0.001) {
        const u = currentUnderGlow;
        if (u <= 0.001) {
          if (lastDrawnFrontGlow !== 0) {
            fctx.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
            fctx.drawImage(cleanChassis, 0, 0);
            lastDrawnFrontGlow = 0;
          }
          return;
        }
        const glowAssets = ensureFrontGlowAssets();
        lastDrawnFrontGlow = u;
        fctx.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
        fctx.drawImage(cleanChassis, 0, 0);
        if (!glowAssets) return;

        // Subtle global AE exposure pullback (peaks at ~14%) so luminous white LEDs read clearly
        // against the bright studio silver glass without creating a dark box patch along the seams.
        const dim = 0.14 * Math.pow(u, 0.85);
        fctx.fillStyle = `rgba(0, 0, 0, ${dim.toFixed(3)})`;
        fctx.fillRect(0, 0, frontCanvas.width, frontCanvas.height);

        const gx = frontCanvas.width * glassBox.x;
        const gy = frontCanvas.height * glassBox.y;
        const gw = frontCanvas.width * glassBox.w;
        const gh = frontCanvas.height * glassBox.h;
        const gSize = Math.min(gw, gh) * 0.72;
        const ox = gx + (gw - gSize) / 2;
        const oy = gy + (gh - gSize) / 2;
        const pad = gSize * 0.065;
        const step = (gSize - pad * 2) / (N - 1);

        const { softDotSprite, coreDotSprite, bloomBuf, activeCells, brightBuf } = glowAssets;
        const phase = time * 2.0;
        for (let i = 0; i < activeCells.length; i += 1) {
          const cell = activeCells[i];
          const shimmer = 0.93 + 0.07 * Math.sin(cell.diag - phase);
          brightBuf[i] = Math.min(1, cell.base * shimmer);
        }

        fctx.save();
        // Keep emitted light strictly inside the glass panel (inset from hairline aluminum seams).
        fctx.beginPath();
        fctx.rect(gx + 4, gy + 4, gw - 8, gh - 8);
        fctx.clip();

        // Layer 1: Pre-rendered frosted-glass scatter aura (screen blend prevents blowing out dot gaps).
        const bloomPower = Math.pow(u, 1.3);
        const breath = 0.96 + 0.04 * Math.sin(time * 1.8);
        const bloomSpan = gSize * (1 + BLOOM_MARGIN * 2);
        const bloomOffset = gSize * BLOOM_MARGIN;
        fctx.globalCompositeOperation = 'screen';
        fctx.globalAlpha = Math.min(1, bloomPower * 0.68 * breath);
        fctx.drawImage(bloomBuf, ox - bloomOffset, oy - bloomOffset, bloomSpan, bloomSpan);

        // Layer 2a: Frosted dot skirts (screen blend for soft micro-etched glass halation around each LED).
        const softDiam = step * 1.26;
        const coreDiam = step * 0.82;
        const softGain = Math.pow(u, 0.95);
        const coreGain = Math.pow(u, 0.85);
        for (let i = 0; i < activeCells.length; i += 1) {
          const cell = activeCells[i];
          const b = brightBuf[i];
          const px = ox + pad + cell.x * step;
          const py = oy + pad + cell.y * step;
          const d = softDiam * (0.86 + b * 0.18);
          fctx.globalAlpha = Math.min(1, b * softGain * 0.92);
          fctx.drawImage(softDotSprite, px - d / 2, py - d / 2, d, d);
        }

        // Layer 2b: Pure incandescent white LED cores (source-over keeps inter-dot gaps clean even on bright silver).
        fctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < activeCells.length; i += 1) {
          const cell = activeCells[i];
          const b = brightBuf[i];
          const px = ox + pad + cell.x * step;
          const py = oy + pad + cell.y * step;
          const d = coreDiam * (0.84 + b * 0.18);
          fctx.globalAlpha = Math.min(1, b * coreGain * 0.94);
          fctx.drawImage(coreDotSprite, px - d / 2, py - d / 2, d, d);
        }

        fctx.restore();
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now) => {
      rafId = 0;
      if (!isVisible || motion.matches) return;
      renderFrameOnce(now);
      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (motion.matches) {
        cancelFrontWarmup();
        stopLoop();
        renderFrameOnce(0);
        return;
      }
      if (isVisible) {
        loadFrontChassis();
        if (!rafId) rafId = window.requestAnimationFrame(tick);
      } else {
        stopLoop();
      }
    };

    if ('IntersectionObserver' in window) {
      lazyObs = new IntersectionObserver((entries) => {
        if (!entries[0]?.isIntersecting) return;
        loadFrontChassis();
        if (frontLoadState === 'loaded') lazyObs.disconnect();
      }, { rootMargin: '150% 0px' });
      lazyObs.observe(section);

      // Keep preloading separate from playback. The sticky section can intersect
      // while both display surfaces are still below the fold.
      const visibleCanvases = new Set();
      const playObs = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visibleCanvases.add(entry.target);
          else visibleCanvases.delete(entry.target);
        }
        isVisible = visibleCanvases.size > 0;
        if (isVisible) loadFrontChassis(true);
        syncLoop();
      });
      playObs.observe(frontCanvas);
      playObs.observe(stageCanvas);
    } else {
      isVisible = true;
      loadFrontChassis();
      syncLoop();
    }

    const onViewportChange = () => {
      measureStickyFit();
      updateScroll();
      syncLoop();
    };

    if (sticky && 'ResizeObserver' in window) {
      new ResizeObserver(() => {
        if (!isScrollLed()) return;
        const stickyH = sticky.offsetHeight;
        if (stickyH > window.innerHeight - getNavSafe() + 2) {
          onViewportChange();
          return;
        }
        syncStickyHeight();
        updateScroll();
      }).observe(sticky);
    }

    if ('MutationObserver' in window) {
      new MutationObserver(onViewportChange).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['lang']
      });
    }

    document.fonts?.ready?.then(onViewportChange);

    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', onViewportChange);
    motion.addEventListener('change', onViewportChange);
    measureStickyFit();
    updateScroll();
    renderFrameOnce(0);
  }

  function setupReveal() {
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const delay = entry.target.dataset.revealDelay || '0';
        entry.target.style.transitionDelay = `${delay}ms`;
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -58px 0px' });

    $$('.reveal').forEach((el) => revealObserver.observe(el));
  }

  function setupActiveNav() {
    if (activeNavCleanup) activeNavCleanup();
    const links = $$('[data-nav-target]');
    const brand = $('.site-shell .brand-mark');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!links.length) return;
    const sections = data.nav
      .map(([id]) => document.getElementById(id))
      .filter(Boolean);

    const setActive = (id) => {
      links.forEach((link) => {
        link.classList.toggle('active', link.dataset.navTarget === id);
      });
    };

    const updateActive = () => {
      const opacity = motion.matches ? 1 : Math.max(0, Math.min(1, 1 - window.scrollY / 240));
      brand.style.opacity = opacity;
      brand.inert = opacity === 0;

      const anchor = window.scrollY + Math.max(120, window.innerHeight * 0.34);
      let activeId = sections[0]?.id;

      sections.forEach((section) => {
        if (section.offsetTop <= anchor) activeId = section.id;
      });

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        activeId = sections[sections.length - 1]?.id || activeId;
      }

      if (activeId) setActive(activeId);
    };

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        updateActive();
        ticking = false;
      });
    };

    const onHashChange = () => {
      const hashId = window.location.hash.slice(1);
      if (!hashId) return;
      if (sections.some((section) => section.id === hashId)) setActive(hashId);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', onHashChange);
    motion.addEventListener('change', onScroll);
    onHashChange();
    if (!window.location.hash && sections[0]) setActive(sections[0].id);
    updateActive();

    activeNavCleanup = () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('hashchange', onHashChange);
      motion.removeEventListener('change', onScroll);
      activeNavCleanup = undefined;
    };
  }

  function setupTeardownSequence() {
    const section = $('.teardown-section');
    const canvas = $('.teardown-canvas');
    const calloutsRoot = $('#teardownCallouts');
    const stepsRoot = $('#teardownSteps');
    if (!section || !canvas) return;

    const context = canvas.getContext('2d', { alpha: true, desynchronized: true }) || canvas.getContext('2d');
    if (!context) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stage = $('.teardown-stage', section);
    new ResizeObserver(() => section.style.setProperty('--teardown-h', `${stage.offsetHeight}px`)).observe(stage);

    const frameCount = Number(canvas.dataset.frameCount) || 0;
    const framePad = Number(canvas.dataset.framePad) || 3;
    const framePrefix = canvas.dataset.framePrefix || '';
    const frameExt = canvas.dataset.frameExt || '.webp';
    const frames = new Array(frameCount);
    const frameBlobs = new Array(frameCount);
    const pendingBlobs = new Map();
    const queued = new Set();
    const failed = new Set();
    const decodeQueue = [];
    const maxConcurrentDecodes = 4;
    const keepFrames = 18;
    let held = 0;
    let pastSection = false;
    let prefetchStarted = false;
    let warmupCleanup = null;
    let currentMode = null;
    let activeDecodes = 0;
    let targetFrame = 0;
    let displayedFrame = 0;
    let renderedFrame = -1;
    let animationRunning = false;
    let animationFrameId = 0;
    let updatePending = false;
    let teardownActive = false;
    const filmCore = $('.teardown-film-core', section) || canvas;
    const fallbackImg = $('.teardown-fallback', section);
    const getMode = () => {
      if (motion.matches) return 'reduced';
      return window.innerWidth > 900 && window.innerHeight >= 640 ? 'pinned' : 'compact';
    };
    const isReduced = () => getMode() === 'reduced';

    const stopAnimation = () => {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
      animationRunning = false;
    };

    const frameSrc = (index) => {
      const number = String(index + 1).padStart(framePad, '0');
      return `${framePrefix}${number}${frameExt}`;
    };

    const fetchFrameBlob = (index) => {
      if (frameBlobs[index]) return Promise.resolve(frameBlobs[index]);
      if (pendingBlobs.has(index)) return pendingBlobs.get(index);
      const promise = fetch(frameSrc(index), { cache: 'force-cache' })
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.blob();
        })
        .then((blob) => {
          frameBlobs[index] = blob;
          pendingBlobs.delete(index);
          return blob;
        })
        .catch((error) => {
          pendingBlobs.delete(index);
          throw error;
        });
      pendingBlobs.set(index, promise);
      return promise;
    };

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      return { width, height };
    };

    const setTeardownActive = (active) => {
      if (teardownActive === active) return;
      teardownActive = active;
      document.body.classList.toggle('teardown-active', active);
    };

    const drawFrame = (image) => {
      const { width, height } = resizeCanvas();
      const sourceWidth = image.naturalWidth || image.width;
      const sourceHeight = image.naturalHeight || image.height;
      if (!sourceWidth || !sourceHeight) return;
      const imageRatio = sourceWidth / sourceHeight;
      const canvasRatio = width / height;
      const fitScale = imageRatio > canvasRatio
        ? width / sourceWidth
        : height / sourceHeight;
      const drawWidth = sourceWidth * fitScale;
      const drawHeight = sourceHeight * fitScale;
      const x = (width - drawWidth) / 2;
      const y = (height - drawHeight) / 2;
      context.clearRect(0, 0, width, height);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, x, y, drawWidth, drawHeight);
      canvas.classList.add('is-ready');
    };

    const nearestLoadedFrame = (index) => {
      for (let distance = 0; distance < frameCount; distance += 1) {
        const before = index - distance;
        const after = index + distance;
        if (before >= 0 && frames[before]) return before;
        if (after < frameCount && frames[after]) return after;
      }
      return -1;
    };

    const renderFrame = (index) => {
      const image = frames[index];
      if (!image) {
        if (isReduced()) return;
        const nearest = nearestLoadedFrame(index);
        if (nearest >= 0 && nearest !== renderedFrame) renderFrame(nearest);
        return;
      }
      drawFrame(image);
      renderedFrame = index;
      canvas.dataset.currentFrame = String(index + 1);
      if (currentMode === 'compact' && calloutsRoot) {
        calloutsRoot.classList.toggle('is-pins-visible', index >= frameCount - 2 && targetFrame >= (frameCount - 1) * 0.92);
      }
    };

    const decodeWithImageElement = (index) => new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = frameSrc(index);
    });

    const isKept = (index) => isReduced()
      ? index === frameCount - 1
      : (!pastSection && Math.abs(index - Math.round(targetFrame)) <= keepFrames);

    const trimFrames = () => {
      for (let index = 0; index < frameCount; index += 1) {
        if (!frames[index] || isKept(index)) continue;
        const image = frames[index];
        frames[index] = undefined;
        held -= 1;
        image.close?.();
        queued.delete(index);
      }
      for (let at = decodeQueue.length - 1; at >= 0; at -= 1) {
        if (isKept(decodeQueue[at])) continue;
        queued.delete(decodeQueue[at]);
        decodeQueue.splice(at, 1);
      }
      canvas.dataset.decodedFrames = String(held);
    };

    const decodeFrame = async (index) => {
      try {
        let image;
        if (window.location.protocol !== 'file:' && 'createImageBitmap' in window && 'fetch' in window) {
          const blob = await fetchFrameBlob(index);
          image = await createImageBitmap(blob);
        } else {
          image = await decodeWithImageElement(index);
          if (image.decode) await image.decode();
        }
        if (!isKept(index)) {
          image.close?.();
          queued.delete(index);
          return;
        }
        frames[index] = image;
        held += 1;
        canvas.dataset.decodedFrames = String(held);
        if (isReduced()) {
          if (index === frameCount - 1) {
            stopAnimation();
            displayedFrame = index;
            renderFrame(index);
          }
          return;
        }
        if (index === Math.round(targetFrame) || renderedFrame < 0) requestUpdate();
      } catch (error) {
        failed.add(index);
      }
    };

    const pumpQueue = () => {
      while (activeDecodes < maxConcurrentDecodes && decodeQueue.length) {
        const index = decodeQueue.shift();
        activeDecodes += 1;
        decodeFrame(index).finally(() => {
          activeDecodes -= 1;
          pumpQueue();
        });
      }
    };

    const queueFrame = (index, priority = false) => {
      if (index < 0 || index >= frameCount || frames[index] || queued.has(index) || failed.has(index)) return;
      queued.add(index);
      if (priority) decodeQueue.unshift(index);
      else decodeQueue.push(index);
      pumpQueue();
    };

    const loadAround = (index) => {
      for (let offset = -8; offset <= 10; offset += 1) queueFrame(index + offset, true);
    };

    const cancelWarmupSchedule = () => {
      if (!warmupCleanup) return;
      warmupCleanup();
      warmupCleanup = null;
    };

    // Warm compressed Alpha WebP blobs (~2.6 MB total) once hero video starts playing
    const startCacheWarmup = () => {
      cancelWarmupSchedule();
      if (prefetchStarted || isReduced() || window.location.protocol === 'file:' || !('fetch' in window)) return;
      if (navigator.connection?.saveData) return;
      prefetchStarted = true;
      let cursor = 0;
      const pumpPrefetch = async () => {
        while (cursor < frameCount && !isReduced()) {
          const index = cursor++;
          if (frameBlobs[index] || failed.has(index)) continue;
          try { await fetchFrameBlob(index); } catch {}
        }
        if (cursor < frameCount) prefetchStarted = false;
      };
      pumpPrefetch();
      pumpPrefetch();
    };

    const scheduleCacheWarmup = () => {
      if (prefetchStarted || warmupCleanup || isReduced()) return;
      const runWarmup = () => {
        warmupCleanup = null;
        if (!isReduced()) startCacheWarmup();
      };
      const heroVideo = $('.hero-video');
      if (!heroVideo || heroVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        const timer = window.setTimeout(runWarmup, 400);
        warmupCleanup = () => window.clearTimeout(timer);
        return;
      }
      const fallbackTimer = window.setTimeout(runWarmup, 1500);
      heroVideo.addEventListener('playing', runWarmup, { once: true });
      warmupCleanup = () => {
        window.clearTimeout(fallbackTimer);
        heroVideo.removeEventListener('playing', runWarmup);
      };
    };

    const setActiveGroup = (group, forceSync = false) => {
      if (!calloutsRoot) return;
      const value = String(group);
      const changed = calloutsRoot.dataset.activeGroup !== value;
      if (!changed && !forceSync) return;
      calloutsRoot.dataset.activeGroup = value;
      if (stepsRoot) {
        const stepsVisible = getMode() === 'pinned' && group > 0;
        stepsRoot.classList.toggle('is-visible', stepsVisible);
        stepsRoot.inert = !stepsVisible;
        if (stepsVisible) stepsRoot.removeAttribute('aria-hidden');
        else stepsRoot.setAttribute('aria-hidden', 'true');
        stepsRoot.querySelectorAll('[data-step-group]').forEach((btn) => {
          const active = btn.dataset.stepGroup === value;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      }
    };

    const syncMode = (mode) => {
      if (mode === currentMode) return false;
      currentMode = mode;
      section.classList.toggle('is-scroll-teardown', mode === 'pinned');
      section.classList.toggle('is-compact-unfold', mode === 'compact');
      if (mode !== 'compact') calloutsRoot?.classList.remove('is-pins-visible');

      if (mode === 'reduced') {
        cancelWarmupSchedule();
        stopAnimation();
        const lastIndex = frameCount - 1;
        targetFrame = lastIndex;
        displayedFrame = lastIndex;
        pastSection = false;
        setTeardownActive(false);
        canvas.dataset.progress = '1.000';
        setActiveGroup(0, true);
        if (fallbackImg && !canvas.classList.contains('is-ready')) {
          const lastUrl = frameSrc(lastIndex);
          if (fallbackImg.getAttribute('src') !== lastUrl) fallbackImg.setAttribute('src', lastUrl);
        }
        trimFrames();
        if (frames[lastIndex]) {
          if (renderedFrame !== lastIndex) renderFrame(lastIndex);
        } else {
          queueFrame(lastIndex, true);
        }
        return true;
      }

      setActiveGroup(0, true);
      scheduleCacheWarmup();
      return true;
    };

    const updateTargetFrame = () => {
      const mode = getMode();
      const modeChanged = syncMode(mode);

      if (mode === 'reduced') {
        const lastIndex = frameCount - 1;
        if (!modeChanged && frames[lastIndex]) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
          const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
          if (renderedFrame !== lastIndex || canvas.width !== width || canvas.height !== height) {
            renderFrame(lastIndex);
          }
        }
        updatePending = false;
        return;
      }

      const rect = section.getBoundingClientRect();
      const approachingSection = rect.top < window.innerHeight * 2 && rect.bottom > -window.innerHeight * 1.5;
      pastSection = rect.bottom < -window.innerHeight * 1.5;
      let progress = 0;

      if (mode === 'pinned') {
        const scrollRange = section.offsetHeight - window.innerHeight;
        progress = scrollRange > 0
          ? Math.min(1, Math.max(0, -rect.top / scrollRange))
          : 0;
        setTeardownActive(rect.top < window.innerHeight * 0.9 && rect.bottom > window.innerHeight * 0.1);

        // Beat 0 (0..0.34): smooth hardware explosion; Beats 1..3 (0.34..1.0): progressive 3-group callout reveal
        const unfoldProgress = Math.min(1, progress / 0.34);
        targetFrame = unfoldProgress * (frameCount - 1);

        if (progress < 0.34) setActiveGroup(0);
        else if (progress < 0.56) setActiveGroup(1);
        else if (progress < 0.78) setActiveGroup(2);
        else setActiveGroup(3);
      } else {
        setTeardownActive(false);
        const coreRect = filmCore.getBoundingClientRect();
        const startTop = window.innerHeight * 0.82;
        const endTop = window.innerHeight * 0.24;
        const span = Math.max(1, startTop - endTop);
        progress = Math.min(1, Math.max(0, (startTop - coreRect.top) / span));
        targetFrame = progress * (frameCount - 1);
        if (progress < 0.92) calloutsRoot?.classList.remove('is-pins-visible');
        setActiveGroup(0);
      }

      if (modeChanged) displayedFrame = targetFrame;
      canvas.dataset.progress = progress.toFixed(3);

      trimFrames();
      if (approachingSection) {
        loadAround(Math.round(targetFrame));
        if (!prefetchStarted) startCacheWarmup();
      } else if (!pastSection && (renderedFrame < 0 || modeChanged)) {
        queueFrame(Math.round(targetFrame), true);
      }
      startAnimation();
      updatePending = false;
    };

    const animate = () => {
      animationFrameId = 0;
      if (isReduced()) {
        animationRunning = false;
        return;
      }
      const distance = targetFrame - displayedFrame;
      if (Math.abs(distance) < 0.035) {
        displayedFrame = targetFrame;
        renderFrame(Math.round(displayedFrame));
        animationRunning = false;
        return;
      }
      displayedFrame += distance * 0.24;
      renderFrame(Math.round(displayedFrame));
      animationFrameId = window.requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (animationRunning || isReduced()) return;
      animationRunning = true;
      animationFrameId = window.requestAnimationFrame(animate);
    };

    const requestUpdate = () => {
      if (updatePending) return;
      updatePending = true;
      requestAnimationFrame(updateTargetFrame);
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    motion.addEventListener('change', requestUpdate);
    updateTargetFrame();
  }

  function setPageInert(inert) {
    ['.skip-link', '.site-shell', 'main', 'body > .footer'].forEach((selector) => { const part = $(selector); if (part) part.inert = inert; });
  }

  function openMenu() {
    const overlay = $('#mobileOverlay');
    const button = $('[data-menu-toggle]');
    if (!overlay || !button) return;
    setPageInert(true);
    overlay.inert = false;
    overlay.classList.add('active');
    requestAnimationFrame(() => $('[data-menu-close]')?.focus({ preventScroll: true }));
    overlay.setAttribute('aria-hidden', 'false');
    button.classList.add('active');
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-label', RM_I18N.text({ zh: '关闭菜单', en: 'Close menu' }, lang));
  }

  function closeMenu() {
    const overlay = $('#mobileOverlay');
    const button = $('[data-menu-toggle]');
    if (!overlay || !button) return;
    const restoreFocus = overlay.contains(document.activeElement);
    overlay.inert = true;
    setPageInert(false);
    overlay.classList.remove('active');
    if (restoreFocus) button.focus({ preventScroll: true });
    overlay.setAttribute('aria-hidden', 'true');
    button.classList.remove('active');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', RM_I18N.text({ zh: '打开菜单', en: 'Open menu' }, lang));
  }

  function setupControls() {
    $('#mobileOverlay').inert = true;
    RM_I18N.mount('[data-lang-toggle]', (next, position) => {
      lang = next;
      renderAll();
      window.dispatchEvent(new CustomEvent('rm:languagechange', { detail: { lang } }));
      restoreReadingPosition(position);
    }, readingPosition);

    const menuButton = $('[data-menu-toggle]');
    if (menuButton) {
      menuButton.addEventListener('click', () => {
        if (menuButton.classList.contains('active')) closeMenu();
        else openMenu();
      });
    }

    const closeButton = $('[data-menu-close]');
    if (closeButton) closeButton.addEventListener('click', closeMenu);

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    });
  }

  function setupLazyVideos() {
    const videos = $$('video[data-lazy-video]');
    if (!videos.length) return;

    const tryPlay = (video) => {
      const playback = video.play();
      if (playback) playback.catch(() => {});
    };

    const heroVideo = $('.hero-video');
    const pendingActivations = new WeakMap();

    const clearPending = (video) => {
      const cleanup = pendingActivations.get(video);
      if (!cleanup) return;
      cleanup();
      pendingActivations.delete(video);
    };

    const activate = (video) => {
      clearPending(video);
      if (video.dataset.lazyLoaded === '1') return;
      video.dataset.lazyLoaded = '1';
      video.muted = true;
      video.defaultMuted = true;
      video.preload = 'auto';
      video.load();

      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) tryPlay(video);
      else video.addEventListener('canplay', () => tryPlay(video), { once: true });
    };

    const scheduleActivate = (video) => {
      if (video.dataset.lazyLoaded === '1' || pendingActivations.has(video)) return;
      if (!heroVideo || heroVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        activate(video);
        return;
      }
      const run = () => activate(video);
      const timer = window.setTimeout(run, 1500);
      heroVideo.addEventListener('playing', run, { once: true });
      pendingActivations.set(video, () => {
        window.clearTimeout(timer);
        heroVideo.removeEventListener('playing', run);
      });
    };

    if (!('IntersectionObserver' in window)) {
      videos.forEach(scheduleActivate);
      return;
    }

    const loadObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        scheduleActivate(entry.target);
        loadObserver.unobserve(entry.target);
      });
    }, { rootMargin: '150% 0px' });

    const playObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const video = entry.target;
        if (video.dataset.lazyLoaded !== '1') activate(video);
        else if (video.paused) tryPlay(video);
      });
    }, { threshold: 0.05 });

    videos.forEach((video) => {
      loadObserver.observe(video);
      playObserver.observe(video);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      videos.forEach((video) => {
        if (video.dataset.lazyLoaded === '1' && video.paused) tryPlay(video);
      });
    });
  }

  function setupThermalScroll() {
    const stage = $('.thermal-stage');
    const detail = $('.thermal-detail', stage);
    if (!stage || !detail) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const update = () => {
      frame = undefined;
      const center = stage.getBoundingClientRect().top + detail.offsetTop + detail.offsetHeight / 2;
      const progress = motion.matches ? 1 : Math.max(0, Math.min(1,
        (window.innerHeight * 0.85 - center) / (window.innerHeight * 0.35)));
      const reveal = progress * progress * (3 - 2 * progress);
      detail.style.setProperty('--thermal-reveal', reveal.toFixed(3));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    new ResizeObserver(schedule).observe(stage);
    update();
  }

  function setupSapphireScroll() {
    const section = $('#sapphire');
    const image = $('.sapphire-light-image', section);
    if (!section || !image) return;
    let frame;
    const update = () => {
      frame = undefined;
      const nw = image.naturalWidth || Number(image.getAttribute('width')) || 2000;
      const nh = image.naturalHeight || Number(image.getAttribute('height')) || 1333;
      const rect = image.getBoundingClientRect();
      const scale = Math.max(rect.width / nw, rect.height / nh);
      const positionY = parseFloat(getComputedStyle(image).objectPosition.split(' ')[1]) / 100;
      const centerY = rect.top + (rect.height - nh * scale) * positionY + 574 * scale;
      const position = centerY / window.innerHeight;
      const smooth = (from, to, x) => { const k = Math.max(0, Math.min(1, (x - from) / (to - from))); return k * k * (3 - 2 * k); };
      const glow = Math.min(smooth(0.95, 0.6, position), smooth(0.04, 0.34, position));
      image.style.setProperty('--sapphire-glow', glow.toFixed(3));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    image.addEventListener('load', schedule);
    schedule();
  }

  function setupGlassTouchLight() {
    const section = $('#glass-touch');
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const smooth = (from, to, x) => { const k = Math.max(0, Math.min(1, (x - from) / (to - from))); return k * k * (3 - 2 * k); };
    let frame;
    const update = () => {
      frame = undefined;
      const rect = section.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
      section.style.setProperty('--gy', `${(8 + progress * 84).toFixed(1)}%`);
      section.style.setProperty('--gl', (smooth(0.04, 0.26, progress) * (1 - smooth(0.74, 0.96, progress))).toFixed(3));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
  }

  function setupCraftStory() {
    const section = $('#craft');
    const stage = $('.craft-story-stage', section);
    const hint = $('.craft-scroll-hint', section);
    const panels = $$('.craft-story-panel', section);
    if (!section || !stage || !panels.length) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const update = () => {
      frame = undefined;
      const enabled = !motion.matches && window.innerHeight >= 740;
      section.classList.toggle('is-scroll-story', enabled);
      const rect = section.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      const fraction = enabled && distance > 0 ? Math.max(0, Math.min(1, -rect.top / distance)) : 0;
      const index = Math.min(panels.length - 1, Math.floor(fraction * panels.length));
      hint?.classList.toggle('is-finished', index === panels.length - 1);
      stage.style.setProperty('--craft-sticky-top', `${window.innerHeight - stage.offsetHeight}px`);
      panels.forEach((panel, i) => {
        panel.classList.toggle('is-active', i === index);
        panel.inert = enabled && i !== index;
        if (enabled && i !== index) panel.setAttribute('aria-hidden', 'true');
        else panel.removeAttribute('aria-hidden');
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    new ResizeObserver(schedule).observe(stage);
    update();
  }

  function orderHeroEntrance() {
    const items = $$('.hero-section [data-enter]');
    items.forEach((el, index) => el.style.setProperty('--e', Math.min(index, items.length - 2)));
  }

  function setupFigures() {
    const row = $('#heroMetrics');
    if (!row || row.dataset.watched || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    row.dataset.watched = '1';
    let played = false, finished = 0, total = 0;
    row.addEventListener('animationend', (event) => {
      if (event.animationName === 'figure-scan' && ++finished >= total) row.classList.add('is-done');
    });
    const lightUp = () => {
      row.classList.remove('is-settled', 'is-lit', 'is-done');
      row.style.setProperty('--ch-base', played ? '100ms' : '');
      void row.offsetWidth;
      finished = 0;
      total = row.querySelectorAll('.ch').length;
      row.classList.add('is-lit');
      played = true;
    };
    if (!('IntersectionObserver' in window)) return lightUp();
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? lightUp() : row.classList.remove('is-lit', 'is-done')), { threshold: 0.6 }).observe(row);
  }

  function renderAll() {
    setUiText();
    renderNav();
    renderMetrics();
    renderCartridgePillars();
    renderTeardownCallouts();
    renderSpecsModal();
    renderExperience();
    orderHeroEntrance();
    setupFigures();
    setupReveal();
    setupActiveNav();
  }

  // This deferred script runs after parsing and after its data and localization
  // dependencies. Bind the first controls before unrelated modules finish.
  inspection = setupInspection();
  renderAll();
  setupControls();
  setupSpecsModal();

  document.addEventListener('DOMContentLoaded', () => {
    setupLedMatrix();
    setupThermalScroll();
    setupSapphireScroll();
    setupGlassTouchLight();
    setupCraftStory();
    setupTeardownSequence();
    setupLazyVideos();
    restoreInitialLocation();
    watchGraphics();
  });
})();
