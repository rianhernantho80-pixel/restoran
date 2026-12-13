// Shot plan for "Pengemis dan Restoran Mewah" — timed to voice.mp3 (113.16 s, 30 fps, 3395 frames).
import { LIGHTS_LIB } from './lights.js';
export const FPS = 30, TOTAL = 3395, DECK = 0;
const S_ = (s) => Math.round(s * 30);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// [id, start second, light]
const LIST = [
  ['hook', 0.0, 'golden'], ['arrive', 1.2, 'golden'], ['nomoney', 5.25, 'golden'], ['waterbread', 7.4, 'golden'],
  ['namun', 11.15, 'day'], ['expel', 12.0, 'day'], ['kasihan', 17.25, 'day'], ['givefood', 20.6, 'day'],
  ['seen', 24.6, 'day'], ['fire', 26.25, 'day'], ['leaves', 29.75, 'day'], ['speak', 31.0, 'day'], ['quote', 34.5, 'day'],
  ['laugh', 40.0, 'day'], ['timejump', 42.8, 'rain'], ['closed', 44.4, 'rain'], ['seized', 47.0, 'rain'], ['sale', 49.0, 'rain'],
  ['despair', 51.55, 'rain'], ['walk', 53.55, 'rain'], ['smallresto', 59.65, 'night'], ['oldman', 60.65, 'night'],
  ['reveal', 64.65, 'night'], ['recognize', 66.45, 'night'], ['approach', 68.8, 'night'], ['ask', 71.4, 'night'], ['smile', 75.95, 'night'],
  ['explain1', 78.05, 'night'], ['explain2', 82.2, 'night'], ['ashamed', 86.2, 'night'], ['past', 90.15, 'golden'], ['build', 92.6, 'golden'],
  ['loan', 97.9, 'golden'], ['handshake', 101.3, 'golden'], ['backto', 103.9, 'night'], ['sayang', 106.3, 'night'],
  ['mewah', 107.4, 'blue'], ['heart', 110.45, 'night'],
];
export const SHOTS = LIST.map(([id, s, light], i) => ({ id, a: i === 0 ? 0 : S_(s), b: i === LIST.length - 1 ? TOTAL - 1 : S_(LIST[i + 1][1]) - 1, light }));
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const A = (id) => SHOTS.find((s) => s.id === id).a;
const Bn = (id) => SHOTS.find((s) => s.id === id).b;

// ---------- lights ----------
export const LIGHTS = { ...LIGHTS_LIB };
export const lightFor = (S, f) => {
  const L = { ...LIGHTS[S.light] };
  L.shadowExt = 26;
  if (S.light === 'night') { L.hemi = 1.25; L.sunI = 1.6; }
  if (S.light === 'rain') { L.hemi = 1.05; }
  return L;
};

// ---------- positions ----------
const SW = 2.3;                     // sidewalk z for walkers
const R2X = 60;
const DOOR = [0.9, 0, -0.2];        // owner's usual spot in the doorway
const GB_HOST = [2.9, 1.06, -1.2];  // glass+bread on the host stand
const GB_OLD = [R2X + 1.5, 0.94, -3.0]; // on the old man's table

// ---------- cameras ----------
// keys: { t (0..1 over the shot), pos, look, fov, roll }
const K = (t, pos, look, fov = 36, roll = 0) => ({ t, pos, look, fov, roll });
const CAMS = {
  hook: [K(0, [-6.1, 1.7, 6.0], [-6, 1.5, 2.2], 34), K(0.55, [-6.1, 1.7, 6.0], [-6, 1.5, 2.2], 34), K(1, [-9, 2.4, 9.5], [-3.5, 2.0, 0], 40)],
  arrive: [K(0, [-9, 1.7, 8.0], [-5, 1.6, 1.5], 40), K(1, [-3, 1.7, 8.4], [-0.5, 1.8, 0], 42)],
  nomoney: [K(0, [-1.0, 1.65, 5.6], [-1.6, 1.6, 1.8], 32), K(1, [-1.2, 1.65, 4.6], [-1.6, 1.6, 1.8], 30)],
  waterbread: [K(0, [2.9, 1.28, 0.9], [2.9, 1.06, -1.2], 24), K(0.4, [2.9, 1.28, 0.9], [2.9, 1.06, -1.2], 24, 2), K(0.75, [0.8, 1.6, 4.3], [-0.9, 1.5, 1.7], 34), K(1, [0.2, 1.6, 4.0], [-1.0, 1.55, 1.8], 30)],
  namun: [K(0, [1.5, 1.7, 3.6], [0.9, 1.6, -0.4], 30, -3), K(1, [1.3, 1.7, 3.0], [0.9, 1.6, -0.4], 26, -3)],
  expel: [K(0, [-3.2, 0.9, 6.2], [-0.4, 1.7, 0.8], 42), K(0.5, [-1.4, 1.2, 5.0], [-0.2, 1.7, 1.0], 36), K(1, [1.9, 1.7, 3.4], [0.6, 1.7, 0.9], 28, 3)],
  kasihan: [K(0, [-3.9, 1.7, 4.0], [-2.0, 1.6, -1.5], 30), K(1, [-3.5, 1.7, 3.5], [-2.0, 1.6, -1.5], 27)],
  givefood: [K(0, [-2.6, 1.5, 8.0], [-3.0, 1.5, 1.2], 40), K(1, [-3.9, 1.5, 5.6], [-4.6, 1.5, 2.2], 34)],
  seen: [K(0, [3.5, 1.7, 3.0], [3.4, 1.65, -3.4], 40, 4), K(1, [3.4, 1.7, 3.0], [3.4, 1.65, -3.4], 24, 4)],
  fire: [K(0, [0.2, 1.5, 9.0], [0.2, 1.5, 0], 36, 2), K(1, [0.2, 1.5, 7.4], [0.2, 1.5, 0], 32, 2)],
  leaves: [K(0, [-0.3, 1.5, 9.5], [-0.3, 1.4, 1.2], 38), K(1, [-0.3, 1.5, 8.0], [-0.3, 1.4, 1.2], 34)],
  speak: [K(0, [-2.0, 1.6, 5.8], [-3.0, 1.55, 2.2], 31), K(1, [-2.3, 1.6, 4.8], [-3.0, 1.55, 2.2], 28)],
  quote: [K(0, [-2.9, 1.6, 4.6], [-3.0, 1.58, 2.2], 28), K(0.3, [-2.9, 1.6, 4.6], [-3.0, 1.58, 2.2], 28), K(0.4, [-3.0, 1.62, 3.9], [-3.0, 1.62, 2.2], 19), K(1, [-3.0, 1.62, 3.5], [-3.0, 1.62, 2.2], 17)],
  laugh: [K(0, [1.6, 0.5, 3.8], [0.9, 1.9, 0.8], 36, -4), K(0.5, [1.4, 0.6, 3.5], [0.9, 1.9, 0.8], 34, 3), K(1, [1.2, 0.7, 3.2], [0.9, 1.9, 0.8], 32, -2)],
  timejump: [K(0, [0, 2.0, 9.0], [0, 1.9, 0], 40), K(1, [0, 2.0, 8.4], [0, 1.9, 0], 38)],
  closed: [K(0, [7, 5.5, 15], [0, 2.2, 0], 40), K(1, [1.6, 1.8, 6.2], [0.3, 1.7, 0.2], 36)],
  seized: [K(0, [0.6, 1.8, 8.0], [0.2, 1.9, 0], 40), K(0.55, [0.6, 1.8, 7.4], [0.2, 1.9, 0], 38), K(0.58, [0.6, 1.8, 8.4], [0.2, 1.9, 0], 44, 2), K(1, [0.6, 1.8, 9.0], [0.2, 1.9, 0], 46)],
  sale: [K(0, [-47, 8.5, 17], [-55, 2.0, 0], 40), K(0.5, [-52, 3.2, 12], [-55.5, 1.8, 1.5], 38), K(1, [-55.6, 1.8, 8.6], [-55.8, 1.5, 1.0], 40)],
  despair: [K(0, [-48.8, 1.35, 5.0], [-50, 1.45, 2.3], 34, -3), K(1, [-45.8, 1.35, 5.0], [-47, 1.45, 2.3], 32, -3)],
  walk: [K(0, [47.4, 1.6, 6.6], [50.5, 1.5, 2.3], 38), K(0.55, [50, 2.2, 8.5], [54, 1.7, 2.0], 40), K(1, [46, 3.4, 13], [57, 1.8, 0.5], 42)],
  smallresto: [K(0, [59, 3.2, 5.6], [60, 3.0, 0.4], 28), K(1, [59.9, 2.2, 5.0], [60, 2.2, 0.4], 30)],
  oldman: [K(0, [56.3, 1.65, 4.6], [61.5, 1.3, -3.0], 36), K(1, [57.0, 1.6, 3.8], [61.5, 1.3, -3.0], 30)],
  reveal: [K(0, [61.4, 1.58, -0.6], [61.5, 1.55, -3.0], 24), K(1, [61.4, 1.58, -1.0], [61.5, 1.55, -3.0], 20)],
  recognize: [K(0, [57.6, 1.7, 4.6], [57.2, 1.62, 2.3], 28, 3), K(1, [57.4, 1.7, 3.8], [57.2, 1.62, 2.3], 22, 3)],
  approach: [K(0, [56.8, 1.6, 3.8], [60.2, 1.4, -2.2], 40), K(1, [57.8, 1.6, 2.2], [60.4, 1.4, -2.4], 36)],
  ask: [K(0, [60.7, 1.65, 0.6], [59.9, 1.6, -1.8], 32), K(1, [60.5, 1.65, -0.1], [59.9, 1.6, -1.8], 27)],
  smile: [K(0, [61.5, 1.58, -0.3], [61.5, 1.58, -2.9], 27), K(1, [61.5, 1.58, -0.8], [61.5, 1.58, -2.9], 24)],
  explain1: [K(0, [60.6, 1.6, 0.2], [61.5, 1.55, -2.9], 30), K(1, [61.9, 1.6, 0.2], [61.5, 1.55, -2.9], 30)],
  explain2: [K(0, [60.2, 1.5, 3.2], [60.7, 1.35, -2.3], 40), K(1, [60.4, 1.5, 2.2], [60.7, 1.35, -2.3], 34)],
  ashamed: [K(0, [60.0, 1.65, 0.5], [59.9, 1.55, -1.8], 28, 2), K(1, [60.0, 1.55, -0.2], [59.9, 1.45, -1.8], 22, 4)],
  past: [K(0, [-0.5, 1.5, 7.0], [0, 1.5, 1.0], 38), K(1, [-0.4, 1.5, 6.0], [0, 1.5, 1.0], 33)],
  build: [K(0, [-15, 3.0, 12], [0, 2.0, -2], 44), K(1, [13, 5.0, 14], [0, 2.4, -2], 44)],
  loan: [K(0, [0, 1.6, 6.0], [0, 1.6, 2.5], 30), K(1, [0, 1.6, 5.4], [0, 1.6, 2.5], 27)],
  handshake: [K(0, [-1.0, 1.5, 6.4], [0, 1.5, 1.4], 36), K(1, [-3.0, 3.4, 11.5], [0, 2.4, 0.4], 42)],
  backto: [K(0, [60.5, 1.5, 3.0], [60.7, 1.4, -2.2], 38), K(1, [60.6, 1.5, 2.2], [60.7, 1.4, -2.2], 34)],
  sayang: [K(0, [61.5, 1.6, -1.1], [61.5, 1.6, -2.9], 18), K(1, [61.5, 1.6, -1.5], [61.5, 1.6, -2.9], 15)],
  mewah: [K(0, [-12, 2.4, 16], [0, 3.0, -1], 36), K(1, [3, 9.5, 25], [0, 3.2, -1], 44)],
  heart: [K(0, [60.1, 1.6, 0.2], [59.9, 1.5, -1.8], 25), K(0.45, [60.1, 1.6, 0.1], [59.9, 1.5, -1.8], 25), K(1, [60.1, 1.5, 1.7], [60.2, 1.2, -2.3], 32)],
};
const KICKS = [{ f: A('seen'), a: 0.05 }, { f: S_(27.45), a: 0.06 }, { f: S_(66.9), a: 0.06 }, { f: S_(106.45), a: 0.05 }, { f: S_(47.78), a: 0.09 }];
export const camAt = (f) => {
  const S = shotAt(f), Ks = CAMS[S.id], u = (f - S.a) / Math.max(1, S.b - S.a);
  let c;
  if (u <= Ks[0].t) c = { ...Ks[0] }; else if (u >= Ks[Ks.length - 1].t) c = { ...Ks[Ks.length - 1] };
  else for (let i = 0; i < Ks.length - 1; i++) if (u >= Ks[i].t && u <= Ks[i + 1].t) {
    const t = smooth((u - Ks[i].t) / (Ks[i + 1].t - Ks[i].t)), a = Ks[i], b = Ks[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  c = { pos: [...c.pos], look: [...c.look], fov: c.fov < 40 ? c.fov * 1.28 : c.fov, roll: c.roll || 0 }; // portrait frame is narrow: widen tight shots
  c.pos[0] += 0.03 * Math.sin(f * 0.021); c.pos[1] += 0.015 * Math.sin(f * 0.027 + 1); // living hold
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.look[1] += s * 3; c.look[0] += s * 2; c.roll += s * 20; } }
  const fl = (a0, n, k) => (f >= a0 && f < a0 + n ? (1 - (f - a0) / n) * k : 0);
  c.flash = Math.max(fl(S_(42.8), 6, 0.85), fl(S_(90.15), 6, 0.85), fl(S_(103.9), 4, 0.3), fl(S_(47.78), 3, 0.5));
  return c;
};

// ---------- lens ----------
const CINF = { hook: 8, arrive: 0, nomoney: 10, waterbread: 12, namun: 11, expel: 7, kasihan: 11, givefood: 6, seen: 11, fire: 8, leaves: 4, speak: 11, quote: 12, laugh: 8, timejump: 8, closed: 5, seized: 9, sale: 3, despair: 11, walk: 5, smallresto: 10, oldman: 10, reveal: 13, recognize: 13, approach: 7, ask: 11, smile: 12, explain1: 11, explain2: 8, ashamed: 12, past: 7, build: 2, loan: 11, handshake: 4, backto: 10, sayang: 14, mewah: 0, heart: 12 };
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  const d = Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]);
  return { focus: d, cinf: CINF[S.id] ?? 8 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { build: 1, dim: false, closed: false, seized: 0, sale: 0, glass: null, r2on: false };
  const past = f >= A('past') && f < A('backto');
  if (past) W.build = f < A('build') ? 0 : f >= Bn('build') ? 1 : ramp(f, A('build') + 6, Bn('build') - 8);
  if (f >= A('timejump') && f < A('walk')) W.dim = true;
  if (f >= A('closed') && f < A('sale')) W.closed = true;
  if (f >= S_(47.78) && f < A('walk')) W.seized = (f - S_(47.78)) / 30 + 0.001;
  if (f >= A('sale') && f < A('smallresto')) W.sale = clamp((f - A('sale')) / 40, 0.001, 1);
  if (S.light === 'night') W.r2on = true;
  // glass of water + bread
  const gAt = (p) => W.glass = p;
  if (f < A('givefood')) gAt(GB_HOST);
  else if (f < A('seen')) {
    const t = (f - A('givefood')) / (Bn('givefood') - A('givefood'));
    const wx = -4.3, p = t < 0.35 ? lerp3(GB_HOST, [-3.0, 1.1, 1.0], smooth(t / 0.35)) : lerp3([-3.0, 1.1, 1.0], [-4.35, 1.1, 2.2], smooth((t - 0.35) / 0.4));
    gAt(p);
  } else if (f >= A('oldman') && f < A('past')) gAt(GB_OLD);
  else if (f >= A('backto')) {
    if (f < A('heart')) gAt(GB_OLD);
    else { const t = ramp(f, A('heart') + 30, S_(112.55)); gAt(lerp3(GB_OLD, [R2X + 0.75, 0.97, -2.6], smooth(t))); }
  }
  return W;
};

// ---------- actors ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.stickmanFront(p, { ...o, role: who }), x: pos[0], y: pos[1], z: pos[2], ...extra });
const BEG = (o) => ({ hat: 'slouch', hatColor: '#6d5a3c', color: '#7b6c58', mustache: '#eeeae0', shield: false, spear: false, ...o });
const RICH = (o) => BEG({ color: '#2e6b57', hatColor: '#4a4333', ...o });
const OWN = (o) => ({ color: '#6a1f33', mustache: '#17100f', ...o });
const OWN_POOR = (o) => ({ color: '#5b5560', mustache: '#17100f', ...o });
const WAIT = (o) => ({ color: '#ece8dc', hat: 'flat', hatColor: '#1f2a44', ...o });
const CUS = [{ color: '#3f7ab8', hat: 'flat', hatColor: '#6b3a2a' }, { color: '#c98a2e' }, { color: '#4f9a62', hat: 'flat', hatColor: '#2a2a2a' }, { color: '#8a5aa8' }];
const stepP = (f, sp = 1) => q(((f * 0.045 * sp) % 1 + 1) % 1);
const walkX = (f, a, b, x0, x1) => lerp(x0, x1, clamp((f - a) / (b - a)));
const wob = (f, s) => q(Math.abs(Math.sin((f + s) * 0.55)) * 0.025, 3);
const ST = 0.84; // diners sit lower behind the tables

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], id = S.id, a = S.a, b = S.b, u = (f - a) / Math.max(1, b - a);
  const tint = S.light === 'golden' ? '#ffe9d2' : S.light === 'night' ? '#e6ecff' : '#ffffff';
  const add = (who, o, pos, ex = {}) => out.push(R(T, who, o, pos, { tint, ...ex }));
  const diners = (n = 4, look = 0, e = 'neutral') => { // seated guests at R1 tables
    const P_ = [[-4.2, -4.2], [4.2, -4.2], [-4.2, -7.4], [4.2, -7.4]];
    for (let i = 0; i < n; i++) add(i % 2 ? 'civC' : 'civA', { seed: 50 + i, ...CUS[i], expr: e, look, facing: i % 2 ? -1 : 1, blink: blinkAt(f, 50 + i) }, [P_[i][0], 0, P_[i][1]], { s: ST });
  };
  const ownerIn = (o, pos = DOOR) => add('civB', OWN({ seed: 7, blink: blinkAt(f, 7), ...o }), pos);
  const begAt = (o, pos) => add('old', BEG({ seed: 3, blink: blinkAt(f, 3), ...o }), pos);
  switch (id) {
    case 'hook': begAt({ facing: 1, expr: 'neutral', look: 0.3 }, [-6, 0, 2.2]); break;
    case 'arrive': {
      const x = walkX(f, a, b, -6, -1.4);
      begAt({ facing: 1, step: stepP(f), expr: 'neutral', look: 0.3 }, [x, 0, 2.2]);
      ownerIn({ expr: 'happy', L: 'hip', R: 'hip', facing: -1, bob: wob(f, 0) * 0.2 }, [3.6, 0, 0.9]);
      diners(4, 0, 'happy'); break;
    }
    case 'nomoney':
      begAt({ facing: 1, expr: u < 0.55 ? 'sad' : 'smile', L: u < 0.55 ? 'cross' : 'hang', R: u < 0.55 ? 'wave' : 'hang', headTilt: q(5 * Math.sin(f * 0.3) * (u < 0.55 ? 1 : 0), 1) }, [-1.6, 0, 1.8]);
      ownerIn({ expr: 'stern', L: 'hang', R: 'hang' }, [1.6, 0, -0.6]); diners(3, 0.2, 'happy'); break;
    case 'waterbread': {
      const near = u > 0.5;
      begAt({ facing: 1, expr: u > 0.55 ? 'happy' : 'sad', look: 0.6, R: u > 0.6 ? 'reach' : 'hang' }, [-0.9, 0, 1.7]);
      if (!near) { /* insert: only the props + blurred guests */ }
      diners(2, 0, 'happy'); break;
    }
    case 'namun': ownerIn({ expr: 'angry', L: 'cross', R: 'cross', facing: 1, headTilt: q(2 * Math.sin(f * 0.4), 1) }); break;
    case 'expel': {
      const bx = lerp(-1.2, -4.8, smooth(ramp(u, 0.1, 0.55))), oxz = lerp3(DOOR, [0.2, 0, 1.0], smooth(ramp(u, 0, 0.25)));
      begAt({ facing: 1, step: u > 0.1 && u < 0.55 ? stepP(f, 1.3) : 0, expr: 'sad', look: 0.2, L: 'hang', R: 'hang' }, [bx, 0, 1.9]);
      ownerIn({ expr: 'angry', L: 'hip', R: 'point', facing: -1, headTilt: q(4 * Math.sin(f * 0.5) * (u > 0.45 ? 1 : 0), 1), bob: u > 0.45 ? wob(f, 3) : 0 }, oxz);
      diners(4, -0.2, 'stern'); break;
    }
    case 'kasihan':
      add('civA', WAIT({ seed: 21, expr: 'sad', look: 0.5, L: 'hang', R: 'cheek', blink: blinkAt(f, 21), facing: -1 }), [-2.0, 0, -1.5]);
      begAt({ facing: 1, expr: 'sad', look: 0.2 }, [-4.6, 0, 2.6]); diners(2, 0, 'neutral'); break;
    case 'givefood': {
      const wx = lerp(-2.4, -3.6, smooth(ramp(u, 0.05, 0.4)));
      const toFront = smooth(ramp(u, 0.05, 0.35));
      add('civA', WAIT({ seed: 21, expr: u < 0.4 ? 'nervous' : 'smile', look: u < 0.35 ? -0.5 : 0.5, L: 'hang', R: u > 0.3 ? 'reach' : 'hang', facing: -1, step: u > 0.05 && u < 0.4 ? stepP(f) : 0, blink: blinkAt(f, 21) }), [wx, 0, lerp(-1.0, 1.6, toFront)]);
      begAt({ facing: 1, expr: u > 0.45 ? 'happy' : 'sad', L: 'hang', R: u > 0.45 ? 'reach' : 'hang', look: 0.3 }, [-5.2, 0, 2.2]);
      ownerIn({ expr: 'neutral', L: 'hang', R: 'hang', facing: 1 }, [4.0, 0, -3.6]); break;
    }
    case 'seen': ownerIn({ expr: 'shock', L: 'cheek', R: 'cheek' }, [3.4, 0, -3.4]); break;
    case 'fire': {
      const wx = u < 0.55 ? -1.0 : lerp(-1.0, -6.5, smooth(ramp(u, 0.55, 1)));
      add('civA', WAIT({ seed: 21, expr: 'sad', look: -0.2, L: 'hang', R: 'hang', facing: -1, headTilt: 4, step: u > 0.55 ? stepP(f) : 0 }), [wx, 0, 1.0]);
      ownerIn({ expr: 'angry', L: 'hip', R: 'point', facing: -1, bob: u > 0.5 ? wob(f, 1) : 0, headTilt: q(5 * Math.sin(f * 0.6), 1) }, [1.3, 0, -0.5]); break;
    }
    case 'leaves': {
      begAt({ facing: 1, expr: 'smile', look: 0.5 }, [-1.5, 0, 2.2]);
      ownerIn({ expr: 'stern', L: 'cross', R: 'cross', facing: -1 }, [0.9, 0, 0.8]);
      add('civA', WAIT({ seed: 21, expr: 'sad', L: 'hang', R: 'hang', facing: -1, step: stepP(f) }), [walkX(f, a, b, -9, -13), 0, 2.4], { s: 0.9 }); break;
    }
    case 'speak': begAt({ facing: 1, expr: 'smile', look: 0.4, headTilt: q(1.5 * Math.sin(f * 0.07), 1) }, [-3.0, 0, 2.2]); break;
    case 'quote': begAt({ facing: 1, expr: u < 0.3 ? 'smile' : 'stern', look: 0.4, headTilt: q(1.2 * Math.sin(f * 0.05), 1) }, [-3.0, 0, 2.2]); break;
    case 'laugh': {
      ownerIn({ expr: 'laugh', L: 'belly', R: 'belly', facing: -1, bob: wob(f, 0), tilt: q(-4 + 3 * Math.sin(f * 0.5), 1) }, [0.9, 0, 0.8]);
      diners(4, 0, 'laugh'); break;
    }
    case 'timejump': break;
    case 'closed': ownerIn({ expr: 'sad', L: 'hang', R: 'hang', facing: 1, tilt: 8, headTilt: 6, look: -0.3 }, [0.6, 0, 2.2]); break;
    case 'seized': {
      const hold = f < S_(47.78);
      const px = lerp(4.6, 2.0, smooth(ramp(f, a, S_(47.5))));
      add('civA', { seed: 61, color: '#233a66', hat: 'police', expr: 'stern', facing: -1, L: hold ? 'up' : 'hip', R: hold ? 'up' : 'hip', step: f < S_(47.5) ? stepP(f) : 0 }, [px, 0, 1.8]);
      ownerIn({ expr: 'shock', L: 'cheek', R: 'cheek', facing: 1, headTilt: f > S_(47.78) ? q(3 * Math.sin(f * 1.5), 1) : 0 }, [-2.2, 0, 3.0]); break;
    }
    case 'sale': add('civB', OWN_POOR({ seed: 7, expr: 'sad', L: 'hang', R: 'hang', facing: 1, tilt: 6, headTilt: 5, blink: blinkAt(f, 7) }), [-54.4, 0, 2.6]); break;
    case 'despair': add('civB', OWN_POOR({ seed: 7, expr: 'sad', facing: 1, step: stepP(f, 1.1), L: 'hang', R: 'hang', tilt: 5, headTilt: 6, look: -0.3 }), [walkX(f, a, b, -50, -46.6), 0, 2.3]); break;
    case 'walk': add('civB', OWN_POOR({ seed: 7, expr: 'sad', facing: 1, step: u < 0.93 ? stepP(f, 1.1) : 0, L: 'hang', R: 'hang', tilt: 5, headTilt: 6, look: 0.2 }), [lerp(50.4, 57.2, smooth(ramp(u, 0, 0.94))), 0, 2.3]); break;
    case 'smallresto': break;
    case 'oldman': {
      add('civB', OWN_POOR({ seed: 7, facing: 1, expr: 'sad', tilt: 4, headTilt: 5, look: 0.7 }), [57.2, 0, 2.4], { s: 1.0 });
      add('old', RICH({ seed: 3, expr: 'happy', facing: -1, L: 'belly', R: 'hang', bob: q(Math.abs(Math.sin(f * 0.25)) * 0.012, 3), blink: blinkAt(f, 3) }), [R2X + 1.5, 0, -3.8], { s: ST }); break;
    }
    case 'reveal': add('old', RICH({ seed: 3, expr: 'smile', facing: -1, look: -0.1, L: 'belly', R: 'hang', blink: blinkAt(f, 3) }), [R2X + 1.5, 0, -3.8], { s: ST }); break;
    case 'recognize': add('civB', OWN_POOR({ seed: 7, facing: 1, expr: f < S_(66.9) ? 'nervous' : 'shock', L: f < S_(66.9) ? 'hang' : 'cheek', R: f < S_(66.9) ? 'hang' : 'cheek', look: 0.7, blink: f < S_(66.9) ? blinkAt(f, 7) : 0 }), [57.2, 0, 2.3]); break;
    case 'approach': {
      const ox = lerp(57.3, 59.9, smooth(ramp(u, 0.05, 0.9))), oz = lerp(1.8, -1.7, smooth(ramp(u, 0.05, 0.9)));
      add('civB', OWN_POOR({ seed: 7, facing: 1, expr: 'nervous', step: u > 0.05 && u < 0.9 ? stepP(f) : 0, tilt: 4, L: 'hang', R: 'hang' }), [ox, 0, oz]);
      add('old', RICH({ seed: 3, expr: 'smile', facing: -1, L: 'belly', blink: blinkAt(f, 3) }), [R2X + 1.5, 0, -3.8], { s: ST }); break;
    }
    case 'ask': add('civB', OWN_POOR({ seed: 7, facing: 1, expr: 'sad', L: 'reach', R: 'hang', tilt: 3, headTilt: q(3 * Math.sin(f * 0.15), 1), blink: blinkAt(f, 7) }), [59.9, 0, -1.7]); break;
    case 'smile': add('old', RICH({ seed: 3, expr: 'smile', facing: -1, look: -0.2, L: 'belly', headTilt: q(2 * Math.sin(f * 0.06), 1), blink: blinkAt(f, 3) }), [R2X + 1.5, 0, -3.8], { s: ST }); break;
    case 'explain1': add('old', RICH({ seed: 3, expr: 'smile', facing: -1, look: -0.3, L: 'belly', R: 'hang', headTilt: q(2 * Math.sin(f * 0.09), 1), bob: wob(f, 2) * 0.3, blink: blinkAt(f, 3) }), [R2X + 1.5, 0, -3.8], { s: ST }); break;
    case 'explain2':
      add('old', RICH({ seed: 3, expr: 'smile', facing: -1, L: 'belly', R: 'hang', headTilt: q(2 * Math.sin(f * 0.09), 1), blink: blinkAt(f, 3) }), [R2X + 1.5, 0, -3.8], { s: ST });
      add('civB', OWN_POOR({ seed: 7, facing: 1, expr: 'nervous', tilt: 3 + 5 * u, headTilt: 3 + 5 * u, L: 'hang', R: 'hang', blink: blinkAt(f, 7) }), [59.9, 0, -1.7]); break;
    case 'ashamed': add('civB', OWN_POOR({ seed: 7, facing: 1, expr: u < 0.4 ? 'nervous' : 'sad', L: u > 0.5 ? 'cheek' : 'hang', R: 'hang', tilt: 6 + 6 * u, headTilt: 6 + 8 * u, look: -0.4, blink: blinkAt(f, 7) }), [59.9, 0, -1.7]); break;
    case 'past': {
      add('civB', RICH({ seed: 5, mustache: false, expr: 'smile', facing: 1, L: 'reach', blink: blinkAt(f, 5) }), [-0.55, 0, 2.4]);
      add('civB', { seed: 8, color: '#6a1f33', expr: 'happy', facing: -1, R: 'reach', blink: blinkAt(f, 8) }, [0.5, 0, 2.4]); break;
    }
    case 'build': {
      const bp = clamp((f - (a + 6)) / (b - a - 14));
      add('civB', RICH({ seed: 5, mustache: false, expr: 'smile', facing: 1, L: 'belly' }), [-8.5, 0, 3.6]);
      add('workA', { seed: 41, expr: 'neutral', L: 'lift', R: 'lift', facing: 1, bob: wob(f, 4) }, [-5.5 + 11 * ((u * 1.4) % 1), 0, 3.2], { s: 0.9 });
      add('workB', { seed: 42, expr: 'neutral', L: 'reach', R: 'hang', facing: -1, step: stepP(f), bob: wob(f, 9) }, [5.5 - 11 * ((u * 1.1) % 1), 0, 4.0], { s: 0.9 }); break;
    }
    case 'loan': break;
    case 'handshake': {
      add('civB', RICH({ seed: 5, mustache: false, expr: 'smile', facing: 1, L: 'reach' }), [-0.55, 0, 2.4]);
      add('civB', { seed: 8, color: '#6a1f33', expr: 'happy', facing: -1, R: 'reach' }, [0.5, 0, 2.4]); break;
    }
    case 'backto':
      add('old', RICH({ seed: 3, expr: 'smile', facing: -1, L: 'belly', R: 'hang', blink: blinkAt(f, 3) }), [R2X + 1.5, 0, -3.8], { s: ST });
      add('civB', OWN_POOR({ seed: 7, facing: 1, expr: 'sad', L: 'hang', R: 'hang', tilt: 9, headTilt: 12, look: -0.4, blink: blinkAt(f, 7) }), [59.9, 0, -1.7]); break;
    case 'sayang': add('old', RICH({ seed: 3, expr: 'stern', facing: -1, look: -0.2, L: 'belly', blink: 0 }), [R2X + 1.5, 0, -3.8], { s: ST }); break;
    case 'mewah': {
      diners(4, 0, 'happy');
      add('civB', OWN({ seed: 7, expr: 'happy', facing: 1, L: 'hip', R: 'hip' }), [3.6, 0, 1.4]);
      add('civC', { ...CUS[1], seed: 55, facing: -1, step: stepP(f), expr: 'happy' }, [-5 + 4 * u, 0, 2.6]); break;
    }
    case 'heart': add('civB', OWN_POOR({ seed: 7, facing: 1, expr: 'sad', L: 'cheek', R: 'hang', tilt: 10, headTilt: 12, look: -0.5, blink: u > 0.3 ? 0 : blinkAt(f, 7) }), [59.9, 0, -1.7]); break;
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
const note = (p, rot = 0) => { p.g.save(); p.g.translate(300, 500); p.g.rotate(rot); p.g.fillStyle = '#5fae5f'; p.g.strokeStyle = '#173a1f'; p.g.lineWidth = 12; p.g.beginPath(); p.g.roundRect(-110, -60, 220, 120, 10); p.g.fill(); p.g.stroke(); p.g.fillStyle = '#e9f5de'; p.g.beginPath(); p.g.arc(0, 0, 34, 0, 7); p.g.fill(); p.g.restore(); };
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [], id = S.id, a = S.a, b = S.b, u = (f - a) / Math.max(1, b - a);
  if (id === 'nomoney' && u > 0.1 && u < 0.6) { // a coin crossed out: "I never ask for money"
    const k = q(u, 2); out.push(FX('coin' + k, (p) => { p.g.save(); p.g.translate(300, 500); p.ell(0, 0, 90, 90, '#f2c75c', 12); p.g.strokeStyle = '#c4232a'; p.g.lineWidth = 26; p.g.lineCap = 'round'; p.g.beginPath(); p.g.moveTo(-120, -120); p.g.lineTo(120, 120); p.g.moveTo(120, -120); p.g.lineTo(-120, 120); p.g.stroke(); p.g.restore(); }, [-2.7, 1.3, 2.3], 0.45));
  }
  if (id === 'timejump') { // calendar pages flipping
    const pg = Math.min(3, Math.floor(u * 4.4)), fade = 1 - ramp(u, 0.85, 1);
    out.push(FX('cal' + pg, (p) => { const g = p.g; g.save(); g.translate(300, 480); g.fillStyle = '#f6f1e6'; g.strokeStyle = '#1b1b1b'; g.lineWidth = 14; g.beginPath(); g.roundRect(-210, -260, 420, 520, 24); g.fill(); g.stroke(); g.fillStyle = '#c4232a'; g.beginPath(); g.roundRect(-210, -260, 420, 130, [24, 24, 0, 0]); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 78px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MINGGU', 0, -195); g.fillStyle = '#1b1b1b'; g.font = 'bold 250px Georgia, serif'; g.fillText(String(pg + 1), 0, 30); g.restore(); }, [0, 1.0, 5.6], 1.15, { alpha: fade, blob: false }));
  }
  if (id === 'seized') {
    const t0 = S_(47.78);
    if (f >= t0) { const k = (f - t0); out.push(FX('puff' + q(k / 15), (p) => { p.g.translate(150, 700); p.g.scale(1.1, 1.1); T.fxPuff(p, clamp(k / 15)); }, [0.2, 1.4, 0.8], 1.4));
      const rr = (i) => { let s = (i * 9301 + 49297) % 233280; return s / 233280; };
      for (let i = 0; i < 34; i++) { const d = Math.floor(i / 34 * 18); const t = k - d; if (t < 0) continue; const ang = rr(i) * Math.PI * 2, sp = 0.06 + rr(i + 50) * 0.1;
        const x = 0.2 + Math.cos(ang) * sp * t * 2.2, y = 1.5 + Math.sin(ang) * sp * t * 1.4 + 0.5 * Math.sin(t * 0.18) * 0 - 0.0016 * t * t, z = 1.0 + rr(i + 9) * 2.5 + t * 0.03;
        if (y < 0.1) continue; out.push(FX('note' + (i % 6), (p) => note(p, (i % 6) * 0.5 - 1.2), [x, y, z], 0.28 + rr(i + 3) * 0.12, { roll: q(t * 0.2 + i, 1) })); }
    }
  }
  if (id === 'loan') {
    const t0 = A('loan') + S_(2.0);
    out.push(FX('loan' + (f >= t0 ? 1 : 0), (p) => { const g = p.g; g.save(); g.translate(300, 500); g.fillStyle = '#f4ecd6'; g.strokeStyle = '#2a1e12'; g.lineWidth = 14; g.beginPath(); g.roundRect(-250, -330, 500, 660, 16); g.fill(); g.stroke();
      g.fillStyle = '#2a1e12'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 54px Georgia, serif'; g.fillText('PERJANJIAN', 0, -250); g.fillText('PINJAMAN', 0, -190);
      for (let i = 0; i < 6; i++) { g.fillRect(-190, -110 + i * 36, 380 - (i % 3) * 60, 10); }
      if (f >= t0) { g.rotate(-0.22); g.strokeStyle = '#c4232a'; g.fillStyle = '#c4232a'; g.lineWidth = 16; g.strokeRect(-215, 120, 430, 150); g.font = 'bold 92px Georgia, serif'; g.fillText('BUNGA 0%', 0, 196); }
      g.restore(); }, [0, 0.75, 2.9 + (f >= t0 ? Math.max(0, 0.5 - (f - t0) * 0.1) : 0)], 0.72 * (f >= t0 ? 1 + Math.max(0, 0.25 - (f - t0) * 0.05) : 1), { alpha: 1 - ramp(f, Bn('loan') - 8, Bn('loan')) }));
  }
  if (id === 'build' && u > 0.82) { const k = q(ramp(u, 0.82, 1)); for (const [x, z, s] of [[-6, 3, 7], [0, 4, 8], [6, 3, 7]]) out.push(FX('dust' + k, (p) => T.fxDust(p, k, '#f2d6b4'), [x, 2.6, z], s, { tint: '#ffd9b0' })); }
  if (id === 'past' && u > 0.35 && u < 0.7) { const k = q((u - 0.35) / 0.35); out.push(FX('env', (p) => { p.g.save(); p.g.translate(300, 500); p.g.fillStyle = '#c99a58'; p.g.strokeStyle = '#2a1e12'; p.g.lineWidth = 12; p.g.beginPath(); p.g.roundRect(-110, -70, 220, 140, 10); p.g.fill(); p.g.stroke(); p.g.restore(); }, [lerp(-0.2, 0.3, k), 1.15, 2.5], 0.22)); }
  if (id === 'heart' || id === 'ashamed') { // tears
    for (let i = 0; i < 3; i++) { const t = ((f * 0.02 + i * 0.37) % 1); out.push(FX('tear', (p) => T.fxDrip(p), [59.7 + (i % 2) * 0.35, 1.45 - t * 0.9, -1.45], 0.12, { alpha: 1 - t })); }
  }
  return out;
};
