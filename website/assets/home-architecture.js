function grainSeeds() {
  // Importance is independent of time, scene and cursor. Keep spires and bright
  // grains preferentially, redistribute the energy of faint overlapping grains.
  // Same six LCG samples in the same order, with a local state instead of
  // writing a captured variable on every call. The visible grains stay fixed.
  const advance = (value) => (Math.imul(value, 1664525) + 1013904223) >>> 0;
  const unit = 2 ** -32;
  let key = 7179;
  const count = 65000,
    seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; ) {
    const xSeed = advance(key);
    const vSeed = advance(xSeed);
    const lightSeed = advance(vSeed);
    const radiusSeed = advance(lightSeed);
    const snowSeed = advance(radiusSeed);
    key = advance(snowSeed);
    const x = xSeed * unit,
      v = vSeed * unit;
    const light = lightSeed * unit,
      radius = radiusSeed * unit;
    const snow = snowSeed * unit < 2 / 7;
    const z = snow ? 0.372 + (v - 0.5) * 0.179 : v;
    const ridge = Math.max(0, 1 - Math.abs(z - 0.382) / 0.16);
    const edge = Math.min(1, 0.15 + Math.min(x, 1 - x) * 7);
    const depth = Math.max(0, Math.min(1, z * 7, (1 - z) * 4));
    const keep = (0.22 + 0.78 * light * light) * (0.5 + 0.5 * radius) * (0.45 + 0.55 * ridge) * edge * depth;
    if (key * unit >= keep) continue;
    const k = i++ * 4;
    seeds[k] = x;
    seeds[k + 1] = v;
    seeds[k + 2] = light;
    seeds[k + 3] = (snow ? -1 : 1) * radius;
  }
  return seeds;
}

/* Tianshan · two independent ridges, a shared impulse. */
export function create(stage, canvas, gl) {
  let focus = Number(stage.dataset.focus),
    selection = Number(stage.dataset.inspect);
  const moon = { y: 0.316, dx: -0.008, dy: -0.009, radius: 0.15 };
  const gem = { y: 0.622, dx: 0.007, dy: 0.005, radius: 0.124 };
  const common = `
  precision highp float;
  uniform vec2 res;
  uniform vec2 cursor;
  uniform float time;
  uniform float unit;
  uniform vec4 scene;
  uniform vec4 inspect;
  vec2 moon(){return vec2(.50,${moon.y})+cursor*vec2(${moon.dx},${moon.dy});}
  float lunarRadius(){return .078+.004*scene.y-.012*scene.z-.006*scene.w;}
  vec2 source(){return moon()+vec2(0.,lunarRadius()*res.x/res.y);}
  vec2 basin(){return vec2(.50,${gem.y})+cursor*vec2(${gem.dx},${gem.dy});}
  const float PI=3.14159265;
  float sq(float x){return x*x;}
  float gauss(float x){return exp(-x*x);}
  // A short wave on one route, with empty intervals between waves.
  float flight(int path){
    float phase=fract(time/5.4-float(path)/3.);
    return phase*3.72-.09;
  }
  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y)*2.-1.;
  }
  float mist(vec2 p){
    float v=0.,a=.5;
    for(int i=0;i<5;i++){v+=noise(p)*a;p=mat2(1.71,1.03,-1.03,1.71)*p+31.12;a*=.53;}
    return v;
  }
  vec4 project(vec2 p){return vec4(2.*p.x-1.,1.-2.*p.y,0.,1.);}
  float envelope(vec2 p){
    vec2 s=smoothstep(vec2(.0),vec2(.15,.17),min(p,1.-p));
    return s.x*s.y;
  }
  `;
  const form = `
  uniform sampler2D heightMap;
  // Horizontal strata sweep from the snowy ridge into the front veil.
  // Each derivative pair is ordered (x,z). Only the noise field is stationary.
  vec3 fold(float x,float z,out vec2 slope) {
    float t=time*.205,h=z-.37;
    float u=x-.077*sin(5.*h+.9)-.036*sin(8.*h)+.054-.016*sin(t+z*3.)-.015*cursor.x;
    vec2 dz=vec2(0.,1.);
    vec2 du=vec2(1.,-.385*cos(5.*h+.9)-.288*cos(8.*h)-.048*cos(t+z*3.));
    float A=u-.275+.082*h,B=u-.683-.115*h;
    vec2 dA=du+.082*dz,dB=du-.115*dz;
    float ra=sqrt(sq(A/.117)+sq(h/.245)+.0003);
    float rb=sqrt(sq(B/.134)+sq((h-.046)/.223)+.0005);
    float a=.335*exp(-ra), b=.325*exp(-rb);
    float shoulder=.079*exp(-sq((A+.112)/.089)-sq((h-.036)/.144));
    float tail=.097*exp(-sq((B-.105)/.095)-sq((h-.17)/.164));
    vec2 dh=-a/ra*(A/sq(.117)*dA+h/sq(.245)*dz)
            -b/rb*(B/sq(.134)*dB+(h-.046)/sq(.223)*dz)
            -2.*shoulder*((A+.112)/sq(.089)*dA+(h-.036)/sq(.144)*dz)
            -2.*tail*((B-.105)/sq(.095)*dB+(h-.17)/sq(.164)*dz);
    float high=a+b+shoulder+tail;
    float phase=time*1.25-abs(x-.5)*8.;
    float breath=1.+.036*sin(phase)+.035*scene.w;
    dh=dh*breath-vec2(.288*high*sign(x-.5)*cos(phase),0.);
    high=high*breath+.012*(scene.z-scene.y);
    float crest=.086*gauss((h-.02)/.19),ridge=.042*gauss((h-.15)/.42);
    vec2 dC=-2.*dz*(crest*(h-.02)/sq(.19)+ridge*(h-.15)/sq(.42));
    vec3 field=textureLod(heightMap,(vec2(u,z)+vec2(.125+.0172727*sin(t),.125))*.8,0.).rgb;
    float terrain=field.r*2.-1.;
    vec2 gradient=(field.gb*255.-128.)*(96./127.);
    float rough=.035+.264*high,fade=gauss(h/.45);
    float rugged=terrain*rough*fade;
    vec2 dR=((gradient.x*du+gradient.y*dz)*rough+terrain*(.264*dh-rough*2.*h/sq(.45)*dz))*fade;
    float l=11.*u-6.*z+.3+.47*sin(t),r=20.*u+6.*z+.8-.49*sin(t*.83);
    float folds=.046*sin(l)+.036*sin(r),mask=gauss((z-.59)/.27);
    vec2 dF=(.046*cos(l)*(11.*du-6.*dz)+.036*cos(r)*(20.*du+6.*dz))*(.34+mask)
           -folds*2.*mask*(z-.59)/sq(.27)*dz;
    float wind=t+u*5.+z, valley=.012*gauss((x-.5)/.07);
    float y=.744+.31*(z-.4)-high-crest-ridge-rugged-folds*(.34+mask)+.023*sin(wind)*(z-.3)+valley;
    slope=.31*dz-dh-dC-dR-dF+.023*(cos(wind)*(5.*du+dz)*(z-.3)+sin(wind)*dz)
          -vec2(2.*valley*(x-.5)/sq(.07),0.);
    slope=slope*(1.-.05*scene.z)+cursor.y*.08*dz;
    y+=.05*(.55-y)*scene.z+cursor.y*(z-.39)*.08;
    return vec3(x+cursor.x*(z-.39)*.074,y,high);
  }`;
  const flat = `
    out vec2 tex;
    void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);tex=p;gl_Position=project(p);}`;
  const sky = `
    in vec2 tex;out vec4 color;
    void main(){
      vec2 p=vec2(tex.x,1.-tex.y),q=(p-vec2(.51,.475))*vec2(1.,.73);
      vec2 grid=p*vec2(107.,81.);
      float stars=step(.965,hash(floor(grid)))*gauss(length(fract(grid)-.5)/(.036+33./res.x))*(1.-smoothstep(.1,.5,p.y));
      color=vec4(stars,exp(-dot(q,q)*17.),gauss(q.y/.093),envelope(p));
    }`;
  const air = `
    uniform sampler2D skyMap;
    in vec2 tex;
    out vec4 outColor;
    void main(){
      vec2 p=tex;
      vec4 sky=texture(skyMap,p);
      vec3 c=vec3(.014,.017,.026)*sky.g*.86+vec3(.022,.028,.052)*sky.b;
      if(abs(p.y-.475)<.30){
        float n=noise(p*vec2(5.,9.)+time*.017)*.62;
        c+=vec3(.014,.017,.026)*sky.g*.78*n+vec3(.022,.028,.052)*(gauss(((p.y-.475)*.73+n*.048)/.093)-sky.b);
      }
      // Thin corona and earthshine. The orbit is drawn in the plane of the sky.
      vec2 center=moon();
      vec2 d=(p-center)*vec2(1.,res.y/res.x);
      float len=length(d),radius=lunarRadius();

      vec2 sun=normalize(vec2(.49*cos(time*.28),1.));
      float mu=dot(sun,d/max(len,.00001))*.5+.5;
      float dist=len-radius;
      float limb=pow(max(mu,0.),4.);
      vec3 blue=vec3(.40,.57,1.);
      vec3 silver=vec3(.84,.91,1.);
      float fw=1./res.x;
      float outside=smoothstep(-fw,fw,dist);
      vec3 corona=(.058+.81*limb)*(blue*(.41*exp(-abs(dist)*47.)+.13*exp(-abs(dist)*9.)));
      c+=corona+.022*blue*exp(-len*5.);
      #ifndef DISTANT
      if(len<${moon.radius}){
      vec3 disc=vec3(.002,.003,.007)+blue*limb*.13*exp(-abs(dist)*86.);
      // Each luminous stratum follows the same ordering as the land below.
      if(scene.y>.001){
        float lineIndex=d.y*130.;
        float line=abs(fract(lineIndex)-.5);
        float v=gauss(line/(.09+fw*28.));
        vec2 pt=d/radius;
        float shade=.22+.43*gauss((pt.x+.3+.4*sin(3.*pt.y+time*.6))/.4)+.23*pt.y;
        float scan=gauss((pt.y-.72*sin(time*.79))/.22);
        disc+=scene.y*(v*silver*shade*(.55+.80*scan)+blue*.10*scan);
      }
      disc+=scene.z*(.013+exp(-abs(dist)*36.)*.16)*blue;
      c=mix(disc,c,outside);
      c+=silver*(.049+.89*limb)*gauss(dist/(.00062+fw*.57));
      c+=silver*limb*.46*gauss(dist/.0038);
      vec2 flare=d-sun*radius;
      c+=silver*(.85*gauss(length(flare)/.005)+.23*gauss(length(flare)/.019));
      c+=blue*.16*gauss(flare.x/.086)*gauss(flare.y/.0017);
      // The inner light stays in place. A fine outer veil closes around it.
      if(scene.z>.001){
        float a=atan(d.y,d.x);
        float turn=.38*time;
        for(int i=0;i<4;i++){
          float k=float(i);
          float gap=len-.086-k*.004-.003*sin(3.*a+turn+k*.91);
          float sheen=.44+.56*sq(sin(1.5*a-turn+.6*k));
          c+=scene.z*sheen*(silver*.54*gauss(gap/(.00044+fw*.4))+blue*.05*gauss(gap/.005));
        }
      }
      // Two echoes of the crescent, with one glint that retraces its path.
      if(scene.w>.001){
        float theta=atan(d.x,d.y);
        for(int i=0;i<2;i++){
          float k=float(i);
          float gap=len-.088-k*.017;
          float phase=i==0?fract(time*.19)*4.8-2.4:1.56*sin(time*.97);
          float gleam=gauss((theta-phase)/.24);
          float rise=1.-smoothstep(.74,2.32,abs(theta));
          c+=scene.w*rise*(silver*(.36+.58*gleam)*gauss(gap/(.00049+.47*fw))+
            blue*(.09+.26*gleam)*gauss(gap/.004));
        }
      }
      }
      #endif
      #ifndef DISTANT
      c+=sky.r*.48*silver*outside;
      #endif
      c*=1.+.21*inspect.x-.42*(inspect.y+inspect.z+inspect.w);
      #ifndef DISTANT
      vec2 scale=vec2(1.,res.y/res.x);
      vec2 foot=basin();
      vec2 a=(p-foot)*scale;
      float gemRadius=length(a);
      if(gemRadius<${gem.radius}){
      float pulse=.71+.29*cos(2.36*time);
      float power=.54+inspect.w*.52;
      // Refracted caustic on the mist, and the six facets at its focus.
      c+=power*blue*(.23*gauss(gemRadius/.052)+.43*gauss(gemRadius/.016))*pulse;
      c+=power*silver*(.23*gauss(a.x/.053)*gauss(a.y/.001)+.23*gauss(gemRadius/.014));
      vec2 g=a/(.0066+.0022*inspect.w);
      float cut=max(abs(g.y)*1.19,abs(g.x)*.87+abs(g.y)*.53);
      float ray=cos(6.*atan(g.y,g.x)+.42*sin(time));
      vec3 gem=mix(vec3(.09,.23,.78),silver,.46+.39*ray+.24*g.x-.21*g.y);
      float edge=gauss((cut-.91)/(.05+fw*52.));
      c=mix(c,gem+edge*.42+vec3(gauss(gemRadius/.0036)),1.-smoothstep(.89,1.12,cut));
      c+=silver*gauss((a.x-.006)/.003)*gauss((a.y+.004)/.0024);
      }
      outColor=vec4(c*sky.a,1.);
      #else
      outColor=vec4(c*sky.a*4.,1.);
      #endif
    }`;

  const routes = `
    layout(location=0) in vec4 seed;
    out vec4 shade;
    void main(){
      float u=seed.x,h=seed.y-.5;
      int path=gl_InstanceID;
      float side=path==1?-1.:1.;
      bool vertical=path==0;
      vec2 end=basin(),p;
      float t=time;
      float entrance=1.-u;
      float wave=sin(PI*u);
      float drift=sin(time*.76+side+u*5.);
      float spread;
      if(vertical){
        spread=.031*entrance+.004+.004*sin(u*8.+.51*t);
        p=mix(source(),end,u);
        p.x+=(.007*sin(8.*u-t*.54)+spread*h)*wave;
        p.x+=entrance*h*.026;
      }else{
        float progress=pow(entrance,1.10);
        float start=.229+side*.012;
        spread=.108*entrance+.014;
        float fall=side<0.?.341:.286;
        p.x=end.x+side*start*progress+wave*(.013*drift-side*.032*h);
        p.y=end.y-progress*fall+.061*wave+.012*drift*wave;
        p.y+=h*spread*(.5+wave)+.009*sin(h*8.+u*11.+t)*entrance;
        p.x+=cursor.x*.018*entrance;
      }
      float f=flight(path);
      if(path==2)f=1.-f;
      float packet=gauss((u-f)/.064);
      float line=gauss(h/.025);
      float gain=path==0?inspect.x:(path==1?inspect.y:inspect.z);
      float show=gain+.65*inspect.w;
      float idle=dot(inspect,vec4(1.))-gain-inspect.w;
      float rest=smoothstep(.74,.96,cos(.63*t-3.94))*scene.x;
      float power=vertical?.74:1.-.38*(scene.w+scene.z)-.7*rest;
      float fine=path==1?.035*pow(max(0.,cos(PI*8.*h)),12.):0.;
      float filament=path==2?.040*gauss(h/.064):0.;
      // Unselected paths have no continuous stroke, even under the bloom.
      float intensity=packet*(.013+.19*line+fine+filament)+.23*line*gauss((u-f)/.016);
      intensity+=show*(.017+.175*line+fine+filament);
      float fade=smoothstep(.02,vertical?.11:.23,u)*(1.-smoothstep(.81,.96,u));
      power*=1.-.92*idle;
      vec3 ice=mix(vec3(.37,.57,.98),vec3(.88,.93,1.),.21+.46*packet+.12*line);
      gl_Position=project(p);
      shade=vec4(2.3*ice*intensity*power*fade*clamp(unit,.86,1.69),1.);
    }`;
  const weave = `
    layout(location=0) in vec4 seed;
    out vec4 shade;
    void main(){
      float x=seed.x,z=seed.y;
      if(seed.w<.0)z=.372+(seed.y-.5)*.179;
      vec2 gradient;
      vec3 p=fold(x,z,gradient);
      vec3 N=normalize(vec3(-gradient.x*.73,1.,-gradient.y*.73));
      float lit=dot(N,normalize(vec3(.71,.33,-.6)));
      float sparkle=seed.z;
      float wind=hash(seed.xy+8.);
      float spindrift=smoothstep(.898,1.,wind)*gauss((z-.384)/.065);
      p.x+=spindrift*(.034+.026*sin(time*.37+x*3.));
      p.y-=spindrift*(.07*seed.z+.048*noise(seed.yx*69.+time*.075));
      float depthLight=gauss((z-.45)/.26);
      float edge=gauss((N.z+.42)/.27);
      float skylight=pow(max(0.,dot(N,normalize(vec3((.5-p.x)*3.2,.39,-.77)))),2.);
      float slope=gauss((z-.386)/.079);
      float bright=.058+.104*max(lit,0.)+.064*edge+.58*skylight+.38*slope;
      bright*=.48+.74*depthLight+2.52*p.z;
      bright*=smoothstep(.0,.15,z)*(1.-smoothstep(.68,.98,z));
      bright*=envelope(p.xy);
      vec3 tone=mix(vec3(.32,.435,.74),vec3(.96,.974,1.),smoothstep(.01,.32,bright));
      float snow=seed.w<0.?1.:0.;
      float vis=bright*(.07+sparkle*sparkle*1.14);
      vis*=mix(1.,.50,snow)*(1.-.72*spindrift);
      float impulse=gauss((abs(x-.50)-.204+.186*cos(time*1.45))/.061);
      float spire=gauss((z-.375)/.030);
      // The two massifs carry their own strata, separated by the valley.
      float strata=gauss((p.y-.657)/.095)*gauss((abs(x-.50)-.264)/.116);
      vis+=strata*(.036+.13*max(0.,cos(z*132.)))*sparkle;
      vis+=.25*impulse*spire*envelope(p.xy)*scene.x;
      vis*=1.-.92*scene.y-.26*scene.z+.53*impulse*scene.x;
      tone=mix(tone,vec3(.53,.67,1.),scene.z*.38);
      float transform=scene.y;
      p.y=mix(p.y,floor(p.y*59.+.5)/59.,transform*.74);
      vis*=1.-.49*gauss((p.x-.5)/.074)*gauss((p.y-.536)/.092);
      gl_PointSize=max(1.,unit*(.55+.8*abs(seed.w)));
      float side=mix(inspect.y,inspect.z,smoothstep(.44,.56,x));
      vis*=1.+.5*side-.69*(inspect.x+inspect.y+inspect.z-side)-.43*inspect.w;
      vis*=1.-.49*smoothstep(.74,.96,cos(.63*time-3.94))*scene.x*(1.-side);
      vis*=1.-.55*gauss((p.x-.50)/.12)*gauss((p.y-.80)/.081);
      gl_Position=project(p.xy);
      float importance=(.22+.78*sq(sparkle))*(.5+.5*abs(seed.w))*(.45+.55*max(0.,1.-abs(z-.382)/.16));
      shade=vec4(tone*vis*min(3.1,.55/importance),1.);
    }`;
  const thread = `
    layout(location=0) in vec4 seed;
    out vec4 shade;
    void main(){
      float u=seed.x,k=seed.y;
      float t=time*.32;
      float h=k-.5;
      float x=(u-.5)*1.08;
      float a=sin(x*10.+.4*sin(t)+h*1.4);
      float b=sin(x*8.-.3*t+2.4*h);
      float y=.685-.07*a+.043*b+.014*sin(x*20.+t)+h*(.208+.085*cos(x*18.-t));
      y+=.014*cursor.y+.022*sin(k*4.+t*.58)+.012*sin(13.*k+8.*x+t*.47);
      vec2 p=vec2(.5+x+.023*cursor.x,y);
      float light=.042+gauss((k-.53)/.163)*.162+.34*gauss((k-.588)/.016);
      float fog=gauss((x+.17*h)/.302);
      float wave=.18+.42*gauss((x-.20*sin(t*1.65)+h*.12)/.095)+.3*fog;
      vec3 tone=mix(vec3(.30,.48,.87),vec3(.84,.92,1.),.76*wave);
      shade=vec4(1.9*tone*light*wave*envelope(p)*(1.-.82*gauss(x/.088))*(1.-.8*scene.y),1.);
      gl_Position=project(p);
    }`;
  const contour = `
    layout(location=0) in vec4 seed;
    out vec4 shade;
    void main(){
      float x=seed.x,k=seed.y;
      float z=.37+.59*k;
      vec2 unused;
      vec3 ridge=fold(x,z,unused);
      float ridgeY=scene.y>.001?fold(x,.37,unused).y:0.;
      float a=gauss((x-.5)/.365);
      float y=mix(ridge.y,mix(ridgeY,.874+.024*sin(11.*x+time*.5),pow(k,.93)),scene.y);
      float cell=gauss((k-.5+.4*cos(time*.79))/.13);
      float level=.26+.35*cell+.32*pow(.5+.5*cos(k*37.),4.);
      vec3 ice=mix(vec3(.33,.5,.94),vec3(.83,.89,1.),.34+.55*cell);
      float illumination=level*scene.y+.038*(1.-scene.y);
      illumination*=1.-.90*gauss((x-.50)/.102)*gauss((y-.806)/.084);
      illumination*=smoothstep(.0,.4,a)*(1.-smoothstep(.55,1.,k));
      illumination+=.22*gauss(k/.021)*(1.-scene.y);
      illumination*=1.-.62*gauss((ridge.x-.50)/.078);
      gl_Position=project(vec2(ridge.x,y));
      shade=vec4(mix(mix(1.6,1.,scene.y),scene.y,seed.z)*ice*illumination*envelope(vec2(ridge.x,y))*clamp(.86*unit,.80,1.42),1.);
    }`;
  const threadF = `
    in vec4 shade;out vec4 col;void main(){col=shade;}`;
  const fragment = `
    in vec4 shade;
    out vec4 col;
    void main(){vec2 q=gl_PointCoord*2.-1.;col=vec4(shade.rgb*(1.-smoothstep(.08,1.,length(q))),1.);}`;
  function program(v, f) {
    const p = gl.createProgram();
    for (let [type, source] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\n' + common + source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let key of ['res', 'cursor', 'unit', 'time', 'scene', 'inspect']) u[key] = gl.getUniformLocation(p, key);
    return { p, u };
  }
  // Bake the two-dimensional height field once; all the grains and contours
  // then move through the same sample space, including their normal samples.
  const terrain = program(
    flat,
    `
      in vec2 tex;out vec4 rgba;
      void main(){
        vec2 q=(vec2(tex.x,1.-tex.y)*1.25-.125)*vec2(11.,6.)+vec2(0.,.4);
        vec2 du=vec2(.011,0.),dz=vec2(0.,.006);
        vec2 slope=vec2(mist(q+du)-mist(q-du),mist(q+dz)-mist(q-dz))/.002;
        rgba=vec4(.5+.5*mist(q),(128.+slope*(127./96.))/255.,1.);
      }`,
  );
  const map = gl.createTexture();
  const target = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 512, 256);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw new Error('Incomplete terrain framebuffer');
  gl.viewport(0, 0, 512, 256);
  gl.useProgram(terrain.p);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(target);
  gl.deleteProgram(terrain.p);
  // Broad moving haze and earthshine are band-limited. Render them every
  // frame at quarter scale, then resolve the lunar rim and gem at full scale.
  const distant = program(flat, '#define DISTANT\n' + air);
  const compose = program(
    flat,
    `
    uniform sampler2D skyMap,haze;
    in vec2 tex;out vec4 color;
    void main(){
      vec4 sky=texture(skyMap,tex);
      float stars=sky.r*.48*sky.a*(1.+.21*inspect.x-.42*(inspect.y+inspect.z+inspect.w));
      color=vec4(texture(haze,vec2(tex.x,1.-tex.y)).rgb*.25+stars*vec3(.84,.91,1.),1.);
    }`,
  );
  gl.useProgram(compose.p);
  gl.uniform1i(gl.getUniformLocation(compose.p, 'haze'), 1);
  const hazeMap = gl.createTexture(),
    hazeFbo = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, hazeMap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  const skyP = program(flat, sky);
  const skyMap = gl.createTexture();
  const skyFbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, skyMap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.bindTexture(gl.TEXTURE_2D, map);
  const airP = program(flat, air),
    weaveP = program(form + weave, fragment);
  function setup(arr) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    return { vao, n: arr.length / 4 };
  }
  const threadP = program(thread, threadF),
    contourP = program(form + contour, threadF);
  const routesP = program(routes, threadF);
  function strands(rows, cols, at, extra = 0) {
    const data = new Float32Array(rows * cols * 4);
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const k = (i * cols + j) * 4;
        data[k] = (i % 2 ? cols - 1 - j : j) / (cols - 1);
        data[k + 1] = at(i);
        data[k + 2] = extra;
      }
    }
    return setup(data);
  }
  const grid = strands(32, 120, (i) => i / 31);
  const strata = strands(31, 120, (i) => (i * 2 + 1) / 62, 1);
  const filaments = [0.12, 0.25, 0.43, 0.485, 0.5, 0.524, 0.75, 0.88];
  const paths = strands(filaments.length, 80, (i) => filaments[i]);
  const dust = setup(grainSeeds());
  let cx = 0,
    cy = 0,
    mx = 0,
    my = 0,
    t = 0;
  const weights = Array.from({ length: 4 }, (_, i) => Number(i === focus));
  const inspect = Array.from({ length: 4 }, (_, i) => Number(i === selection));
  function use(pr) {
    const u = pr.u;
    gl.useProgram(pr.p);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.unit, canvas.width / 790);
    gl.uniform2f(u.cursor, cx, cy);
    gl.uniform1f(u.time, t);
    gl.uniform4fv(u.scene, weights);
    gl.uniform4fv(u.inspect, inspect);
  }
  // Match shader space: the center uses normalized coordinates, distance uses width.
  function region({ y, dx, dy, radius }) {
    const x = 0.5 + cx * dx;
    y += cy * dy;
    const w = canvas.width;
    const left = Math.floor((x - radius) * w);
    const bottom = Math.floor((1 - y) * canvas.height - radius * w);
    gl.scissor(
      left,
      bottom,
      Math.ceil((x + radius) * w) - left,
      Math.ceil((1 - y) * canvas.height + radius * w) - bottom,
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function draw(now, dt, fixed) {
    focus = Number(stage.dataset.focus);
    selection = Number(stage.dataset.inspect);
    t = fixed ? 1.85 : t + dt;
    cx = fixed ? 0 : cx + (mx - cx) * (1 - Math.exp(-dt * 5));
    cy = fixed ? 0 : cy + (my - cy) * (1 - Math.exp(-dt * 5));
    weights.forEach((v, i) => (weights[i] += ((focus === i ? 1 : 0) - v) * (fixed ? 1 : 1 - Math.exp(-dt * 3.4))));
    inspect.forEach((v, i) => (inspect[i] += ((selection === i ? 1 : 0) - v) * (fixed ? 1 : 1 - Math.exp(-dt * 7))));
    gl.disable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, skyMap);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, hazeFbo);
    gl.viewport(0, 0, Math.ceil(canvas.width / 4), Math.ceil(canvas.height / 4));
    use(distant);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    use(compose);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    use(airP);
    gl.enable(gl.SCISSOR_TEST);
    region(moon);
    region(gem);
    gl.disable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindTexture(gl.TEXTURE_2D, map);
    use(weaveP);
    gl.bindVertexArray(dust.vao);
    gl.drawArrays(gl.POINTS, 0, Math.round(dust.n * Math.min(1, (canvas.width / 775) ** 1.78)));
    use(contourP);
    gl.bindVertexArray(grid.vao);
    gl.drawArrays(gl.LINE_STRIP, 0, grid.n);
    if (weights[1] > 0.001) {
      gl.bindVertexArray(strata.vao);
      gl.drawArrays(gl.LINE_STRIP, 0, strata.n);
    }
    use(threadP);
    gl.bindVertexArray(grid.vao);
    gl.drawArrays(gl.LINE_STRIP, 0, grid.n);
    use(routesP);
    gl.bindVertexArray(paths.vao);
    gl.drawArraysInstanced(gl.LINE_STRIP, 0, paths.n, 3);
  }
  function point(e) {
    if (!e) {
      mx = my = 0;
      return;
    }
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    mx = ((e.clientX - r.left) / r.width) * 2 - 1;
    my = ((e.clientY - r.top) / r.height) * 2 - 1;
  }
  let allocatedWidth, allocatedHeight;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const dpr = Math.min(Math.max(devicePixelRatio, 600 / w), 2);
    const width = Math.round(w * dpr),
      height = Math.round(h * dpr);
    if (width === allocatedWidth && height === allocatedHeight) return;
    const sw = Math.ceil(width / 2),
      sh = Math.ceil(height / 2);
    allocatedWidth = canvas.width = width;
    allocatedHeight = canvas.height = height;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, hazeMap);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      Math.ceil(width / 4),
      Math.ceil(height / 4),
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, hazeFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, hazeMap, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Incomplete haze framebuffer');
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, skyMap);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, skyFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skyMap, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Incomplete sky framebuffer');
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, sw, sh);
    gl.bindVertexArray(null);
    use(skyP);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  return { point, resize, draw };
}
