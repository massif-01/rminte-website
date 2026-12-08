(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const COPY = {
    zh: {
      title: '技术开放日',
      lead: '无需报名，如期到场即可。没有固定议程，话题由在场的人决定。',
      tbaTitle: '下一期时间待公布',
      defaultVenue: '成都 · RMinte 实验室总部',
      f1t: '真机上手',
      f1d: '亲手体验 RM-01 实机运行、机身质感与本地推理表现。',
      f2t: '本地部署',
      f2d: '围绕大模型与 AI 应用的本地化部署、算力协同与实战细节展开交流。',
      f3t: 'FDE 与落地',
      f3d: '探讨前沿部署工程、业务场景拆解，以及面向真实客户的交付经验。',
      f4t: '开放连接',
      f4d: '开发者、软件经销商与有 AI 需求的潜在客户面对面交流，拓展彼此的客户与伙伴。',
      privateLead: '企业客户或意向软件经销商如需在成都总部安排专场闭门交流，请致信',
      mailSubject: 'RMinte 技术开放日 · 专场预约',
      mailBody: [
        '你好 RMinte 团队，',
        '',
        '我希望预约成都实验室总部的技术开放日专场交流，信息如下：',
        '',
        '- 姓名与称呼：',
        '- 公司 / 团队：',
        '- 来访人数：',
        '- 期望日期与时段：',
        '- 希望重点体验或交流的方向（如 RM-01 实机测试、模型/应用本地部署、FDE 或渠道合作）：',
        '',
        '期待回复。'
      ].join('\n')
    },
    en: {
      title: 'Open Day',
      lead: 'No registration required. Drop in as scheduled—no fixed agenda, topics follow the room.',
      tbaTitle: 'Next date to be announced',
      defaultVenue: 'Chengdu · RMinte Lab HQ',
      f1t: 'Hands-on Hardware',
      f1d: 'Experience RM-01 in person—build quality, thermals, and local inference.',
      f2t: 'Local Deployment',
      f2d: 'Exchange notes on local model, AI app, and agent deployment.',
      f3t: 'FDE & Delivery',
      f3d: 'Discuss forward-deployed engineering, real scenarios, and field delivery.',
      f4t: 'Open Connections',
      f4d: 'Meet developers, software dealers, and prospective customers face to face.',
      privateLead: 'For private sessions at our Chengdu HQ, enterprise teams and dealers can write to',
      mailSubject: 'RMinte Open Day — Private Session Request',
      mailBody: [
        'Hi RMinte team,',
        '',
        'I would like to schedule a private Open Day session at your Chengdu Lab HQ:',
        '',
        '- Name:',
        '- Company / Team:',
        '- Number of visitors:',
        '- Preferred date & time:',
        '- Topics or workflows to explore (e.g., RM-01 hands-on testing, local model/app deployment, FDE, or partnership):',
        '',
        'Best regards,'
      ].join('\n')
    }
  };

  const WEEKDAYS = {
    zh: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
    en: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    ja: ['日', '月', '火', '水', '木', '金', '土'],
    ko: ['일', '월', '화', '수', '목', '금', '토'],
    es: ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'],
    fr: ['DIM', 'LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM']
  };

  const MONTHS = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    es: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    fr: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
  };

  function formatYearMonth(y, m, lang) {
    if (lang === 'zh' || lang === 'ja') return `${y} 年 ${m} 月`;
    if (lang === 'ko') return `${y}년 ${m}월`;
    if (lang === 'es') return `${MONTHS.es[m - 1]} de ${y}`;
    if (lang === 'fr') return `${MONTHS.fr[m - 1]} ${y}`;
    return `${MONTHS.en[m - 1]} ${y}`;
  }

  function formatAriaDate(y, m, d, wk, lang) {
    if (lang === 'zh' || lang === 'ja') return `${y}年${m}月${d}日 ${wk}`;
    if (lang === 'ko') return `${y}년 ${m}월 ${d}일 ${wk}`;
    if (lang === 'es') return `${d} de ${MONTHS.es[m - 1].toLowerCase()} de ${y} ${wk}`;
    if (lang === 'fr') return `${d} ${MONTHS.fr[m - 1].toLowerCase()} ${y} ${wk}`;
    return `${MONTHS.en[m - 1]} ${d}, ${y} ${wk}`;
  }

  const brandPattern = /(RMinte(?:\s+AI\b)?|RM-01|TianshanOS)/g;
  const brandExact = /^(RMinte(?:\s+AI\b)?|RM-01|TianshanOS)$/;

  function writeMarkedText(el, value) {
    el.replaceChildren();
    String(value ?? '').split(brandPattern).forEach((part) => {
      if (!part) return;
      if (brandExact.test(part)) {
        const mark = document.createElement('span');
        mark.className = 'rm-mark';
        mark.textContent = part;
        el.append(mark);
      } else {
        el.append(document.createTextNode(part));
      }
    });
  }

  let siteLang = RM_I18N.initial();
  let currentData = { session: null, isCn: false, today: null };
  let loaded = false;
  const RANGE = 8;

  const dialStage = $('#dialStage');
  const dialMonthLine = $('#dialMonthLine');
  const viewport = $('#dialViewport');
  const track = $('#dialTrack');
  const dialTba = $('#dialTba');
  const colophon = $('#odColophon');
  const colTime = $('#colTime');
  const colDot = $('#colDot');
  const venueSlot = $('#venueSlot');
  const privateMailLink = $('#privateMailLink');

  const tr = (key) => RM_I18N.text({ zh: COPY.zh[key], en: COPY.en[key] }, siteLang);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Damped Harmonic Spring Physics for the Date Dial ----
  const spring = {
    x: 0,
    v: 0,
    baseX: 0,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lockedAxis: null,
    lastTime: 0,
    rafId: null,
    lastFrame: 0
  };
  let dayNodes = [];

  function updateDialVisuals(offsetX) {
    if (!track) return;
    track.style.transform = `translate3d(${offsetX.toFixed(2)}px, 0, 0)`;
    const unitW = window.innerWidth <= 760 ? 62 : 108;

    for (let i = 0; i < dayNodes.length; i++) {
      const item = dayNodes[i];
      const eff = Math.abs(item.offset + offsetX / unitW);
      if (item.offset === 0) {
        const scale = 1 - Math.min(eff * 0.06, 0.16);
        const opacity = 1 - Math.min(eff * 0.12, 0.3);
        item.el.style.transform = `scale(${scale.toFixed(3)})`;
        item.el.style.opacity = opacity.toFixed(3);
      } else {
        const scale = Math.max(0.32, 1.04 - eff * 0.16);
        const opacity = Math.max(0.08, Math.min(0.82, 0.9 - eff * 0.16));
        item.el.style.transform = `scale(${scale.toFixed(3)})`;
        item.el.style.opacity = opacity.toFixed(3);
      }
    }
  }

  function stepSpring(now) {
    if (spring.dragging) {
      spring.rafId = null;
      return;
    }
    const dt = Math.min(0.032, (now - spring.lastFrame) / 1000 || 0.016);
    spring.lastFrame = now;

    const stiffness = 175;
    const damping = 17;
    const accel = -stiffness * spring.x - damping * spring.v;
    spring.v += accel * dt;
    spring.x += spring.v * dt;

    if (Math.abs(spring.x) < 0.25 && Math.abs(spring.v) < 1.5) {
      spring.x = 0;
      spring.v = 0;
      updateDialVisuals(0);
      spring.rafId = null;
      return;
    }
    updateDialVisuals(spring.x);
    spring.rafId = requestAnimationFrame(stepSpring);
  }

  function startSpringLoop() {
    if (spring.rafId) return;
    spring.lastFrame = performance.now();
    spring.rafId = requestAnimationFrame(stepSpring);
  }

  function rubberBand(dx) {
    const limit = 300;
    const sign = dx < 0 ? -1 : 1;
    const abs = Math.abs(dx);
    return (sign * abs * limit) / (abs + limit * 1.15);
  }

  if (viewport && !reducedMotion) {
    viewport.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      spring.pointerId = e.pointerId;
      spring.startX = e.clientX;
      spring.startY = e.clientY;
      spring.baseX = spring.x;
      spring.lastTime = performance.now();
      spring.lockedAxis = null;
      spring.v = 0;
      if (spring.rafId) {
        cancelAnimationFrame(spring.rafId);
        spring.rafId = null;
      }
    });

    viewport.addEventListener('pointermove', (e) => {
      if (spring.pointerId !== e.pointerId) return;
      const dx = e.clientX - spring.startX;
      const dy = e.clientY - spring.startY;
      if (!spring.lockedAxis) {
        if (Math.hypot(dx, dy) < 5) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          spring.pointerId = null;
          if (Math.abs(spring.x) > 0.25 || Math.abs(spring.v) > 1.5) startSpringLoop();
          return;
        }
        spring.lockedAxis = 'x';
        spring.dragging = true;
        try { viewport.setPointerCapture(e.pointerId); } catch (_) {}
      }
      const now = performance.now();
      const dt = Math.max(8, now - spring.lastTime) / 1000;
      const nextX = rubberBand(spring.baseX + dx);
      spring.v = (nextX - spring.x) / dt;
      spring.x = nextX;
      spring.lastTime = now;
      updateDialVisuals(spring.x);
    });

    function endDrag(e) {
      if (spring.pointerId !== e.pointerId) return;
      const wasDragging = spring.dragging;
      spring.pointerId = null;
      spring.dragging = false;
      spring.lockedAxis = null;
      try {
        if (viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId);
      } catch (_) {}

      if (wasDragging) {
        spring.v = Math.max(-1400, Math.min(1400, spring.v * 0.55));
        startSpringLoop();
      } else {
        const dayEl = e.target.closest('.dial-day');
        if (dayEl && dayEl.dataset.offset) {
          const off = Number(dayEl.dataset.offset);
          if (off !== 0) {
            spring.v = -Math.sign(off) * Math.min(620, 260 + Math.abs(off) * 75);
          }
        }
        if (Math.abs(spring.x) > 0.25 || Math.abs(spring.v) > 1.5) {
          startSpringLoop();
        }
      }
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
  }

  function renderVenue(locationText, mapUrl) {
    if (!venueSlot) return;
    venueSlot.replaceChildren();
    const safeUrl = typeof mapUrl === 'string' && /^https:\/\//i.test(mapUrl) ? mapUrl : null;
    if (safeUrl) {
      const a = document.createElement('a');
      a.className = 'od-venue-link';
      a.href = safeUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      const span = document.createElement('span');
      writeMarkedText(span, locationText);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.6');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M7 17 17 7M7 7h10v10');
      svg.append(path);
      a.append(span, svg);
      venueSlot.append(a);
    } else {
      const span = document.createElement('span');
      span.className = 'od-venue-plain';
      writeMarkedText(span, locationText);
      venueSlot.append(span);
    }
  }

  function resolveLocation(session) {
    const localizedDefault = tr('defaultVenue');
    if (siteLang === 'zh') return session.locationZh || localizedDefault;
    if (siteLang === 'en') return session.locationEn || session.locationZh || localizedDefault;
    // For ja/ko/es/fr, localize the default Chengdu Lab HQ name; keep custom admin-entered English addresses as-is
    if (!session.locationEn || session.locationEn.trim() === COPY.en.defaultVenue) {
      return localizedDefault;
    }
    return session.locationEn;
  }

  function renderSchedule() {
    if (!loaded) return;
    const session = currentData?.session || null;

    dialStage.classList.remove('is-loading');
    dialStage.classList.add('is-ready');

    if (!session || !/^\d{4}-\d{2}-\d{2}$/.test(session.eventDate)) {
      dialMonthLine.hidden = true;
      viewport.hidden = true;
      dialTba.hidden = false;
      colophon.hidden = true;
      return;
    }

    const [y, m, d] = session.eventDate.split('-').map(Number);
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) {
      dialMonthLine.hidden = true;
      viewport.hidden = true;
      dialTba.hidden = false;
      colophon.hidden = true;
      return;
    }
    dialMonthLine.textContent = formatYearMonth(y, m, siteLang);
    dialMonthLine.hidden = false;
    viewport.hidden = false;
    dialTba.hidden = true;
    colophon.hidden = false;

    const wkNames = WEEKDAYS[siteLang] || WEEKDAYS.en;
    const html = [];
    for (let offset = -RANGE; offset <= RANGE; offset++) {
      const dt = new Date(Date.UTC(y, m - 1, d + offset));
      const pad = String(dt.getUTCDate()).padStart(2, '0');
      const wk = wkNames[dt.getUTCDay()];
      const cls = ['dial-day'];
      if (offset === 0) cls.push('is-target');
      else if (Math.abs(offset) >= 3) cls.push('is-far');
      html.push(
        `<div class="${cls.join(' ')}" data-offset="${offset}">` +
          `<span class="dial-wk">${wk}</span>` +
          `<span class="dial-num">${pad}</span>` +
        `</div>`
      );
    }
    track.innerHTML = html.join('');
    dayNodes = Array.from(track.querySelectorAll('.dial-day')).map((el) => ({
      el,
      offset: Number(el.dataset.offset)
    }));
    const targetWk = wkNames[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    viewport.setAttribute('aria-label', formatAriaDate(y, m, d, targetWk, siteLang));
    updateDialVisuals(spring.x);

    colTime.textContent = `${session.startTime} — ${session.endTime}`;
    colTime.hidden = false;
    colDot.hidden = false;

    const locationText = resolveLocation(session);
    const mapUrl = session.mapUrl || (currentData.isCn
      ? (session.mapUrlCn || session.mapUrlGlobal)
      : (session.mapUrlGlobal || session.mapUrlCn)) || null;
    renderVenue(locationText, mapUrl);
  }

  // ---- Navigation & 6-Language Switching ----
  const overlay = $('#mobileOverlay');
  const menuButton = $('[data-menu-toggle]');
  const closeButton = $('[data-menu-close]');

  function applyLanguage(nextLang) {
    siteLang = nextLang;
    RM_I18N.apply(siteLang);
    document.body.dataset.odLang = siteLang;

    $$('[data-od-nav]').forEach((el) => {
      const value = RM_I18N.text(el.dataset, siteLang);
      if (value !== undefined) el.textContent = value;
    });

    $$('[data-od-copy]').forEach((el) => {
      const key = el.getAttribute('data-od-copy');
      if (key in COPY.en) writeMarkedText(el, tr(key));
    });

    if (privateMailLink) {
      privateMailLink.href =
        `mailto:support@rminte.com?subject=${encodeURIComponent(tr('mailSubject'))}&body=${encodeURIComponent(tr('mailBody'))}`;
    }

    if (menuButton) {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute(
        'aria-label',
        RM_I18N.text(open ? { zh: '关闭菜单', en: 'Close menu' } : { zh: '打开菜单', en: 'Open menu' }, siteLang)
      );
    }

    window.RM_FOOTER?.setLanguage(siteLang);
    window.dispatchEvent(new CustomEvent('rm:languagechange', { detail: { lang: siteLang } }));
    renderSchedule();
  }

  const pageParts = ['.skip-link', '.site-shell', 'main', 'body > .footer']
    .map((selector) => $(selector))
    .filter(Boolean);

  if (overlay) overlay.inert = true;

  function setMenuOpen(open) {
    if (!overlay || !menuButton) return;
    const restoreFocus = !open && overlay.contains(document.activeElement);
    overlay.inert = !open;
    pageParts.forEach((part) => { part.inert = open; });
    if (open) requestAnimationFrame(() => closeButton?.focus({ preventScroll: true }));
    else if (restoreFocus) menuButton.focus({ preventScroll: true });
    overlay.classList.toggle('active', open);
    overlay.setAttribute('aria-hidden', String(!open));
    menuButton.classList.toggle('active', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute(
      'aria-label',
      RM_I18N.text(open ? { zh: '关闭菜单', en: 'Close menu' } : { zh: '打开菜单', en: 'Open menu' }, siteLang)
    );
    document.body.style.overflow = open ? 'hidden' : '';
  }

  menuButton?.addEventListener('click', () => {
    setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
  });
  closeButton?.addEventListener('click', () => setMenuOpen(false));
  overlay?.addEventListener('click', (event) => {
    if (event.target === overlay) setMenuOpen(false);
  });
  $$('.mobile-links a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlay?.classList.contains('active')) {
      setMenuOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (dayNodes.length) updateDialVisuals(spring.x);
  });

  RM_I18N.mount('[data-od-lang-toggle]', (nextLang) => {
    applyLanguage(nextLang);
  });
  applyLanguage(siteLang);

  (window.RM_OPEN_DAY ? window.RM_OPEN_DAY.load() : Promise.resolve({ session: null, isCn: false }))
    .then((data) => {
      currentData = data || { session: null, isCn: false };
      loaded = true;
      renderSchedule();
    });
}());
