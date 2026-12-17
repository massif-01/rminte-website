// Only load the engraving and create the WebGL resources near the section.
const lettering = '700 220px "Quantify RM"';
export async function prepare() {
  const faces = await document.fonts.load(lettering, 'RMinte');
  if (!faces.length) throw new Error('Missing engine lettering');
}

export function create(stage, cv, gl) {
  const labels = [...stage.querySelectorAll('.engine-label')];
  let scene = Number(stage.dataset.scene),
    sceneT = performance.now() - 2000;
  let scrollP = 1,
    spread = 1,
    written = '',
    SPREAD_MIN = 0.18;
  let layout,
    dirty = true,
    first = true,
    previousReduced = false;
  function scrollProgress() {
    const r = stage.getBoundingClientRect(),
      vh = innerHeight,
      c = r.top + r.height / 2,
      start = vh * 1.04,
      end = vh * 0.92 - r.height / 2 - 90;
    return Math.max(0, Math.min(1, (start - c) / Math.max(1, start - end)));
  }
  function scroll() {
    scrollP = scrollProgress();
  }
  const sm = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // math
  const m4 = {
    persp(f, a, n, fa) {
      const t = 1 / Math.tan(f / 2),
        r = 1 / (n - fa);
      return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (n + fa) * r, -1, 0, 0, 2 * n * fa * r, 0];
    },
    look(e, c, u) {
      let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]];
      let l = Math.hypot(...z);
      z = z.map((v) => v / l);
      let x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]];
      l = Math.hypot(...x);
      x = x.map((v) => v / l);
      const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      return [
        x[0],
        y[0],
        z[0],
        0,
        x[1],
        y[1],
        z[1],
        0,
        x[2],
        y[2],
        z[2],
        0,
        -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]),
        -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]),
        -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]),
        1,
      ];
    },
    mul(a, b) {
      const o = new Array(16);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          let s = 0;
          for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
          o[i * 4 + j] = s;
        }
      return o;
    },
  };

  // plates: 0 SSD, 1 bottom, 2 middle, 3 top. y is the centre height.
  const PW = 4.5,
    PD = 2.7,
    PH = 0.24,
    PR = 0.29,
    BV = 0.055;
  const plates = [
    { w: PW, d: 1.02, y: [-3.5, -3.5, -3.5], sc: [0, 1, 0] },
    { w: PW, d: PD, y: [-1.7, -1.7, -1.7], sc: [1, 1, 1] },
    { w: PW, d: PD, y: [0, 0.06, 0], sc: [1, 1, 1] },
    { w: PW, d: PD, y: [1.7, 1.8, 1.66], sc: [1, 1, 1] },
  ];
  const ps = plates.map((p) => ({ y: p.y[scene], s: p.sc[scene] }));
  const W3 = [0, 1, 2].map((i) => Number(i === scene));
  let az = 0.62,
    el = 0.47,
    tAz = 0.62,
    tEl = 0.47,
    px = 0,
    py = 0;
  const light = [0.2, 0.6, 0.75];
  let tw = 0,
    th = 0;

  function view3(aspect) {
    const R = 23,
      tg = [1.1, -0.1, 0];
    const cam = [
      tg[0] + R * Math.cos(el) * Math.sin(az),
      tg[1] + R * Math.sin(el),
      tg[2] + R * Math.cos(el) * Math.cos(az),
    ];
    const view = m4.look(cam, tg, [0, 1, 0]),
      proj = m4.persp(0.31, aspect, 1, 60);
    return { cam, view, vp: m4.mul(proj, view) };
  }
  const effY = (pi) => {
    if (pi === 0) return ps[0].y;
    const c = ps[2].y;
    return c + (ps[pi].y - c) * (SPREAD_MIN + (1 - SPREAD_MIN) * spread);
  };
  // the names follow the right-most corner of each plate and move with the camera
  function placeLabels(vp) {
    const { width, height, top, right, scale } = layout;
    for (const label of labels) {
      const index = Number(label.dataset.plate);
      const { w, d } = plates[index];
      const s = ps[index].s,
        y = effY(index);
      let rightmostX = -Infinity;
      let rightmostY = 0;
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const x = (sx * w * s) / 2;
          const z = (sz * d * s) / 2;
          const clipW = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
          const clipX = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
          const screenX = ((clipX / clipW) * 0.5 + 0.5) * width;
          if (screenX > rightmostX) {
            const clipY = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
            rightmostX = screenX;
            rightmostY = top + (0.5 - (clipY / clipW) * 0.5) * height;
          }
        }
      // Keep the leader at the plate corner. Long translations wrap in the space to its right.

      const x = Math.round((rightmostX + 8) * scale) / scale;
      label.style.setProperty('--engine-label-width', `${Math.floor(right - x)}px`);
      label.style.transform = `translate(${x}px,${Math.round(rightmostY * scale) / scale}px) translateY(-50%)`;
    }
  }

  /* ---------- WebGL ---------- */
  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  const prog = (v, f) => {
    const p = gl.createProgram();
    const vert = sh(gl.VERTEX_SHADER, '#version 300 es\n' + v),
      frag = sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\n' + f);
    gl.attachShader(p, vert);
    gl.attachShader(p, frag);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  const U = (p, n) => gl.getUniformLocation(p, n);

  /* glass plate geometry: rounded-rectangle outline with a circular-arc bevel */
  function slabGeo(W, D, H, R, b) {
    const pts = [],
      nor = [];
    const cs = [
      [1, 1, 0],
      [-1, 1, 90],
      [-1, -1, 180],
      [1, -1, 270],
    ];
    for (const [sx, sz, a0] of cs) {
      for (let k = 0; k <= 14; k++) {
        const th = ((a0 + (k * 90) / 14) * Math.PI) / 180;
        pts.push([sx * (W / 2 - R) + R * Math.cos(th), sz * (D / 2 - R) + R * Math.sin(th)]);
        nor.push([Math.cos(th), Math.sin(th)]);
      }
    }
    const rings = [];
    const S = 10;
    rings.push({ inset: b, y: -H / 2, c: 0, s: -1 });
    for (let k = 1; k <= S; k++) {
      const f = -Math.PI / 2 + (k * (Math.PI / 2)) / S;
      rings.push({ inset: b - b * Math.cos(f), y: -H / 2 + b + b * Math.sin(f), c: Math.cos(f), s: Math.sin(f) });
    }
    for (let k = 0; k <= S; k++) {
      const f = (k * (Math.PI / 2)) / S;
      rings.push({ inset: b - b * Math.cos(f), y: H / 2 - b + b * Math.sin(f), c: Math.cos(f), s: Math.sin(f) });
    }
    const v = [],
      idx = [];
    rings.forEach((r) =>
      pts.forEach((p, i) => {
        v.push(p[0] - nor[i][0] * r.inset, r.y, p[1] - nor[i][1] * r.inset, nor[i][0] * r.c, r.s, nor[i][1] * r.c);
      }),
    );
    const n = pts.length;
    for (let r = 0; r < rings.length - 1; r++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          a = r * n + i,
          b2 = r * n + j,
          c = (r + 1) * n + i,
          d = (r + 1) * n + j;
        idx.push(a, c, b2, b2, c, d);
      }
    // top and bottom caps
    const capV = (y, ny, ring) => {
      const base = v.length / 6;
      v.push(0, y, 0, 0, ny, 0);
      pts.forEach((p, i) => v.push(p[0] - nor[i][0] * ring.inset, y, p[1] - nor[i][1] * ring.inset, 0, ny, 0));
      for (let i = 0; i < n; i++)
        if (ny > 0) idx.push(base, base + 1 + ((i + 1) % n), base + 1 + i);
        else idx.push(base, base + 1 + i, base + 1 + ((i + 1) % n));
    };
    capV(H / 2, 1, rings[rings.length - 1]);
    capV(-H / 2, -1, rings[0]);
    return { v: new Float32Array(v), i: new Uint32Array(idx) };
  }
  const g = slabGeo(PW, PD, PH, PR, BV);
  const slabVao = gl.createVertexArray();
  gl.bindVertexArray(slabVao);
  let b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  b = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
  const slabN = g.i.length;

  const glassP = prog(
    `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;
uniform mat4 uVP;uniform vec3 uOff;uniform vec3 uSc;out vec3 vW;out vec3 vN;out vec3 vLocal;
void main(){vec3 w=aP*uSc+uOff;vLocal=aP;vW=w;vN=normalize(aN/uSc);gl_Position=uVP*vec4(w,1.);}`,
    `in vec3 vW;
in vec3 vN;
in vec3 vLocal;
out vec4 o;
uniform vec3 uCam;
uniform sampler2D uBack,uDiffuse,uMist,uEtching;
uniform vec2 uRes;
uniform mat4 uView;
uniform float uT;
uniform vec3 uLight;
uniform float uLayer;
uniform float uRails;

float bell(float x){return exp(-x*x);}
float ink(float d, float line){
  float aa=max(.0001,fwidth(d));
  return 1.-smoothstep(max(0.,line-aa*.55),line+aa*.55,abs(d));
}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
// Sparse inclusions below the frost. Plate coordinates keep them fixed
// to the material. The refracted ray provides a small change of parallax.
float inclusion(vec2 p, float seed){
  vec2 q=p*vec2(10.,9.)+vec2(seed,seed*1.7);
  vec2 site=floor(q);
  float pick=hash(site+17.);
  vec2 center=.23+.54*vec2(hash(site+1.),hash(site+4.7));
  vec2 delta=(fract(q)-center)/vec2(10.,9.);
  float radius=max(.008,.47*length(fwidth(p)));
  float glint=exp(-dot(delta,delta)/(radius*radius));
  return smoothstep(.81,.995,pick)*glint*min(1.,.012/radius);
}
// A large overhead silk, black flags and two strip boxes seen through the edge.
float studio(vec3 r){
  float k=bell((r.x+.78)/.18)*smoothstep(-.5,.6,r.y);
  k+=1.5*bell((r.z-.42-r.y*.23)/.102);
  k+=.9*bell((r.x-.32)/.06)*smoothstep(-.7,.2,-r.z);
  k+=.65*bell((r.y-.84)/.17);
  return k;
}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vW);
  vec3 R=reflect(-V,N);
  vec2 p=vLocal.xz;
  float h=vLocal.y/.12;
  vec4 etched=texture(uEtching,p/vec2(4.5,2.7)+.5);
  float inset=etched.r*.32;
  float light=uLight.x*.85+(V.x-.5)*2.;
  float across=p.x-.52*p.y+light+.34*(uLayer-2.);
  float broad=bell((across+1.85)/1.25);
  float kicker=bell((across-2.16)/.64);
  float grazing=pow(1.-clamp(dot(N,V),0.,1.),4.);
  float face=smoothstep(.93,1.,N.y);
  vec2 uv=gl_FragCoord.xy/uRes;
  // Refraction and scatter have a fixed size in plate space on all displays.
  vec2 bend=(uView*vec4(N-vec3(0.,1.,0.),0.)).xy;
  float unit=uRes.y/600.;
  vec2 sampleUV=uv+(bend*15.+vec2(.0,-1.6))*unit/uRes;
  vec3 behind=texture(uBack,sampleUV).rgb;
  vec3 diffuse=texture(uDiffuse,sampleUV).rgb;
  vec3 mist=texture(uMist,sampleUV).rgb;
  float shade=.97-.32*smoothstep(.35,1.3,-p.y)*(1.-step(2.5,uLayer));
  vec3 transmitted=(behind*.87+diffuse*.10+mist*.065)*shade;
  // Satin top. A narrow burnished safety bevel surrounds a recessed etched line.
  vec3 silver=vec3(.87,.93,1.);
  float wash=.043+.155*broad+.085*kicker+.027*(1.-p.y*.6);
  float panel=across+.55+.08*sin(uT*.5);
  wash+=.105*bell(panel/.56)*smoothstep(-.04,.09,panel);
  wash+=.065*bell((across+2.28)/.19);
  wash+=.038*grazing;
  float edge=etched.g;
  float detail=etched.b*(1.-smoothstep(.014,.03,fwidth(p.x)))+etched.a;
  float track=abs(abs(p.y)-.588);
  track=min(track,abs(p.y));
  if(uRails>0.){
  float rail=ink(track,.011)*.36*(1.-smoothstep(1.72,1.77,abs(p.x)));
  // Three input sockets feed a common bus with two engine connections.
  float bus=ink(p.x-1.74,.013)*(1.-smoothstep(.58,.61,abs(p.y)));
  rail+=bus*.50;
  float head=length(vec2(p.x+1.77,track));
  rail+=ink(head-.059,.012)*.72;
  float tip=length(vec2(p.x-1.74,track));
  rail+=ink(tip,.036)*.75;
  float branch=abs(abs(p.y)-.294);
  rail+=ink(branch,.013)*.70*smoothstep(1.71,1.75,p.x)*(1.-smoothstep(1.96,1.99,p.x));
  rail+=ink(length(vec2(p.x-1.99,branch))-.046,.015)*.8;
  // A different phase on each input, all sharing the same pair of exits.
  float lane=floor(p.y/.588+.5);
  float headX=fract(.21*uT+.10-lane*.16)*4.2-2.1;
  float dx=p.x-headX;
  float beam=smoothstep(-1.9,-.06,dx)*(1.-smoothstep(-.05,.015,dx));
  float feather=bell(dx/.145);
  float mask=1.-smoothstep(1.67,1.74,abs(p.x));
  rail+=mask*(beam*.68+feather*.82)*ink(track,.025);
  rail+=mask*(beam*.09+feather*.32)*bell(track/.094);
  detail+=rail*uRails;
  }
  float grain=hash(gl_FragCoord.xy)-.5;
  vec2 inside=p-V.xz*.043;
  float facets=inclusion(inside,7.3*uLayer)+.52*inclusion(inside-V.xz*.061,19.5*uLayer);
  float scatter=facets*(.05+.16*broad+.12*kicker+.18*mist.g);
  scatter*=smoothstep(.17,.25,inset)*(1.-smoothstep(.22,.62,behind.g));
  vec3 top=transmitted+silver*(wash+edge+detail+grain*.023+scatter);
  // The polished side has a dark core between two internally reflected seams.
  float spec=studio(R);
  float gleam=.085+.8*bell((across+1.46)/.43)+.69*bell((across-.91)/.56)+.61*kicker;
  float slope=bell((h-.69)/.16)+.8*bell((h+.74)/.15);
  float seam=ink(h+.26,.047)+.46*ink(h-.06,.038);
  float band=.025+.091*gleam+.058*spec+.085*seam;
  band+=.06*bell((across+.19)/.56)*(.64-h*.32);
  band+=.34*bell((R.z+.65)/.085)*smoothstep(-.4,.3,h);
  band+=.20*slope*(.45+gleam)+.085*bell((h+.51)/.17);
  band+=.37*bell((h-.855)/.1)+.24*bell((h+.87)/.09);
  band+=.23*spec*gleam+.53*grazing;
  band+=.30*bell((across-.83)/.085)+.42*bell((across+1.68)/.14);
  band+=.34*bell((R.x-.035)/.049);
  vec3 side=silver*band+vec3(.095)*band*band+mix(diffuse,mist,.6)*.21;
  vec3 color=mix(side,top,face);
  color+=silver*(.19+.39*gleam)*ink(inset-.054,.006)*smoothstep(.7,.99,h);
  o=vec4(color,1.);
}
`,
  );
  const uG = {
    layer: U(glassP, 'uLayer'),
    rails: U(glassP, 'uRails'),
    vp: U(glassP, 'uVP'),
    off: U(glassP, 'uOff'),
    sc: U(glassP, 'uSc'),
    cam: U(glassP, 'uCam'),
    res: U(glassP, 'uRes'),
    view: U(glassP, 'uView'),
    t: U(glassP, 'uT'),
    light: U(glassP, 'uLight'),
  };

  /* background: a very faint graphite pool of light, something for the glass to refract */
  const bgP = prog(
    `out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,.9999,1.);}`,
    `in vec2 vU;out vec4 o;uniform vec2 uC;uniform float uA;void main(){vec2 d=(vU-uC)*vec2(1.,.8);float k=exp(-dot(d,d)*22.);o=vec4(vec3(.034,.039,.046)*k*uA,1.);}`,
  );
  const bgVao = gl.createVertexArray(),
    uCenter = U(bgP, 'uC'),
    uAlpha = U(bgP, 'uA');

  const fullscreen = `out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
  function target() {
    const tex = gl.createTexture(),
      fbo = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo };
  }
  function allocate(dst, w, h) {
    gl.bindTexture(gl.TEXTURE_2D, dst.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error('Incomplete optical framebuffer');
  }
  const sceneTex = target(),
    blurA = target(),
    blurB = target();
  let qw, qh;
  // The studio lighting stays live. Only material-space markings are constant.
  {
    const engrave = prog(
      fullscreen,
      `in vec2 uv;out vec4 color;
float ink(float d, float line){
  float aa=max(.0001,fwidth(d));
  return 1.-smoothstep(max(0.,line-aa*.55),line+aa*.55,abs(d));
}
float outline(vec2 p){
  vec2 q=abs(p)-vec2(1.96,1.06);
  return .29-length(max(q,0.))-min(max(q.x,q.y),0.);
}

 void main(){
  vec2 p=(uv-.5)*vec2(4.5,2.7);
  float inset=outline(p);
  float edge=ink(inset-.088,.006)*.24+ink(inset-.158,.004)*.10;
  float corners=smoothstep(1.58,2.,abs(p.x))*smoothstep(.72,1.23,abs(p.y));
  edge+=corners*.34*ink(inset-.158,.007);
  // Registration marks and fine traces around the inlaid optical plane.
  vec2 dots=fract(p*vec2(9.,9.))-.5;
  float detail=(1.-smoothstep(.045,.125,length(dots)))*.086*smoothstep(.19,.25,inset);

  float ticks=ink(abs(p.y)-1.124,.022)*(.5+.5*cos(p.x*100.53));
  float marks=.17*ticks*(1.-smoothstep(1.58,1.86,abs(p.x)));

  color=vec4(inset/.32,edge,detail,marks);
 }`,
    );
    gl.activeTexture(gl.TEXTURE4);
    const etching = target();
    allocate(etching, 1536, 922);
    gl.viewport(0, 0, 1536, 922);
    gl.useProgram(engrave);
    gl.bindVertexArray(bgVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(etching.fbo);
    gl.deleteProgram(engrave);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.activeTexture(gl.TEXTURE0);
  }
  const blur = prog(
    fullscreen,
    `in vec2 uv;out vec4 color;
uniform sampler2D source;
uniform vec2 offset;
void main(){
 vec2 flip=vec2(offset.x,-offset.y);
 color=.25*(texture(source,uv+offset)+texture(source,uv-offset)+texture(source,uv+flip)+texture(source,uv-flip));
}`,
  );
  const offset = U(blur, 'offset');
  gl.useProgram(glassP);
  gl.uniform1i(U(glassP, 'uBack'), 0);
  gl.uniform1i(U(glassP, 'uDiffuse'), 2);
  gl.uniform1i(U(glassP, 'uMist'), 3);
  gl.uniform1i(U(glassP, 'uEtching'), 4);

  // The default framebuffer accumulates the complete stack. Resolve just this
  // slab's projected area, padded for the bevel displacement and blur footprint.
  function refraction(vp, P, y, scale) {
    let x0 = 1,
      y0 = 1,
      x1 = -1,
      y1 = -1;
    for (let i = 0; i < 8; i++) {
      const x = P.w * scale * (i & 1 ? 0.5 : -0.5),
        z = P.d * scale * (i & 2 ? 0.5 : -0.5),
        h = y + PH * scale * (i & 4 ? 0.5 : -0.5);
      const inv = 1 / (vp[3] * x + vp[7] * h + vp[11] * z + vp[15]);
      const u = (vp[0] * x + vp[4] * h + vp[8] * z + vp[12]) * inv;
      const v = (vp[1] * x + vp[5] * h + vp[9] * z + vp[13]) * inv;
      x0 = Math.min(x0, u);
      y0 = Math.min(y0, v);
      x1 = Math.max(x1, u);
      y1 = Math.max(y1, v);
    }
    const pad = 16 + th * 0.054;
    const l = Math.max(0, Math.floor((x0 + 1) * tw * 0.5 - pad)),
      r = Math.min(tw, Math.ceil((x1 + 1) * tw * 0.5 + pad));
    const b = Math.max(0, Math.floor((y0 + 1) * th * 0.5 - pad)),
      t = Math.min(th, Math.ceil((y1 + 1) * th * 0.5 + pad));
    if (l >= r || b >= t) return;
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sceneTex.fbo);
    gl.blitFramebuffer(l, b, r, t, l, b, r, t, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sceneTex.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, blurA.fbo);
    const ax = Math.floor((l * qw) / tw),
      ay = Math.floor((b * qh) / th);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(ax, ay, Math.ceil((r * qw) / tw) - ax, Math.ceil((t * qh) / th) - ay);
    gl.blitFramebuffer(0, 0, tw, th, 0, 0, qw, qh, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, qw, qh);
    gl.useProgram(blur);
    gl.bindVertexArray(bgVao);
    // A -> B for diffuse reflection, B -> A for the wider mist.
    gl.bindFramebuffer(gl.FRAMEBUFFER, blurB.fbo);
    gl.bindTexture(gl.TEXTURE_2D, blurA.tex);
    gl.uniform2f(offset, (0.65 * th) / 600 / qw, (0.65 * th) / 600 / qh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, blurA.fbo);
    gl.bindTexture(gl.TEXTURE_2D, blurB.tex);
    gl.uniform2f(offset, (2.1 * th) / 600 / qw, (2.1 * th) / 600 / qh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.SCISSOR_TEST);
    gl.enable(gl.DEPTH_TEST);
    gl.viewport(0, 0, tw, th);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex.tex);
  }

  /* glowing cells: unit cubes with small rounded corners (instanced) */
  const cubeV = [],
    cubeI = [];
  {
    const RU = 0.075,
      inn = 0.5 - RU;
    const strip = [0, 0.54, 1];

    const lo = strip.map((t) => -0.5 + t * RU),
      hi = lo.map((v) => -v).reverse();
    const grid = [...lo, ...hi];
    const N = grid.length;
    [
      [0, 1, 2, 1],
      [0, 1, 2, -1],
      [1, 2, 0, 1],
      [1, 2, 0, -1],
      [2, 0, 1, 1],
      [2, 0, 1, -1],
    ].forEach(([a, b2, c, sg]) => {
      const base = cubeV.length / 6;
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const q = [0, 0, 0];
          q[a] = grid[i];
          q[b2] = grid[j];
          q[c] = 0.5 * sg;
          const cc = q.map((v) => Math.max(-inn, Math.min(inn, v))),
            d = q.map((v, k) => v - cc[k]),
            l = Math.hypot(...d) || 1;
          const n = d.map((v) => v / l),
            p = cc.map((v, k) => v + n[k] * RU);
          cubeV.push(...p, ...n);
        }
      for (let i = 0; i < N - 1; i++)
        for (let j = 0; j < N - 1; j++) {
          const v0 = base + i * N + j,
            v1 = v0 + 1,
            v2 = v0 + N,
            v3 = v2 + 1;
          if (sg > 0) cubeI.push(v0, v2, v3, v0, v3, v1);
          else cubeI.push(v0, v1, v3, v0, v3, v2);
        }
    });
  }
  const cellP = prog(
    `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 iP;layout(location=3) in vec3 iS;layout(location=4) in vec4 iC;
uniform mat4 uVP;
out vec3 vN;
out vec4 vC;
out vec3 vL;
out vec3 vSize;
out vec3 vWorld;
void main(){
  vC=iC;vL=aP;vSize=iS;vWorld=aP*iS+iP;
  gl_Position=uVP*vec4(vWorld,1.);
  vN=normalize(aN/max(iS,vec3(.0001)));
}`,
    `in vec3 vN;
in vec4 vC;
in vec3 vL;
in vec3 vSize;
in vec3 vWorld;
uniform sampler2D uSeal;
uniform float uShift;
uniform float uFusion;
uniform float uJoin;
out vec4 o;
float bell(float x){return exp(-x*x);}
void main(){
  vec3 n=normalize(vN);
  vec2 uv=vL.xz;
  vec2 dims=vSize.xz;
  vec2 edge=(.5-abs(uv))*dims;
  float d=min(edge.x,edge.y);
  float width=max(.001,fwidth(d));
  float rim=1.-smoothstep(.001,.012+width*.4,d);
  float axis=vWorld.x-.52*vWorld.z+uShift;
  float soft=bell((axis+.52)/1.37);
  float peak=bell((axis-1.5)/.49);
  float side=1.-max(n.y,0.);
  float lobe=.56+.26*soft+.20*peak-.26*uv.y;
  float cut=smoothstep(.014,.024,d);
  vec3 c=vC.rgb*lobe*(1.-.7*side);
  c+=vec3(.9,.95,1.)*(.19*rim+.015*side)*(.46+soft+.58*peak);
  if(dims.y<.15){
    float pulse=bell((uv.x-.34)*8.);
    float tail=smoothstep(-.5,.4,uv.x);
    c=vC.rgb*(.22+.45*tail+.6*pulse+.14*soft);
  }else if(dims.x>1.30 && dims.y>1.08){
    // Satin die, wire bonds and a silver RMinte inlay.
    float ring=1.-smoothstep(.003,.023,abs(d-.123));
    float ring2=1.-smoothstep(.002,.014,abs(d-.174));
    vec2 q=uv*vec2(1.66,4.65)+.5;
    float logo=texture(uSeal,q,-.25).a;
    float metal=.006+.074*soft+.072*peak+.044*bell((axis-.39)/.2);
    float pins=.5+.5*cos((edge.x>edge.y?uv.x:uv.y)*6.283*32.);
    float contact=smoothstep(.012,.02,d)*(1.-smoothstep(.078,.098,d))*pins;
    c=vec3(.89,.94,1.)*(metal+rim*.32+ring*.29+ring2*.14+contact*.56+logo*.88);
  }else if(dims.x>.7 && dims.y>.56){
    // Separate compute tiles share a continuous channel only after docking.
    float border=1.-smoothstep(.004,.021,abs(d-.073));
    float comb=pow(.5+.5*cos(uv.x*75.398),2.);
    float traces=comb*smoothstep(.11,.14,d)*(1.-smoothstep(.32,.35,d));
    float index=round(vWorld.x-vL.x*vSize.x);
    float path=abs(uv.y-.133*index*(1.-uFusion));
    float line=1.-smoothstep(.016,.029,path);
    float hot=bell((axis+.5)/.47);
    c=vec3(.83,.9,1.)*(.062+.14*soft+.07*peak+.29*rim+.17*border+.17*traces);
    c+=vec3(.90,.94,1.)*(line*(.38+.59*hot)+.17*bell(path/.104));
    // The two contacts meet at x = -0.555 and +0.555, then resolve into one channel.
    if(uJoin>0.){
      float seam=abs(vWorld.x)-.555;
      float focus=.555*(1.-smoothstep(.08,.74,uJoin));
      float x=abs(vWorld.x)-focus;
      float flash=smoothstep(0.,.12,uJoin)*(1.-smoothstep(.44,1.,uJoin));
      float join=bell(seam/.026)*bell(path/.37)*(1.-smoothstep(.14,.54,uJoin));
      float spark=bell(x/.071)*bell(path/.044);
      float haze=bell(x/.24)*bell(path/.158);
      c+=vec3(.81,.90,1.)*flash*(.52*join+.70*spark+.33*haze);
    }
  }else{
    c*=.77+.23*cut;
    c+=vec3(.10)*smoothstep(.22,.44,uv.x)*smoothstep(.27,.42,-uv.y);
  }
  o=vec4(c,1.);
}
`,
  );
  const haloP = prog(
    `layout(location=0) in vec2 aP;layout(location=2) in vec3 iP;layout(location=3) in vec3 iS;layout(location=4) in vec4 iC;
uniform mat4 uVP;out vec2 vU;out vec4 vC;
void main(){vU=aP;vC=iC;vec3 s=iS+vec3(.3,0.,.3)*(.4+iC.a*.6);gl_Position=uVP*vec4(iP+vec3(aP.x*s.x,iS.y*.5+.03,aP.y*s.z),1.);}`,
    `in vec2 vU;in vec4 vC;out vec4 o;
void main(){float d=length(vU);float k=exp(-d*d*2.6)*vC.a;o=vec4(vC.rgb*k*.082,1.);}`,
  );
  // One camera-facing ribbon per connection. Its depth is tested against the
  // lower plate, then refracted together with that plate by the one above it.
  const pathP = prog(
    `
uniform mat4 uVP;
uniform vec4 uEnds;
uniform vec2 uRight;
out vec2 vCoord;
void main(){
  float side=(gl_VertexID%2==0)?-1.:1.;
  float t=float(gl_VertexID/2);
  vec2 p=uEnds.xy+side*.132*uRight;
  gl_Position=uVP*vec4(p.x,mix(uEnds.z,uEnds.w,t),p.y,1.);
  vCoord=vec2(side,t);
}`,
    `
in vec2 vCoord;
uniform vec3 uPulse;
out vec4 o;
void main(){
  float d=abs(vCoord.x), y=vCoord.y;
  float r=max(.041,.53*fwidth(vCoord.x));
  float ray=1.-smoothstep(0.,r*1.65,d);
  float dotY=y-uPulse.x;
  float peak=exp(-dotY*dotY*280.);
  float tail=exp(-abs(dotY)*7.)*smoothstep(-.08,.06,dotY);
  float pool=exp(-d*d*4.)*(.12+peak*.22+.2*exp(-y*9.));
  float signal=ray*(.15+.81*peak+.36*tail)+pool*.63;
  signal+=.38*exp(-d*d*9.-y*y*870.);
  // A single bright head travels with the existing packet, inside its ribbon.
  float t=dotY*uPulse.z;
  vec2 dist=vec2(d*.132,t);
  float span=max(.016,.65*length(fwidth(dist)));
  float point=exp(-dot(dist,dist)/(span*span));
  float glint=exp(-dot(dist,dist)/.0021);
  float travel=smoothstep(.035,.15,y)*(1.-smoothstep(.84,.97,y));
  signal+=travel*(.92*point+.25*glint-.19*peak*ray);
  o=vec4(vec3(.79,.88,1.)*signal*uPulse.y,1.);
}`,
  );
  const pathU = { vp: U(pathP, 'uVP'), ends: U(pathP, 'uEnds'), right: U(pathP, 'uRight'), pulse: U(pathP, 'uPulse') };
  const plateY = (i, fl) => effY(i) + fl * 0.025 * (i - 1.5) * (i ? sm(0.3, 1, spread) : 1);
  function drawPaths(pi, vp, t, cellK, fl, fused) {
    if (!cellK || (pi === 1 && ps[0].s < 0.8)) return;
    gl.useProgram(pathP);
    gl.bindVertexArray(bgVao);
    gl.uniformMatrix4fv(pathU.vp, false, vp);
    gl.uniform2f(pathU.right, Math.cos(az), -Math.sin(az));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    const low = plateY(pi - 1, fl) + PH * 0.5,
      high = plateY(pi, fl) - PH * 0.49;
    function channel(x, z, w, offset) {
      if (w < 0.01) return;
      gl.uniform4f(pathU.ends, x, z, low, high);
      gl.uniform3f(pathU.pulse, 1.15 - ((t * 0.45 + offset) % 1) * 1.3, w * cellK, high - low);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (pi === 1) channel(0.3, 0.31, W3[1] * sm(0.8, 1, ps[0].s), 0.7);
    else {
      const two = W3[0];
      channel(-1.07, 0.72, two, 0.24 + pi * 0.41);
      channel(1.67, -0.12, two, 0.03 + pi * 0.41);
      const requests = W3[1],
        fusion = W3[2];
      if (pi === 3) {
        for (let j = -1; j <= 1; j++) channel(1.1 * j, 0.81 - 0.34 * fusion, requests + fusion, 0.42 + j * 0.17);
      } else {
        channel(-1.24, 0.97, requests, 0.87);
        channel(0, 0.51, fusion * sm(0.45, 0.94, fused), 0.87);
      }
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  // Position, dimensions and RGBA (the last component controls glow).
  const instanceFloats = 3 + 3 + 4;
  const stride = instanceFloats * Float32Array.BYTES_PER_ELEMENT;
  function instVao(maxN) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    let vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cubeV), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(cubeI), gl.STATIC_DRAW);
    const inb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, inb);
    gl.bufferData(gl.ARRAY_BUFFER, maxN * stride, gl.DYNAMIC_DRAW);
    [
      [2, 3, 0],
      [3, 3, 12],
      [4, 4, 24],
    ].forEach(([l, n, o]) => {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, o);
      gl.vertexAttribDivisor(l, 1);
    });
    return { vao, buf: inb };
  }
  // the halo uses a unit quad and the same instance buffer
  const quadVao = (buf) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const qb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [
      [2, 3, 0],
      [3, 3, 12],
      [4, 4, 24],
    ].forEach(([l, n, o]) => {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, o);
      gl.vertexAttribDivisor(l, 1);
    });
    return vao;
  };
  // Build the engraving from the same licensed face that typesets the site.
  const seal = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, seal);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  {
    const surface = document.createElement('canvas');
    surface.width = 1024;
    surface.height = 256;
    const ctx = surface.getContext('2d');
    ctx.font = lettering;
    ctx.letterSpacing = '7px';
    ctx.fillStyle = '#fff';
    const m = ctx.measureText('RMinte');
    const scale = 990 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    ctx.translate(17, 128);
    ctx.scale(scale, scale);
    ctx.fillText('RMinte', m.actualBoundingBoxLeft, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, seal);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, surface);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
  }

  const uC = {
      join: U(cellP, 'uJoin'),
      fusion: U(cellP, 'uFusion'),
      seal: U(cellP, 'uSeal'),
      shift: U(cellP, 'uShift'),
      vp: U(cellP, 'uVP'),
    },
    uH = { vp: U(haloP, 'uVP') };

  /* ---------- scene content ---------- */
  const WH = [0.94, 0.97, 1],
    SIL = [0.76, 0.82, 0.9],
    MID = [0.46, 0.49, 0.54],
    DIM = [0.092, 0.104, 0.123],
    SAP = [0.34, 0.54, 1];
  const hsh = (i) => ((i * 2654435761) >>> 0) % 100;
  const inst = [[], [], [], []];
  const aw = PW - 0.8,
    ad = PD - 0.68;
  function add(pi, x, z, sx, sy, sz, color, glow, scene, delay = 0) {
    const item = { x, z, sx, sy, sz, color, glow, scene, delay };
    inst[pi].push(item);
    return item;
  }
  const cw = aw / 12,
    cd = ad / 5;
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 12; c++) {
      const x = -aw / 2 + cw * (c + 0.5),
        z = -ad / 2 + cd * (r + 0.5),
        i = r * 12 + c;
      const lower = add(1, x, z, cw * 0.76, 0.047, cd * 0.7, SIL, 1, -1);
      lower.threshold = hsh(i);
      lower.phase = c * 0.5 + r;
      const level = r < 3 ? (c < 9 - r ? r : -1) : r === 3 ? (c < 9 ? 1 : -1) : c < 6 ? 0 : -1;
      const shared = level >= 0 && c < 3;
      const color = level < 0 ? DIM : shared ? SAP : [WH, SIL, MID][level];
      add(2, x, z, cw * 0.78, 0.047, cd * 0.7, color, level < 0 ? 0 : shared ? 0.85 : 0.55, 1, i * 9);
    }
  const pale = WH.map((v) => v * 0.76);
  for (let i = 0; i < 18; i++) {
    const w = (aw * 0.424) / 6;
    add(
      2,
      -aw / 2 + w * ((i % 6) + 0.5),
      -ad / 2 + ad * 0.08 + ad * 0.28 * (Math.floor(i / 6) + 0.5),
      w * 0.78,
      0.048,
      ad * 0.28 * 0.72,
      pale,
      0.6,
      0,
      i * 14,
    );
  }
  add(2, aw * 0.245, 0, aw * 0.494, 0.049, ad * 0.77, [0.54, 0.57, 0.62], 0.6, 0, 260);
  for (let n = -1; n <= 1; n++) add(2, 0, 0, aw * 0.3, 0.049, ad * 0.5, MID, 0.4, 2).operator = n;
  for (const side of [-1, 1]) {
    add(2, 0, side * 0.28 * ad, aw * 0.92, 0.05, ad * 0.024, WH, 0.9, 2).frame = true;
    add(2, side * 0.46 * aw, 0, aw * 0.012, 0.05, ad * 0.56, WH, 0.9, 2).frame = true;
  }
  for (const [z, col, speed] of [
    [-0.3, WH, 0.5],
    [0, SIL, 0.36],
    [0.3, MID, 0.62],
  ]) {
    for (let i = 0; i < 6; i++) add(3, 0, z * ad, 0.405, 0.036, 0.116, col, 0.8, 1, i * 40).speed = speed;
  }
  for (let i = 0; i < 8; i++) add(3, 0, -ad * 0.42 + i * ad * 0.12, aw * 0.9, 0.017, 0.052, SIL, 0, 2, i * 40);
  for (let i = 0; i < 12; i++) {
    const w = (PW - 0.5) / 12;
    add(0, -(PW - 0.5) / 2 + w * (i + 0.5), 0, w * 0.72, 0.06, 0.68 * 0.7, MID, 0.3, 1, i * 25);
  }
  function populate(pi, y, sc, cellK, ctx) {
    const arr = cpu[pi],
      fusion = sm(0.08, 0.92, ctx.m);
    let n = 0;
    for (const item of inst[pi]) {
      const { color, delay, scene } = item;
      let x = item.x,
        glow = item.glow,
        v = scene < 0 ? 1 : ctx.s(scene, delay);
      if (v <= 0) continue;
      let r = color[0],
        g = color[1],
        b = color[2];
      if (pi === 1) {
        const h = item.threshold,
          sin = Math.sin(ctx.t * 1.2 + item.phase);
        const lit = (h < 12 ? W3[0] : 0) + (h < 38 ? W3[1] : 0) + (h < 88 ? W3[2] : 0);
        glow = lit + (h < 88 ? W3[2] * 0.3 * (sin - 1) : 0);
        const k = h < 88 && W3[2] > 0.5 ? 0.8 + 0.2 * sin : 1;
        r = (DIM[0] + (SIL[0] - DIM[0]) * lit) * k;
        g = (DIM[1] + (SIL[1] - DIM[1]) * lit) * k;
        b = (DIM[2] + (SIL[2] - DIM[2]) * lit) * k;
      } else if (item.operator !== undefined) {
        x = item.operator * aw * (0.35 - 0.05 * fusion);
        glow = 0.4 + 0.1 * fusion;
        r += (SIL[0] - r) * fusion * 0.3;
        g += (SIL[1] - g) * fusion * 0.3;
        b += (SIL[2] - b) * fusion * 0.3;
      } else if (item.frame) v *= sm(0.66, 0.96, ctx.m);
      else if (pi === 3 && item.speed) {
        const length = aw + 0.28,
          p = (ctx.t * item.speed + ((delay / 40) * length) / 6) % length;
        x = p - length * 0.5;
        const fade = Math.min(1, Math.min(p, length - p) / 0.5);
        glow *= fade;
        v *= fade;
      } else if (pi === 3) {
        const q = 0.5 + 0.5 * Math.sin(ctx.t * 2.4 - (delay / 40) * 0.7),
          k = 0.35 + 0.65 * q;
        r *= k;
        g *= k;
        b *= k;
        glow = q * 0.9;
      }
      const k = v * sc * (pi === 0 ? 1 : cellK);
      if (k === 0) continue;
      arr[n++] = x * sc;
      arr[n++] = y + 0.058 * sc;
      arr[n++] = item.z * sc;
      arr[n++] = item.sx * k;
      arr[n++] = item.sy * k;
      arr[n++] = item.sz * k;
      arr[n++] = r;
      arr[n++] = g;
      arr[n++] = b;
      arr[n++] = glow * v;
    }
    return n / instanceFloats;
  }
  const bufs = inst.map((a) => instVao(a.length));
  const quadVaos = bufs.map((b) => quadVao(b.buf));
  const cpu = inst.map((a) => new Float32Array(a.length * instanceFloats));

  /* ---------- state and drawing ---------- */
  function resize() {
    const scale = Math.min(devicePixelRatio, 2);
    const width = cv.clientWidth,
      height = cv.clientHeight;
    layout = { width, height, top: cv.offsetTop, right: stage.clientWidth - 2, scale };
    dirty = true;
    const w = Math.round(width * scale),
      h = Math.round(height * scale);
    if (w !== tw || h !== th) {
      tw = cv.width = w;
      th = cv.height = h;
      qw = Math.ceil(tw / 4);
      qh = Math.ceil(th / 4);
      allocate(sceneTex, tw, th);
      gl.activeTexture(gl.TEXTURE2);
      allocate(blurB, qw, qh);
      gl.activeTexture(gl.TEXTURE3);
      allocate(blurA, qw, qh);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  }
  function point(e) {
    if (!e) {
      tAz = 0.62;
      tEl = 0.47;
      px = py = 0;
      return;
    }
    const r = stage.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width - 0.5;
    py = (e.clientY - r.top) / r.height - 0.5;
    tAz = 0.62 + px * 0.22;
    tEl = 0.47 - py * 0.1;
  }
  function draw(now, elapsed, reduce) {
    const dt = Math.min(0.05, elapsed),
      t = reduce ? 3 : now / 1000,
      fl = reduce ? 0 : Math.sin(t * 0.7);
    const selected = Number(stage.dataset.scene);
    if (scene !== selected) {
      scene = selected;
      sceneT = now;
      dirty = true;
    }
    if (reduce !== previousReduced) {
      previousReduced = reduce;
      dirty = true;
    }
    if (reduce) {
      az = tAz = 0.62;
      el = tEl = 0.47;
      px = py = 0;
    }
    if (first) {
      spread = reduce ? 1 : scrollP;
      first = false;
    }
    const next = (v, target, k) => {
      const value = Math.abs(target - v) < 0.00001 ? target : v + (target - v) * k;
      if (value !== v) dirty = true;
      return value;
    };
    // scene weights and plate positions
    for (let s = 0; s < 3; s++) {
      const tgt = s === scene ? 1 : 0;
      W3[s] += (tgt - W3[s]) * (reduce ? 1 : 1 - Math.exp(-dt * (tgt ? 2.6 : 5)));
    }
    const sinceScene = reduce ? 1e9 : now - sceneT;
    for (let i = 0; i < 4; i++) {
      ps[i].y = next(ps[i].y, plates[i].y[scene], reduce ? 1 : 1 - Math.exp(-dt * 3.2));
      ps[i].s = next(ps[i].s, plates[i].sc[scene], reduce ? 1 : 1 - Math.exp(-dt * 3.6));
    }
    spread = next(spread, reduce ? 1 : scrollP, reduce ? 1 : 1 - Math.exp(-dt * 7));
    const lab = sm(0.78, 0.98, spread).toFixed(3);
    if (lab !== written) {
      written = lab;
      stage.style.setProperty('--lab', lab);
    }
    const cellK = sm(0.12, 0.7, spread);
    az = next(az, tAz, 1 - Math.exp(-dt * 5));
    el = next(el, tEl, 1 - Math.exp(-dt * 5));
    const { cam, view, vp } = view3(tw / th);
    const ctx = {
      t,
      m: scene === 2 ? sm(380, 1540, sinceScene) : 1,
      s: (sc, delay) => {
        const w = W3[sc];
        if (sc !== scene) return w > 0.01 ? w : 0;
        const k = Math.max(0, Math.min(1, (sinceScene - delay) / 450));
        const e = 1 - Math.pow(1 - k, 3);
        return Math.min(e, w * 1.4);
      },
    };
    // sm(380,1540) reaches the docking threshold (.92) at about 1.34s.
    const joinPhase = (sinceScene - 1340) / 360;
    const join = scene === 2 && !reduce && joinPhase > 0 && joinPhase < 1 ? joinPhase : 0;
    gl.viewport(0, 0, tw, th);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    // background
    gl.useProgram(bgP);
    gl.depthMask(false);
    gl.uniform2f(uCenter, 0.45, 0.46);
    gl.uniform1f(uAlpha, 1);
    gl.bindVertexArray(bgVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    light[0] = -0.1 + px * 0.9 + (reduce ? 0 : Math.sin(t * 0.25) * 0.35);
    light[1] = 0.55 - py * 0.5;
    light[2] = 0.75;
    const ll = Math.hypot(...light);
    for (let pi = 0; pi < 4; pi++) {
      const P = plates[pi],
        y = plateY(pi, fl),
        sc = ps[pi].s;
      if (sc < 0.02) continue;
      if (pi > 0) drawPaths(pi, vp, t, cellK, fl, ctx.m);
      // content
      const arr = cpu[pi],
        count = populate(pi, y, sc, cellK, ctx);
      if (count) {
        gl.bindBuffer(gl.ARRAY_BUFFER, bufs[pi].buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr, 0, count * instanceFloats);
        gl.useProgram(cellP);
        gl.uniform1f(uC.join, pi === 2 ? join : 0);
        gl.uniform1i(uC.seal, 1);
        gl.uniform1f(uC.fusion, sm(0.3, 0.96, ctx.m));
        gl.uniform1f(uC.shift, light[0]);
        gl.uniformMatrix4fv(uC.vp, false, vp);
        gl.bindVertexArray(bufs[pi].vao);

        gl.enable(gl.CULL_FACE);
        gl.drawElementsInstanced(gl.TRIANGLES, cubeI.length, gl.UNSIGNED_SHORT, 0, count);
        gl.disable(gl.CULL_FACE);
        gl.useProgram(haloP);
        gl.uniformMatrix4fv(uH.vp, false, vp);
        gl.bindVertexArray(quadVaos[pi]);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
      refraction(vp, P, y, sc);
      gl.useProgram(glassP);
      gl.uniformMatrix4fv(uG.vp, false, vp);
      gl.uniformMatrix4fv(uG.view, false, view);
      gl.uniform1f(uG.layer, pi);
      gl.uniform1f(uG.rails, pi === 3 ? W3[0] * cellK : 0);
      gl.uniform3f(uG.off, 0, y, 0);
      gl.uniform3f(uG.sc, sc * (P.w / PW), sc, sc * (P.d / PD));
      gl.uniform3f(uG.cam, cam[0], cam[1], cam[2]);
      gl.uniform2f(uG.res, tw, th);
      gl.uniform1f(uG.t, t);
      gl.uniform3f(uG.light, light[0] / ll, light[1] / ll, light[2] / ll);
      gl.enable(gl.CULL_FACE);
      gl.bindVertexArray(slabVao);
      gl.drawElements(gl.TRIANGLES, slabN, gl.UNSIGNED_INT, 0);
      gl.disable(gl.CULL_FACE);
    }
    if (dirty) {
      placeLabels(vp);
      dirty = false;
    }
  }
  return { draw, resize, scroll, point };
}
