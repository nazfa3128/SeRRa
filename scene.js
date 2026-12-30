/* Model 3D SK Ru Rendang. Semua bangunan dijana oleh kod ini, tiada fail video atau model 3D.
   Paksi: +z = utara (padang), -x = timur (Blok I dan J). 1 unit = lebih kurang 1 meter. */
import * as THREE from 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.module.min.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* ---------- sudut kamera: [jarak, dongak, pusing, sasaran x, y, z] ---------- */
const HERO = [
  [178, .17, -.60, -10, 13, -10], [140, .15, -.30, -4, 12, -14], [148, .19, .14, -34, 12, -12],
  [175, .27, .40, -34, 9, -4], [205, .24, .0, -14, 10, 4], [196, .20, -.36, -10, 12, -2],
];
const TOUR = [
  [72, .13, -.42, 8, 8, -32], [66, .15, -1.02, 40, 7, -10], [78, .30, -.80, 56, 5, 22],
  [96, .16, .50, -84, 9, -6], [118, .20, -.22, 26, 8, 44],
];

export async function start(stage, { hero, tour, calm }) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), HAZE = '#dfe3dc';
  scene.fog = new THREE.Fog(HAZE, 190, 820);
  const camera = new THREE.PerspectiveCamera(33, 1, 2, 3600);
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]);

  /* ---------- cahaya dan langit ---------- */
  scene.add(new THREE.HemisphereLight('#dcebff', '#9a9a72', 1.7));
  const sun = new THREE.DirectionalLight('#ffe2b8', 3.6);
  sun.position.set(-250, 185, 190); sun.target.position.set(-25, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 150, bottom: -150, near: 20, far: 700 });
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .3;
  scene.add(sun, sun.target);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1900, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.90,.89,.83),vec3(.42,.62,.82),pow(clamp(n.y*2.2,0.,1.),.7));c+=vec3(.16,.10,.02)*pow(max(dot(n,normalize(vec3(-250.,120.,190.))),0.),6.);gl_FragColor=vec4(c,1.);}',
  })));

  /* ---------- satu mesh untuk semua bangunan (warna dalam vertex) ---------- */
  const mk = () => ({ p: [], n: [], c: [], u: [] }), solid = mk(), glass = mk();
  const UB = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), T = new THREE.Matrix4(), tmp = new THREE.Vector3(), N3 = new THREE.Matrix3(), colr = new THREE.Color();
  let G = new THREE.Matrix4();
  const at = (x, y, z, ry, fn) => { const old = G; G = G.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(); G = old; };
  function add(b, geo, color, local, uvx = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    T.multiplyMatrices(G, local); N3.getNormalMatrix(T); colr.set(color);
    for (let i = 0; i < P.count; i++) {
      tmp.fromBufferAttribute(P, i).applyMatrix4(T); b.p.push(tmp.x, tmp.y, tmp.z);
      tmp.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); b.n.push(tmp.x, tmp.y, tmp.z);
      b.c.push(colr.r, colr.g, colr.b); b.u.push(U ? U.getX(i) * uvx : 0, U ? U.getY(i) : 0);
    }
  }
  const S = (w, h, d, x, y, z) => new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y + h / 2, z);
  const box = (w, h, d, c, x = 0, y = 0, z = 0) => add(solid, UB, c, S(w, h, d, x, y, z));
  const win = (w, h, x, y, z, d = .14) => add(glass, UB, '#fff', S(w, h, d, x, y - h / 2, z), w / 3.4);
  const cyl = (r, R, h, c, x, y, z, s = 8) => add(solid, new THREE.CylinderGeometry(r, R, h, s), c, new THREE.Matrix4().setPosition(x, y + h / 2, z));
  const area = (x0, z0, x1, z1, y, c) => box(x1 - x0, .12, z1 - z0, c, (x0 + x1) / 2, y - .06, (z0 + z1) / 2);
  const mesh = (b, m, cast = true) => {
    const g = new THREE.BufferGeometry();
    for (const [k, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['color', b.c, 3], ['uv', b.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; scene.add(o); return o;
  };
  function roof(W, D, H, inset, c, end, x, y, z, ry = 0) {
    const a = W / 2, b = D / 2, r = Math.max(0, a - inset), V = { A: [-a, 0, b], B: [a, 0, b], C: [a, 0, -b], D: [-a, 0, -b], P: [-r, H, 0], Q: [r, H, 0] };
    const tri = (s, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...s].flatMap(k => V[k]), 3)); g.computeVertexNormals(); add(solid, g, col, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); };
    tri('ABQAQPCDPCPQ', c); tri('BCQDAP', end); tri('ADCACB', c);
  }
  // cantum bucu yang sama supaya daun kelihatan lembut
  const smooth = g => { const p = g.attributes.position, m = new Map(), v = [], ix = []; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)], k = a.map(n => n.toFixed(3)).join(); if (!m.has(k)) { m.set(k, v.length / 3); v.push(...a); } ix.push(m.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); o.setIndex(ix); return o; };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const sign = (w, h, map, x, y, z, ry = 0, clear = false) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, transparent: clear, alphaTest: clear ? .4 : 0, side: clear ? THREE.DoubleSide : THREE.FrontSide })); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; o.castShadow = clear; scene.add(o); return o; };

  const K = { white: '#f3efe6', pink: '#e9bfae', cream: '#efe3c8', yellow: '#e9b443', tan: '#cf9a70', maroon: '#8c4a43', red: '#94513f', grey: '#777d82', zinc: '#a9b0b4', blue: '#4f7bb0', green: '#7d9186', brown: '#6e4c3d', asphalt: '#6b6f73', paving: '#b89182', field: '#718f52', grass: '#7c9659', pad: '#c9c5b4', concrete: '#aeb1b0', palm: '#5d8a3e', trunk: '#80684f' };

  /* ---------- rupa bumi: tapak rata, cerun hutan di selatan, bukit di timur laut ---------- */
  function H(x, z) {
    const m = ss(4, 70, Math.hypot(Math.max(-172 - x, 0, x - 104), Math.max(-100 - z, 0, z - 96)));
    const w = Math.sin(x * .021) * Math.cos(z * .017 + 1) * 4 + Math.sin(x * .05 + z * .03) * 1.6;
    return m * (w + 30 * ss(-110, -230, z) * (1 + .3 * Math.sin(x * .012)) + 78 * Math.exp(-(((x + 350) / 150) ** 2) - ((z - 210) / 150) ** 2) - 12 * ss(100, 260, z) * ss(-260, -120, x) + 14 * ss(110, 240, x) + 46 * ss(420, 760, Math.hypot(x, z)) * (1 + .5 * Math.sin(x * .008 + z * .006)));
  }
  {
    const g = new THREE.PlaneGeometry(2000, 2000, 120, 120).rotateX(-Math.PI / 2), p = g.attributes.position, c = [], a = new THREE.Color('#86a35a'), b = new THREE.Color('#4f7440'), q = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = H(x, z); p.setY(i, h - .2); q.lerpColors(a, b, clamp(h / 26 + .2 * Math.sin(x * .07) * Math.cos(z * .06))); c.push(q.r, q.g, q.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); o.receiveShadow = true; scene.add(o);
  }

  /* ---------- kawasan, jalan, padang ---------- */
  area(-165, -95, 98, 92, 0, K.pad); area(-27, -28, 24, 44, .08, K.paving); area(-165, 47.5, -35, 92, .06, K.grass); area(-165, 18, -110, 46, .06, K.grass); area(-26, 46, 90, 90, .08, K.field);
  for (let i = 0; i < 8; i += 2) area(-20 + i * 13, 49, -7 + i * 13, 85, .11, '#7d9b5c');
  area(-82, -30, -36, -15, .08, K.grass); area(-82, 18, -36, 44, .07, K.grass); area(28, -24, 98, -16, .07, K.grass); area(28, 20, 98, 25, .07, K.grass);
  area(-34.5, -64, -27.5, 94, .10, K.asphalt); area(-34.5, -64, 6, -56, .11, K.asphalt); area(0, -82, 38, -66, .09, K.asphalt);
  area(-150, 2, -30, 16, .09, K.asphalt); area(-150, -42, -108, -30, .09, K.asphalt); area(-162, -42, -150, 16, .10, K.asphalt);
  for (const x of [-20, 32, 84]) box(.4, .04, 36, '#fff', x, .15, 67); for (const z of [49, 85]) box(104, .04, .4, '#fff', 32, .15, z);
  add(solid, new THREE.TorusGeometry(7, .2, 4, 40), '#fff', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(32, .15, 67));
  for (const x of [-20, 84]) { for (const s of [-3.6, 3.6]) box(.25, 2.4, .25, '#fff', x, .1, 67 + s); box(.25, .25, 7.4, '#fff', x, 2.4, 67); }
  cyl(11, 11, .3, K.asphalt, -55, -.05, 9, 40); cyl(6, 6, .55, K.grass, -55, 0, 9, 32); cyl(6.4, 6.4, .35, '#e8e8e4', -55, 0, 9, 32);
  for (let i = 0; i < 11; i++) { box(.18, .03, 3, '#fff', -31, .18, -50 + i * 13); }
  for (let i = 0; i < 9; i++) { const x = -144 + i * 4.2; box(.14, .03, 4.6, '#fff', x, .16, -36); if (i % 3 !== 1) at(x + 2.1, .12, -36, 0, () => { box(1.8, .75, 4.1, ['#b9c1c8', '#7d2226', '#e9e9e6', '#24405f'][i % 4], 0, .3, 0); box(1.6, .6, 2.1, '#26313a', 0, 1, -.2); }); }

  /* ---------- blok sekolah ---------- */
  function block({ x, z, len, d, cor, side, floors, fh = 3.6, wall, col = K.white, rf, hip, pitch, end }) {
    at(x, 0, z, 0, () => {
      const zc = side * cor / 2, D = d + cor, top = floors * fh, n = Math.round(len / 4.6), ez = side * (d / 2 + cor - .25);
      for (let k = 0; k < floors; k++) {
        const y = k * fh; box(len + .6, .35, D + .5, K.white, 0, y, zc); box(len, fh - .35, d, wall, 0, y + .35, 0);
        for (const s of [1, -1]) win(len * .92, 1.7, 0, y + fh * .6, s * (d / 2 + .07));
        for (let i = 0; i < n; i++) box(1, 2.2, .2, K.brown, -len / 2 + (i + .5) * len / n + 1.4, y + .35, side * (d / 2 + .1));
        for (let i = 0; i <= n; i++) box(.42, fh - .35, .42, col, -len / 2 + i * len / n, y + .35, ez);
        if (k) box(len + .4, 1.05, .25, col === K.white ? wall : col, 0, y + .35, ez);
      }
      box(len + .6, .35, D + .5, K.white, 0, top, zc);
      const RD = D + 2.6; roof(len + 2.6, RD, pitch * RD, hip ? RD / 2 : 0, rf, hip ? rf : end || wall, 0, top + .35, zc);
    });
  }
  block({ x: 16, z: -36, len: 74, d: 10, cor: 3.2, side: 1, floors: 2, wall: K.pink, rf: K.grey, pitch: .24 });
  block({ x: 54, z: -6.5, len: 66, d: 11, cor: 3, side: -1, floors: 2, fh: 4, wall: K.pink, rf: K.grey, pitch: .34 });
  block({ x: 61, z: 32, len: 62, d: 10, cor: 2.6, side: -1, floors: 1, fh: 4.2, wall: K.yellow, col: K.maroon, rf: K.zinc, pitch: .3 });
  block({ x: -104, z: -6, len: 76, d: 12, cor: 3, side: -1, floors: 3, wall: K.cream, rf: K.red, hip: 1, pitch: .3 });
  block({ x: -72, z: -40, len: 68, d: 11, cor: 3.2, side: 1, floors: 4, wall: K.cream, rf: K.red, pitch: .42, end: K.maroon });
  // Blok A: anjung. Jejantas A ke B di tingkat dua, pentas di bawahnya
  box(11, 7.6, 5, K.white, 0, 0, -28.6); win(8, 2, 0, 5, -26.05); box(13, .5, 6.4, K.white, 0, 7.6, -28.4);
  box(4.4, .4, 15, K.white, 30, 3.8, -21.5); for (const s of [-2.1, 2.1]) { box(.2, 1.1, 15, K.pink, 30 + s, 4.2, -21.5); for (const z of [-27, -21.5, -16]) box(.45, 7, .45, K.pink, 30 + s, 0, z); } box(5.6, .3, 15.5, K.grey, 30, 7, -21.5);
  box(5, .6, 9, K.white, 25.5, .1, -21.5);
  // Blok I: beranda, sayap tengah, awning
  at(-104, 0, -6, 0, () => {
    for (const x of [17.5, 26.5]) for (const z of [7, 12]) box(1.1, 5.6, 1.1, K.white, x, 0, z); roof(8.5, 12, 4.2, 0, K.red, K.brown, 22, 5.6, 9, Math.PI / 2);
    box(8, 10.8, 1.6, K.white, 0, 0, 6.6); win(5, 7, 0, 6, 7.45); roof(6, 9.6, 3.4, 0, K.red, K.cream, 0, 11.1, 6, Math.PI / 2);
    for (let k = 0; k < 3; k++) box(70, .16, 1, K.red, 0, k * 3.6 + 3.2, 6.5);
  });
  function house(x, z, w, d, h, wall, rf, hip, pitch, ry = 0, y = 0) {
    at(x, y, z, ry, () => { box(w + .8, .4, d + .8, K.white, 0, -1.5, 0); box(w, h + 1, d, wall, 0, -1, 0); for (const s of [1, -1]) win(w * .8, 1.3, 0, h * .55, s * (d / 2 + .07)); const D = d + 2.2; roof(w + 2.2, D, pitch * D, hip ? D / 2 : 0, rf, hip ? rf : wall, 0, h, 0); });
  }
  at(56.5, 0, 13, 0, () => { box(20, .4, 16, K.white); for (const x of [-9, -3, 3, 9]) for (const z of [-7, 7]) box(.55, 4, .55, x % 2 ? K.maroon : K.white, x, .4, z); box(6, 4, 13, K.maroon, -6, .4, 0); for (let i = 0; i < 6; i++) box(3.4, .75, 1.1, K.concrete, 1 + (i % 2) * 5, .4, -4.5 + (i >> 1) * 4.5); roof(21, 17, 4.6, 0, K.green, K.maroon, 0, 4.4, 0); });
  house(81, 13, 15, 13, 4.2, K.tan, K.grey, 1, .3); house(42, -54, 18, 10, 3.8, '#dccac3', K.red, 1, .3);
  house(58, -74, 20, 9, 3.8, K.yellow, K.blue, 0, .4); house(82, -82, 14, 9, 3.8, K.pink, K.blue, 0, .4, Math.PI / 2); house(-17, 38, 7, 6, 3.2, K.pink, K.red, 1, .42);
  for (let i = 0; i < 3; i++) { const x = -2 + i * 12; for (const a of [-4.6, 4.6]) for (const b of [-2.4, 2.4]) box(.4, 3, .4, K.white, x + a, .1, 37.5 + b); roof(11.5, 7, 2.6, 3.5, K.red, K.red, x, 3, 37.5); }
  // pagar dan pintu masuk
  for (const [x, w] of [[-101, 128], [-24, 6]]) box(w, 1.7, .4, K.pink, x, 0, 47); for (let i = 0; i < 17; i++) box(.7, 2.1, .7, K.maroon, -164 + i * 7.9, 0, 47);
  box(12, 2.4, .7, K.brown, -44, 0, 47.2);
  // wakaf, tangki air
  box(9.5, .5, 9.5, K.white, -19, 0, -22); for (let k = 0; k < 8; k++) box(.35, 2.8, .35, '#a887b8', -19 + 4 * Math.cos(k * .785), .5, -22 + 4 * Math.sin(k * .785)); add(solid, new THREE.ConeGeometry(6.4, 3, 8), K.red, new THREE.Matrix4().makeRotationY(.39).setPosition(-19, 4.8, -22));
  for (const [x, z] of [[-158, 24], [80, -32]]) { for (const a of [-2, 2]) for (const b of [-2, 2]) box(.4, 12, .4, K.concrete, x + a, 0, z + b); cyl(3.3, 3.3, 4.4, K.concrete, x, 12, z, 18); add(solid, new THREE.ConeGeometry(3.6, 1.4, 18), K.grey, new THREE.Matrix4().setPosition(x, 17.1, z)); }
  // rumah sekitar
  for (const [x, z, r] of [[-90, 124, .1], [-114, 132, .3], [-6, 122, 0], [16, 130, .2], [-136, 122, .1], [-78, 156, .4], [24, 160, .1], [52, 132, 0], [70, 158, .3], [-50, 172, .1], [128, 60, .2], [134, 10, .4]]) house(x, z, 12, 9, 3.4, rnd() < .5 ? K.cream : K.pink, rnd() < .6 ? K.red : K.brown, 1, .42, r, H(x, z));

  /* ---------- pokok ---------- */
  function palm(x, z, h) { cyl(.2, .32, h, K.trunk, x, 0, z, 6); for (let k = 0; k < 9; k++) { const m = new THREE.Matrix4().makeRotationY(k * .7 + x).multiply(new THREE.Matrix4().makeRotationZ(k % 2 ? -.55 : -.12)); m.setPosition(x, h, z); add(solid, new THREE.ConeGeometry(.75, 4.6, 3).rotateZ(-Math.PI / 2).scale(1, .16, 1).translate(2.2, 0, 0), K.palm, m); } }
  for (const [x, z, h] of [[-39, -24, 10], [-45, -17, 8], [-38, 21, 9], [-39, 34, 11], [-62, -17, 9], [-25, 41, 7], [-25, 28, 9], [-70, 22, 10], [-55, 24, 8]]) palm(x, z, h);
  const trees = [], want = small ? 1100 : 2000;
  for (let k = 0; k < 12000 && trees.length < want; k++) {
    const x = -470 + rnd() * 860, z = -330 + rnd() * 690; if (x > -172 && x < 104 && z > -100 && z < 98) continue;
    if (Math.abs(x + 31) < 9 && z > 0) continue; if (z > 90 && z < 215 && x > -215 && x < 125) continue; if (rnd() > (z < -95 ? 1 : .55)) continue;
    trees.push([x, H(x, z), z, 3.4 + rnd() * 3.2]);
  }
  [[-70, -22], [-58, -26], [-49, -21], [-76, -19], [-90, 30], [-75, 36], [-60, 34], [-46, 38], [-150, 25], [-135, 30], [94, -40], [95, -12], [95, 52], [95, 78], [-100, -62], [-80, -70], [-60, -80], [-140, -70], [-20, -48], [70, -50], [92, -70], [-110, 38], [-128, 41], [-112, -78], [-40, -84], [-10, -76], [20, -90], [34, -92]].forEach(([x, z], i) => trees.push([x, 0, z, 2.8 + (i % 4) * .6]));
  {
    const g = smooth(new THREE.IcosahedronGeometry(1, 1)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = 1 + .16 * Math.sin(x * 5 + y * 3) * Math.cos(z * 4 + y * 5); p.setXYZ(i, x * s, y * s, z * s); } g.computeVertexNormals();
    const leaf = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), trees.length), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .13, 1, 5), new THREE.MeshLambertMaterial({ color: K.trunk }), trees.length), q = new THREE.Object3D(), c = new THREE.Color(), pal = ['#617f49', '#507043', '#6f8b50', '#7a8f4e', '#46653f'];
    trees.forEach(([x, y, z, s], i) => { q.rotation.set(0, i, 0); q.position.set(x, y + s * 1.35, z); q.scale.set(s, s * (.85 + (i % 5) * .08), s); q.updateMatrix(); leaf.setMatrixAt(i, q.matrix); leaf.setColorAt(i, c.set(pal[(i * 7) % 5])); q.position.set(x, y + s * .4, z); q.updateMatrix(); trunk.setMatrixAt(i, q.matrix); });
    for (const o of [leaf, trunk]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
  }

  /* ---------- papan tanda, mercu tanda, mural, bendera ---------- */
  const F = '"Albert Sans",Arial,sans-serif', slab = 'Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif';
  sign(17, 1.05, tex(1024, 63, (g, w, h) => { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f63ac'; g.font = `800 46px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '4px'; g.fillText('SEKOLAH KEBANGSAAN RU RENDANG', w / 2, h / 2 + 1); }), 15, 4.5, -27.35);
  const letters = (g, s, cols, x, y, size) => { g.font = `900 ${size}px ${slab}`; let w = [...s].reduce((a, c) => a + g.measureText(c).width, 0); x -= w / 2; [...s].forEach((c, i) => { g.fillStyle = cols[i % cols.length]; g.fillText(c, x, y); x += g.measureText(c).width; }); };
  sign(10, 7.5, tex(512, 384, g => { g.fillStyle = '#26282b'; g.fillRect(60, 140, 392, 8); g.fillRect(60, 372, 392, 8); g.fillRect(70, 140, 8, 240); g.fillRect(434, 140, 8, 240); letters(g, 'We', ['#f0b51f'], 170, 128, 130); letters(g, '♥', ['#d8232e'], 345, 132, 140); letters(g, 'SeRRa', ['#d6569a', '#2c6fc4', '#f0b51f', '#f0b51f', '#1f9e98'], 256, 340, 165); }), -55, 4.2, 9, .35, true);
  sign(9, 3.6, tex(640, 256, g => { g.fillStyle = '#8d9296'; g.fillRect(12, 20, 8, 236); g.fillRect(620, 20, 8, 236); letters(g, 'SeRRa', ['#f0b51f', '#2c6fc4', '#d8232e', '#1f9e98', '#d6569a'], 190, 120, 104); letters(g, "D'♥KU", ['#f0b51f', '#f0b51f', '#d8232e', '#d8232e', '#2c6fc4'], 480, 120, 90); letters(g, 'Namamu Teratas', ['#d8232e', '#2c6fc4', '#e0a010', '#1f9e98'], 320, 200, 62); }), 21.3, 5.2, -21, -Math.PI / 2 + .35, true);
  sign(13.4, 7.4, tex(512, 288, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#6fb0de'); s.addColorStop(1, '#cfe6ee'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#5a9a58'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, 200 + 26 * Math.sin(x * .013)); g.lineTo(w, h); g.fill(); const c = ['#f2c14e', '#d8574a', '#4a78c4', '#e79ab8', '#fff']; for (let i = 0; i < 16; i++) { g.fillStyle = c[i % 5]; g.beginPath(); g.arc(24 + i * 31, 236 + 18 * Math.sin(i * 2), 11, 0, 7); g.fill(); } }), 20.6, 4.3, -6.5, -Math.PI / 2);
  sign(9.4, 3.6, tex(384, 148, (g, w, h) => { g.fillStyle = '#f0cf62'; g.fillRect(0, 0, w, h); ['#8d5a45', '#4a9a5b', '#4a86c4', '#c25a4a', '#8a63a8', '#e59a3a'].forEach((c, i) => { const x = 40 + i * 61; g.fillStyle = c; g.beginPath(); g.ellipse(x, h, 25, 66, 0, Math.PI, 0); g.fill(); g.fillStyle = '#dcae86'; g.beginPath(); g.arc(x, 66, 15, 0, 7); g.fill(); }); }), 29.9, 2.4, 32, -Math.PI / 2);
  const flags = [
    (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.fillRect(16, 16, w - 32, h - 32); g.fillStyle = '#fff'; g.beginPath(); g.arc(60, 32, 13, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(65, 32, 11, 0, 7); g.fill(); },
    (g, w, h) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#fff' : '#cc0001'; g.fillRect(0, i * h / 14, w, h / 14 + 1); } g.fillStyle = '#010066'; g.fillRect(0, 0, w / 2, h * 8 / 14); g.fillStyle = '#fc0'; g.beginPath(); g.arc(24, 18, 11, 0, 7); g.fill(); g.fillStyle = '#010066'; g.beginPath(); g.arc(28, 18, 9, 0, 7); g.fill(); g.fillStyle = '#fc0'; g.beginPath(); for (let k = 0; k < 28; k++) { const a = k * Math.PI / 14, r = k % 2 ? 4 : 9; g.lineTo(46 + r * Math.cos(a), 18 + r * Math.sin(a)); } g.fill(); },
    (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#7a3fa8'; g.fillRect(0, h / 2, w, h / 2); },
  ].map((d, i) => {
    const x = -11 + i * 4; cyl(.09, .13, 11, '#d9dcde', x, 0, -20, 6);
    const g = new THREE.PlaneGeometry(3.6, 1.8, 10, 1).translate(1.8, 0, 0), o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex(128, 64, d), side: THREE.DoubleSide })); o.position.set(x, 9.9, -20); scene.add(o); o.userData.b = g.attributes.position.array.slice(); return o;
  });
  mesh(solid, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const wt = tex(128, 64, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#7d95a3'); s.addColorStop(1, '#3f525f'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#efe9dc'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h); g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4); g.fillRect(0, 20, w, 2); }); wt.wrapS = THREE.RepeatWrapping;
  mesh(glass, new THREE.MeshLambertMaterial({ map: wt }), false);

  /* ---------- kamera ---------- */
  const cur = new Float64Array(6), goal = new Float64Array(6);
  function loop(t) { const n = HERO.length, f = ((t / 11) % n + n) % n, i = Math.floor(f), u = f - i, P = k => HERO[(i + k + n) % n]; for (let j = 0; j < 6; j++) { const a = P(-1)[j], b = P(0)[j], c = P(1)[j], d = P(2)[j]; goal[j] = .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); } }
  function tourAt(p) { p = clamp(p, 0, TOUR.length - 1); const i = Math.min(TOUR.length - 2, Math.floor(p)), u = calm ? Math.round(p - i) : ss(.12, .88, p - i); for (let j = 0; j < 6; j++) goal[j] = TOUR[i][j] + (TOUR[i + 1][j] - TOUR[i][j]) * u; goal[0] += Math.sin(u * Math.PI) * 26; goal[1] += Math.sin(u * Math.PI) * .12; }
  let W = 0, HH = 0, dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75), px = 0;
  function size() { const r = stage.querySelector('canvas').getBoundingClientRect(); W = r.width || innerWidth; HH = r.height || innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(W, HH, false); camera.aspect = W / HH; const wide = W > 760; camera.setViewOffset(W, HH, wide ? -.13 * W : 0, wide ? 0 : mode === 'hero' ? -.12 * HH : .12 * HH, W, HH); }
  function draw(t) {
    const k = clamp(1.45 / camera.aspect, 1, 3) ** .62, [d, e, a, x, y, z] = cur, A = a + px;
    camera.position.set(x + d * k * Math.cos(e) * Math.sin(A), y + d * k * Math.sin(e), z + d * k * Math.cos(e) * Math.cos(A)); camera.lookAt(x, y, z);
    for (const f of flags) { const p = f.geometry.attributes.position, b = f.userData.b; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(b[i * 3] * 2.2 - t * 4) * .1 * b[i * 3]); p.needsUpdate = true; }
    renderer.render(scene, camera);
  }

  /* ---------- gelung: berhenti melukis apabila 3D tidak kelihatan, turunkan resolusi jika peranti perlahan ---------- */
  let mode = null, clock = 0, last = 0, paused = false, raf = 0, dirty = true, n = 0, sum = 0, slow = 0, aim = 0;
  const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  function where() { const m = seen(hero) ? 'hero' : seen(tour) ? 'tour' : null; if (m !== mode) { mode = m; if (m) { size(); place(); cur.set(goal); } } return m; }
  function place() { if (mode === 'hero') loop(clock); else if (mode === 'tour') { const r = tour.getBoundingClientRect(); tourAt(-r.top / (r.height / TOUR.length)); } }
  function frame(now) {
    raf = 0; const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (document.hidden || !where()) return;
    if (!paused && mode === 'hero') clock += dt;
    place(); let move = 0; const f = calm || mode === 'hero' ? 1 : 1 - Math.exp(-dt * 6);
    for (let j = 0; j < 6; j++) { const q = (goal[j] - cur[j]) * f; cur[j] += q; move += Math.abs(q); }
    px += (aim - px) * Math.min(1, dt * 3); move += Math.abs(aim - px);
    const live = !paused; if (live || dirty || move > .0005) draw(now / 1000); dirty = false;
    if (dt && dt < .1) { sum += dt; if (++n === 45) { const ms = sum / n * 1000; n = sum = 0; if (ms > 26 && dpr > .75) { dpr = Math.max(.7, dpr * .8); size(); dirty = true; } else if (ms > 60 && ++slow > 2) { api.pause(true); } } }
    if (live || move > .0005) kick();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const wake = () => { dirty = true; last = performance.now(); kick(); };
  const api = { pause(v) { paused = v; wake(); }, info: () => ({ ...renderer.info.render, dpr, mode }), shot(m, t) { mode = m; size(); m === 'hero' ? loop(t) : tourAt(t); cur.set(goal); draw(1); paused = true; } };

  stage.append(canvas); size(); where(); if (!mode) { loop(0); cur.set(goal); }
  draw(0); renderer.shadowMap.autoUpdate = false;               // bayang dikira sekali sahaja
  stage.classList.add('on');
  addEventListener('scroll', () => { if (!raf) wake(); }, { passive: true }); addEventListener('resize', () => { size(); wake(); });
  document.addEventListener('visibilitychange', wake);
  if (!calm && matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { aim = (e.clientX / innerWidth - .5) * -.09; }, { passive: true });
  kick(); return api;
}
