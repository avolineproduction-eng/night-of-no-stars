/* The starless sea: the 3D scene behind the lesson. window.Sky is the only thing the lesson talks to. */
window.Sky = (() => {
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
const S = { suck: 0, aurora: .25, glow: 0, rise: 0, eye: 0, lit: 0, broken: 0, asm: 7 };      // current values
const G = { ...S };                                                                    // where they are going
const SPEED = { suck: .22, aurora: .5, glow: .8, rise: .45, eye: .28, lit: .8, broken: .45, asm: 9 };
const LANT = V(0, 6, -26), EYE0 = V(0, 3.4, 10), R = 90;
const deg = Math.PI / 180;
const dirOf = (az, el) => V(Math.sin(az * deg) * Math.cos(el * deg), Math.sin(el * deg), -Math.cos(az * deg) * Math.cos(el * deg));
const domeAt = (az, el) => dirOf(az, el).multiplyScalar(R).add(EYE0);
const CAMS = {
  door: { p: V(-2.4, 3.2, 21.6), l: V(-2.4, 3.2, 0), f: 50 },
  sea: { p: EYE0.clone(), l: domeAt(0, 9), f: 50 },
  map: { p: EYE0.clone(), l: domeAt(0, 18), f: 50 },
  high: { p: EYE0.clone(), l: domeAt(0, 35), f: 54 },
  lantern: { p: V(0, 5.2, -10), l: V(0, 4.9, -26), f: 47 },
  dive: { p: V(0, .9, -14.2), l: V(0, -6, -15.1), f: 62 },
  eye: { p: V(0, 13, 6), l: V(0, -2, -15), f: 52 }
};
const camera = new T.PerspectiveCamera(50, 1, .1, 400);
let camT = CAMS.door, camP = camT.p.clone(), camL = camT.l.clone(), camF = 50, jolt = 0;
let renderer = null, scene, U, time = 0, W = 1, H = 1, q = 1, doorT = 0, doorG = 0, die = null, onFrame = [];

const GLSL = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 aur(vec3 d,float t,float k){ if(d.y<.02||k<.01) return vec3(0); float x=atan(d.x,-d.z);
  float w=x*3.+sin(x*4.+t*.15)*.5+t*.03; float band=.30+.10*sin(x*2.3+t*.11)+.05*sin(x*6.-t*.2);
  float h=d.y-band; float c=smoothstep(-.02,.02,h)*exp(-max(h,0.)*6.5); float ray=.55+.45*noise(vec2(w*9.,t*.25));
  return (mix(vec3(.10,.85,.55),vec3(.75,.25,.62),smoothstep(.02,.30,h))*c*ray)*k*.62; }
vec3 grad(vec3 d,float dark){ float y=max(d.y,0.); vec3 lo=mix(vec3(.055,.135,.17),vec3(.050,.040,.085),dark), hi=mix(vec3(.010,.028,.052),vec3(.006,.006,.016),dark);
  return mix(lo,hi,pow(smoothstep(0.,.75,y),.6)); }`;

function build(canvas) {
  scene = new T.Scene(); scene.add(camera);
  U = { t: { value: 0 }, suck: { value: 0 }, aurora: { value: 0 }, glow: { value: 0 }, eye: { value: 0 }, L: { value: LANT }, broken: { value: 0 }, look: { value: new T.Vector2() } };

  // sky dome
  const dome = new T.Mesh(new T.SphereGeometry(200, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t,suck,aurora,glow,broken; ${GLSL}
      void main(){ vec3 n=normalize(d); vec3 c=grad(n,suck); vec2 p=n.xz/(abs(n.y)+.35); float f=fbm(p*1.6+t*.004), g=fbm(p*3.1-f);
      c+=mix(vec3(.05,.12,.16),vec3(.09,.035,.13),suck)*smoothstep(.42,.9,f)*g*(1.-.35*suck);
      float a=max(dot(n,normalize(vec3(0.,.07,-1.))),0.); c+=mix(vec3(.42,.20,.85),vec3(1.,.72,.32),broken)*pow(a,26.)*glow*.38;
      c+=aur(n,t,aurora); gl_FragColor=vec4(pow(c,vec3(.80))*.98,1.);
      }` }));
  dome.renderOrder = -5; scene.add(dome);

  // stars that can be swallowed by the lantern and given back
  const N = 1700, pos = new Float32Array(N * 3), rk = new Float32Array(N), sz = new Float32Array(N), col = new Float32Array(N * 3);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) { const az = (rnd() * 2 - 1) * 105, el = 2 + Math.pow(rnd(), .8) * 80, p = domeAt(az, el); pos.set([p.x, p.y, p.z], i * 3); rk[i] = rnd(); const m = rnd(); sz[i] = m > .985 ? 9 : m > .9 ? 5.5 : 2.2 + rnd() * 1.6; const c = rnd(); col.set(c > .8 ? [1, .82, .6] : c > .55 ? [.7, .85, 1] : [.95, .97, 1], i * 3); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); sg.setAttribute('rk', new T.BufferAttribute(rk, 1)); sg.setAttribute('sz', new T.BufferAttribute(sz, 1)); sg.setAttribute('col', new T.BufferAttribute(col, 3));
  U.px = { value: 1 };
  const stars = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: `attribute float rk,sz; attribute vec3 col; uniform float t,suck,px; uniform vec3 L; varying vec3 c; varying float a;
      void main(){ float k=smoothstep(rk*.78,rk*.78+.22,suck); vec3 p=mix(position,L,k*k*(3.-2.*k)); float m=sin(k*3.1416); p+=vec3(sin(rk*40.+t),cos(rk*61.),sin(rk*17.))*m*7.;
      c=mix(col,vec3(.8,.6,1.),m); a=(1.-step(.995,k))*(.72+.28*sin(t*(1.+rk*2.)+rk*90.)); vec4 v=modelViewMatrix*vec4(p,1.); gl_PointSize=sz*px*(1.+m*1.6); gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying vec3 c; varying float a; void main(){ vec2 u=gl_PointCoord-.5; float r=length(u); float s=exp(-r*r*26.)+.35*max(0.,1.-r*2.)*max(exp(-abs(u.x)*34.),exp(-abs(u.y)*34.)); if(s<.02) discard; gl_FragColor=vec4(c*s*a*1.3,1.); }' }));
  stars.frustumCulled = false; scene.add(stars);

  // the sea, with something under it
  const sea = new T.Mesh(new T.PlaneGeometry(420, 260, 1, 1), new T.ShaderMaterial({ uniforms: U,
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t,suck,aurora,glow,eye,broken; uniform vec3 L; uniform vec2 look; ${GLSL}
      vec2 wv(vec2 p,vec2 d,float f,float s,float a){ return d*cos(dot(p,d)*f+t*s)*a; }
      void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 p=w.xz; float fade=1./(1.+D*.035);
      vec2 g=wv(p,vec2(.8,.6),.55,.9,.10)+wv(p,vec2(-.5,.86),.9,1.2,.09)+wv(p,vec2(.2,-.98),1.7,1.6,.08)+wv(p,vec2(-.95,-.3),2.9,2.1,.06);
      g+=(vec2(noise(p*2.2+t*.5),noise(p*2.2+9.-t*.45))-.5)*.34; g*=fade; vec3 n=normalize(vec3(-g.x,1.,-g.y));
      vec3 r=reflect(-V,n); r.y=abs(r.y); float F=.05+.95*pow(1.-max(dot(n,V),0.),4.);
      vec3 c=mix(vec3(.006,.030,.040),vec3(.010,.008,.022),suck); c+= (grad(r,suck)+aur(r,t,aurora))*F*1.15;
      vec3 ld=normalize(L-w); vec3 gc=mix(vec3(.50,.26,1.),vec3(1.,.74,.36),broken); float s=max(dot(r,ld),0.); c+=gc*(pow(s,220.)*2.6+pow(s,24.)*.22)*glow;
      float st=hash(floor(r.xz/(r.y+.15)*46.)); c+=vec3(.7,.85,1.)*step(.988,st)*(1.-suck)*F*.8*smoothstep(90.,20.,D);
      if(eye>.001){ vec2 e=(p-vec2(0.,-15.)+g*1.3)/vec2(13.,8.6); float ly=abs(e.y)/max(.001,eye*(1.-e.x*e.x)); float in_=smoothstep(1.06,.86,ly)*step(abs(e.x),1.);
        vec2 q=(e-look*vec2(.16,.10))*vec2(13./8.6,1.); float rr=length(q), an=atan(q.y,q.x); float fib=noise(vec2(an*16.,rr*5.))*.6+noise(vec2(an*41.,rr*2.))*.4;
        vec3 ball=mix(vec3(.17,.12,.24),vec3(.05,.02,.09),smoothstep(.5,1.4,rr)); vec3 iris=mix(vec3(.95,.62,.10),vec3(.42,.10,.72),smoothstep(.16,.66,rr))*(.35+fib*1.1);
        ball=mix(ball,iris,smoothstep(.70,.64,rr)); ball*=1.-.85*smoothstep(.10,0.,abs(rr-.67)); float pu=length(q*vec2(5.4,1.15)); ball*=smoothstep(.55,.72,pu);
        ball+=vec3(.9,.8,1.)*exp(-dot(q-vec2(-.24,-.30),q-vec2(-.24,-.30))*90.)*.9; float lid=smoothstep(.55,1.,ly); c=mix(c,ball*(1.-.75*lid)*1.25+c*.5,in_*min(1.,eye*2.)); c+=vec3(.22,.06,.38)*exp(-dot(e,e)*1.3)*eye*.35; }
      float fog=1.-exp(-D*.011); vec3 hz=grad(vec3(0.,.01,-1.),suck)+gc*glow*.10*exp(-abs(w.x)*.03); c=mix(c,hz,clamp(fog,0.,1.)); gl_FragColor=vec4(pow(c,vec3(.80))*.98,1.);
      }` }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0, -70); scene.add(sea);

  // light for the metal
  const es = new T.Scene(); es.background = new T.Color(0x05080c);
  [[0xffd9a0, 6, 0, 8, 3, 9, 3], [0x9fd0ff, 3, -9, 2, 2, 3, 9], [0xb07bff, 3, 9, 1, -2, 3, 9], [0xffb060, 2, 0, -6, 6, 10, 2]].forEach(([c, i, x, y, z, w, h]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); });
  const env = new T.PMREMGenerator(renderer).fromScene(es, .04).texture;
  const gold = new T.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: .27, envMap: env, envMapIntensity: 1.35 });

  // the Starless Lantern: seven golden things around a black pearl, put together as in the ancient picture of chapter 10
  const nz = document.createElement('canvas'); nz.width = nz.height = 256; { const x = nz.getContext('2d'); x.fillStyle = '#5c5c5c'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${rnd() > .45 ? '20,20,20' : '190,190,190'},${rnd() * .22})`; x.beginPath(); x.arc(rnd() * 256, rnd() * 256, 1 + rnd() * rnd() * 17, 0, 7); x.fill(); } }
  gold.roughnessMap = new T.CanvasTexture(nz); gold.roughness = .85; const dark = new T.MeshStandardMaterial({ color: 0x5b3d17, metalness: 1, roughness: .5, envMap: env, envMapIntensity: .9 });
  const lan = new T.Group(); lan.position.copy(LANT); scene.add(lan); const pieces = [];
  const lathe = (pts, n = 48) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n), ms = (g, x = 0, y = 0, z = 0, m = gold) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  const gm = new T.MeshStandardMaterial().copy(gold); gm.side = T.DoubleSide;
  const taper = (pts, a, b) => { const c = new T.CatmullRomCurve3(pts), SG = 48, RS = 18, g = new T.TubeGeometry(c, SG, 1, RS), P = g.getAttribute('position'), v = V(), o = V(); for (let i = 0; i <= SG; i++) { const f = i / SG, k = a + (b - a) * f + .035 * Math.exp(-Math.pow((f - .3) * 22, 2)) + .035 * Math.exp(-Math.pow((f - .42) * 22, 2)); c.getPointAt(f, o); for (let q = 0; q <= RS; q++) { const n = i * (RS + 1) + q; v.fromBufferAttribute(P, n).sub(o).multiplyScalar(k).add(o); P.setXYZ(n, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; };
  const add = (c, dir, objs) => { const h = new T.Group(), g = new T.Group(); objs.forEach(o => g.add(o)); g.position.set(-c[0], -c[1], -c[2]); h.add(g); h.position.set(...c); lan.add(h); pieces.push({ h, c: V(...c), d: V(...dir).normalize(), s: rnd() }); };
  // goblet
  add([0, -2.3, 0], [-.7, -.35, .6], [ms(lathe([[0, -1.98], [.85, -1.9], [1.32, -1.58], [1.6, -1.2], [1.74, -1.16], [1.76, -1.0], [1.66, -.98], [1.5, -1.06], [1.2, -1.5], [.7, -1.78], [0, -1.86]]), 0, 0, 0, gm), ms(lathe([[.0, -1.95], [.42, -2.02], [.27, -2.2], [.2, -2.42], [.3, -2.6], [.24, -2.7], [.5, -2.95], [.9, -3.1], [.98, -3.18], [.98, -3.36], [0, -3.36]]))]);
  // horn
  add([1.5, .1, 0], [1, .1, .3], [ms(taper([V(1.35, 1.62, 0), V(1.5, .9, 0), V(1.68, .1, 0), V(1.55, -.6, 0), V(1.12, -1.12, 0)], .2, .34)), ms(new T.TorusGeometry(.2, .06, 10, 24), 1.35, 1.6, 0)]);
  // shield
  { const sh = k => { const q = new T.Shape(); q.moveTo(0, 1.0 * k); q.quadraticCurveTo(.5 * k, .72 * k, 1.02 * k, .78 * k); q.quadraticCurveTo(1.12 * k, -.5 * k, 0, -1.3 * k); q.quadraticCurveTo(-1.12 * k, -.5 * k, -1.02 * k, .78 * k); q.quadraticCurveTo(-.5 * k, .72 * k, 0, 1.0 * k); return q; }; const ex = (k, d) => new T.ExtrudeGeometry(sh(k), { depth: d, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 24 });
    const star = new T.Shape(); for (let i = 0; i < 16; i++) { const R_ = i % 2 ? .13 : i % 4 ? .34 : .56, a = i / 16 * Math.PI * 2 + Math.PI / 2; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R_, Math.sin(a) * R_ - .05); } star.closePath();
    add([0, .1, -1.05], [.25, .25, -1], [ms(ex(1.1, .08), 0, .18, -1.22), ms(ex(.93, .06), 0, .18, -1.1, dark), ms(new T.ExtrudeGeometry(star, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02 }), 0, .18, -1.0)]); }
  // crown
  { const o = [ms(lathe([[1.72, 1.62], [1.78, 1.7], [1.76, 1.84], [1.6, 1.94], [1.42, 2.1], [1.0, 2.28], [.6, 2.36], [.56, 2.48], [.3, 2.56], [0, 2.58]]), 0, 0, 0, gm), ms(lathe([[1.72, 1.62], [1.2, 1.66], [0, 1.7]]), 0, 0, 0, gm)]; for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, m = ms(new T.ConeGeometry(.13, i % 2 ? .62 : .9, 8), Math.sin(a) * 1.72, i % 2 ? 2.08 : 2.2, Math.cos(a) * 1.72); m.rotation.set(Math.cos(a) * .42, 0, -Math.sin(a) * .42); o.push(m); } add([0, 2.05, 0], [.15, 1, .3], o); }
  // chain
  { const o = [], P = u => V(-1.32 + 2.64 * u, 1.42 - Math.sin(u * Math.PI) * .62, .34 + Math.sin(u * Math.PI) * .42); for (let i = 0; i < 15; i++) { const u = (i + .5) / 15, p = P(u), d = P(u + .02).sub(P(u - .02)).normalize(), m = ms(new T.TorusGeometry(.115, .032, 8, 18), p.x, p.y, p.z); m.scale.set(1.35, 1, 1); m.quaternion.setFromUnitVectors(V(1, 0, 0), d); m.rotateX(i % 2 ? Math.PI / 2 : 0); o.push(m); } add([0, 1.0, .6], [.5, .5, 1], o); }
  // ring
  add([0, 3.15, 0], [-.5, 1, .2], [ms(new T.TorusGeometry(.52, .13, 16, 48), 0, 3.2, 0), ms(new T.SphereGeometry(.2, 20, 14), 0, 2.66, 0)]);
  // key
  const keyParts = () => { const sm = (r, t, y, x = 0) => ms(new T.TorusGeometry(r, t, 12, 28), x, y, 0), rg = (y, r = .17) => { const m = ms(new T.TorusGeometry(r, .055, 10, 24), 0, y, 0); m.rotation.x = Math.PI / 2; return m; };
    return [ms(new T.CylinderGeometry(.125, .125, 2.7, 20), 0, .2, 0), rg(1.5, .19), rg(.45), rg(.3), rg(-.95), rg(-1.1, .2), ms(new T.BoxGeometry(.42, .16, .15), -.3, 1.22, 0), ms(new T.BoxGeometry(.42, .16, .15), -.3, .72, 0), ms(new T.BoxGeometry(.16, .3, .15), -.5, 1.18, 0), ms(new T.BoxGeometry(.16, .3, .15), -.5, .76, 0), ms(new T.BoxGeometry(.18, .66, .13), -.17, .97, 0), sm(.2, .06, -1.42), sm(.2, .06, -1.68, -.24), sm(.2, .06, -1.68, .24), sm(.13, .05, -1.72)]; };
  { const o = keyParts(), w = new T.Group(); o.forEach(m => w.add(m)); w.position.set(-1.5, .08, .28); add([-1.5, .1, .28], [-1, 0, .5], [w]); }
  const fly = new T.Group(); keyParts().forEach(m => fly.add(m)); fly.visible = false; scene.add(fly);
  const pearl = new T.Mesh(new T.SphereGeometry(.82, 40, 28), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-p.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 n,v; uniform float t,glow; void main(){ vec3 N=normalize(n),W=normalize(v); float f=pow(1.-max(dot(N,W),0.),2.2); float s=pow(max(dot(reflect(-W,N),normalize(vec3(-.4,.8,.5))),0.),40.); vec3 c=vec3(.012,.008,.02)+vec3(.55,.25,1.)*f*(.6+glow*1.1+.2*sin(t*2.))+vec3(.9,.85,1.)*s*.8; gl_FragColor=vec4(c,1.); }' }));
  lan.add(pearl);
  const rad = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); };
  const halo = new T.Sprite(new T.SpriteMaterial({ map: rad([[0, 'rgba(190,140,255,.75)'], [.25, 'rgba(120,60,230,.32)'], [1, 'rgba(60,20,140,0)']]), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); halo.position.z = -2.2; lan.add(halo);
  const sun = new T.Sprite(new T.SpriteMaterial({ map: rad([[0, 'rgba(255,240,205,1)'], [.2, 'rgba(255,205,120,.5)'], [1, 'rgba(255,170,60,0)']]), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, depthTest: false })); lan.add(sun);
  const kg = new T.Sprite(sun.material.clone()); kg.material.opacity = .55; kg.scale.setScalar(5); fly.add(kg);
  const wave = new T.Sprite(new T.SpriteMaterial({ map: rad([[0, 'rgba(0,0,0,0)'], [.80, 'rgba(110,60,255,0)'], [.93, 'rgba(120,70,255,.35)'], [.965, 'rgba(190,150,255,.8)'], [1, 'rgba(110,60,255,0)']]), blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 })); lan.add(wave); let waveT = -1; build.pulse = () => { waveT = 0; jolt = 1; }; build.key = null; build.piece = i => pieces[i].h.getWorldPosition(V());

  // tentacles
  const tent = []; const mk = (x, z, h, r, ph) => { const geo = new T.CylinderGeometry(.03, r, h, 16, 46, true); geo.translate(0, h / 2, 0);
    const u = { ...U, rise: { value: 0 }, slam: { value: 0 }, h: { value: h }, ph: { value: ph } };
    const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: `uniform float t,rise,slam,h,ph; varying vec3 w; varying vec2 k; varying float hh;
        vec3 bend(float s){ float a=s*s; return vec3(sin(s*3.4+t*.7+ph)*1.5*a+sin(ph*3.)*2.2*a, 0., cos(s*2.9+t*.55+ph*1.7)*1.3*a+slam*a*h*.62); }
        void main(){ float s=position.y/h; vec3 p=position; p+=bend(s); p.y*=1.-slam*s*.42; p.y-=(1.-rise)*(h+1.5); vec4 q=modelMatrix*vec4(p,1.); w=q.xyz; k=uv; hh=s; gl_Position=projectionMatrix*viewMatrix*q; }`,
      fragmentShader: `varying vec3 w; varying vec2 k; varying float hh; uniform float glow; uniform vec3 L;
        void main(){ if(w.y<-.02) discard; vec3 n=normalize(cross(dFdx(w),dFdy(w))); vec3 v=normalize(cameraPosition-w); if(dot(n,v)<0.) n=-n; float f=pow(1.-max(dot(n,v),0.),2.); vec3 l=normalize(L-w);
        vec3 c=vec3(.020,.026,.036)+vec3(.10,.045,.13)*max(dot(n,l),0.)*(.4+glow); c+=vec3(.30,.17,.55)*f*(.45+glow*.5);
        float side=abs(fract(k.x+.0)-.5); vec2 q=vec2((side-.36)*9.,fract(k.y*26.)-.5); float r=length(q*vec2(1.,1.1)); c=mix(c,vec3(.34,.20,.40)*(.35+.65*max(dot(n,v),0.)),smoothstep(.36,.30,r)*(1.-smoothstep(.20,.14,r)*.75)*(1.-hh)*.9);
        c+=vec3(.05,.12,.14)*pow(max(dot(reflect(-v,n),vec3(0.,1.,0.)),0.),12.); float d=length(cameraPosition-w); c=mix(c,vec3(.06,.05,.10),1.-exp(-d*.010)); gl_FragColor=vec4(pow(c,vec3(.80))*.98,1.);
        }` })); m.position.set(x, 0, z); m.frustumCulled = false; scene.add(m); return { m, u, ph }; };
  [[-9, -27, 9, .85, .3], [8.5, -29, 10, .9, 1.9], [-5, -33, 7.5, .7, 3.1], [14, -34, 12, 1, 4.4], [-16, -36, 12.5, 1, 5.2], [4, -21, 5, .5, 2.5]].forEach(a => tent.push(mk(...a)));
  const hero = mk(5.6, -1.5, 13, 1.05, .9); hero.u.rise.value = 0; let heroT = -1;

  // wardrobe door
  const door = new T.Group(); door.position.set(0, 3.2, 14); scene.add(door);
  const wood = (mir) => { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#4a2c19'; x.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(${rnd() > .5 ? '20,9,4' : '150,96,52'},${rnd() * .16})`; x.lineWidth = 1 + rnd() * 2; const X = rnd() * 512, a = rnd() * 9; x.beginPath(); x.moveTo(X, 0); x.bezierCurveTo(X + a, 340, X - a, 680, X + a * .5, 1024); x.stroke(); }
    const box = (X, Y, w, h) => { x.fillStyle = 'rgba(12,5,2,.42)'; x.fillRect(X, Y, w, h); x.lineWidth = 9; x.strokeStyle = 'rgba(8,3,1,.75)'; x.strokeRect(X, Y, w, h); x.lineWidth = 3; x.strokeStyle = 'rgba(214,158,84,.6)'; x.strokeRect(X + 11, Y + 11, w - 22, h - 22); };
    box(58, 60, 396, 520); box(58, 640, 396, 320); if (mir) { x.translate(512, 0); x.scale(-1, 1); }
    x.strokeStyle = '#d9a441'; x.fillStyle = '#e8bd63'; x.lineWidth = 3; const st = (X, Y, r, n = 4) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const R_ = i % 2 ? r * .28 : r, a = i / n * Math.PI - Math.PI / 2; x.lineTo(X + Math.cos(a) * R_, Y + Math.sin(a) * R_); } x.closePath(); x.fill(); };
    for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(512, 320, 120 + k * 62, Math.PI * .5, Math.PI * 1.5); x.stroke(); }
    [[470, 178, 26], [366, 232, 17], [300, 330, 30], [352, 448, 15], [440, 500, 22], [240, 190, 13], [200, 420, 14], [140, 300, 18]].forEach(a => st(...a)); st(256, 800, 74, 8); x.beginPath(); x.arc(256, 800, 104, 0, 7); x.stroke();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const leaf = (s) => { const piv = new T.Group(); piv.position.x = s * 2.5; const side = new T.MeshStandardMaterial({ color: 0x2b170c, roughness: .8 }); const m = new T.Mesh(new T.BoxGeometry(2.5, 5.6, .18), [side, side, side, side, new T.MeshStandardMaterial({ map: wood(s > 0), roughness: .55 }), side]); m.position.x = -s * 1.25; piv.add(m);
    const k = new T.Mesh(new T.TorusGeometry(.2, .035, 10, 28), gold); k.position.set(-s * 2.22, -.1, .16); piv.add(k); door.add(piv); return piv; };
  const lf = leaf(-1), rt = leaf(1); const wall = new T.MeshStandardMaterial({ color: 0x120c10, roughness: 1 });
  [[-13.2, 0, 21.2, 40], [13.2, 0, 21.2, 40], [0, 9.0, 5.4, 12], [0, -9.0, 5.4, 12]].forEach(([x, y, w, h]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), wall); m.position.set(x, y, .05); door.add(m); });
  const fr = new T.MeshStandardMaterial({ map: wood(false), color: 0xb08a6a, roughness: .6 }); [[-2.78, 0, .56, 6.7], [2.78, 0, .56, 6.7], [0, 3.1, 6.1, .6], [0, -3.1, 6.1, .6]].forEach(([x, y, w, h]) => { const m = new T.Mesh(new T.BoxGeometry(w, h, .4), fr); m.position.set(x, y, .1); door.add(m); });
  const candle = new T.PointLight(0xffb36b, 170, 40, 2); candle.position.set(-2.5, 4.6, 20.5); scene.add(candle); const cold = new T.PointLight(0x7fc8ff, 0, 20, 2); cold.position.set(0, 3, 12); scene.add(cold);
  scene.add(new T.AmbientLight(0x31404f, 1.1)); const moon = new T.DirectionalLight(0xbfdcff, .9); moon.position.set(-4, 8, 6); scene.add(moon);

  // painted frames shown through the same renderer: depth parallax, light, weather and dissolves
  const blank = new T.Texture(); const FU = { t: U.t, A: { value: blank }, dA: { value: blank }, B: { value: blank }, dB: { value: blank }, kA: { value: 0 }, kB: { value: 0 }, tA: { value: 0 }, tB: { value: 0 }, mixv: { value: 0 }, alpha: { value: 0 }, dark: { value: 0 }, asp: { value: 1.78 } };
  const film = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: FU, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 u; uniform sampler2D A,dA,B,dB; uniform float t,kA,kB,tA,tB,mixv,alpha,dark,asp; ${GLSL}
    float flakes(vec2 p,float s,vec2 v,float dens){ float o=0.; for(int i=0;i<3;i++){ float f=float(i)+1.; vec2 q=p*s*f+v*t*f*.6+f*17.; vec2 c=floor(q),r=fract(q)-.5; float h=hash(c+f*3.1); r+=vec2(sin(t+h*40.),cos(t*.8+h*50.))*.22; o+=step(1.-dens,h)*smoothstep(.10/f+.03,.0,length(r))*(.5+.5*h); } return o; }
    vec3 shot(sampler2D I,sampler2D Dp,float k,float s,vec2 u){ vec2 c=vec2(.5); float z=1.; vec2 m=vec2(0.);
      if(k<1.5){ z=1.018-.0014*s; c=vec2(.40+.02*s,.5); m=vec2(-.010+.0018*s,.004-.0004*s); }
      else if(k<2.5){ z=1.+.010*s; c=vec2(.5,.45); m=vec2(0.,.020-.006*s); }
      else if(k<3.5){ z=1.+.022*s; c=vec2(.5,.66); m=vec2(sin(s*.9)*.012,.018-.006*s); }
      else if(k<4.5){ z=1.+.010*s; c=vec2(.505,1.); m=vec2(-.02+.008*s,0.); }
      else { z=1.10-.014*s; c=vec2(.535,.52); m=vec2(.018-.005*s,-.012+.003*s); }
      vec2 a=u-.5; if(asp>1.7778) a.x*=asp/1.7778; else a.y*=1.7778/asp; vec2 p=(a)/z+c+(vec2(.5)-c)/z; 
      if(k>2.5&&k<3.5){ float w=abs(p.x-.5); p.y+=sin(s*2.6+w*2.)*pow(w,1.6)*.075*smoothstep(.38,.55,p.y); }
      if(k>3.5&&k<4.5) p+=vec2(sin(p.y*22.+t*1.3),cos(p.x*19.+t*1.1))*.0016;
      if(k>4.5){ float sea=smoothstep(.24,.05,p.y); p.y+=sin(p.x*16.+t*1.5)*.006*sea; p.x+=sin(p.y*30.+t)*.003*sea; float cl=smoothstep(.35,.6,p.y); p+=vec2(sin(p.y*9.+t*.35),cos(p.x*8.+t*.3))*.0028*cl; }
      if(k<1.5){ float sea=smoothstep(.36,.46,p.x)*smoothstep(.52,.40,p.y); p.x+=sin(p.y*70.+t*1.7)*.0016*sea; p.y+=sin(p.x*40.+t*1.2)*.0020*sea; }
      float d=texture2D(Dp,p).r; vec2 q=p+m*(d-.35); d=texture2D(Dp,q).r; q=p+m*(d-.35)*1.6; vec2 ov=max(abs(q-.5)-.5,0.); float od=max(ov.x,ov.y); q=1.-abs(1.-abs(q)); q=clamp(q,.002,.998); vec3 C=texture2D(I,q).rgb; if(od>0.){ float r=.004+od*.16; vec3 S=C; for(int i=0;i<16;i++){ float f=float(i)+.5, an=f*2.39996; S+=texture2D(I,clamp(q+vec2(cos(an),sin(an)*1.78)*r*sqrt(f/16.),.002,.998)).rgb; } C=mix(C,S/17.,smoothstep(0.,.02,od))*mix(1.,.42,smoothstep(0.,.16,od)); } float lum=dot(C,vec3(.3,.55,.15));
      float warm=smoothstep(.10,.45,C.r-C.b);
      if(k<1.5){ C*=1.+warm*.28*(noise(vec2(t*7.,q.x*3.))-.35); float kd=length((q-vec2(.36,.64))*vec2(1.78,1.)); C+=vec3(1.,.66,.22)*exp(-kd*kd*34.)*(.16+.10*sin(t*3.1)); C+=vec3(.42,.20,.95)*smoothstep(.55,1.05,q.x)*(.10+.09*sin(t*1.3)); C+=vec3(1.,.8,.4)*flakes((q-vec2(.3,.2))*vec2(1.78,1.),9.,vec2(-.2,-.5),.16)*exp(-kd*5.)*.9; }
      else if(k<2.5){ C*=1.+warm*.55*(noise(vec2(t*9.+floor(q.x*16.)*7.,floor(q.y*9.)))-.4); C+=vec3(.75,.85,1.)*flakes(u*vec2(asp,1.),7.,vec2(.35,.9),.32)*.5; C*=.97+.12*smoothstep(.985,1.,noise(vec2(t*5.,2.))); }
      else if(k<3.5){ C*=1.+warm*(.22+.20*sin(s*2.6+1.)); C+=C*smoothstep(.6,.95,lum)*.45; C+=vec3(1.,.62,.20)*flakes(u*vec2(asp,1.),8.,vec2(.15,1.3),.22)*.9; }
      else if(k<4.5){ float ca=pow(.5+.5*sin((q.x*24.+sin(q.y*16.+t)*1.6)+t*.8),6.)*pow(.5+.5*sin(q.y*18.+sin(q.x*14.-t)*1.8),4.); C+=vec3(.05,.22,.24)*ca*smoothstep(.75,.1,q.y); float gt=length((q-vec2(.512,.34))*vec2(2.6,1.)); C+=vec3(.46,.20,1.)*exp(-gt*gt*9.)*(.10+.085*s)*(1.+.25*sin(t*5.)); float ry=pow(max(0.,sin((q.x-.52)*30./(1.35-q.y)+t*.3)),5.); C+=vec3(.10,.32,.34)*ry*smoothstep(.35,1.,q.y)*.6; C+=vec3(.6,.95,1.)*flakes(u*vec2(asp,1.),6.,vec2(.05,-.55),.12)*.55; }
      else { float vio=smoothstep(.08,.4,max(C.b,C.r)-C.g*1.05); float ey=smoothstep(.42,.75,max(C.r,C.b))*smoothstep(.21,.12,length((q-vec2(.54,.59))*vec2(1.5,1.))); C+=C*ey*(1.6+1.4*sin(t*1.8+floor(q.x*30.)*2.3)); float fl=smoothstep(.86,.97,noise(vec2(t*3.2,4.)))*noise(vec2(t*31.,1.)); C+=vec3(.42,.30,.85)*fl*(.35+lum)*smoothstep(.2,.7,q.y); float fg=fbm(q*vec2(3.,5.)+vec2(t*.06,0.)); C=mix(C,vec3(.13,.10,.24),fg*.45*smoothstep(.75,.25,q.y)*smoothstep(.02,.25,q.y)*.8); C+=vec3(.5,.5,.7)*flakes(u*vec2(asp,1.)+vec2(u.y*.4,0.),10.,vec2(-.6,3.4),.22)*.28; }
      return C; }
    void main(){ if(alpha<.001) discard; float n=fbm(u*vec2(asp,1.)*4.+2.)*.75+.13; float m=smoothstep(n-.09,n+.09,mixv*1.18-.09); vec3 c; if(m<=.001) c=shot(A,dA,kA,tA,u); else if(m>=.999) c=shot(B,dB,kB,tB,u); else c=mix(shot(A,dA,kA,tA,u),shot(B,dB,kB,tB,u),m); c+=vec3(1.,.80,.50)*m*(1.-m)*3.2;
      float e=smoothstep(n-.09,n+.09,alpha*1.18-.09); vec2 v=u-.5; c*=1.-dot(v,v)*.95; c*=1.-dark; c+=(hash(u*900.+t)-.5)*.022*(1.-dark); c+=vec3(.75,.55,1.)*e*(1.-e)*2.4; gl_FragColor=vec4(c,e); }` }));
  film.renderOrder = 999; film.frustumCulled = false; film.visible = false; scene.add(film);
  const tex = {}; const load = src => { const t_ = new T.Texture(), im = new Image(); t_.minFilter = t_.magFilter = T.LinearFilter; t_.generateMipmaps = false; im.onload = () => { t_.image = im; t_.needsUpdate = true; renderer.initTexture(t_); }; im.src = src; return t_; };
  build.film = o => { film.visible = !!o && o.alpha > 0; if (!film.visible) return; const g_ = n => { if (!tex[n]) tex[n] = [load(FILM[n].img), load(FILM[n].depth)]; return tex[n]; }, id = { brag: 1, arena: 2, samruk: 3, city: 4, giant: 5 }; const a = g_(o.a), b = g_(o.b || o.a); FU.A.value = a[0]; FU.dA.value = a[1]; FU.B.value = b[0]; FU.dB.value = b[1]; FU.kA.value = id[o.a]; FU.kB.value = id[o.b || o.a]; FU.tA.value = o.ta; FU.tB.value = o.tb || 0; FU.mixv.value = o.mix || 0; FU.alpha.value = o.alpha; FU.dark.value = o.dark || 0; FU.asp.value = W / H; };
  build.warm = () => Object.keys(window.FILM || {}).forEach(n => { if (!tex[n]) tex[n] = [load(FILM[n].img), load(FILM[n].depth)]; });

  // d20
  const ig = new T.IcosahedronGeometry(1, 0), at = document.createElement('canvas'); at.width = at.height = 1024; const ax = at.getContext('2d'), uv = ig.getAttribute('uv'), pp = ig.getAttribute('position'); const faces = [];
  for (let f = 0; f < 20; f++) { const cx = (f % 5 + .5) * 204.8, cy = (Math.floor(f / 5) + .5) * 256; ax.fillStyle = '#15364a'; ax.fillRect(cx - 103, cy - 128, 206, 256); const tri = [[0, -100], [87, 50], [-87, 50]];
    ax.strokeStyle = '#d9a441'; ax.lineWidth = 9; ax.beginPath(); tri.forEach(([a, b]) => ax.lineTo(cx + a, cy + b)); ax.closePath(); ax.stroke(); ax.fillStyle = '#fbe7b2'; ax.font = '700 62px Georgia'; ax.textAlign = 'center'; ax.textBaseline = 'middle'; ax.fillText(f + 1, cx, cy + 4); if (f === 5 || f === 8) ax.fillRect(cx - 14, cy + 33, 28, 4);
    const v = [0, 1, 2].map(k => V().fromBufferAttribute(pp, f * 3 + k)), n = v[0].clone().add(v[1]).add(v[2]).normalize(); const c = v[0].clone().add(v[1]).add(v[2]).divideScalar(3), up = v[0].clone().sub(c).normalize(); faces.push({ n, up });
    [0, 2, 1].forEach((ti, k) => { const [a, b] = tri[ti]; uv.setXY(f * 3 + k, (cx + a) / 1024, 1 - (cy + b) / 1024); }); }
  const dt = new T.CanvasTexture(at); dt.colorSpace = T.SRGBColorSpace; const dm = new T.Mesh(ig, new T.MeshStandardMaterial({ map: dt, roughness: .35, metalness: .25, envMap: env, envMapIntensity: .8, emissive: 0x15364a, emissiveIntensity: .35, flatShading: true })); dm.visible = false; dm.scale.setScalar(.95); camera.add(dm); dm.position.set(0, -.1, -6);
  die = { m: dm, faces, t: -1, n: 1, res: null };

  function strike(side = 1) { hero.m.position.x = 5.6 * side; hero.u.ph.value = side > 0 ? .9 : 4; heroT = 0; }
  build.strike = strike;
  return (dt_) => { // per-frame update
    U.t.value = time; ['suck', 'aurora', 'glow', 'eye', 'broken'].forEach(k => U[k].value = S[k]); U.look.value.set(Math.sin(time * .5) * .9 * (.4 + .6 * Math.sin(time * .17)), Math.cos(time * .37) * .6);
    const b = S.broken, e = b * b * (3 - 2 * b); lan.rotation.y = Math.sin(time * .32) * .42 * (1 - e) + (S.asm < 6.99 ? 0 : 0); lan.rotation.z = Math.sin(time * .5) * .03; lan.position.y = LANT.y + Math.sin(time * .6) * .25;
    pieces.forEach((p, i) => { const k = Math.max(0, Math.min(1, S.asm - i)), f = 1 - k, g = f * f * (3 - 2 * f), out = e * (3.4 + p.s * 2.4) + g * 30; p.h.visible = k > .002; p.h.position.copy(p.c).addScaledVector(p.d, out); if (g) p.h.position.y += Math.sin(g * 3.1) * 3; p.h.position.y += e * (p.s * 3 + Math.sin(time + i) * .2); p.h.rotation.set(e * p.s * 2.4 + g * 5, g * 7 + e * (time * .15 * (p.s + .4)), e * (1 + p.s) * .7 + g * 3); });
    if (waveT >= 0) { waveT += dt_; const w = waveT / 1.5; wave.scale.setScalar(3 + 62 * Math.pow(w, .6)); wave.material.opacity = Math.max(0, 1 - w) * 1.2; if (w > 1) { waveT = -1; wave.material.opacity = 0; } }
    if (build.key != null) { const u = build.key, z = 1 - Math.pow(1 - u, 2.2); fly.visible = true; const end = lan.localToWorld(V(-1.5, .1, .28)), st = V(-7.5, 2.0, -13.5), md = V(-6.5, 9.4, -19); fly.position.copy(st).multiplyScalar((1 - z) * (1 - z)).addScaledVector(md, 2 * z * (1 - z)).addScaledVector(end, z * z); fly.rotation.set((1 - z) * 2.5, (1 - z) * 12.6, (1 - z) * 1.6 + lan.rotation.z); kg.material.opacity = .35 + .3 * (1 - z); } else fly.visible = false;
    pearl.scale.setScalar(Math.max(.001, 1 - e)); const pu = 1 + .06 * Math.sin(time * 1.9); halo.scale.setScalar((7 + 8 * S.glow) * pu); halo.material.opacity = (.25 + .75 * S.glow) * (1 - e); sun.material.opacity = Math.sin(Math.min(1, b * 1.02) * Math.PI) * 1 + e * .22; sun.scale.setScalar(6 + 26 * Math.sin(b * Math.PI) + 8 * e);
    tent.forEach((x, i) => { x.u.rise.value = Math.max(0, Math.min(1, S.rise * 1.25 - i * .05)); x.m.visible = S.rise > .01; });
    if (heroT >= 0) { heroT += dt_; const a = heroT; hero.u.rise.value = a < .55 ? Math.sin(a / .55 * Math.PI / 2) : a < 1.3 ? 1 : Math.max(0, 1 - (a - 1.3) / .7); hero.u.slam.value = a < .55 ? -.18 * (a / .55) : a < .8 ? -.18 + 1.18 * Math.pow((a - .55) / .25, 2) : Math.max(0, 1 - (a - 1.0) / 1); if (a > .78 && a - dt_ <= .78) jolt = 1; if (a > 2) heroT = -1; hero.m.visible = true; } else hero.m.visible = false;
    doorT += Math.max(-dt_ * .5, Math.min(dt_ * .42, doorG - doorT)); const o = doorT * doorT * (3 - 2 * doorT); lf.rotation.y = o * 1.9; rt.rotation.y = -o * 1.9; cold.intensity = 6 + o * 60; candle.intensity = 170 + Math.sin(time * 9) * 10 + Math.sin(time * 23) * 3; door.visible = camP.z > 12;
    if (die.t >= 0) { die.t += dt_; const D = 1.25, a = Math.min(1, die.t / D), k = Math.pow(1 - a, 2.2); dm.quaternion.setFromEuler(new T.Euler(k * die.sx, k * die.sy, k * die.sz)).multiply(die.q); dm.position.set(k * 5 * die.dir, -.1 + Math.abs(Math.sin(a * 9)) * k * 2.4, -6 + k * 1.5); if (die.t > D && die.res) { const r = die.res; die.res = null; r(die.n); } if (die.t > D + .75) { die.t = -1; dm.visible = false; } }
  };
}
let upd = null, slow = 0, cnt = 0, acc = 0;
function size() { W = innerWidth; H = innerHeight; camera.aspect = W / H; if (renderer) { const pr = Math.min(devicePixelRatio || 1, 1.25) * q; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); U.px.value = Math.max(1, H / 900) * pr; } }
function step(dt) { dt = Math.min(dt, .1); time += dt;
  for (const k in S) { const d = G[k] - S[k], m = SPEED[k] * dt; S[k] += Math.abs(d) < m ? d : Math.sign(d) * m; }
  const e = 1 - Math.exp(-dt * 1.5); camP.lerp(camT.p, e); camL.lerp(camT.l, e); let f = camT.f; if (camera.aspect < 1.5) f = 2 * Math.atan(Math.tan(f * deg / 2) * 1.5 / camera.aspect) / deg; camF += (Math.min(f, 95) - camF) * e; camera.fov = camF;
  jolt = Math.max(0, jolt - dt * 2.2); const j = jolt * jolt * .5; camera.position.set(camP.x + Math.sin(time * .31) * .12 + Math.sin(time * 71) * j, camP.y + Math.sin(time * .47) * .07 + Math.cos(time * 63) * j, camP.z); camera.lookAt(camL); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); if (upd) { upd(dt); if (!(fr++ % skip)) renderer.render(scene, camera); } onFrame.forEach(fn => fn(time, dt)); }
let last = 0, run = true, skip = 1, fr = 0;
function loop(now) { if (run) { requestAnimationFrame(loop); const dt = (now - last) / 1000; last = now; if (dt < .5) { acc += dt; if (++cnt === 45) { const a = acc / 45; if (a > .036 && q > .4 && renderer) { q *= .75; size(); } else if (a > .09 && renderer) skip = 3; cnt = 0; acc = 0; } } step(dt); } }
const tmp = V();
return {
  S, G, CAMS, domeAt, step, stop() { run = false; }, get time() { return time; },
  init(canvas) { try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; upd = build(canvas); } catch (e) { console.warn('3D is off', e); renderer = null; upd = null; document.body.classList.add('no3d'); } size(); addEventListener('resize', size); requestAnimationFrame(t => { last = t; loop(t); }); },
  set(o) { Object.assign(G, o); }, jump(o) { Object.assign(G, o); Object.assign(S, o); },
  cam(n, now) { camT = CAMS[n]; if (now) { camP.copy(camT.p); camL.copy(camT.l); camF = camT.f; } },
  door(open, now) { doorG = open ? 1 : 0; if (now) doorT = doorG; },
  strike(side) { if (upd) build.strike(side); else jolt = 1; },
  roll(n) { if (!upd) return Promise.resolve(n); return new Promise(res => { const f = die.faces[n - 1]; const z = f.n.clone(), y = f.up.clone(), x = y.clone().cross(z); const m = new T.Matrix4().makeBasis(x, y, z).transpose(); die.q = new T.Quaternion().setFromRotationMatrix(m); const r = () => (Math.random() > .5 ? 1 : -1) * (9 + Math.random() * 7); die.sx = r(); die.sy = r(); die.sz = r() * .4; die.dir = Math.random() > .5 ? 1 : -1; die.n = n; die.t = 0; die.res = res; die.m.visible = true; }); },
  project(v) { tmp.copy(v).project(camera); return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, on: tmp.z < 1 }; },
  film(o) { if (upd) build.film(o); }, warm() { if (upd) build.warm(); }, pulse() { if (upd) build.pulse(); else jolt = 1; }, key(u) { build.key = u; }, piece(i) { return upd ? build.piece(i) : null; }, get on() { return !!upd; },
  onFrame(f) { onFrame.push(f); }
};
})();
