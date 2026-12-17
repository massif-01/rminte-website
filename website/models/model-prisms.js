(() => {
  const vs = `#version 300 es
layout(location=0) in vec2 xy;
layout(location=1) in vec2 st;
layout(location=2) in vec4 info;
out float normalizedY;out vec2 uv;
flat out vec4 data;
void main(){
  uv=st;data=info;normalizedY=xy.y;
  gl_Position=vec4((xy.x-.5)/.45,(.48-xy.y)/.212,0.,1.);
}`;
  const fs = `#version 300 es
precision highp float;
in float normalizedY;in vec2 uv;
flat in vec4 data;
out vec4 color;
float g(float x){return exp(-x*x);}
void main(){
  float k=data.x,v=data.y,s=data.z,t=data.w;
  vec3 ink=vec3(.94,.97,1.);
  float a;
  if(k<.5){
    float w=max(.046,.5*fwidth(uv.x));
    float wire=1.-smoothstep(0.,w*1.55,abs(uv.x));
    float head=g((uv.y-s)*19.75);
    a=(wire*(.165+.62*head)+g(uv.x*2.)*(.044+.45*head))*v;
    if(k<0.)a*=smoothstep(-.004,.004,normalizedY+k);
    ink=mix(vec3(.82,.91,1.),vec3(.42,.62,1.),t);
  }else if(k<1.5){
    vec2 q=abs(uv)-vec2(.81,.72);
    float edge=max(q.x,q.y*.67);
    edge=max(edge,length(max(q*vec2(1.,.67),vec2(0.)))-.175);
    float aa=fwidth(edge)*.56;
    float mask=1.-smoothstep(.155-aa,.155+aa,edge);
    ink=mix(vec3(.98,.99,1.),vec3(.66,.76,1.),s);
    a=mask*v*(.53+.17*g((uv.x+.4)*.78)+.19*g((edge-.145)*16.));
  }else{
    float x=uv.x;
    float y=(uv.y-.5)/(.75+.25*smoothstep(.02,.38,x))+.5;
    float row=y*8.-.5,i=floor(row+.5);
    float dist=row-i+.088*sin(i*2.74)*g((x-.19)/.108)+.031*sin(x*9.+i*.42);
    float w=max(.036,fwidth(row)*.57);
    float wave=g((x-s)/.15),spot=g((x-s)/.035);
    float lines=g(dist/w)*min(1.,.073/w);
    float mask=smoothstep(-.5,-.38,row)*(1.-smoothstep(7.38,7.5,row))*smoothstep(0.,.035,min(x,1.-x));
    a=(lines*(.34*(v+t*.19)+.29*wave+.17*spot)+.125*wave*g(dist/.183)+.1*wave+.065*v)*mask;
  }
  color=vec4(ink*a,a);
}`;
  const clamp = (x) => Math.min(1, Math.max(0, x)),
    ease = (a, b, x) => {
      let y = clamp((x - a) / (b - a));
      return y * y * (3 - 2 * y);
    };
  const pulse = (x, w) => Math.exp((-x * x) / (w * w));
  function overlay(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (let [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(prog, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const values = new Float32Array(6 * 8 * 32);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, values.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, i === 2 ? 4 : 2, gl.FLOAT, false, 32, i * 8);
    }
    let n = 0;
    function quad(p, k, v, s, t) {
      if (v < 0.001 && k !== 2) return;
      for (const j of [0, 1, 2, 2, 1, 3]) {
        const u = j % 2,
          r = j >> 1;
        values[n++] = p[j][0];
        values[n++] = p[j][1];
        values[n++] = k === 2 ? u : 2 * u - 1;
        values[n++] = k === 1 ? r * 2 - 1 : r;
        values[n++] = k;
        values[n++] = v;
        values[n++] = s;
        values[n++] = t;
      }
    }
    function ray(a, b, pos, gain, blue, cut = 0) {
      if (gain < 0.001) return;
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = 0.0106 / Math.max(0.0001, Math.hypot(dx, dy));
      const offset = (p, m) => [p[0] + dy * m * d, p[1] - dx * m * d];
      quad([offset(a, -1), offset(a, 1), offset(b, -1), offset(b, 1)], -cut, gain, pos, blue);
    }
    return {
      ray,
      quad,
      draw() {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, values, 0, n);
        gl.drawArrays(gl.TRIANGLES, 0, n / 8);
        n = 0;
      },
    };
  }
  const paths = [
    [0, 8, 11],
    [3, 5, 13],
    [1, 9, 10],
    [4, 6, 11],
  ];
  let reported = false;
  function create(host, moe) {
    const canvas = host.querySelector('canvas');
    const layers = Array.from(host.querySelectorAll('img'), (img) => ({
      img,
      coords: img.dataset.bounds.split(',').map(Number),
    }));

    let gpu,
      failed = false;
    function disable(error) {
      gpu = null;
      if (!reported) console.error('[model-prisms]', error);
      reported = true;
      failed = true;
    }
    function build() {
      try {
        gpu = overlay(canvas);
      } catch (error) {
        disable(error);
      }
    }
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      gpu = null;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      if (!failed) build();
      request();
    });
    let pixelRatio;
    function resize() {
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      if (!width || !height) return;
      // The six plates stay at 2x. Budget the transparent glow including swap buffers.
      pixelRatio = devicePixelRatio;
      const scale = Math.min(pixelRatio, 2, Math.sqrt(100000 / (width * height)));
      const w = Math.round(width * scale),
        h = Math.round(height * scale);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    }
    new ResizeObserver(() => {
      resize();
      request();
    }).observe(host);
    let started = 0,
      from = 0,
      opened = false,
      over = false;
    function position(now) {
      return motion.matches ? Number(opened) : clamp(from + ((opened ? 1 : -1) * Math.max(0, now - started)) / 970);
    }
    function select() {
      const next = over || host.getAttribute('aria-pressed') === 'true';
      if (next === opened) return;
      const now = performance.now();
      from = position(now);
      started = now;
      opened = next;
      request();
    }
    host.addEventListener('pointerenter', (e) => {
      over = e.pointerType === 'mouse';
      select();
    });
    host.addEventListener('pointerleave', () => {
      over = false;
      select();
    });
    function pin(value) {
      over = false;
      host.setAttribute('aria-pressed', String(value));
      select();
    }
    host.addEventListener('click', () => pin(host.getAttribute('aria-pressed') !== 'true'));
    host.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') pin(false);
    });
    motion.addEventListener('change', () => {
      from = Number(opened);
      request();
    });
    return function paint(now, time, px, py, still) {
      if (pixelRatio !== devicePixelRatio) resize();
      const elapsed = (now - started) / 1000,
        amount = ease(0, 1, position(now));
      const c = still ? 1.72 : opened ? Math.max(0, elapsed - 0.45) : time + 1.17;
      const phase = c % 4.8,
        cycle = Math.floor(c / 4.8);
      const a = amount,
        center = still ? 0 : 0.023 * Math.sin(time * 0.84 + (moe ? 0.62 : 0));
      const view = 5.997 + 0.61 * a,
        lift = 0.719 + a * 0.561;
      const angle = 0.02 * px + 0.003 * Math.sin(time * 0.41),
        el = 0.346 - 0.037 * py + 0.006 * Math.cos(time * 0.55);
      const yaw = angle * 1.8,
        shade = el - 0.352;
      const wave = (phase / 2.6) * 12.5 - 5.7;
      for (let j = 0; j < 3; j++) {
        const { img, coords: r } = layers[j];
        const cx = r[0] + r[2] / 2,
          cy = r[1] + r[3] / 2;
        const dx = a * (r[4] + r[6] / 2 - cx) + yaw * (j - 1) * 30;
        const dy = a * (r[5] + r[7] / 2 - cy) - (center * 758) / view + (j - 1) * shade * 42;
        const x = 1 + a * (r[6] / r[2] - 1),
          y = 1 + a * (r[7] / r[3] - 1) + shade * (j === 1 ? 1.86 : 1.34);
        img.style.transform =
          'translate3d(' +
          (dx * 100) / r[2] +
          '%,' +
          (dy * 100) / r[3] +
          '%,0) scale(' +
          x +
          ',' +
          y +
          ') skewY(' +
          yaw * 0.19 +
          'rad)';
        if (j !== 1) {
          const brightness = 1 + (0.04 + 0.04 * a) * pulse(wave - (j === 0 ? -4 : 3), 2.2);
          if (brightness !== layers[j].brightness) {
            layers[j].brightness = brightness;
            img.style.filter = 'brightness(' + brightness + ')';
          }
        }
      }
      // Do not allocate a context for a sculpture reached only by scrolling up.
      if (gpu === undefined) build();
      if (!gpu) return;
      try {
        const point = (x, y, z) => {
          const X = x * Math.cos(angle) - z * Math.sin(angle),
            Z = x * Math.sin(angle) + z * Math.cos(angle);
          const v = y * Math.cos(el) - Z * Math.sin(el),
            depth = y * Math.sin(el) + Z * Math.cos(el);
          const d = view * (1 - depth / 23);
          return [0.5 + (moe ? -0.0125 : 0.0125) + (X + (moe ? 0.074 : -0.074) * depth) / (0.82 * d), 0.4735 - v / d];
        };
        const tilt = 0.049 + a * 0.076,
          m = 1.012 + 0.009 * a;
        const local = (x, z, h) =>
          point(
            x * m,
            center + h * Math.cos(tilt) - z * m * Math.sin(tilt),
            a * 0.1 + z * m * Math.cos(tilt) + h * Math.sin(tilt),
          );
        const box = (x, z, w, h, y) => [
          local(x - w, z - h, y),
          local(x + w, z - h, y),
          local(x - w, z + h, y),
          local(x + w, z + h, y),
        ];
        const front = local(0, 1.415, -0.062)[1];
        if (moe) {
          const chosen = paths[cycle % 4],
            past = paths[(cycle + 3) % 4],
            mix = ease(0.09, 0.86, phase);
          const lit = ease(0.52, 1.22, phase) * (1 - ease(2.3, 4.6, phase));
          for (let i = 0; i < 15; i++) {
            const shared = i === 7;
            const on = shared ? 1 : +past.includes(i) * (1 - mix) + Number(chosen.includes(i)) * mix;
            if (on === 0) continue;
            const x = ((i % 5) - 2) * 0.724,
              z = (Math.floor(i / 5) - 1) * 0.743;
            const h = 0.119 + on * (0.01 + 0.054 * a) * (0.55 + 0.45 * lit);
            gpu.quad(box(x, z, 0.217, 0.252, h), 1, on * (0.68 + 0.29 * lit), +shared, 0);
            gpu.ray(
              point(0, center - lift + 0.06, 0.05),
              local(x, z, -0.09),
              (phase - 0.31) * 1.31,
              on * a * (0.34 + 0.66 * pulse(phase - 0.88, 0.39)),
              +shared,
              front,
            );
            gpu.ray(
              local(x, z, h + 0.04),
              point(0, center + lift - 0.08, 0.22),
              (phase - 1.43) / 0.96,
              a * on * (0.25 + 0.75 * lit),
              +shared,
            );
          }
        } else {
          const glow = (0.085 + 0.465 * ease(0.82, 1.34, phase) * (1 - ease(1.72, 2.63, phase))) * (0.38 + 0.62 * a);
          gpu.quad(box(0, 0, 1.93, 1.42, 0.062), 2, glow, -0.06 + 1.12 * clamp((phase - 0.85) / 1.18), a);
          for (let i = 0; i < 11; i++) {
            const x = -1.5 + 0.3 * i;
            gpu.ray(
              point(x, center - lift, 0.88),
              point(x, center - 0.2, 0.88),
              (phase - 0.58) * 2.04,
              a * (0.22 + 0.55 * pulse(phase - 1, 0.47)),
              0,
              front,
            );
            gpu.ray(
              point(x, center - 0.06, -0.88),
              point(x, center + lift, -0.88),
              (phase - 1.55) * 1.83,
              a * (0.21 + 0.58 * pulse(phase - 1.84, 0.52)),
              0,
            );
          }
        }
        gpu.draw();
      } catch (error) {
        disable(error);
      }
    };
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const art = document.querySelector('.mp-hero-art');
  let frame = 0,
    visible = false,
    last = 0,
    time = 0,
    px = 0,
    py = 0,
    tx = 0,
    ty = 0;
  const render = Array.from(art.querySelectorAll('[data-visual-model]'), (host) =>
    create(host, host.classList.contains('moe')),
  );
  function request() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(0.085, Math.max(0, now - last) / 1000),
      still = motion.matches;
    last = now;
    if (!still) time += dt;
    const k = 1 - Math.exp(-dt * 5);
    px = still ? 0 : px + (tx - px) * k;
    py = still ? 0 : py + (ty - py) * k;
    for (const paint of render) paint(now, time, px, py, still);
    if (!still) request();
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = performance.now();
    request();
  }
  art.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || motion.matches) return;
    const rect = art.getBoundingClientRect();
    tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ty = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  });
  art.addEventListener('pointerleave', () => {
    tx = ty = 0;
  });
  new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting;
    sync();
  }).observe(art);
  window.addEventListener('rm:pixelratiochange', request);
  document.addEventListener('visibilitychange', sync);
})();
