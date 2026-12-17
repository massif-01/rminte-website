// A conceptual timing diagram. The scan has no numerical time or throughput scale.
(() => {
  const host = document.getElementById('engineArt');
  const score = host.querySelector('.timing-score');
  const canvas = score.querySelector('canvas');
  let ctx;
  const captions = score.querySelectorAll('.timing-lane');
  const model = host.querySelector('.timing-engine b');
  const options = host.querySelectorAll('[data-timing-model]');
  let stillModel = 'moe';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const silver = '#e9eef5',
    blue = '#a8b8f0';
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const bell = (x) => Math.exp(-x * x);
  const ramp = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const pi = Math.PI;
  // Identical output events for both tabs and both architectures. Their timing
  // describes a turn, not the engine's first-token latency or token rate.
  const cycle = 11.4,
    initial = 0.076,
    response = 0.572;
  const emission = [0, 1, 2, 3, 5, 6, 7, 8, 10, 11, 13, 14].map((i) => response + i * 0.0275);
  const packets = [
    [0.046, 0.031, 0.27],
    [0.115, 0.046, 0.77],
    [0.182, 0.026, 0.31],
    [0.282, 0.059, 1],
    [0.371, 0.035, 0.32],
    [0.455, 0.046, 0.68],
    [0.51, 0.021, 0.19],
  ];
  let w, h, left, span, scale, top, mid, low, tick, foot;
  let custom, waveform, architecture;
  let age = 0,
    last = 0,
    frame = 0,
    visible = false;
  let near = false,
    dirty = true,
    lost = false,
    resizePending = true;

  function line(x, y, u, v, color, opacity, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.globalAlpha = opacity;
    ctx.stroke();
  }
  function tickMark(x, y, length, color, opacity, weight = 1) {
    const a = Math.round(x * scale),
      size = Math.max(1, Math.round(weight * scale));
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.fillRect((a - Math.floor(size / 2)) / scale, y, size / scale, length);
  }
  // Sample the family of curves once. Only the unprocessed part still moves.
  function sampleTraces() {
    const traces = [];
    const m = span < 335 ? 20 : 34;
    const points = Math.ceil(span * 1.12);
    const field = [];
    for (let i = 0; i <= points; i++) {
      const x = i / points;
      let sum = 0;
      for (const [center, breadth, height] of packets) sum += height * bell((x - center) / breadth);
      field.push([
        x,
        sum * h * 0.155 * (1 - ramp(0.51, 0.55, x)),
        2 * pi * (5.85 * x + 0.21 * Math.sin(13 * x) + 0.08 * Math.sin(31 * x)),
      ]);
    }
    for (let j = 0; j <= m; j++) {
      const r = j / m,
        f = r * 2 - 1;
      const stroke = new Float32Array(points + 1);
      let index = 0;
      for (const [x, g, phi] of field) {
        let y;
        if (custom) {
          const slot = x * 4,
            k = Math.floor(slot),
            u = slot - k;
          const arch = Math.sin(pi * u);
          y = h * 0.13 * (f * 0.23 + arch * (0.9 * Math.sin(pi * (u + 0.57 * f) + k * 1.47) + 0.28 * f));
        } else {
          const s = phi + f * (1.42 + 0.48 * Math.cos(x * 19));
          y = g * (0.91 * Math.sin(s) + 0.12 * Math.sin(2 * s - 0.7) + 0.13 * f);
        }
        stroke[index++] = y;
      }
      traces.push({
        stroke,
        weight: j % 4 === 0 ? 0.8 : 0.57,
        opacity: (0.18 + 0.27 * r + 0.14 * (j % 4 === 0)) * (m === 20 ? 1.19 : 1),
      });
    }
    return { traces, points, offset: new Float32Array(points + 1) };
  }
  function layout(ratio) {
    scale = ratio;
    w = score.clientWidth;
    h = score.clientHeight;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    left = Math.round(w < 481 ? 82 : Math.max(87, w * 0.158));
    span = w - left - 6;
    top = h * 0.28;
    mid = h * 0.57;
    low = h * 0.81;
    tick = 16;
    foot = h - 8;
    waveform = sampleTraces();
  }
  function ruler() {
    const n = span > 400 ? 100 : 50;
    for (let i = 0; i <= n; i++) {
      const x = left + (i * span) / n;
      const main = i % 10 === 0,
        half = i % 5 === 0;
      const len = main ? 11 : half ? 7 : 3;
      tickMark(x, tick, len, silver, main ? 0.53 : half ? 0.32 : 0.21, 0.87);
      tickMark(x, foot, -len * 0.78, silver, main ? 0.39 : half ? 0.26 : 0.15, 0.75);
      if (main) {
        ctx.setLineDash([1, 5]);
        line(x, tick + 19, x, foot - 15, silver, 0.13, 0.85);
        ctx.setLineDash([]);
      }
    }
    for (const y of [top, low]) line(left, y, left + span, y, silver, 0.23, 0.75);
  }
  function input(head, time, fade) {
    const { traces, points, offset } = waveform;
    const phase = (2 * pi * time) / cycle;
    const cast = ctx.createLinearGradient(left, 0, left + span, 0);
    const lit = 1 - 0.52 * fade;
    cast.addColorStop(0, 'rgb(230,238,250)');
    if (fade > 0) {
      cast.addColorStop(initial, '#fff');
      cast.addColorStop(initial + 0.075, 'rgba(194,208,228,' + lit + ')');
    }
    cast.addColorStop(Math.max(0, head - 0.07), 'rgba(230,238,250,' + lit + ')');
    cast.addColorStop(head, 'rgba(255,255,255,' + lit + ')');
    cast.addColorStop(Math.min(1, head + 0.075), 'rgba(194,208,228,.48)');
    cast.addColorStop(1, 'rgba(194,208,228,.48)');
    ctx.strokeStyle = cast;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i <= points; i++) {
      const x = i / points,
        fresh = ramp(0, 0.14, x - head) * (1 - fade) + fade * ramp(0, 0.14, x - initial);
      offset[i] = (0.13 * Math.sin(x * 17 - phase * 4) + 0.09 * Math.cos(x * 9 + phase * 5)) * fresh;
    }
    for (let j = 0; j < traces.length; j++) {
      const { stroke, weight, opacity } = traces[j];
      const twist = 0.64 * Math.sin((j * 3) / traces.length + phase * 3);
      ctx.beginPath();
      const end = custom ? points : Math.ceil(0.55 * points);
      for (let i = 0; i <= end; i++) {
        const y = stroke[i] * (1 + offset[i] * (0.59 + twist));
        ctx.lineTo(left + (span * i) / points, top - y);
      }
      ctx.lineWidth = weight;
      ctx.globalAlpha = opacity;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // Accumulated attention history and in-place recurrent updates are
  // different kinds of state. The ticks denote activity, not bytes.
  function state(head, fade) {
    const kv = mid - h * 0.035,
      gdn = mid + h * 0.057;
    const length = h * 0.084;
    line(left, kv, left + span, kv, silver, 0.19, 0.75);
    function mark(u) {
      const x = left + span * u,
        delta = (head - u) * span;
      const retained = ramp(-1, 4, delta) * (u < initial ? 1 : 1 - fade);
      const press = bell((delta - 3) / 5) * (1 - fade);
      const size = (0.09 + 0.91 * retained + press * 0.24) * length;
      tickMark(x, kv - size / 2, size, silver, clamp(0.14 + 0.74 * retained + 0.32 * press), 1.22);
    }
    for (const [center, radius] of packets) {
      const count = Math.max(2, Math.round(radius * span * 0.36));
      for (let j = 0; j < count; j++) mark(center + ((j + 0.5) / count - 0.5) * radius * 1.4);
    }
    for (const u of emission) mark(u + 0.011);
    // A continuous strip. Every element keeps its position and changes in place.
    const cells = Math.floor(span / 4);
    const progress =
      head < response ? head : response + emission.reduce((sum, u) => sum + 0.035 * ramp(u, u + 0.018, head), 0);
    const phase = (2 * pi * (progress - initial)) / (response + 0.035 * emission.length - initial);
    for (let i = 0; i < cells; i++) {
      const u = i / cells,
        x = left + u * span;
      const strength = 0.5 + 0.28 * Math.cos(phase * 3 - u * 19) + 0.22 * Math.cos(phase * 5 + u * 34);
      line(x, gdn, x + span / cells - 1, gdn, blue, 0.38 + 0.59 * strength, 2.25);
    }
  }
  // FFN schematics. Strokes represent bundles, not expert counts or top-k.
  function feedForward(head, fade, moe) {
    const stages = span < 330 ? 4 : 7,
      step = span / stages;
    const lane = h * 0.033;
    for (let k = 0; k < stages; k++) {
      const x = left + step * k,
        live = clamp(head * stages - k) * (1 - fade) + fade * clamp(initial * stages - k);
      for (let i = -2; i <= 2; i++) {
        const y = mid + i * lane;
        const shared = moe && i === 0;
        const active = !moe || shared || Math.cos(k * 2.41 + i * 1.68) > 0.1;
        const ink = shared ? blue : silver;
        ctx.beginPath();
        ctx.moveTo(x, mid);
        if (moe) {
          ctx.bezierCurveTo(x + step * 0.13, mid, x + step * 0.12, y, x + step * 0.29, y);
          ctx.lineTo(x + step * 0.71, y);
          ctx.bezierCurveTo(x + step * 0.88, y, x + step * 0.87, mid, x + step, mid);
        } else {
          ctx.bezierCurveTo(x + step * 0.27, y, x + step * 0.73, y, x + step, mid);
        }
        ctx.globalAlpha = active ? 0.27 + live * 0.61 : 0.115;
        ctx.lineWidth = shared ? 1.65 : 1;
        ctx.strokeStyle = ink;
        ctx.stroke();
        if (moe && active) line(x + step * 0.3, y, x + step * 0.7, y, ink, 0.29 + live * 0.69, 3);
      }
    }
  }
  function output(head, fade) {
    const y = low;
    line(left, y, left + Math.min(response, head) * span, y, silver, 0.48 * (1 - fade), 0.94);
    if (head <= response) return low;
    const height = Math.min(20, h * 0.052),
      width = 0.011;
    let level = y;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left - 1, low - height - 3, span * head + 1, 2 * height + 6);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(left + span * response, y);
    for (const u of emission) {
      const x = left + span * u;
      if (head >= u && head < u + width) level = y - height;
      ctx.lineTo(x, y);
      ctx.lineTo(x, y - height);
      ctx.lineTo(x + span * width, y - height);
      ctx.lineTo(x + span * width, y);
    }
    ctx.lineTo(left + span, y);
    ctx.lineWidth = 1.22;
    ctx.globalAlpha = 0.97 * (1 - fade);
    ctx.strokeStyle = silver;
    ctx.stroke();
    ctx.restore();
    return level;
  }
  function needle(head, alpha, level) {
    const x = left + head * span;
    line(x, tick - 3, x, foot + 1, blue, 0.79 * alpha, 0.92);
    ctx.fillStyle = blue;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x - 4, tick - 10);
    ctx.lineTo(x + 4, tick - 10);
    ctx.lineTo(x, tick - 4);
    ctx.fill();
    for (const y of [top, custom ? mid : mid - h * 0.035, level]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, pi * 2);
      ctx.fill();
    }
  }
  function paint() {
    const t = motion.matches ? 8.9 : age % cycle;
    const head = Math.min(1, initial + t * 0.102);
    ctx.clearRect(0, 0, w, h);
    ruler();
    const fade = ramp(10.08, cycle, t);
    input(head, t, fade);
    if (custom) {
      // Change architecture only at a full sweep boundary.
      const moe = selectArchitecture();
      feedForward(head, fade, moe);
    } else state(head, fade);
    const level = output(head, fade);
    needle(head, 1 - ramp(9.55, 10.95, t), level);
    if (fade > 0) needle(initial, fade, low);
    ctx.globalAlpha = 1;
  }
  function animate(now) {
    frame = 0;
    const ratio = Math.min(3, Math.max(2, devicePixelRatio));
    if (resizePending) {
      if (!score.clientWidth || !score.clientHeight) return;
      if (w !== score.clientWidth || h !== score.clientHeight) dirty = true;
      resizePending = false;
    }
    ctx ??= canvas.getContext('2d');
    if (!ctx) {
      lost = true;
      console.error('[engine-timing] Canvas 2D unavailable');
      return;
    }
    if (dirty || scale !== ratio) {
      layout(ratio);
      dirty = false;
    }
    if (visible && !motion.matches && last) age += Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    paint();
    if (visible && !motion.matches) frame = requestAnimationFrame(animate);
  }
  function schedule() {
    if (!frame && !document.hidden && near && !lost) frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = last = 0;
    schedule();
  }
  function selectArchitecture() {
    const moe = motion.matches ? stillModel === 'moe' : Math.floor(age / cycle) % 2 === 0;
    const current = moe ? 'moe' : 'dense';
    if (architecture !== current) {
      architecture = current;
      host.dataset.path = current;
      model.textContent = moe ? 'RMQ4' : 'RMQ3x';
      const path = document.createElement('small');
      path.textContent = moe ? 'MoE' : 'Dense';
      captions[1].replaceChildren('FFN', path);
    }
    return moe;
  }
  function switchEngine() {
    const vllm = host.dataset.engine === 'vllm';
    if (custom === vllm) return;
    custom = vllm;
    age = 0;
    architecture = null;
    const names = custom ? ['ATTENTION', 'FFN', 'OUTPUT'] : ['INPUT', 'STATE', 'OUTPUT'];
    captions.forEach((label, i) => (label.textContent = names[i]));
    if (custom) selectArchitecture();
    else {
      delete host.dataset.path;
      model.textContent = 'RMQ3x · RMQ4';
    }
    host.setAttribute('aria-describedby', custom ? 'timingVllm' : 'timingCpp');
    dirty = true;
    sync();
  }
  for (const button of options)
    button.addEventListener('click', () => {
      stillModel = button.dataset.timingModel;
      selectArchitecture();
      for (const option of options) option.setAttribute('aria-pressed', String(button === option));
      schedule();
    });
  switchEngine();
  new MutationObserver(switchEngine).observe(host, { attributes: true, attributeFilter: ['data-engine'] });
  new ResizeObserver(() => {
    resizePending = true;
    schedule();
  }).observe(score);
  window.addEventListener('rm:pixelratiochange', schedule);
  new IntersectionObserver(
    (entries) => {
      near = entries.at(-1).isIntersecting;
      sync();
    },
    { rootMargin: '100% 0px' },
  ).observe(score);
  new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting;
    sync();
  }).observe(score);
  canvas.addEventListener('contextlost', (e) => {
    lost = true;
    sync();
  });
  canvas.addEventListener('contextrestored', () => {
    lost = false;
    dirty = true;
    ctx = null;
    sync();
  });
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
})();
