(function () {
  const data = window.RM_SOFT;
  const imageBase = 'assets/images/';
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
  const ui = (key) => RM_I18N.text({zh: data.ui.zh[key], en: data.ui.en[key]}, lang);
  const asset = (file) => imageBase + file;
  const markedTermPattern = /(?:RM-01|TianshanOS|EricLake|RMinte(?:\s+AI\b)?)/g;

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

  function cardShell(content, className = '') {
    const outer = document.createElement('article');
    outer.className = `bezel ${className}`.trim();
    const inner = document.createElement('div');
    inner.className = 'card-core';
    inner.append(...content);
    outer.append(inner);
    return outer;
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
    const section = sections.filter(item => item.getBoundingClientRect().top <= 132).at(-1) || sections[0];
    const rect = section.getBoundingClientRect();
    const pinned = (section.id === 'teardown' || section.classList.contains('is-scroll-story')) && rect.top <= 0 && rect.bottom >= innerHeight;
    return {section, pinned, progress: pinned ? -rect.top / (rect.height - innerHeight) : (132 - rect.top) / rect.height};
  }

  function restoreReadingPosition({section, pinned, progress}) {
    const restore = () => {
      const rect = section.getBoundingClientRect();
      const offset = pinned ? progress * (rect.height - innerHeight) : progress * rect.height - 132;
      window.scrollTo({top: rect.top + scrollY + offset, behavior: 'instant'});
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
      // A single number such as 140W gets a separate unit. Ranges and multipliers stay whole.
      // Every character gets its own span (.ch) and a running index, so the row can light up left to right.
      let [, number, unit] = /^(\d+)([A-Za-z]+)$/.exec(metric.value) || [];
      let label = t(metric.label);
      // A Chinese measure word that opens the caption ("路峰值并发") belongs to the figure before it: "64路" is the value, "峰值并发" the caption.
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
    // After the first draw (a language switch), the figures stay lit instead of sweeping again.
    root.classList.toggle('is-settled', Boolean(root.dataset.drawn));
    root.dataset.drawn = '1';
  }

  // One spec cell: each number stays large and the unit right after it is set small, in the order the text gives them.
  // "512GB–2TB NVMe" becomes 512 GB–2 TB with "NVMe" as a note beneath; text with no number (x86) stays whole.
  function specCell(text) {
    const cell = document.createElement('li');
    cell.className = 'spec-cell';
    const value = document.createElement('span');
    value.className = 'spec-value';
    const notes = [];
    let seenNumber = false;
    let unitDue = false;
    let cursor = 0;
    for (const match of text.matchAll(/\d+(?:[.,]\d+)?|\p{L}[\p{L}\d]*[,、・]?/gu)) {
      const [token] = match;
      const gap = text.slice(cursor, match.index);
      cursor = match.index + token.length;
      if (/^\d/.test(token)) {
        value.append(gap, token);
        seenNumber = unitDue = true;
      } else if (unitDue) {
        if (gap) value.append(textEl('span', gap, 'gap'));
        value.append(textEl('i', token));
        unitDue = false;
      } else if (seenNumber) {
        notes.push(token);
      } else {
        value.append(gap, token);
      }
    }
    const rest = text.slice(cursor).trim(); // anything left after the last token (stray punctuation) is kept, never dropped
    if (rest) {
      if (seenNumber) notes.push(rest);
      else value.append(rest);
    }
    cell.append(value);
    if (notes.length) cell.append(textEl('span', notes.join(' '), 'spec-note'));
    return cell;
  }

  function specGrid(spec) {
    const grid = document.createElement('ul');
    grid.className = 'spec-grid';
    grid.append(...spec.split(/\s+[\/·]\s+/).map(specCell));
    return grid;
  }

  function renderModules() {
    const root = $('#moduleBento');
    if (!root) return;
    const featured = 2; // the first two modules are the large cards
    root.replaceChildren(...data.modules.map((module, index) => {
      const isFeature = index < featured;
      const spec = t(module.spec);
      const card = cardShell([
        textEl('h3', t(module.name)),
        textEl('p', t(module.text)),
        isFeature ? specGrid(spec) : textEl('span', spec, 'module-spec')
      ], `module-card${isFeature ? ' is-feature' : ''} reveal`);
      card.firstElementChild.dataset.bevel = '';
      card.dataset.revealDelay = String(index * 70);
      return card;
    }));
  }

  let expandedEngine = 0;
  let activeSystem = 0;
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

  function updateEngine() {
    // The glass figure (assets/engine-glass.js) follows the open topic; a collapsed list shows the first scene.
    const scene = Math.max(0, expandedEngine);
    window.RMEngineGlass.setScene(scene, [0, 1, 2].map(index => ui(`egAria${index}`)));
    document.querySelectorAll('[data-engine-toggle]').forEach((button, index) => {
      button.setAttribute('aria-expanded', String(index === expandedEngine));
      document.getElementById(`engineDetail${index}`).hidden = index !== expandedEngine;
    });
  }

  function updateSystem() {
    document.getElementById('networkGraph').dataset.focus = activeSystem;
    window.RMArchitecture.clearInspection();
    window.RMArchitecture.setFocus(activeSystem);
    document.querySelectorAll('[data-system-tab]').forEach((button, index) => {
      const selected = index === activeSystem;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      document.getElementById(`systemPanel${index}`).hidden = !selected;
    });
  }

  function renderNetwork(lang) {
    window.RMArchitecture.render(lang);
  }

  function renderExperience() {
    document.getElementById('networkGraph').setAttribute('aria-label', RM_I18N.text({zh: '两台计算模组分别经以太网控制器和 PHY 接入板载交换机，ESP32 经 W5500 接入并拥有自己的配置存储；两台计算机各有独立存储。', en: 'Each computer connects through an Ethernet controller and PHY to the onboard switch and has dedicated storage. ESP32 connects through W5500 and has its own configuration storage.'}, lang));
    document.getElementById('engineReading').innerHTML = data.engine.map((item, index) => `<article class="engine-topic">
      <h3><button class="engine-topic-toggle" type="button" id="engineToggle${index}" data-engine-toggle="${index}" aria-expanded="${index === expandedEngine}" aria-controls="engineDetail${index}">${escapeHtml(t(item.title))}<svg class="topic-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></button></h3>
      <div class="engine-detail" id="engineDetail${index}" role="region" aria-labelledby="engineToggle${index}" ${index === expandedEngine ? '' : 'hidden'}><p>${escapeHtml(t(item.text))}</p></div>
    </article>`).join('');
    document.querySelectorAll('[data-engine-toggle]').forEach(button => button.addEventListener('click', () => {
      const index = Number(button.dataset.engineToggle);
      expandedEngine = expandedEngine === index ? -1 : index;
      updateEngine();
    }));
    document.getElementById('systemReading').innerHTML = `<div class="system-tabs" role="tablist" aria-label="${escapeHtml(RM_I18N.text({zh: 'TianshanOS 功能', en: 'TianshanOS capabilities'}, lang))}">${data.pillars.map((item, index) => `<button type="button" role="tab" id="systemTab${index}" data-system-tab="${index}" aria-controls="systemPanel${index}" aria-selected="${index === activeSystem}" tabindex="${index === activeSystem ? 0 : -1}">${escapeHtml(t(item.title))}</button>`).join('')}</div><div class="system-panels">${data.pillars.map((item, index) => `<div role="tabpanel" tabindex="0" class="system-panel" id="systemPanel${index}" aria-labelledby="systemTab${index}" ${index === activeSystem ? '' : 'hidden'}><p>${escapeHtml(t(item.text))}</p></div>`).join('')}</div>`;
    const tabs = Array.from(document.querySelectorAll('[data-system-tab]'));
    tabs.forEach((button, index) => {
      button.addEventListener('click', () => {activeSystem = index; updateSystem();});
      button.addEventListener('keydown', event => {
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
    renderNetwork(lang);
    updateSystem();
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
      // Fade only the homepage logo over the first 240px of scrolling.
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
    if (!section || !canvas) return;

    const context = canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d');
    if (!context) return;

    // The stage is as tall as its content; styles.css centers it in the window while it sticks (see ".teardown-stage")
    const stage = $('.teardown-stage', section);
    new ResizeObserver(() => section.style.setProperty('--teardown-h', `${stage.offsetHeight}px`)).observe(stage);

    const frameCount = Number(canvas.dataset.frameCount) || 0;
    const framePad = Number(canvas.dataset.framePad) || 3;
    const framePrefix = canvas.dataset.framePrefix || '';
    const defaultExt = canvas.dataset.frameExt || '.jpg';
    let frameExt = defaultExt;
    let extReady = canvas.dataset.frameWebp !== '1';
    const frames = new Array(frameCount);
    const frameBlobs = new Array(frameCount);
    const pendingFetches = new Map();
    const queued = new Set();
    const failed = new Set();
    const decodeQueue = [];
    const maxConcurrentDecodes = 3;
    // Every decoded frame is a full bitmap (about 4 MB); keeping all 120 of them used ~550 MB and got the page killed on iPhone.
    // Only the frames around the one on screen are held, and none once the section is well behind the viewer.
    const keepFrames = 16;
    let held = 0;
    let pastSection = false;
    let activeDecodes = 0;
    let targetFrame = 0;
    let displayedFrame = 0;
    let renderedFrame = -1;
    let animationRunning = false;
    let updatePending = false;
    let teardownActive = false;
    let prefetchStarted = false;

    const frameSrc = (index) => {
      const number = String(index + 1).padStart(framePad, '0');
      return `${framePrefix}${number}${frameExt}`;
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
      context.fillStyle = '#030404';
      context.fillRect(0, 0, width, height);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'medium';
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
        const nearest = nearestLoadedFrame(index);
        if (nearest >= 0 && nearest !== renderedFrame) renderFrame(nearest);
        return;
      }
      drawFrame(image);
      renderedFrame = index;
      canvas.dataset.currentFrame = String(index + 1);
    };

    const decodeWithImageElement = (index) => new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = frameSrc(index);
    });

    const isKept = (index) => !pastSection && Math.abs(index - Math.round(targetFrame)) <= keepFrames;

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

    const fetchFrameBlob = (index) => {
      if (frameBlobs[index]) return Promise.resolve(frameBlobs[index]);
      if (pendingFetches.has(index)) return pendingFetches.get(index);
      const task = fetch(frameSrc(index), { cache: 'force-cache' })
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.blob();
        })
        .then((blob) => {
          frameBlobs[index] = blob;
          return blob;
        })
        .finally(() => {
          pendingFetches.delete(index);
        });
      pendingFetches.set(index, task);
      return task;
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
      if (!extReady) return;
      for (let offset = -6; offset <= 13; offset += 1) queueFrame(index + offset, true);
    };

    // Warm compressed frame blobs (~4.4 MB total in WebP) after the hero video begins playing,
    // without decoding or retaining ImageBitmaps in RAM (keeps iOS Safari memory safe while guaranteeing 0ms re-fetch).
    const startCacheWarmup = () => {
      if (prefetchStarted || !extReady || window.location.protocol === 'file:' || !('fetch' in window)) return;
      if (navigator.connection?.saveData) return;
      prefetchStarted = true;
      let cursor = 14;
      const concurrency = 2;
      const pumpPrefetch = async () => {
        while (cursor < frameCount) {
          const index = cursor++;
          if (frameBlobs[index] || failed.has(index)) continue;
          try {
            await fetchFrameBlob(index);
          } catch {}
        }
      };
      for (let w = 0; w < concurrency; w += 1) pumpPrefetch();
    };

    const scheduleCacheWarmup = () => {
      const heroVideo = $('.hero-video');
      if (!heroVideo || heroVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        window.setTimeout(startCacheWarmup, 400);
        return;
      }
      const fallbackTimer = window.setTimeout(startCacheWarmup, 1500);
      heroVideo.addEventListener('playing', () => {
        window.clearTimeout(fallbackTimer);
        startCacheWarmup();
      }, { once: true });
    };

    const updateTargetFrame = () => {
      const scrollRange = section.offsetHeight - window.innerHeight;
      const rect = section.getBoundingClientRect();
      const progress = scrollRange > 0
        ? Math.min(1, Math.max(0, -rect.top / scrollRange))
        : 0;
      setTeardownActive(rect.top < window.innerHeight * 0.9 && rect.bottom > window.innerHeight * 0.1);
      pastSection = rect.bottom < -window.innerHeight * 1.5;
      targetFrame = progress * (frameCount - 1);
      if (progress) canvas.dataset.progress = progress.toFixed(3);
      trimFrames();
      if (!pastSection) loadAround(Math.round(targetFrame));
      startAnimation();
      updatePending = false;
    };

    const animate = () => {
      const distance = targetFrame - displayedFrame;
      if (Math.abs(distance) < 0.035) {
        displayedFrame = targetFrame;
        renderFrame(Math.round(displayedFrame));
        animationRunning = false;
        return;
      }
      displayedFrame += distance * 0.24;
      renderFrame(Math.round(displayedFrame));
      window.requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (animationRunning) return;
      animationRunning = true;
      window.requestAnimationFrame(animate);
    };

    const requestUpdate = () => {
      if (updatePending) return;
      updatePending = true;
      requestAnimationFrame(updateTargetFrame);
    };

    const bootSequence = () => {
      extReady = true;
      queueFrame(0, true);
      loadAround(0);
      requestUpdate();
      scheduleCacheWarmup();
    };

    if (extReady) {
      bootSequence();
    } else {
      const probe = new Image();
      probe.onload = () => {
        if (probe.width > 0 && probe.height > 0) frameExt = '.webp';
        bootSequence();
      };
      probe.onerror = () => bootSequence();
      probe.src = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
  }

  // While the full-screen menu is open nothing behind it may be reached from the keyboard (the overlay covers the page and the menu button)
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
    button.setAttribute('aria-label', RM_I18N.text({zh:'关闭菜单',en:'Close menu'},lang));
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
    button.setAttribute('aria-label', RM_I18N.text({zh:'打开菜单',en:'Open menu'},lang));
  }

  function setupControls() {
    $('#mobileOverlay').inert = true;
    RM_I18N.mount('[data-lang-toggle]', (next, position) => {
      lang = next;
      renderAll();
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

  function setupLoopingMedia() {
    const videos = $$('video[data-loop-media]:not([data-lazy-video])');
    if (!videos.length) return;

    videos.forEach((video) => {
      video.muted = true;
      video.defaultMuted = true;

      const start = () => {
        const playback = video.play();
        if (playback) playback.catch(() => {});
      };

      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) start();
      else video.addEventListener('canplay', start, { once: true });

      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && video.paused) start();
      });
    });
  }

  function setupLazyVideos() {
    const videos = $$('video[data-lazy-video]');
    if (!videos.length) return;

    const tryPlay = (video) => {
      const playback = video.play();
      if (playback) playback.catch(() => {});
    };

    const activate = (video) => {
      if (video.dataset.lazyLoaded === '1') return;
      video.dataset.lazyLoaded = '1';
      video.muted = true;
      video.defaultMuted = true;
      video.preload = 'auto';
      video.load();

      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) tryPlay(video);
      else video.addEventListener('canplay', () => tryPlay(video), { once: true });
    };

    if (!('IntersectionObserver' in window)) {
      videos.forEach(activate);
      return;
    }

    // Start buffering 1.5 viewports ahead so playback is ready before the section enters view.
    const loadObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        activate(entry.target);
        loadObserver.unobserve(entry.target);
      });
    }, { rootMargin: '150% 0px' });

    // Retry play once actually in the visible viewport (handles iOS Safari deferring offscreen autoplay).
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

  function setupOneShotMedia() {
    const videos = $$('video[data-once-media]');
    if (!videos.length) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    videos.forEach((video) => {
      const section = video.closest('.cartridge-section');
      const core = video.closest('.cartridge-video-core, .teardown-film-core');
      const returnFirstFrame = video.hasAttribute('data-return-first-frame');
      let playedThisVisit = false;
      let replayTimer;

      const showResult = () => {
        if (returnFirstFrame) {
          video.pause();
          video.currentTime = 0;
          return;
        }
        core?.classList.add('is-complete');
        section?.classList.add('is-complete');
      };

      const playOnce = (afterTransition = false) => {
        clearTimeout(replayTimer);
        video.pause();
        video.currentTime = 0;
        core?.classList.remove('is-complete');
        section?.classList.remove('is-complete');

        const start = () => {
          const playback = video.play();
          if (playback) playback.catch(showResult);
        };

        if (afterTransition) replayTimer = window.setTimeout(start, 460);
        else start();
      };

      const prepare = () => {
        section?.classList.add('motion-ready');
        if (reduceMotion) {
          showResult();
          return;
        }

        const observer = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            // Rearm only after leaving the viewport, not while crossing the play threshold.
            if (!entry.isIntersecting) {
              video.pause();
              playedThisVisit = false;
              return;
            }
            if (entry.intersectionRatio >= 0.45 && !playedThisVisit) {
              playedThisVisit = true;
              playOnce();
            }
          });
        }, { threshold: [0, 0.45] });

        observer.observe(video);
      };

      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) prepare();
      else video.addEventListener('loadedmetadata', prepare, { once: true });

      video.addEventListener('ended', showResult);
      video.addEventListener('error', showResult);
      core?.addEventListener('click', () => playOnce());
      core?.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        playOnce();
      });
    });
  }

  function setupThermalScroll() {
    const stage = $('.thermal-stage');
    const detail = $('.thermal-detail', stage);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const update = () => {
      frame = undefined;
      // Measure the layout position, unaffected by the detail's animated transform.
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
    let frame;
    const update = () => {
      frame = undefined;
      if (!image.naturalWidth) return;
      const rect = image.getBoundingClientRect();
      const scale = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
      const positionY = parseFloat(getComputedStyle(image).objectPosition.split(' ')[1]) / 100;
      // Center of the gemstone in the original 2000 x 1333 photo, not the section center.
      const centerY = rect.top + (rect.height - image.naturalHeight * scale) * positionY + 574 * scale;
      const position = centerY / window.innerHeight;
      // Rises while the gemstone comes up from the bottom of the window (95% to 60%), holds as it crosses the middle (60% to 34%), and falls as it
      // leaves at the top (34% to 4%).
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

  // The pool of light on the glass face slides down as the chapter scrolls past the window and fades in and out at both ends (styles.css,
  // ".glass-touch-light"). Reduced motion: no pool.
  function setupGlassTouchLight() {
    const section = $('#glass-touch');
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const smooth = (from, to, x) => { const k = Math.max(0, Math.min(1, (x - from) / (to - from))); return k * k * (3 - 2 * k); };
    let frame;
    const update = () => {
      frame = undefined;
      const rect = section.getBoundingClientRect();
      // 0 when the chapter's top edge is at the bottom of the window, 1 when its bottom edge is at the top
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
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const update = () => {
      frame = undefined;
      const enabled = !motion.matches && window.innerHeight >= 740;
      section.classList.toggle('is-scroll-story', enabled);
      const rect = section.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      const fraction = enabled ? Math.max(0, Math.min(1, -rect.top / distance)) : 0;
      const index = Math.min(panels.length - 1, Math.floor(fraction * panels.length));
      hint.classList.toggle('is-finished', index === panels.length - 1);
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

  // Hero entrance order: eyebrow, title lines, lead, then the button and the figures together,
  // so the whole sequence stays under 1.2s (the 70ms steps live in the stylesheet).
  function orderHeroEntrance() {
    const items = $$('.hero-section [data-enter]');
    items.forEach((el, index) => el.style.setProperty('--e', Math.min(index, items.length - 2)));
  }

  // The figures light up left to right when the row comes into view, and again each time it comes back.
  // Reduced motion needs no script: the stylesheet shows them lit.
  function setupFigures() {
    const row = $('#heroMetrics');
    if (!row || row.dataset.watched || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    row.dataset.watched = '1';
    let played = false, finished = 0, total = 0;
    // When the last character has been scanned the row goes back to ordinary text, exactly as it was drawn before the sweep existed.
    row.addEventListener('animationend', (event) => {
      if (event.animationName === 'figure-scan' && ++finished >= total) row.classList.add('is-done');
    });
    const lightUp = () => {
      row.classList.remove('is-settled', 'is-lit', 'is-done');
      row.style.setProperty('--ch-base', played ? '100ms' : ''); // first time: wait for the row's own entrance
      void row.offsetWidth; // restart the CSS animation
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
    renderModules();
    renderExperience();
    orderHeroEntrance();
    setupFigures();
    setupReveal();
    setupActiveNav();
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderAll();
    setupControls();
    setupThermalScroll();
    setupSapphireScroll();
    setupGlassTouchLight();
    setupCraftStory();
    setupTeardownSequence();
    setupLoopingMedia();
    setupLazyVideos();
    setupOneShotMedia();
    restoreInitialLocation();
  });
})();
