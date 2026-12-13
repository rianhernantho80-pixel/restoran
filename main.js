import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);

const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world ----------
const DECK = 0; // ground height (kept so the engine's blob-shadow logic works)
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, glint: { value: new THREE.Color() } }; // unused (no river) but applyLight writes it
const cvTex = (w, h, fn, rx_ = 1, ry_ = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return P.tex(c, rx_, ry_); };
const label = (g, txt, x, y, size, col, font = 'bold') => { g.font = `${font} ${size}px "DejaVu Serif", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(txt, x, y); };
const MM = {
  pave: texM(P.stone(11, 38, 6, 78, 64, 64), 160, 2.5), road: toon({ color: '#4b4e59' }), line: toon({ color: '#e8e2cf' }),
  grass2: toon({ color: '#6f8f4f' }), floor: toon({ map: cvTex(256, 256, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#2a2630' : '#efe6d4'; g.fillRect(i * 64, j * 64, 64, 64); } }, 7, 4.7) }),
  wine: toon({ color: '#6a1f33' }), gold: toon({ color: '#d9a845' }), white: toon({ color: '#f6f1e6' }), cloth: toon({ color: '#fbf7ee' }),
  red: toon({ color: '#b8282b' }), cream: toon({ color: '#efe3c8' }), woodL: toon({ color: '#9a6a3e' }), woodD: toon({ color: '#5d3d24' }),
  glass: toon({ color: '#cfe8f5', transparent: true, opacity: 0.55 }), water: toon({ color: '#bfe6ff', transparent: true, opacity: 0.8 }),
  bread: toon({ color: '#d09a52' }), crust: toon({ color: '#a8692f' }), leaf: toon({ color: '#4d8a3e' }),
  awning: toon({ map: cvTex(256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3e7cc' : '#a8242c'; g.fillRect(i * 32, 0, 32, 64); } }, 1, 1), side: THREE.DoubleSide }),
  awning2: toon({ map: cvTex(256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3e7cc' : '#3f7a5a'; g.fillRect(i * 32, 0, 32, 64); } }, 1, 1), side: THREE.DoubleSide }),
  lampOn: new THREE.MeshBasicMaterial({ color: '#ffe3a0' }), flame: new THREE.MeshBasicMaterial({ color: '#ffd24a' }),
  signOn: new THREE.MeshBasicMaterial({ map: cvTex(1024, 256, (g, w, h) => { g.fillStyle = '#3a1020'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9a845'; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); label(g, 'GRAND RESTO', w / 2, h / 2 - 8, 120, '#f2c75c'); label(g, '— sejak dulu —', w / 2, h - 52, 34, '#e8cf8a', 'italic'); }) }),
  signOff: toon({ map: cvTex(1024, 256, (g, w, h) => { g.fillStyle = '#1b0a12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a4824'; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); label(g, 'GRAND RESTO', w / 2, h / 2 - 8, 120, '#6b5a30'); }) }),
  sign2: new THREE.MeshBasicMaterial({ map: cvTex(1024, 256, (g, w, h) => { g.fillStyle = '#6a4326'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f1dfb6'; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24); label(g, 'RESTO KECIL', w / 2, h / 2, 118, '#fbe9bd'); }) }),
  closed: toon({ map: cvTex(512, 256, (g, w, h) => { g.fillStyle = '#efe3c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8242c'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20); label(g, 'TUTUP', w / 2, h / 2, 130, '#a8242c'); }), side: THREE.DoubleSide }),
  seized: toon({ map: cvTex(1024, 512, (g, w, h) => { g.fillStyle = '#c4232a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 18; g.strokeRect(20, 20, w - 40, h - 40); label(g, 'DISITA', w / 2, h / 2 - 20, 230, '#ffffff'); label(g, 'MILIK NEGARA', w / 2, h - 90, 60, '#ffe1e1'); }), side: THREE.DoubleSide }),
  tape: toon({ map: cvTex(256, 32, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#ffd23a' : '#1b1b1b'; g.beginPath(); g.moveTo(i * 24, 0); g.lineTo(i * 24 + 24, 0); g.lineTo(i * 24 + 8, 32); g.lineTo(i * 24 - 16, 32); g.fill(); } }, 6, 1), side: THREE.DoubleSide }),
  sale: toon({ map: cvTex(512, 320, (g, w, h) => { g.fillStyle = '#f3efe4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c4232a'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); label(g, 'DIJUAL', w / 2, h / 2 - 20, 130, '#c4232a'); label(g, 'rumah ini', w / 2, h - 60, 46, '#444', 'italic'); }), side: THREE.DoubleSide }),
};
// ground, sidewalk, road
const gnd = add(new THREE.PlaneGeometry(900, 700), MM.grass2, 0, 0, 0, world, { cast: false }); gnd.rotation.x = -Math.PI / 2;
const walkway = add(new THREE.PlaneGeometry(900, 5.2), MM.pave, 0, 0.03, 2.6, world, { cast: false }); walkway.rotation.x = -Math.PI / 2;
const walkway2 = add(new THREE.PlaneGeometry(900, 5), MM.pave, 0, 0.03, 16, world, { cast: false }); walkway2.rotation.x = -Math.PI / 2;
const road = add(new THREE.PlaneGeometry(900, 8.4), MM.road, 0, 0.02, 9.6, world, { cast: false }); road.rotation.x = -Math.PI / 2;
for (let x = -440; x < 440; x += 6) add(box(2.6, 0.02, 0.22), MM.line, x, 0.045, 9.6, world, { cast: false });
add(box(900, 0.22, 0.25), MM.stone, 0, 0.11, 5.3, world, { cast: false });
add(box(900, 0.22, 0.25), MM.stone, 0, 0.11, 13.9, world, { cast: false });

// ===== R1: the luxury restaurant (open front, x -7..7, depth 9) =====
const r1 = new THREE.Group(); world.add(r1);
const r1shell = new THREE.Group(); r1.add(r1shell);
const r1in = new THREE.Group(); r1.add(r1in);
add(box(14, 0.05, 9.2), MM.floor, 0, 0.025, -4.6, r1shell, { cast: false });
const carpet = add(box(2.6, 0.02, 9), MM.red, 0, 0.065, -4.6, r1shell, { cast: false });
add(tbox(14.4, 5, 0.4, 2), M.plaster2, 0, 2.5, -9.2, r1shell);
for (const s of [-1, 1]) add(tbox(0.4, 5, 9.2, 2), M.plaster2, s * 7.1, 2.5, -4.6, r1shell);
add(tbox(14.6, 0.35, 9.9, 2), M.marbleTop, 0, 5.1, -4.5, r1shell); // roof slab
add(tbox(15, 0.5, 0.5, 2), M.marbleTop, 0, 5.45, 0.2, r1shell);    // parapet
add(tbox(14.6, 1.25, 0.5, 2), MM.wine, 0, 4.3, 0.15, r1shell);      // lintel band
const sign1 = add(new THREE.PlaneGeometry(7, 1.75), MM.signOn, 0, 4.3, 0.42, r1shell); sign1.castShadow = false;
for (const x of [-1.9, 1.9]) { add(new THREE.CylinderGeometry(0.2, 0.22, 3.75, 14), MM.gold, x, 1.88, 0.25, r1shell); add(tbox(0.7, 0.2, 0.7, 1), MM.gold, x, 3.85, 0.25, r1shell); }
for (const s of [-1, 1]) {
  add(tbox(5.0, 0.95, 0.45, 1.2), M.plank, s * 4.6, 0.48, 0.25, r1shell);
  for (const x of [s * 5.2, s * 6.3]) add(new THREE.SphereGeometry(0.5, 12, 8), MM.leaf, x, 1.25, 0.25, r1shell).scale.set(1, 0.9, 1);
  add(tbox(0.45, 4.1, 0.45, 1), MM.gold, s * 7.0, 2.05, 0.25, r1shell);
}
const awn = add(new THREE.PlaneGeometry(14, 2.4, 1, 1), MM.awning, 0, 3.15, 1.4, r1shell); awn.rotation.x = -Math.PI / 2 + 0.28; awn.castShadow = true;
for (const y of [0.62, 1.15]) for (const z of [-1.8, -4.2, -6.6]) {} // (reserved)
// back wall pictures + wall lamps
[[-4.6, '#d9a845'], [0, '#7ea3c8'], [4.6, '#c75c3a']].forEach(([x, c]) => { add(box(2.4, 1.6, 0.08), MM.gold, x, 2.7, -8.95, r1in); add(box(2.1, 1.3, 0.1), toon({ color: c }), x, 2.7, -8.9, r1in); });
// chandelier
const chand = new THREE.Group(); chand.position.set(0, 4.0, -4.4); r1in.add(chand);
add(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), MM.gold, 0, 0.9, 0, chand);
const ring = add(new THREE.TorusGeometry(0.9, 0.07, 8, 28), MM.gold, 0, 0.3, 0, chand); ring.rotation.x = Math.PI / 2;
for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(new THREE.SphereGeometry(0.1, 8, 6), MM.lampOn, Math.cos(a) * 0.9, 0.46, Math.sin(a) * 0.9, chand, { cast: false }); }
add(new THREE.SphereGeometry(0.2, 10, 8), MM.gold, 0, 0.05, 0, chand);
// tables + chairs
const table = (g, x, z, cloth = MM.cloth) => {
  add(new THREE.CylinderGeometry(0.75, 0.78, 0.08, 20), cloth, x, 0.9, z, g); add(new THREE.CylinderGeometry(0.62, 0.8, 0.84, 20), cloth, x, 0.45, z, g);
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 6), MM.white, x, 1.05, z, g);
  add(new THREE.ConeGeometry(0.04, 0.12, 6), MM.flame, x, 1.22, z, g, { cast: false });
  for (const a of [0.5, 2.6, 4.2]) add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 12), MM.white, x + Math.cos(a) * 0.45, 0.96, z + Math.sin(a) * 0.45, g, { cast: false });
};
const chair = (g, x, z, ry) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); add(tbox(0.5, 0.08, 0.5, 1), MM.wine, 0, 0.5, 0, c); add(tbox(0.5, 0.75, 0.07, 1), MM.wine, 0, 0.92, -0.22, c); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) add(box(0.05, 0.5, 0.05), MM.gold, a, 0.25, b, c); };
[[-4.2, -3.4], [4.2, -3.4], [-4.2, -6.6], [4.2, -6.6], [0, -7.0]].forEach(([x, z]) => { table(r1in, x, z); chair(r1in, x - 1.25, z, Math.PI / 2); chair(r1in, x + 1.25, z, -Math.PI / 2); });
// host stand by the door
add(tbox(1.2, 1.05, 0.7, 1.2), MM.woodD, 2.9, 0.52, -1.2, r1in);

// ===== R2: the little restaurant (x 56..64) =====
const R2X = 60;
const r2 = new THREE.Group(); r2.position.set(R2X, 0, 0); world.add(r2);
add(box(8, 0.05, 6.2), MM.woodL, 0, 0.025, -3.1, r2, { cast: false });
add(tbox(8.4, 3.4, 0.35, 2), M.plaster, 0, 1.7, -6.2, r2);
for (const s of [-1, 1]) add(tbox(0.35, 3.4, 6.2, 2), M.plaster2, s * 4.1, 1.7, -3.1, r2);
add(tbox(9.2, 0.3, 7.2, 2), M.roof, 0, 3.55, -3, r2);
add(tbox(8.6, 0.9, 0.4, 2), MM.woodD, 0, 3.0, 0.1, r2);
const sign2 = add(new THREE.PlaneGeometry(4.2, 1.05), MM.sign2, 0, 3.0, 0.33, r2); sign2.castShadow = false;
for (const s of [-1, 1]) add(tbox(0.28, 3.0, 0.28, 1), MM.woodD, s * 3.9, 1.5, 0.15, r2);
add(tbox(2.6, 0.9, 0.4, 1.2), M.plank, -2.6, 0.45, 0.15, r2); add(tbox(2.6, 0.9, 0.4, 1.2), M.plank, 2.6, 0.45, 0.15, r2);
const awn2 = add(new THREE.PlaneGeometry(8.6, 1.8), MM.awning2, 0, 2.55, 0.95, r2); awn2.rotation.x = -Math.PI / 2 + 0.3;
const r2in = new THREE.Group(); r2.add(r2in);
[[-2.2, -2.2], [2.0, -4.0], [-2.0, -4.6]].forEach(([x, z]) => { table(r2in, x, z, MM.red); chair(r2in, x - 1.0, z, Math.PI / 2); chair(r2in, x + 1.0, z, -Math.PI / 2); });
const OLD_TABLE = [1.5, -3.0]; table(r2in, OLD_TABLE[0], OLD_TABLE[1], MM.red); chair(r2in, OLD_TABLE[0] + 1.0, OLD_TABLE[1], -Math.PI / 2); chair(r2in, OLD_TABLE[0] - 1.0, OLD_TABLE[1], Math.PI / 2);
for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.07, 6, 5), MM.lampOn, -3.6 + i * 0.9, 2.95 - Math.sin(i / 8 * Math.PI) * -0.1, -0.5, r2in, { cast: false });
const r2lamp = new THREE.PointLight('#ffb866', 0, 22, 1.4); r2lamp.position.set(R2X, 2.4, -2.5); scene.add(r2lamp);

// ===== R3: the owner's house (x -55) =====
const R3X = -55;
const r3 = new THREE.Group(); r3.position.set(R3X, 0, 0); world.add(r3);
add(tbox(7.4, 4.2, 5.4, 2), M.plaster, 0, 2.1, -3, r3);
const r3r = add(new THREE.ConeGeometry(5.6, 2.2, 4), M.roof, 0, 5.3, -3, r3); r3r.rotation.y = Math.PI / 4; r3r.scale.set(1.0, 1, 0.74);
add(box(1.1, 2.1, 0.12), MM.woodD, 0, 1.05, -0.28, r3);
for (const s of [-1, 1]) add(box(1.1, 1.0, 0.1), M.window, s * 2.4, 2.3, -0.28, r3, { cast: false });
add(tbox(2.4, 0.15, 1.4, 1), MM.woodL, 0, 0.08, 0.5, r3);
for (let i = -8; i <= 8; i++) if (Math.abs(i) > 1) add(box(0.12, 0.8, 0.08), MM.cream, i * 0.5, 0.4, 3.6, r3);
add(box(9, 0.08, 0.08), MM.cream, 0, 0.62, 3.6, r3);
const saleG = new THREE.Group(); saleG.position.set(R3X - 1.5, 0, 3.4); world.add(saleG);
add(box(0.12, 2.1, 0.12), MM.woodD, 0, 1.05, 0, saleG); add(new THREE.PlaneGeometry(1.9, 1.2), MM.sale, 0, 1.75, 0.08, saleG);

// ===== closed / seized props on R1 =====
const closedSign = add(new THREE.PlaneGeometry(0.9, 0.45), MM.closed, 0, 2.4, 0.55, world); closedSign.castShadow = false;
const seizedG = new THREE.Group(); seizedG.position.set(0, 2.0, 0.6); world.add(seizedG);
const seizedBoard = add(new THREE.PlaneGeometry(2.4, 1.2), MM.seized, 0, 0, 0, seizedG); seizedBoard.castShadow = false;
const tapes = [];
for (const [y, rz] of [[0.9, 0.18], [1.5, -0.18], [2.2, 0.1]]) { const t = add(new THREE.PlaneGeometry(4.4, 0.16), MM.tape, 0, y, 0.55, world); t.rotation.z = rz; t.castShadow = false; tapes.push(t); }

// ===== the glass of water + bread (moves with the story) =====
const glassBread = new THREE.Group(); scene.add(glassBread);
add(new THREE.CylinderGeometry(0.09, 0.07, 0.24, 14), MM.glass, -0.12, 0.12, 0, glassBread, { cast: false });
add(new THREE.CylinderGeometry(0.083, 0.065, 0.17, 14), MM.water, -0.12, 0.09, 0, glassBread, { cast: false });
const loaf = add(new THREE.SphereGeometry(0.17, 14, 10), MM.bread, 0.14, 0.09, 0, glassBread); loaf.scale.set(1.5, 0.75, 0.85);
add(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 16), MM.white, 0.14, 0.01, 0, glassBread, { cast: false });
glassBread.scale.setScalar(1.0);

// ===== street: shops, lamps, trees =====
const rs = P.rng(77), shopMats = [M.plaster, M.plaster2];
const shop = (x0, x1, h, i) => {
  const w = x1 - x0, g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, -3.5); world.add(g);
  add(tbox(w, h, 7, 2), shopMats[i % 2], 0, h / 2, 0, g); add(tbox(w + 0.3, 0.35, 7.3, 2), M.marbleTop, 0, h + 0.15, 0, g);
  const wc = Math.max(1, Math.floor(w / 3));
  for (let k = 0; k < wc; k++) { const wx = -w / 2 + (k + 0.5) * w / wc; add(box(1.2, 1.3, 0.1), M.window, wx, h * 0.68, 3.55, g, { cast: false }); add(box(1.4, 2.0, 0.1), M.door, wx, 1.0, 3.55, g, { cast: false }); }
  const aw = add(new THREE.PlaneGeometry(w * 0.9, 1.4), i % 3 ? MM.awning2 : MM.awning, 0, 2.7, 4.1, g); aw.rotation.x = -Math.PI / 2 + 0.3;
};
{ let i = 0; const skip = (a, b) => (b > -8 && a < 8) || (b > R2X - 5.5 && a < R2X + 5.5) || (b > R3X - 6 && a < R3X + 6);
  for (let x = -230; x < 230;) { const w = 6 + rs() * 5, h = 4.6 + rs() * 4; if (!skip(x, x + w)) shop(x, x + w, h, i); i++; x += w + 0.25; } }
for (let x = -120; x <= 120; x += 4) { /* noop: keeps rs sequence stable */ }
const lampPost = (x) => { add(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8), MM.iron || M.iron, x, 2.3, 4.9, world); add(new THREE.SphereGeometry(0.28, 10, 8), MM.lampOn, x, 4.7, 4.9, world, { cast: false }); };
for (let x = -112; x <= 112; x += 14) lampPost(x + 3);
const tree = (x) => { add(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 7), M.trunk, x, 1.1, 5.0, world); add(new THREE.SphereGeometry(1.5, 12, 9), M.bush, x, 3.3, 5.0, world); add(new THREE.SphereGeometry(1.0, 10, 8), M.pine, x + 0.6, 4.1, 5.0, world); };
for (let x = -104; x <= 104; x += 26) if (Math.abs(x) > 12 && Math.abs(x - R2X) > 9 && Math.abs(x - R3X) > 9) tree(x + 9);
// far side of the street
for (let x = -230; x < 230; x += 12 + rs() * 8) { const h = 9 + rs() * 12; add(tbox(11 + rs() * 4, h, 8, 3), shopMats[(x | 0) & 1], x, h / 2, 26, world); }
// distant hills
const rt = P.rng(44);
for (let i = 0; i < 18; i++) { const x = (i - 9) * 70 + rt() * 30, r_ = 40 + rt() * 40; const h = add(new THREE.SphereGeometry(r_, 20, 10), i % 2 ? M.hill : M.hillFar, x, -r_ * 0.7, -190 - rt() * 90, world, { cast: false }); h.scale.set(1.6, 1, 1); }
for (let i = 0; i < 10; i++) { const x = (i - 5) * 150 + rt() * 40, hh = 90 + rt() * 70; const g = new THREE.Group(); g.position.set(x, -2, -520 - rt() * 120); world.add(g); add(new THREE.ConeGeometry(110, hh, 6), M.mount, 0, hh / 2, 0, g, { cast: false }); add(new THREE.ConeGeometry(34, hh * 0.3, 6), M.snow, 0, hh * 0.86, 0, g, { cast: false }); }
// clouds: painted billboards (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }


// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();

// ---------- rain (camera-attached streaks; on when the light preset has rain > 0) ----------
const RAIN_N = 190, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN_N * 6 * 3);
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide });
const rainMesh = new THREE.Mesh(rainGeo, rainMat); rainMesh.frustumCulled = false; rainMesh.renderOrder = 999; rainMesh.visible = false;
rainMesh.userData.ndSkip = true; camera.add(rainMesh); scene.add(camera);
const rr = rng_(5), RAIN = Array.from({ length: RAIN_N }, () => ({ x: rr(), y: rr(), z: 1.2 + rr() * 5.5, sp: 0.8 + rr() * 0.6, ln: 0.35 + rr() * 0.5 }));
function rainFrame(f, k) {
  rainMesh.visible = k > 0; if (!k) return; rainMat.opacity = 0.3 * Math.min(1, k);
  let o = 0;
  for (const d of RAIN) {
    const hw = d.z * Math.tan(rx(20)) * 0.5625 * 1.15, hh = d.z * Math.tan(rx(20)) * 1.15;
    const x = (d.x * 2 - 1) * hw, y = (((d.y - f * 0.045 * d.sp) % 1 + 1) % 1 * 2 - 1) * hh, w = 0.0016 * d.z, l = d.ln, sl = 0.06 * l;
    const v = [[x, y, -d.z], [x + w, y, -d.z], [x + sl, y - l, -d.z], [x + w, y, -d.z], [x + w + sl, y - l, -d.z], [x + sl, y - l, -d.z]];
    for (const p of v) { rainPos[o++] = p[0]; rainPos[o++] = p[1]; rainPos[o++] = p[2]; }
  }
  rainGeo.attributes.position.needsUpdate = true;
}
function rng_(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function worldState(S, f) {
  const bp = ease(S.build);
  r1shell.visible = S.build > 0.002; r1shell.scale.set(1, Math.max(0.001, bp), 1);
  r1in.visible = S.build >= 0.999;
  chand.visible = !S.dim; sign1.material = S.dim ? MM.signOff : MM.signOn;
  closedSign.visible = !!S.closed; closedSign.rotation.z = Math.sin(f * 0.11) * 0.12;
  const sz = S.seized || 0; seizedG.visible = sz > 0; { const k = sz > 0 ? 1 + Math.max(0, 0.55 - (sz - 0.001) * 5) : 1; seizedG.scale.setScalar(k); seizedG.rotation.z = -0.05; }
  tapes.forEach((t) => { t.visible = sz > 0; });
  const sl = S.sale || 0; saleG.visible = sl > 0; saleG.scale.setScalar(0.2 + 0.8 * ease(sl * 2)); saleG.position.y = (1 - ease(sl * 2.5)) * 3;
  const g = S.glass; glassBread.visible = !!g; if (g) glassBread.position.set(g[0], g[1], g[2]);
  r2lamp.intensity = S.r2on ? 7 : 0;
  waterU.t.value = f / 30;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  rainFrame(f, L.rain || 0);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  const rv_ = rainMesh.visible; rainMesh.visible = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false); rainMesh.visible = rv_;
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
