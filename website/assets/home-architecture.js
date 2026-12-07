/* Abstract system architecture; coordinates express relationships, not PCB routing.
   Rendered as a matte-black anodized board with hairline silver-etched traces,
   darkroom softbox specular light, and restrained sapphire signal accents. */
window.RMArchitecture = (() => {
  const DESKTOP_LAYOUT = {
    width: 740,
    height: 540,
    nodes: [
      { id: 'cuda', x: 144, y: 176, w: 148, h: 142, code: 'CUDA', subKey: 'inference', pins: [10, 10], style: 'compute', die: 'tensor' },
      { id: 'storage-cuda', x: 300, y: 158, w: 74, h: 36, code: 'CFe', subKey: 'storage', pins: [4, 0], style: 'small', die: 'mem' },
      { id: 'nic-cuda', x: 108, y: 370, w: 64, h: 54, code: 'MAC/PHY', subKey: '', pins: [4, 4], style: 'small', die: 'phy' },
      { id: 'switch', x: 332, y: 300, w: 120, h: 104, code: 'RTL8367RB', subKey: 'network', pins: [8, 8], style: 'mid', die: 'switch' },
      { id: 'ethernet', x: 392, y: 88, w: 74, h: 58, code: 'W5500', subLiteral: 'TCP/IP', pins: [5, 4], style: 'small', die: 'phy' },
      { id: 'mcu', x: 556, y: 96, w: 108, h: 84, code: 'ESP32', subLiteral: 'TianshanOS', subBrand: true, pins: [7, 6], style: 'mid', die: 'mcu' },
      { id: 'config', x: 662, y: 162, w: 68, h: 36, code: 'CFG', subKey: 'config', pins: [4, 0], style: 'small', die: 'mem' },
      { id: 'nic-x86', x: 534, y: 206, w: 64, h: 54, code: 'MAC/PHY', subKey: '', pins: [4, 4], style: 'small', die: 'phy' },
      { id: 'x86', x: 548, y: 364, w: 148, h: 142, code: 'Intel x86', subKey: 'application', pins: [10, 10], style: 'compute', die: 'cpu' },
      { id: 'storage-x86', x: 326, y: 440, w: 74, h: 36, code: 'NVMe', subKey: 'storage', pins: [4, 0], style: 'small', die: 'mem' }
    ],
    // Every first/last segment is strictly perpendicular and flush to its package perimeter.
    routes: [
      { id: 'mgmt-spi', label: 'SPI', labelPos: [466, 75], pts: [[502, 96], [468, 96], [460, 88], [429, 88]], lanes: 3 },
      { id: 'mgmt-cfg', label: '', pts: [[610, 96], [636, 96], [662, 122], [662, 144]], lanes: 2 },
      { id: 'mgmt-net', label: '', pts: [[392, 117], [392, 160], [338, 214], [338, 248]], lanes: 3 },
      { id: 'cuda-pcie', label: 'PCIe', labelPos: [164, 282], pts: [[144, 247], [144, 286], [108, 322], [108, 343]], lanes: 3 },
      { id: 'cuda-net', label: '', pts: [[140, 370], [200, 370], [254, 316], [272, 316]], lanes: 3 },
      { id: 'x86-pcie', label: 'PCIe', labelPos: [566, 268], pts: [[534, 233], [534, 258], [520, 272], [520, 293]], lanes: 3 },
      { id: 'x86-net', label: '', pts: [[502, 206], [452, 206], [420, 238], [420, 266], [400, 286], [392, 286]], lanes: 3 },
      { id: 'cuda-sto', label: '', pts: [[218, 176], [234, 176], [252, 158], [263, 158]], lanes: 2 },
      { id: 'x86-sto', label: '', pts: [[474, 400], [434, 400], [394, 440], [363, 440]], lanes: 2 }
    ],
    bgTraces: [
      [[24, 88], [72, 88], [94, 110], [94, 124]],
      [[24, 94], [69, 94], [88, 113], [88, 124]],
      [[216, 46], [246, 76], [330, 76]],
      [[644, 262], [678, 296], [716, 296]],
      [[644, 268], [675, 299], [716, 299]],
      [[44, 468], [116, 468], [148, 436], [268, 436]],
      [[460, 490], [522, 490], [550, 462]]
    ]
  };

  const MOBILE_LAYOUT = {
    width: 430,
    height: 590,
    nodes: [
      { id: 'ethernet', x: 112, y: 88, w: 68, h: 54, code: 'W5500', subLiteral: 'TCP/IP', pins: [4, 4], style: 'small', die: 'phy' },
      { id: 'mcu', x: 274, y: 84, w: 102, h: 80, code: 'ESP32', subLiteral: 'TianshanOS', subBrand: true, pins: [6, 5], style: 'mid', die: 'mcu' },
      { id: 'config', x: 374, y: 146, w: 66, h: 36, code: 'CFG', subKey: 'config', pins: [4, 0], style: 'small', die: 'mem' },
      { id: 'cuda', x: 102, y: 224, w: 126, h: 116, code: 'CUDA', subKey: 'inference', pins: [8, 8], style: 'compute', die: 'tensor' },
      { id: 'storage-cuda', x: 230, y: 214, w: 72, h: 36, code: 'CFe', subKey: 'storage', pins: [4, 0], style: 'small', die: 'mem' },
      { id: 'nic-x86', x: 348, y: 232, w: 62, h: 52, code: 'MAC/PHY', subKey: '', pins: [4, 4], style: 'small', die: 'phy' },
      { id: 'switch', x: 244, y: 344, w: 112, h: 94, code: 'RTL8367RB', subKey: 'network', pins: [7, 7], style: 'mid', die: 'switch' },
      { id: 'nic-cuda', x: 84, y: 382, w: 62, h: 52, code: 'MAC/PHY', subKey: '', pins: [4, 4], style: 'small', die: 'phy' },
      { id: 'x86', x: 278, y: 492, w: 126, h: 116, code: 'Intel x86', subKey: 'application', pins: [8, 8], style: 'compute', die: 'cpu' },
      { id: 'storage-x86', x: 116, y: 504, w: 72, h: 36, code: 'NVMe', subKey: 'storage', pins: [4, 0], style: 'small', die: 'mem' }
    ],
    routes: [
      { id: 'mgmt-spi', label: 'SPI', labelPos: [184, 71], pts: [[223, 84], [186, 84], [182, 88], [146, 88]], lanes: 3 },
      { id: 'mgmt-cfg', label: '', pts: [[325, 84], [350, 84], [374, 108], [374, 128]], lanes: 2 },
      { id: 'mgmt-net', label: '', pts: [[112, 115], [112, 134], [128, 150], [268, 150], [286, 168], [286, 248], [244, 290], [244, 297]], lanes: 3 },
      { id: 'cuda-pcie', label: 'PCIe', labelPos: [122, 314], pts: [[102, 282], [102, 314], [84, 332], [84, 356]], lanes: 3 },
      { id: 'cuda-net', label: '', pts: [[115, 382], [140, 382], [172, 350], [188, 350]], lanes: 3 },
      { id: 'x86-pcie', label: 'PCIe', labelPos: [380, 344], pts: [[358, 258], [358, 376], [322, 412], [322, 434]], lanes: 3 },
      { id: 'x86-net', label: '', pts: [[336, 258], [336, 284], [308, 312], [300, 312]], lanes: 3 },
      { id: 'cuda-sto', label: '', pts: [[165, 224], [174, 224], [184, 214], [194, 214]], lanes: 2 },
      { id: 'x86-sto', label: '', pts: [[215, 480], [192, 480], [168, 504], [152, 504]], lanes: 2 }
    ],
    bgTraces: [
      [[24, 62], [58, 62], [72, 76]],
      [[24, 68], [55, 68], [67, 80]],
      [[358, 42], [386, 70], [408, 70]],
      [[374, 420], [394, 440], [412, 440]],
      [[32, 452], [78, 452], [102, 428], [156, 428]],
      [[346, 558], [388, 558], [404, 542]]
    ]
  };

  // Mapped 1:1 to website/assets/site-data.js RM_SOFT.pillars:
  // 0: One OS, two computers in concert (full dual-system + out-of-band switch loop)
  // 1: Declarative configuration, clear to trace (ESP32, CUDA, Intel x86 steady lit)
  // 2: Encrypted config packs, firm boundaries (CFG -> ESP32)
  // 3: Dual-path OTA with automatic rollback (ESP32 -> W5500 -> RTL8367RB)
  const TOPICS = [
    {
      nodes: ['mcu', 'ethernet', 'switch', 'cuda', 'x86', 'nic-cuda', 'nic-x86'],
      routes: ['mgmt-spi', 'mgmt-net', 'cuda-pcie', 'cuda-net', 'x86-pcie', 'x86-net'],
      secondaryRoutes: ['mgmt-spi', 'cuda-pcie', 'x86-pcie'],
      pulses: [
        ['mgmt-net', 1, 0.24],
        ['cuda-net', -1, 0.28],
        ['x86-net', -1, 0.26],
        ['cuda-pcie', 1, 0.22],
        ['x86-pcie', -1, 0.22],
        ['mgmt-spi', 1, 0.24]
      ]
    },
    { nodes: ['mcu', 'cuda', 'x86'], routes: [], secondaryRoutes: [], pulses: [] },
    { nodes: ['mcu', 'config'], routes: ['mgmt-cfg'], secondaryRoutes: [], pulses: [['mgmt-cfg', -1, 0.28]] },
    { nodes: ['mcu', 'ethernet', 'switch'], routes: ['mgmt-spi', 'mgmt-net'], secondaryRoutes: [], pulses: [['mgmt-spi', 1, 0.34], ['mgmt-net', 1, 0.28]] }
  ];

  // Geometry utilities
  function offsetPolyline(points, offset) {
    const segN = [];
    for (let i = 0; i < points.length - 1; i++) {
      const dx = points[i + 1][0] - points[i][0];
      const dy = points[i + 1][1] - points[i][1];
      const len = Math.hypot(dx, dy) || 1;
      segN.push([-dy / len, dx / len]);
    }
    return points.map((p, i) => {
      let nx;
      let ny;
      if (i === 0) [nx, ny] = segN[0];
      else if (i === points.length - 1) [nx, ny] = segN[segN.length - 1];
      else {
        const a = segN[i - 1];
        const b = segN[i];
        const s = 1 + a[0] * b[0] + a[1] * b[1];
        nx = (a[0] + b[0]) / s;
        ny = (a[1] + b[1]) / s;
      }
      return [p[0] + nx * offset, p[1] + ny * offset];
    });
  }

  function polyLength(pts) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    return total;
  }

  function pointOnPoly(pts, u) {
    const total = polyLength(pts);
    let target = Math.max(0, Math.min(1, u)) * total;
    for (let i = 1; i < pts.length; i++) {
      const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (target <= seg || i === pts.length - 1) {
        const k = seg > 0 ? target / seg : 0;
        return [
          pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k,
          pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k
        ];
      }
      target -= seg;
    }
    return pts[0];
  }

  function subPolyline(pts, u0, u1) {
    const a = Math.max(0, Math.min(1, Math.min(u0, u1)));
    const b = Math.max(0, Math.min(1, Math.max(u0, u1)));
    if (b - a < 0.0005) return [];
    const total = polyLength(pts);
    const d0 = a * total;
    const d1 = b * total;
    const out = [];
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const seg = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const next = acc + seg;
      if (next >= d0 && acc <= d1 && seg > 0) {
        const t0 = Math.max(0, (d0 - acc) / seg);
        const t1 = Math.min(1, (d1 - acc) / seg);
        const sPt = [p0[0] + (p1[0] - p0[0]) * t0, p0[1] + (p1[1] - p0[1]) * t0];
        const ePt = [p0[0] + (p1[0] - p0[0]) * t1, p0[1] + (p1[1] - p0[1]) * t1];
        if (!out.length) out.push(sPt);
        out.push(ePt);
      }
      acc = next;
    }
    return out;
  }

  function distToSegment(px, py, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)) : 0;
    return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
  }

  function prepareLayout(spec) {
    const nodes = spec.nodes.map((n) => ({ ...n, lit: 0, hover: 0 }));
    const ports = [];
    const routes = spec.routes.map((r) => {
      const totalLen = polyLength(r.pts);
      const offs = r.lanes === 3 ? [-2.0, 0, 2.0] : [-1.4, 1.4];
      const lines = offs.map((o) => offsetPolyline(r.pts, o));
      const startVia = pointOnPoly(r.pts, Math.min(0.18, 6.5 / totalLen));
      const endVia = pointOnPoly(r.pts, Math.max(0.82, 1 - 6.5 / totalLen));
      ports.push(r.pts[0], r.pts[r.pts.length - 1]);
      return { ...r, totalLen, lines, vias: [startVia, endVia], lit: 0 };
    });

    const dots = [];
    const step = spec.width > 500 ? 36 : 32;
    for (let gx = 38; gx <= spec.width - 38; gx += step) {
      for (let gy = 34; gy <= spec.height - 34; gy += step) {
        const nearNode = nodes.some((n) => {
          const extraBottom = n.style === 'small' && n.subKey ? 32 : 18;
          return Math.abs(gx - n.x) < n.w / 2 + 18 && gy > n.y - n.h / 2 - 18 && gy < n.y + n.h / 2 + extraBottom;
        });
        if (nearNode) continue;
        const nearRoute = routes.some((r) => {
          if (r.labelPos && Math.hypot(gx - r.labelPos[0], gy - r.labelPos[1]) < 24) return true;
          for (let i = 1; i < r.pts.length; i++) {
            if (distToSegment(gx, gy, r.pts[i - 1], r.pts[i]) < 16) return true;
          }
          return false;
        });
        if (!nearRoute) dots.push([gx, gy]);
      }
    }

    return { width: spec.width, height: spec.height, nodes, routes, bgTraces: spec.bgTraces, ports, dots };
  }

  const scenes = {
    desktop: prepareLayout(DESKTOP_LAYOUT),
    mobile: prepareLayout(MOBILE_LAYOUT)
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileMedia = window.matchMedia('(max-width: 520px)');

  // Runtime state (three orthogonal interaction slots + one unified invalidation flag)
  let graphEl = null;
  let stageEl = null;
  let canvasEl = null;
  let ctx = null;
  let activeKey = mobileMedia.matches ? 'mobile' : 'desktop';
  let currentLang = 'zh';
  let words = {};

  const theme = {
    fontUi: '"Geist", "Noto Sans SC", sans-serif',
    fontMono: '"Geist Mono", "Noto Sans SC", ui-monospace, monospace',
    fontBrand: '"Quantify RM", "Geist", sans-serif',
    text1: '242,244,246',
    text2: '182,188,196',
    sapphire: '168,184,240'
  };

  let focus = 0;
  let inspectedId = null;
  let hoveredId = null;
  let focusedId = null;
  let pointerActive = false;
  let isVisible = false;
  let frameId = 0;
  let needsDraw = false;
  let dirtyTheme = true;
  let lastNow = performance.now();
  let cw = 0;
  let ch = 0;
  let lx = 0;
  let ly = 0;
  let tx = 0;
  let ty = 0;
  let listenersBound = false;
  const watchedLinks = new WeakSet();

  function activeScene() {
    return scenes[activeKey];
  }

  function isNodeHighlighted(id) {
    return hoveredId === id || focusedId === id || inspectedId === id;
  }

  function resetLight() {
    const s = activeScene();
    lx = tx = s.width * 0.49;
    ly = ty = s.height * 0.46;
  }

  function hexToRgb(hex, fallback) {
    const clean = hex.trim();
    if (!/^#[0-9a-f]{6}$/i.test(clean)) return fallback;
    return [1, 3, 5].map((i) => parseInt(clean.slice(i, i + 2), 16)).join(',');
  }

  function readTheme() {
    const style = getComputedStyle(document.body);
    const ui = style.getPropertyValue('--font-ui').trim();
    const mono = style.getPropertyValue('--font-mono').trim();
    const brand = style.getPropertyValue('--font-brand').trim();
    if (ui) theme.fontUi = ui;
    if (mono) theme.fontMono = mono;
    if (brand) theme.fontBrand = brand;
    theme.text1 = hexToRgb(style.getPropertyValue('--text-1'), theme.text1);
    theme.text2 = hexToRgb(style.getPropertyValue('--text-2'), theme.text2);
    theme.sapphire = hexToRgb(style.getPropertyValue('--sapphire-300'), theme.sapphire);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function resolveWords(lang) {
    const t = (zh, en) => RM_I18N.text({ zh, en }, lang);
    return {
      inference: t('推理计算机', 'Inference computer'),
      application: t('应用计算机', 'Application computer'),
      storage: t('独立存储', 'Dedicated storage'),
      network: t('板载以太网交换机', 'Onboard Ethernet switch'),
      config: t('配置存储', 'Config storage'),
      architecture: t('设备架构', 'Device architecture'),
      inspect: t('查看部件：{part}', 'Inspect component: {part}')
    };
  }

  function nodeSubtitle(n) {
    if (n.subLiteral !== undefined) return n.subLiteral;
    if (n.subKey) return words[n.subKey] || '';
    return '';
  }

  // Interactive DOM hit layer: single source of truth for pointer hover, click/tap, and keyboard focus.
  function buildHitTargets() {
    if (!stageEl) return;
    const s = activeScene();
    focusedId = null;
    stageEl.setAttribute('aria-label', words.architecture || 'Device architecture');

    const oldLayer = stageEl.querySelector('.arch-hit-layer');
    if (oldLayer) oldLayer.remove();

    const layer = document.createElement('div');
    layer.className = 'arch-hit-layer';
    layer.innerHTML = s.nodes.map((n) => {
      const owner = n.id.endsWith('-cuda') ? words.inference : n.id.endsWith('-x86') ? words.application : '';
      const sub = nodeSubtitle(n);
      const labelCore = n.code + (sub && sub !== n.code ? ` · ${sub}` : '');
      const fullPart = owner ? `${labelCore} · ${owner}` : labelCore;
      const aria = escapeHtml((words.inspect || '{part}').replace('{part}', fullPart));
      const cx = (n.x / s.width) * 100;
      const cy = (n.y / s.height) * 100;
      const width = (n.w / s.width) * 100;
      const height = (n.h / s.height) * 100;
      const pressed = inspectedId === n.id ? 'true' : 'false';
      return `<button type="button" class="arch-hit" data-part="${n.id}" aria-label="${aria}" aria-pressed="${pressed}" style="left:${cx.toFixed(3)}%;top:${cy.toFixed(3)}%;width:${width.toFixed(3)}%;height:${height.toFixed(3)}%"></button>`;
    }).join('');

    layer.querySelectorAll('.arch-hit').forEach((btn) => {
      btn.addEventListener('pointerdown', () => {
        if (focusedId !== null) {
          focusedId = null;
          invalidate();
        }
      });
      btn.addEventListener('click', () => {
        const id = btn.dataset.part;
        inspectedId = inspectedId === id ? null : id;
        syncPressed();
        invalidate();
      });
      btn.addEventListener('focus', () => {
        const keyboardFocus = document.documentElement.dataset.input !== 'pointer' && btn.matches(':focus-visible');
        const nextFocus = keyboardFocus ? btn.dataset.part : null;
        if (focusedId !== nextFocus) {
          focusedId = nextFocus;
          invalidate();
        }
      });
      btn.addEventListener('blur', () => {
        if (focusedId === btn.dataset.part) {
          focusedId = null;
          invalidate();
        }
      });
    });

    stageEl.appendChild(layer);
  }

  function syncPressed() {
    if (!graphEl) return;
    graphEl.querySelectorAll('.arch-hit').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.part === inspectedId));
    });
  }

  function resizeCanvas() {
    if (!stageEl || !canvasEl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rw = Math.max(1, Math.round(stageEl.clientWidth * dpr));
    const rh = Math.max(1, Math.round(stageEl.clientHeight * dpr));
    if (rw !== cw || rh !== ch) {
      cw = canvasEl.width = rw;
      ch = canvasEl.height = rh;
    }
  }

  function strokePts(pts) {
    if (pts.length < 2) return;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function lightAt(x, y, radius) {
    const d = Math.hypot(x - lx, y - ly);
    return Math.exp(-(d * d) / (2 * radius * radius));
  }

  function fitFontSize(text, weight, family, baseSize, minSize, maxWidth) {
    let size = baseSize;
    ctx.font = `${weight} ${size}px ${family}`;
    while (size > minSize && ctx.measureText(text).width > maxWidth) {
      size -= 0.5;
      ctx.font = `${weight} ${size}px ${family}`;
    }
  }

  function wrapLines(text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return [text];
    const wordsList = text.split(/\s+/).filter(Boolean);
    if (wordsList.length < 2) return [text];
    const lines = [];
    let current = wordsList[0];
    for (let i = 1; i < wordsList.length; i++) {
      const candidate = `${current} ${wordsList[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = wordsList[i];
      }
    }
    lines.push(current);
    return lines;
  }

  function snapStatesToTarget(scene) {
    const topic = TOPICS[focus] || TOPICS[0];
    scene.nodes.forEach((n) => {
      n.lit = topic.nodes.includes(n.id) ? 1 : 0;
      n.hover = isNodeHighlighted(n.id) ? 1 : 0;
    });
    scene.routes.forEach((r) => {
      r.lit = topic.routes.includes(r.id) ? (topic.secondaryRoutes.includes(r.id) ? 0.58 : 1) : 0;
    });
  }

  // Layer 1: Background darkroom atmosphere ONLY (dissolved radially to alpha=0 before foreground is drawn,
  // so edges melt seamlessly into #000 while foreground packages & typography retain 100% unattenuated contrast).
  function drawBackdrop(s, lightRadius) {
    const W = s.width;
    const H = s.height;
    const poolRadius = W > 500 ? 315 : 250;
    const bgGrad = ctx.createRadialGradient(lx, ly, 12, lx, ly, poolRadius);
    bgGrad.addColorStop(0, `rgba(${theme.text1}, 0.044)`);
    bgGrad.addColorStop(0.48, `rgba(${theme.text2}, 0.015)`);
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    s.dots.forEach(([vx, vy]) => {
      const sp = lightAt(vx, vy, lightRadius);
      ctx.fillStyle = `rgba(${theme.text1}, ${(0.045 + sp * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(vx, vy, 0.78, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.lineWidth = 0.6;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    s.bgTraces.forEach((pts) => {
      const mid = pts[Math.floor(pts.length / 2)];
      const sp = lightAt(mid[0], mid[1], lightRadius);
      ctx.strokeStyle = `rgba(${theme.text1}, ${(0.035 + sp * 0.11).toFixed(3)})`;
      strokePts(pts);
    });

    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.translate(W / 2, H / 2);
    ctx.scale(W * 0.5, H * 0.5);
    const mask = ctx.createRadialGradient(0, 0, 0.52, 0, 0, 1.0);
    mask.addColorStop(0, 'rgba(0, 0, 0, 1)');
    mask.addColorStop(0.76, 'rgba(0, 0, 0, 0.76)');
    mask.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mask;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // Layer 2: Precision hairline buses, exterior micro-vias, and WCAG-verified bus labels (>= 5.5:1 floor)
  function drawRoutes(s, lightRadius) {
    s.routes.forEach((r) => {
      const mid = pointOnPoly(r.pts, 0.5);
      const sp = lightAt(mid[0], mid[1], lightRadius);
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';

      r.lines.forEach((pts, li) => {
        const isCenter = r.lanes === 3 ? li === 1 : li === 0;
        const baseAlpha = isCenter
          ? (0.14 + sp * 0.24 + r.lit * 0.12)
          : (0.065 + sp * 0.14 + r.lit * 0.07);
        ctx.strokeStyle = `rgba(${theme.text1}, ${baseAlpha.toFixed(3)})`;
        ctx.lineWidth = isCenter ? 0.90 : 0.52;
        strokePts(pts);

        if (r.lit > 0.02) {
          ctx.strokeStyle = `rgba(${theme.sapphire}, ${(r.lit * (isCenter ? 0.46 : 0.14)).toFixed(3)})`;
          ctx.lineWidth = isCenter ? 0.95 : 0.52;
          strokePts(pts);
        }
      });

      r.vias.forEach(([vx, vy]) => {
        const vs = lightAt(vx, vy, lightRadius);
        ctx.fillStyle = '#050607';
        ctx.strokeStyle = r.lit > 0.3
          ? `rgba(${theme.sapphire}, ${(0.32 + r.lit * 0.48).toFixed(3)})`
          : `rgba(${theme.text1}, ${(0.14 + vs * 0.28).toFixed(3)})`;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.arc(vx, vy, 1.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (r.lit > 0.2) {
          ctx.fillStyle = `rgba(202, 214, 255, ${(r.lit * 0.85).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(vx, vy, 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      if (r.label) {
        const ls = lightAt(r.labelPos[0], r.labelPos[1], lightRadius);
        ctx.font = `500 9.5px ${theme.fontMono}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = r.lit > 0.3
          ? `rgba(${theme.sapphire}, ${Math.min(1, 0.80 + r.lit * 0.20).toFixed(3)})`
          : `rgba(${theme.text2}, ${Math.min(1, 0.72 + ls * 0.18).toFixed(3)})`;
        ctx.fillText(r.label, r.labelPos[0], r.labelPos[1]);
      }
    });
  }

  // Layer 3: Razor-crisp conductive signal filaments strictly following 45-degree bends (omitted under reduced motion)
  function drawFilaments(s, topic, t) {
    topic.pulses.forEach(([routeId, dir, speed], idx) => {
      const r = s.routes.find((x) => x.id === routeId);
      if (!r || r.lit < 0.08) return;
      const centerPts = r.lanes === 3 ? r.lines[1] : r.pts;
      const dashLenPx = Math.min(34, r.totalLen * 0.36);
      const dashFrac = dashLenPx / r.totalLen;
      const headFrac = Math.min(0.14, 9 / r.totalLen);
      const count = r.totalLen > 120 ? 2 : 1;

      for (let k = 0; k < count; k++) {
        let u = (t * speed + idx * 0.29 + k * 0.52) % 1;
        if (dir < 0) u = 1 - u;
        const env = Math.sin(u * Math.PI);
        const tailU = u - dir * dashFrac;
        const leadU = u - dir * headFrac;

        const fullSeg = subPolyline(centerPts, u, tailU);
        const leadSeg = subPolyline(centerPts, u, leadU);
        if (fullSeg.length < 2) continue;

        const headPt = pointOnPoly(centerPts, u);
        const tailPt = pointOnPoly(centerPts, Math.max(0, Math.min(1, tailU)));

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const haloGrad = ctx.createLinearGradient(headPt[0], headPt[1], tailPt[0], tailPt[1]);
        haloGrad.addColorStop(0, `rgba(${theme.sapphire}, ${(env * r.lit * 0.32).toFixed(3)})`);
        haloGrad.addColorStop(1, `rgba(${theme.sapphire}, 0)`);
        ctx.strokeStyle = haloGrad;
        ctx.lineWidth = 2.6;
        strokePts(fullSeg);

        const bodyGrad = ctx.createLinearGradient(headPt[0], headPt[1], tailPt[0], tailPt[1]);
        bodyGrad.addColorStop(0, `rgba(218, 228, 255, ${(env * r.lit * 0.92).toFixed(3)})`);
        bodyGrad.addColorStop(0.45, `rgba(${theme.sapphire}, ${(env * r.lit * 0.72).toFixed(3)})`);
        bodyGrad.addColorStop(1, `rgba(${theme.sapphire}, 0)`);
        ctx.strokeStyle = bodyGrad;
        ctx.lineWidth = 1.3;
        strokePts(fullSeg);

        if (leadSeg.length >= 2) {
          ctx.strokeStyle = `rgba(246, 249, 255, ${(env * r.lit * 0.98).toFixed(3)})`;
          ctx.lineWidth = 1.05;
          strokePts(leadSeg);
        }
      }
    });
  }

  function drawDieRelief(n, x0, y0, sp, vis) {
    const dieStroke = `rgba(${theme.text1}, ${(0.06 + sp * 0.16 + vis * 0.16).toFixed(3)})`;
    const dieFill = `rgba(255, 255, 255, ${(0.012 + sp * 0.018 + vis * 0.020).toFixed(3)})`;
    const subTick = `rgba(${theme.text2}, ${(0.05 + sp * 0.10 + vis * 0.11).toFixed(3)})`;

    const drawDie = (dx, dy, dw, dh, stripes = 0) => {
      ctx.fillStyle = dieFill;
      ctx.fillRect(dx, dy, dw, dh);
      ctx.strokeStyle = dieStroke;
      ctx.lineWidth = 0.55;
      ctx.strokeRect(dx, dy, dw, dh);
      if (stripes > 0) {
        ctx.strokeStyle = subTick;
        ctx.lineWidth = 0.45;
        for (let k = 1; k <= stripes; k++) {
          const sy = dy + (dh * k) / (stripes + 1);
          ctx.beginPath();
          ctx.moveTo(dx + 3, sy);
          ctx.lineTo(dx + dw - 3, sy);
          ctx.stroke();
        }
      }
    };

    const sx = n.w / (n.style === 'compute' ? 148 : n.style === 'mid' ? (n.die === 'switch' ? 120 : 108) : n.w);
    const sy = n.h / (n.style === 'compute' ? 142 : n.style === 'mid' ? (n.die === 'switch' ? 104 : 84) : n.h);
    if (n.die === 'tensor') {
      const gx0 = x0 + 14 * sx;
      const gy0 = y0 + 14 * sy;
      const cw2 = 18 * sx;
      const ch2 = 17 * sy;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          drawDie(gx0 + c * (cw2 + 4 * sx), gy0 + r * (ch2 + 4 * sy), cw2, ch2, 1);
        }
      }
      drawDie(x0 + n.w - 40 * sx, y0 + 14 * sy, 26 * sx, 28 * sy, 3);
      drawDie(x0 + n.w - 40 * sx, y0 + 48 * sy, 26 * sx, 28 * sy, 3);
    } else if (n.die === 'cpu') {
      const gx0 = x0 + 14 * sx;
      const gy0 = y0 + 14 * sy;
      drawDie(gx0, gy0, 56 * sx, 28 * sy, 2);
      drawDie(gx0 + 64 * sx, gy0, 56 * sx, 28 * sy, 2);
      drawDie(gx0, gy0 + 36 * sy, 56 * sx, 28 * sy, 2);
      drawDie(gx0 + 64 * sx, gy0 + 36 * sy, 56 * sx, 28 * sy, 2);
      ctx.strokeStyle = subTick;
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(gx0, gy0 + 32 * sy);
      ctx.lineTo(gx0 + 120 * sx, gy0 + 32 * sy);
      ctx.stroke();
    } else if (n.die === 'switch') {
      drawDie(n.x - 16 * sx, y0 + 14 * sy, 32 * sx, 42 * sy, 3);
      drawDie(x0 + 14 * sx, y0 + 14 * sy, 22 * sx, 18 * sy, 1);
      drawDie(x0 + 14 * sx, y0 + 38 * sy, 22 * sx, 18 * sy, 1);
      drawDie(x0 + n.w - 36 * sx, y0 + 14 * sy, 22 * sx, 18 * sy, 1);
      drawDie(x0 + n.w - 36 * sx, y0 + 38 * sy, 22 * sx, 18 * sy, 1);
    } else if (n.die === 'mcu') {
      drawDie(x0 + 13 * sx, y0 + 13 * sy, 40 * sx, 35 * sy, 2);
      drawDie(x0 + 59 * sx, y0 + 13 * sy, 35 * sx, 14 * sy, 1);
      drawDie(x0 + 59 * sx, y0 + 34 * sy, 35 * sx, 14 * sy, 1);
    } else if (n.die === 'phy') {
      ctx.strokeStyle = subTick;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x0 + 12, y0 + 7, n.w - 24, 6.5);
    }
  }

  // Layer 4: Matte Anodized Charcoal IC Packages + WCAG-verified typography (all labels >= 5.5:1 floor)
  function drawPackages(s, lightRadius) {
    const W = s.width;
    const isMobile = W <= 500;
    const isNearPort = (px, py) => s.ports.some((pt) => Math.hypot(px - pt[0], py - pt[1]) < 8.5);

    s.nodes.forEach((n) => {
      const x0 = n.x - n.w / 2;
      const y0 = n.y - n.h / 2;
      const sp = lightAt(n.x, n.y, lightRadius);
      // Hover, focus-visible, and click inspection lift neutral silver ONLY; sapphire belongs strictly to Tab-active n.lit
      const vis = Math.max(n.lit, n.hover * 0.78);
      const rad = n.style === 'compute' ? 4.5 : 3;

      // Port-aware 1.9px QFN metallic pads
      ctx.strokeStyle = `rgba(${theme.text1}, ${(0.08 + sp * 0.24 + vis * 0.14).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.lineCap = 'butt';
      const [pxCount, pyCount] = n.pins;
      if (pxCount > 0) {
        const span = n.w - 22;
        for (let i = 0; i < pxCount; i++) {
          const px = x0 + 11 + (pxCount === 1 ? span / 2 : (span * i) / (pxCount - 1));
          if (!isNearPort(px, y0)) { ctx.beginPath(); ctx.moveTo(px, y0 - 2.0); ctx.lineTo(px, y0); ctx.stroke(); }
          if (!isNearPort(px, y0 + n.h)) { ctx.beginPath(); ctx.moveTo(px, y0 + n.h); ctx.lineTo(px, y0 + n.h + 2.0); ctx.stroke(); }
        }
      }
      if (pyCount > 0) {
        const span = n.h - 22;
        for (let i = 0; i < pyCount; i++) {
          const py = y0 + 11 + (pyCount === 1 ? span / 2 : (span * i) / (pyCount - 1));
          if (!isNearPort(x0, py)) { ctx.beginPath(); ctx.moveTo(x0 - 2.0, py); ctx.lineTo(x0, py); ctx.stroke(); }
          if (!isNearPort(x0 + n.w, py)) { ctx.beginPath(); ctx.moveTo(x0 + n.w, py); ctx.lineTo(x0 + n.w + 2.0, py); ctx.stroke(); }
        }
      }

      // Neutral matte-charcoal package body
      roundRect(x0, y0, n.w, n.h, rad);
      const bodyGrad = ctx.createRadialGradient(lx, ly, 10, lx, ly, 260);
      bodyGrad.addColorStop(0, `rgba(28, 30, 33, ${(0.90 + vis * 0.06).toFixed(2)})`);
      bodyGrad.addColorStop(0.55, 'rgba(11, 12, 14, 0.97)');
      bodyGrad.addColorStop(1, 'rgba(6, 7, 8, 0.99)');
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Recessed inner chamfer hairline + internal silicon die micro-relief
      roundRect(x0 + 3, y0 + 3, n.w - 6, n.h - 6, Math.max(1.2, rad - 1.5));
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.025 + sp * 0.065 + vis * 0.045).toFixed(3)})`;
      ctx.lineWidth = 0.55;
      ctx.stroke();
      drawDieRelief(n, x0, y0, sp, vis);

      // Outer neutral silver catch-light border
      roundRect(x0, y0, n.w, n.h, rad);
      const borderGrad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 235);
      borderGrad.addColorStop(0, `rgba(${theme.text1}, ${(0.24 + sp * 0.42 + vis * 0.28).toFixed(3)})`);
      borderGrad.addColorStop(0.55, `rgba(${theme.text2}, ${(0.14 + vis * 0.22).toFixed(3)})`);
      borderGrad.addColorStop(1, `rgba(${theme.text2}, ${(0.07 + vis * 0.12).toFixed(3)})`);
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = vis > 0.35 ? 1.05 : 0.85;
      ctx.stroke();

      // Sapphire Anchor #3: subtle top chamfer highlight STRICTLY for Tab-active medium/large chips
      if (n.lit > 0.2 && n.style !== 'small') {
        const edgeGrad = ctx.createLinearGradient(x0 + 10, y0, x0 + n.w - 10, y0);
        edgeGrad.addColorStop(0, `rgba(${theme.sapphire}, 0)`);
        edgeGrad.addColorStop(0.5, `rgba(${theme.sapphire}, ${(n.lit * 0.65).toFixed(3)})`);
        edgeGrad.addColorStop(1, `rgba(${theme.sapphire}, 0)`);
        ctx.strokeStyle = edgeGrad;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(x0 + 10, y0 + 0.5);
        ctx.lineTo(x0 + n.w - 10, y0 + 0.5);
        ctx.stroke();
      }

      // Sapphire Anchor #2: Pin-1 micro-indicator STRICTLY for Tab-active chips
      if (n.lit > 0.35) {
        const pg = ctx.createRadialGradient(x0 + 8.5, y0 + 8.5, 0.3, x0 + 8.5, y0 + 8.5, 4.5);
        pg.addColorStop(0, `rgba(218, 228, 255, ${(n.lit * 0.95).toFixed(3)})`);
        pg.addColorStop(0.45, `rgba(${theme.sapphire}, ${(n.lit * 0.45).toFixed(3)})`);
        pg.addColorStop(1, `rgba(${theme.sapphire}, 0)`);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(x0 + 8.5, y0 + 8.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = n.lit > 0.35
        ? `rgba(186, 200, 248, ${(0.70 + n.lit * 0.28).toFixed(3)})`
        : `rgba(${theme.text1}, ${(0.18 + sp * 0.30 + n.hover * 0.25).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x0 + 8.5, y0 + 8.5, 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Laser-etched silkscreen typography (guaranteed >= 5.5:1 WCAG contrast floor at vis=0, sp=0)
      const sub = nodeSubtitle(n);
      const codeAlpha = Math.min(1, 0.68 + sp * 0.14 + vis * 0.18);
      ctx.fillStyle = `rgba(${theme.text1}, ${codeAlpha.toFixed(3)})`;
      ctx.textAlign = n.style === 'small' ? 'center' : 'left';
      ctx.textBaseline = 'bottom';

      if (n.style === 'compute') {
        const padX = isMobile ? 11 : 14;
        const maxW = n.w - padX * 2;
        ctx.font = `500 ${isMobile ? 13.5 : 15}px ${theme.fontMono}`;
        ctx.fillText(n.code, x0 + padX, y0 + n.h - (isMobile ? 21 : 24));
        if (sub) {
          fitFontSize(sub, 400, theme.fontUi, isMobile ? 9.5 : 11, 7.2, maxW);
          const subAlpha = Math.min(1, 0.76 + sp * 0.10 + vis * 0.14);
          ctx.fillStyle = `rgba(${theme.text2}, ${subAlpha.toFixed(3)})`;
          ctx.fillText(sub, x0 + padX, y0 + n.h - (isMobile ? 8.5 : 10));
        }
      } else if (n.style === 'mid') {
        const padX = isMobile ? 10 : 12;
        const maxW = n.w - padX * 2;
        ctx.font = `500 ${isMobile ? 11 : 12}px ${theme.fontMono}`;
        ctx.fillText(n.code, x0 + padX, y0 + n.h - (isMobile ? 19 : 21));
        if (sub) {
          const family = n.subBrand ? theme.fontBrand : theme.fontUi;
          const weight = n.subBrand ? 700 : 400;
          const base = n.subBrand ? (isMobile ? 9.8 : 10.5) : (isMobile ? 9 : 10);
          fitFontSize(sub, weight, family, base, 7.0, maxW);
          const subAlpha = Math.min(1, 0.76 + sp * 0.10 + vis * 0.14);
          ctx.fillStyle = `rgba(${theme.text2}, ${subAlpha.toFixed(3)})`;
          ctx.fillText(sub, x0 + padX, y0 + n.h - (isMobile ? 7.5 : 8));
        }
      } else {
        ctx.textBaseline = 'middle';
        const yOff = n.die === 'phy' ? 2.5 : 0;
        const maxInside = n.w - 10;
        ctx.font = `400 8.8px ${theme.fontUi}`;
        const subOutside = Boolean(sub) && n.die === 'mem' && ctx.measureText(sub).width > maxInside;

        ctx.font = `500 ${isMobile ? 9.5 : 10}px ${theme.fontMono}`;
        const codeY = (sub && !subOutside ? n.y - 4.5 : n.y + (n.die === 'phy' ? 1.5 : 0.5)) + yOff;
        ctx.fillText(n.code, n.x, codeY);

        if (sub) {
          const subAlpha = Math.min(1, 0.74 + sp * 0.10 + vis * 0.16);
          ctx.fillStyle = `rgba(${theme.text2}, ${subAlpha.toFixed(3)})`;
          if (subOutside) {
            // Long non-CJK storage/config labels sit below the chip as crisp wrapped board silkscreen (zero horizontal squish)
            const maxOut = isMobile
              ? (n.id === 'storage-cuda' ? 104 : n.id === 'config' ? 112 : 130)
              : Math.min(136, W - 24);
            const fontSize = isMobile ? 8.4 : 8.8;
            ctx.font = `400 ${fontSize}px ${theme.fontUi}`;
            const lines = wrapLines(sub, maxOut);
            const lineStep = fontSize + 2.2;
            const alignRight = isMobile && n.id === 'config';
            ctx.textAlign = alignRight ? 'right' : 'center';
            lines.forEach((line, idx) => {
              fitFontSize(line, 400, theme.fontUi, fontSize, 7.4, maxOut);
              if (alignRight) {
                ctx.fillText(line, W - 14, y0 + n.h + 10 + idx * lineStep);
              } else {
                const halfW = ctx.measureText(line).width / 2;
                const anchorX = isMobile && n.id === 'storage-cuda' ? 228 : n.x;
                const cx = Math.max(halfW + 10, Math.min(W - halfW - 10, anchorX));
                ctx.fillText(line, cx, y0 + n.h + 10 + idx * lineStep);
              }
            });
          } else {
            fitFontSize(sub, 400, theme.fontUi, 9, 7.5, maxInside);
            ctx.fillText(sub, n.x, n.y + 8.5 + yOff);
          }
        }
      }
    });
  }

  function drawScene(now, staticFrame) {
    if (!ctx || !stageEl || !stageEl.clientWidth || !stageEl.clientHeight) return;
    resizeCanvas();
    const s = activeScene();
    const W = s.width;
    const H = s.height;
    const lightRadius = W > 500 ? 195 : 165;
    const topic = TOPICS[focus] || TOPICS[0];

    const dt = staticFrame ? 0 : Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const t = now / 1000;

    if (staticFrame) {
      lx = W * 0.49;
      ly = H * 0.46;
      snapStatesToTarget(s);
    } else {
      if (!pointerActive) {
        tx = W * (0.49 + 0.22 * Math.sin(t * 0.30));
        ty = H * (0.46 + 0.16 * Math.cos(t * 0.24));
      }
      lx += (tx - lx) * (1 - Math.exp(-dt * 4.5));
      ly += (ty - ly) * (1 - Math.exp(-dt * 4.5));

      s.nodes.forEach((n) => {
        const targetLit = topic.nodes.includes(n.id) ? 1 : 0;
        const targetHover = isNodeHighlighted(n.id) ? 1 : 0;
        n.lit += (targetLit - n.lit) * (1 - Math.exp(-dt * 6));
        n.hover += (targetHover - n.hover) * (1 - Math.exp(-dt * 8));
      });
      s.routes.forEach((r) => {
        const target = topic.routes.includes(r.id) ? (topic.secondaryRoutes.includes(r.id) ? 0.58 : 1) : 0;
        r.lit += (target - r.lit) * (1 - Math.exp(-dt * 6));
      });
    }

    ctx.save();
    ctx.scale(cw / W, ch / H);
    ctx.clearRect(0, 0, W, H);
    drawBackdrop(s, lightRadius);
    drawRoutes(s, lightRadius);
    if (!staticFrame) drawFilaments(s, topic, t);
    drawPackages(s, lightRadius);
    ctx.restore();
  }

  // Unified single-entry render scheduler
  function isAnimating() {
    return isVisible && !reduceMotion.matches;
  }

  function tick(now) {
    frameId = 0;
    needsDraw = false;
    if (dirtyTheme) {
      readTheme();
      dirtyTheme = false;
    }
    const live = isAnimating();
    drawScene(now, !live);
    if (live) frameId = window.requestAnimationFrame(tick);
  }

  function invalidate(refreshTheme = false) {
    if (refreshTheme) dirtyTheme = true;
    needsDraw = true;
    if (!canvasEl) return;
    if (!frameId) {
      lastNow = performance.now();
      frameId = window.requestAnimationFrame(tick);
    }
  }

  function syncLoop() {
    if (!canvasEl) return;
    if (isAnimating()) {
      if (!frameId) {
        lastNow = performance.now();
        frameId = window.requestAnimationFrame(tick);
      }
      return;
    }
    if (frameId && !needsDraw) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }
    if (reduceMotion.matches) invalidate();
  }

  function onFontsChange() {
    invalidate(true);
  }

  function watchPendingFontSheets() {
    document.querySelectorAll('link[rel="stylesheet"][data-cjk]').forEach((link) => {
      if (link.sheet || watchedLinks.has(link)) return;
      watchedLinks.add(link);
      link.addEventListener('load', () => {
        invalidate(true);
        document.fonts?.ready?.then(onFontsChange);
      }, { once: true });
    });
  }

  function handleLayoutSwitch() {
    const nextKey = mobileMedia.matches ? 'mobile' : 'desktop';
    if (nextKey === activeKey) return;
    activeKey = nextKey;
    cw = 0;
    ch = 0;
    resetLight();
    buildHitTargets();
    snapStatesToTarget(activeScene());
    invalidate();
  }

  function bindGlobalListeners() {
    if (listenersBound || !graphEl) return;
    listenersBound = true;

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch' || !stageEl) return;
      const hitBtn = e.target && e.target.closest ? e.target.closest('.arch-hit') : null;
      const nextHover = hitBtn ? hitBtn.dataset.part : null;
      if (!isAnimating()) {
        if (nextHover !== hoveredId) {
          hoveredId = nextHover;
          invalidate();
        }
        return;
      }
      const r = stageEl.getBoundingClientRect();
      if (r.width && r.height) {
        const s = activeScene();
        tx = ((e.clientX - r.left) / r.width) * s.width;
        ty = ((e.clientY - r.top) / r.height) * s.height;
        pointerActive = true;
      }
      hoveredId = nextHover;
    };

    const handlePointerLeave = (e) => {
      if (e.pointerType === 'touch') return;
      pointerActive = false;
      if (hoveredId !== null) {
        hoveredId = null;
        invalidate();
      }
    };

    graphEl.addEventListener('pointermove', handlePointerMove);
    graphEl.addEventListener('pointerleave', handlePointerLeave);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        graphEl.toggleAttribute('data-live', isVisible);
        syncLoop();
      }, { rootMargin: '120px 0px' }).observe(graphEl);
    } else {
      isVisible = true;
      syncLoop();
    }

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        handleLayoutSwitch();
        invalidate();
      }).observe(graphEl);
    }

    mobileMedia.addEventListener('change', handleLayoutSwitch);
    reduceMotion.addEventListener('change', syncLoop);

    if (document.fonts) {
      document.fonts.addEventListener?.('loadingdone', onFontsChange);
      document.fonts.ready.then(onFontsChange);
    }
  }

  function render(lang) {
    currentLang = lang || currentLang;
    words = resolveWords(currentLang);

    const graph = document.getElementById('networkGraph');
    if (!graph) return;
    graphEl = graph;
    activeKey = mobileMedia.matches ? 'mobile' : 'desktop';

    if (!stageEl || !graph.contains(stageEl)) {
      graph.innerHTML = '<div class="network-scene" role="group"><canvas class="arch-canvas" aria-hidden="true"></canvas></div>';
      stageEl = graph.querySelector('.network-scene');
      canvasEl = graph.querySelector('.arch-canvas');
      ctx = canvasEl.getContext('2d');
      cw = 0;
      ch = 0;
      resetLight();
      bindGlobalListeners();
    }

    buildHitTargets();
    snapStatesToTarget(activeScene());
    watchPendingFontSheets();
    invalidate(true);
  }

  function clearInspection() {
    inspectedId = null;
    syncPressed();
    invalidate();
  }

  function setFocus(index) {
    focus = Number(index) || 0;
    invalidate();
  }

  return { render, clearInspection, setFocus };
})();
