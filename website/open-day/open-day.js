(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const COPY = {
    zh: {
      title: '技术开放日',
      lead: '无需报名，如期到场即可。',
      feedbackLead: '本场问卷已开放',
      tbaTitle: '下一期时间待公布',
      defaultVenue: '成都 · RMinte 实验室总部',
      topicPlaceholder: '下期想聊什么？匿名写在这里',
      topicSubmit: '提交',
      topicConfirm: '已收到，会作为下期参考',
      topicAgain: '再提一条',
      gateTag: '安全确认',
      gateNote: '连续提交验证，输入答案后再点提交',
      gateWrong: '答案不对或已过期，已刷新题目',
      enterHint: 'Enter 提交',
      topicTooShort: '请至少输入 2 个字',
      topicRateLimit: '提交过于频繁，请稍后再试',
      topicFailed: '暂时无法提交，请稍后重试',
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
      lead: 'No registration required. Drop in as scheduled.',
      feedbackLead: 'On-site survey is open',
      tbaTitle: 'Next date to be announced',
      defaultVenue: 'Chengdu · RMinte Lab HQ',
      topicPlaceholder: 'What would you like to discuss next? (Anonymous)',
      topicSubmit: 'Send',
      topicConfirm: 'Received — thank you for shaping the next session',
      topicAgain: 'Add another',
      gateTag: 'Quick check',
      gateNote: 'Please solve to submit another topic',
      gateWrong: 'Not quite — refreshed',
      enterHint: 'Enter to send',
      topicTooShort: 'Please enter at least 2 characters',
      topicRateLimit: 'Too many submissions. Please try again later.',
      topicFailed: 'Could not submit right now. Please try again.',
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

  const { mount, watchSchedule, writeMarkedText } = RM_OPEN_DAY_PAGE;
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
  const slotShell = $('#slotShell');
  const topicInput = $('#topicInput');
  const topicWebsite = $('#topicWebsite');
  const topicSubmit = $('#topicSubmit');
  const slotSweep = $('#slotSweep');
  const slotConfirm = $('#slotConfirm');
  const slotAgain = $('#slotAgain');
  const slotCount = $('#slotCount');
  const slotError = $('#slotError');
  const slotGate = $('#slotGate');
  const slotGateBar = $('#slotGateBar');
  const gateMath = $('#gateMath');
  const gateAnswer = $('#gateAnswer');
  const gateNote = $('#gateNote');

  let hasSettledOnce = false;
  let settleTimer = null;
  let topicSending = false;
  let pendingChallengeToken = '';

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

  function triggerMechanicalSettle() {
    if (reducedMotion) return;
    if (settleTimer) clearTimeout(settleTimer);
    if (spring.rafId) {
      cancelAnimationFrame(spring.rafId);
      spring.rafId = null;
    }
    spring.x = 92;
    spring.v = 0;
    updateDialVisuals(spring.x);
    settleTimer = setTimeout(() => {
      if (spring.dragging) return;
      spring.v = -160;
      startSpringLoop();
    }, 260);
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
        viewport.classList.add('is-grabbing');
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
      viewport.classList.remove('is-grabbing');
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
    if (!hasSettledOnce) {
      hasSettledOnce = true;
      triggerMechanicalSettle();
    } else {
      updateDialVisuals(spring.x);
    }

    colTime.textContent = `${session.startTime} — ${session.endTime}`;
    colTime.hidden = false;
    colDot.hidden = false;

    const locationText = resolveLocation(session);
    const mapUrl = session.mapUrl || (currentData.isCn
      ? (session.mapUrlCn || session.mapUrlGlobal)
      : (session.mapUrlGlobal || session.mapUrlCn)) || null;
    renderVenue(locationText, mapUrl);
  }

  // ---- Frameless Tactile Slot: Anonymous Topic Suggestions ----
  function autoResizeTopic() {
    if (!topicInput) return;
    topicInput.style.height = 'auto';
    topicInput.style.height = Math.min(120, topicInput.scrollHeight) + 'px';
  }

  function syncTopicState() {
    if (!slotShell || !topicInput || !topicSubmit) return;
    const len = topicInput.value.length;
    const hasText = topicInput.value.trim().length > 0;
    slotShell.classList.toggle('has-text', hasText);
    topicInput.readOnly = topicSending;
    if (gateAnswer) gateAnswer.readOnly = topicSending;
    topicSubmit.disabled = topicSending || !hasText;
    if (slotCount) slotCount.textContent = `${len} / 240`;
    autoResizeTopic();
  }

  function clearTopicError() {
    if (slotError) slotError.hidden = true;
  }

  function showTopicError(message) {
    if (!slotError) return;
    slotError.textContent = message;
    slotError.hidden = false;
  }

  function openGate(challenge, isRetry) {
    if (!slotGate || !gateMath || !gateAnswer) return;
    pendingChallengeToken = challenge.token;
    gateMath.textContent = challenge.prompt;
    gateAnswer.value = '';
    slotGate.inert = false;
    slotGate.classList.add('is-open');
    slotGate.setAttribute('aria-hidden', 'false');
    if (gateNote) gateNote.textContent = tr(isRetry ? 'gateWrong' : 'gateNote');
    if (isRetry && slotGateBar && !reducedMotion) {
      slotGateBar.classList.remove('is-shake');
      void slotGateBar.offsetWidth;
      slotGateBar.classList.add('is-shake');
    }
    setTimeout(() => gateAnswer.focus({ preventScroll: true }), 140);
  }

  function closeGate() {
    if (!slotGate) return;
    slotGate.classList.remove('is-open');
    slotGate.setAttribute('aria-hidden', 'true');
    slotGate.inert = true;
    pendingChallengeToken = '';
    if (gateAnswer) gateAnswer.value = '';
  }

  if (slotShell && topicInput) {
    topicInput.addEventListener('input', () => {
      clearTopicError();
      syncTopicState();
    });
    topicInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        if (!topicSending && topicInput.value.trim()) slotShell.requestSubmit();
      }
    });
    gateAnswer?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        if (!topicSending) slotShell.requestSubmit();
      }
    });
    slotAgain?.addEventListener('click', () => {
      slotShell.classList.remove('is-confirmed');
      if (slotConfirm) slotConfirm.inert = true;
      clearTopicError();
      syncTopicState();
      topicInput.focus();
    });

    slotShell.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (topicSending) return;
      clearTopicError();
      const text = topicInput.value.replace(/\s+/g, ' ').trim();
      if (text.length < 2) {
        showTopicError(tr('topicTooShort'));
        topicInput.focus();
        return;
      }

      const body = { topic: text };
      if (topicWebsite && topicWebsite.value) body.website = topicWebsite.value;
      if (pendingChallengeToken) {
        const rawAns = gateAnswer ? gateAnswer.value.trim() : '';
        if (!rawAns) {
          gateAnswer?.focus();
          return;
        }
        body.challengeToken = pendingChallengeToken;
        body.challengeAnswer = rawAns;
      }

      topicSending = true;
      let keepLocked = false;
      syncTopicState();
      try {
        const res = await fetch('/api/open-day/topics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        let data = {};
        try { data = await res.json(); } catch (_) {}

        if (res.status === 403 && data.code === 'CHALLENGE_REQUIRED' && data.challenge) {
          openGate(data.challenge, false);
          return;
        }
        if (res.status === 422 && data.code === 'INVALID_CHALLENGE' && data.challenge) {
          openGate(data.challenge, true);
          return;
        }
        if (res.status === 429) {
          showTopicError(tr('topicRateLimit'));
          return;
        }
        if (!res.ok) {
          showTopicError(data.code === 'INVALID_TOPIC' ? tr('topicTooShort') : tr('topicFailed'));
          return;
        }

        keepLocked = true;
        closeGate();
        slotShell.classList.add('is-inserting');
        if (slotSweep) {
          slotSweep.classList.remove('is-sweeping');
          void slotSweep.offsetWidth;
          slotSweep.classList.add('is-sweeping');
        }
        setTimeout(() => {
          topicInput.value = '';
          slotShell.classList.remove('is-inserting');
          slotShell.classList.add('is-confirmed');
          if (slotConfirm) slotConfirm.inert = false;
          topicSending = false;
          syncTopicState();
          slotAgain?.focus({ preventScroll: true });
        }, reducedMotion ? 80 : 300);
      } catch (_) {
        showTopicError(tr('topicFailed'));
      } finally {
        if (!keepLocked) {
          topicSending = false;
          syncTopicState();
        }
      }
    });
  }

  window.addEventListener('resize', () => {
    if (dayNodes.length) updateDialVisuals(spring.x);
  });

  mount(lang => {
    siteLang = lang;
    $$('[data-od-copy]').forEach(el => writeMarkedText(el, tr(el.dataset.odCopy)));
    if (topicInput) topicInput.placeholder = tr('topicPlaceholder');
    privateMailLink.href =
      `mailto:support@rminte.com?subject=${encodeURIComponent(tr('mailSubject'))}&body=${encodeURIComponent(tr('mailBody'))}`;
    renderSchedule();
    syncTopicState();
  });
  watchSchedule(data => {
    currentData = data;
    loaded = true;
    $('#feedback').hidden = !data?.feedback;
    renderSchedule();
  });
}());
