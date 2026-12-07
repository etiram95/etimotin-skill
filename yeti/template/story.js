'use strict';
// КОЛОБОК — детерминированная 2D-анимация. renderAt(t) рисует любой кадр. getEvents() отдаёт синхроточки для звука.
const QS = new URLSearchParams(location.search), VERT = QS.get('fmt') === 'v', PART = parseInt(QS.get('part') || '0');
const W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080, FPS = 60, DUR = 64, KR = 56, X0 = 300, X_IZ = -40, CY0 = 560, GY = 800;
const OL = '#22152c';
const LANG = QS.get('lang') || 'ru';
// PARTS: 3–4 смысловых отрезка для рилсов (начало = действие, конец = крючок; references/reels.md)
const PARTS = [[0, 19.4], [18.9, 28.8], [28.6, 48.0], [47.6, 64.0]];
const S = {
  ru: {
    intro: 'Жили-были дед да баба', flour: ['по амбару помела,', 'по сусекам поскребла'], kuda: 'Куда?!', title: 'КОЛОБОК', zone: 'ЗОНА',
    zones: ['ДЕРЕВЕНСКИЕ ХОЛМЫ', 'ДРЕМУЧИЙ БОР', 'МЕДВЕЖИЙ ВОДОПАД', 'ЛИСЬЯ ОПУШКА'], time: 'ВРЕМЯ', bagels: 'БУБЛИКИ', esc: 'УШЁЛ ОТ:',
    badges: ['ДЕД', 'БАБА', 'ЗАЯЦ', 'ВОЛК', 'МЕДВЕДЬ'], eat: 'Я ТЕБЯ СЪЕМ!', call: 'КОЛОБОК, КОЛОБОК,', bear2: ['Я ТЕБЯ', 'СЪЕМ!'],
    song: [[['Я', 1, 67, 1], ['КО', 1, 71, 0], ['ЛО', 1, 74, 0], ['БОК,', 2, 74, 1], ['КО', 1, 72, 0], ['ЛО', 1, 71, 0], ['БОК!', 1, 69, 0]],
      [['Я', 1, 71, 1], ['ОТ', 1, 71, 1], ['ДЕ', 1, 74, 0], ['ДУШ', 1, 74, 0], ['КИ', 1, 72, 1], ['У', 1, 71, 0], ['ШЁЛ,', 2, 69, 0]],
      [['Я', 1, 69, 1], ['ОТ', 1, 69, 1], ['БА', 1, 72, 0], ['БУШ', 1, 72, 0], ['КИ', 1, 71, 1], ['У', 1, 69, 0], ['ШЁЛ,', 2, 67, 0]],
      [['И', 1, 67, 1], ['ОТ', 1, 71, 1], ['ТЕ', 1, 74, 0], ['БЯ,', 1, 79, 1], ['ЗА', 1, 76, 0], ['ЯЦ,', 1, 74, 1], ['УЙ', 1, 71, 0], ['ДУ!', 1, 67, 0]]],
    songW: [['И', 1, 67, 1], ['ОТ', 1, 71, 1], ['ТЕ', 1, 74, 0], ['БЯ,', 1, 79, 1], ['ВОЛК,', 2, 76, 1], ['УЙ', 1, 71, 0], ['ДУ!', 1, 67, 0]],
    songB: [['И', 1, 67, 1], ['ОТ', 1, 71, 1], ['ТЕ', 1, 74, 0], ['БЯ,', 1, 79, 1], ['МЕД', 1, 76, 0], ['ВЕДЬ,', 1, 74, 1], ['УЙ', 1, 71, 0], ['ДУ!', 1, 67, 0]],
    songF: ['Я', 'КО', 'ЛО', 'БОК,', 'КО', 'ЛО…'], songFsp: [1, 0, 0, 1, 0, 0],
    refr: ['Я ОТ ДЕДУШКИ УШЁЛ,', 'Я ОТ БАБУШКИ УШЁЛ,', 'Я ОТ ЗАЙЦА УШЁЛ,', 'Я ОТ ВОЛКА УШЁЛ,'],
    fox: ['Ах, Колобок, какой ты румяный!', 'Сядь на носок, спой ещё разок!'], am: 'АМ!',
    endT: 'КОЛОБОК УШЁЛ ОТ:', endB: ['ДЕДА', 'БАБЫ', 'ЗАЙЦА', 'ВОЛКА', 'МЕДВЕДЯ', 'ЛИСЫ'], fin: 'Тут и сказке конец.',
    part: 'ЧАСТЬ', hooks: ['КОЛОБОК, НО ЭТО ПЛАТФОРМЕР', 'ЗАЯЦ ХОЧЕТ ЕГО СЪЕСТЬ', 'ДВА БОССА: ВОЛК И МЕДВЕДЬ', 'ЛИСА НЕ ДЕРЁТСЯ. ОНА ХИТРЕЕ'],
  },
  en: {
    intro: 'Once upon a time lived Grandpa & Grandma', flour: ['swept the barn,', 'scraped the flour bin'], kuda: 'Where to?!', title: 'KOLOBOK', zone: 'ZONE',
    zones: ['VILLAGE HILLS', 'DEEP DARK WOODS', 'BEAR FALLS', 'FOX GLADE'], time: 'TIME', bagels: 'BAGELS', esc: 'ESCAPED:',
    badges: ['GRANDPA', 'GRANDMA', 'HARE', 'WOLF', 'BEAR'], eat: "I'LL EAT YOU UP!", call: 'KOLOBOK, KOLOBOK,', bear2: ["I'LL EAT", 'YOU UP!'],
    song: [[["I'M", 1, 67, 1], ['KO', 1, 71, 0], ['LO', 1, 74, 0], ['BOK,', 2, 74, 1], ['KO', 1, 72, 0], ['LO', 1, 71, 0], ['BOK!', 1, 69, 0]],
      [['I', 1, 71, 1], ['RAN', 1, 71, 1], ['A', 1, 74, 0], ['WAY', 1, 74, 1], ['FROM', 1, 72, 1], ['GRAND', 1, 71, 0], ['PA,', 2, 69, 0]],
      [['I', 1, 69, 1], ['RAN', 1, 69, 1], ['A', 1, 72, 0], ['WAY', 1, 72, 1], ['FROM', 1, 71, 1], ['GRAND', 1, 69, 0], ['MA,', 2, 67, 0]],
      [['AND', 1, 67, 1], ["I'LL", 1, 71, 1], ['RUN', 1, 74, 1], ['A', 1, 79, 0], ['WAY', 1, 76, 1], ['FROM', 1, 74, 1], ['YOU,', 1, 71, 1], ['HARE!', 1, 67, 0]]],
    songW: [['AND', 1, 67, 1], ["I'LL", 1, 71, 1], ['RUN', 1, 74, 1], ['FROM', 1, 79, 1], ['YOU,', 1, 76, 1], ['WOLF,', 2, 74, 1], ['TOO!', 1, 67, 0]],
    songB: [['AND', 1, 67, 1], ["I'LL", 1, 71, 1], ['RUN', 1, 74, 1], ['FROM', 1, 79, 1], ['YOU,', 1, 76, 1], ['BEAR,', 2, 74, 1], ['TOO!', 1, 67, 0]],
    songF: ["I'M", 'KO', 'LO', 'BOK,', 'KO', 'LO…'], songFsp: [1, 0, 0, 1, 0, 0],
    refr: ['I RAN FROM GRANDPA,', 'I RAN FROM GRANDMA,', 'I RAN FROM THE HARE,', 'I RAN FROM THE WOLF,'],
    fox: ['Oh, Kolobok, how rosy you are!', 'Sit on my nose, sing once more!'], am: 'GULP!',
    endT: 'KOLOBOK ESCAPED FROM:', endB: ['GRANDPA', 'GRANDMA', 'THE HARE', 'THE WOLF', 'THE BEAR', 'THE FOX'], fin: "And that's the end of the tale.",
    part: 'PART', hooks: ["KOLOBOK, BUT IT'S A PLATFORMER", 'THE HARE WANTS TO EAT HIM', 'TWO BOSSES: WOLF AND BEAR', "THE FOX DOESN'T FIGHT. SHE'S SMARTER"],
  },
}[LANG];

// ---------- utils
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = (a, b, x) => { const t = prog(x, a, b); return t * t * (3 - 2 * t); };
const eio = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eoc = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const eob = (t, s = 1.8) => { t = clamp(t, 0, 1) - 1; return t * t * ((s + 1) * t + s) + 1; };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const bump = (t, a, b) => t >= a && t <= b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0;
const damp = (dt, f = 26, d = 9) => dt < 0 ? 0 : Math.exp(-dt * d) * Math.cos(dt * f);
const win = (t, a, b) => t >= a && t < b;
const win2 = (t, a, b, f = 0.4) => ss(a, a + f, t) * (1 - ss(b - f, b, t)); // плавное окно
const rgbCache = {};
const rgb = h => rgbCache[h] || (rgbCache[h] = h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).slice(0, 3).map(Number));
const mixc = (a, b, t) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`; };
const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

// ---------- тайминг (сек)
const T = {
  jump: 10.6, land: 11.2, loop1: 15.25, stop1: 19.55, threat1: 19.6, song1: 21.2, charge1: 27.6, dash1: 28.0,
  zone2: 28.8, stop2: 30.75, threat2: 31.2, refr2: 32.8, sing2: 33.6, spring2: 35.3, loop2: 36.1,
  zone3: 38.4, stop3: 39.85, roar: 40.8, refr3: 42.4, sing3: 43.2, slam: 45.15, launch: 45.62, landB: 47.6,
  zone4: 48.0, fox1: 50.4, stop4: 52.1, fox2: 52.4, lift: 54.4, onNose: 56.0, sing4: 56.8, glint: 57.95, am: 58.4, end: 60.0,
};
// скорость по треку (px/s): ключи с косинусной интерполяцией
const VK = [[0, 0], [11.2, 0], [11.45, 350], [12.3, 1300], [14.95, 1350], [15.25, 1700], [16.0, 1700], [16.5, 1350], [18.7, 1300], [19.05, 800], [19.55, 0],
  [27.98, 0], [28.02, 2900], [28.9, 1800], [29.7, 1450], [30.2, 1300], [30.75, 0],
  [35.2, 0], [35.3, 2000], [36.8, 1950], [37.6, 1450], [39.3, 1300], [39.85, 0],
  [45.55, 0], [45.62, 1700], [47.6, 1550], [48.3, 1250], [50.2, 700], [51.5, 220], [52.1, 0], [64, 0]];
function vel(t) {
  for (let i = 0; i < VK.length - 1; i++) {
    const a = VK[i], b = VK[i + 1];
    if (t >= a[0] && t <= b[0]) { const p = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (0.5 - 0.5 * Math.cos(Math.PI * p)); }
  }
  return 0;
}
const DTU = 1 / 600, NU = Math.ceil(DUR / DTU) + 2, UA = new Float64Array(NU);
for (let i = 1, vp = vel(0); i < NU; i++) { const v = vel(i * DTU); UA[i] = UA[i - 1] + (v + vp) * 0.5 * DTU; vp = v; }
function U(t) { const f = clamp(t / DTU, 0, NU - 1.001), i = Math.floor(f); return UA[i] + (UA[i + 1] - UA[i]) * (f - i); }

// ---------- рельеф и трек
let FLATS = [];
const hills = x => 95 * Math.sin(x / 880 + 0.6) + 42 * Math.sin(x / 361 + 2) + 18 * Math.sin(x / 153 + 1);
function flatW(x) { let w = 1; for (const f of FLATS) { const d = x < f[0] ? f[0] - x : x > f[1] ? x - f[1] : 0; w *= ss(0, 420, d); } return w; }
const ground = x => GY + hills(x) * flatW(x);
const slope = x => (ground(x + 3) - ground(x - 3)) / 6;
const LOOPS = [];
function track(u) {
  let off = 0;
  for (const L of LOOPS) {
    if (u < L.u0) break;
    if (u < L.u0 + L.len) { const a = (u - L.u0) / L.r; return { x: L.cx + L.r * Math.sin(a), y: L.cy + L.r * Math.cos(a), rot: -a, loop: L, a }; }
    off += L.len;
  }
  const x = X0 + u - off; return { x, y: ground(x) - KR, rot: Math.atan(slope(x)) * 0.8, loop: null, a: 0 };
}
const SILL = { x: X_IZ, y: 708 - KR };
let KH, HX, KW, WX, KB, BX, KF, FX, ZB, JUMPS, LANDS, SKIDS, SPRINGS, BAGELS = [], DUSTS = [], EV = [], WOLF = {}, SHAKES = [];
function addDust(t, x, y, o = {}) { DUSTS.push(Object.assign({ t, x, y, n: 10, sp: 260, life: 0.7, dir: -1, col: '#f3e3c2', seed: DUSTS.length * 7.3, up: 0.6, size: 18 }, o)); }

function initWorld() {
  const tp = t => track(U(t));
  LOOPS.push({ u0: U(T.loop1), R: 250 });
  LOOPS.push({ u0: U(T.loop2), R: 250 });
  let off = 0;
  for (const L of LOOPS) { L.r = L.R - KR; L.len = 2 * Math.PI * L.r; L.cx = X0 + L.u0 - off; L.cy = GY - L.R; off += L.len; }
  KH = tp(T.stop1).x; HX = KH + 760;
  KW = tp(T.stop2).x; WX = KW + 560;
  KB = tp(T.stop3).x; BX = KB + 640;
  KF = tp(T.stop4).x; FX = KF + 330;
  JUMPS = [{ t0: 17.5, t1: 18.05, h: 300 }, { t0: T.spring2, t1: 35.95, h: 410 }, { t0: T.launch, t1: T.landB, h: 720 }];
  SPRINGS = [{ t: 17.5, x: tp(17.5).x }, { t: T.spring2, x: tp(T.spring2).x }];
  LANDS = [T.land, 18.05, 35.95, T.landB];
  SKIDS = [[19.05, 19.55], [30.2, 30.75], [39.3, 39.85]];
  FLATS = [[X_IZ - 2000, X0 + 260], [KH - 320, HX + 420], [KW - 320, WX + 460], [KB - 320, BX + 460], [KF - 380, FX + 520]];
  for (const L of LOOPS) FLATS.push([L.cx - 540, L.cx + 540]);
  for (const S of SPRINGS) FLATS.push([S.x - 170, S.x + 170]);
  ZB = [tp(29.2).x, tp(37.7).x, tp(47.0).x];
  // бублики: ровно на траектории колобка
  const bt = [12.6, 12.75, 12.9, 13.05, 13.8, 13.95, 14.1, 14.25, 14.4, 16.6, 16.75, 16.9, 17.6, 17.7, 17.8, 17.9, 18.0,
    28.6, 28.75, 28.9, 29.05, 29.2, 29.35, 29.5, 36.8, 36.95, 37.1, 37.4, 37.65, 37.9, 38.15, 38.4, 38.65, 38.9,
    45.9, 46.04, 46.18, 46.32, 46.46, 46.6, 46.74, 46.88, 47.02, 47.16, 47.3, 48.2, 48.45, 48.7, 48.95, 49.25];
  for (const t of bt) { const k = kState(t); BAGELS.push({ t, x: k.x, y: k.y }); EV.push({ t, type: 'bagel' }); }
  // волк: старт погони, срыв с петли, падение
  const L2 = LOOPS[1];
  WOLF.u0 = WX - X0 + LOOPS[0].len; WOLF.v = 1750; WOLF.t0 = 36.0;
  WOLF.tFall = WOLF.t0 + (L2.u0 + 2.45 * L2.r - WOLF.u0) / WOLF.v;
  const a = 2.45; WOLF.p0 = { x: L2.cx + L2.R * Math.sin(a), y: L2.cy + L2.R * Math.cos(a) };
  WOLF.vx = Math.cos(a) * WOLF.v * 0.35; WOLF.vy = -Math.sin(a) * WOLF.v * 0.35; WOLF.g = 3200;
  // время падения до земли
  const dy = GY - WOLF.p0.y; WOLF.tCrash = WOLF.tFall + (-WOLF.vy + Math.sqrt(WOLF.vy * WOLF.vy + 2 * WOLF.g * dy)) / WOLF.g;
  // пыль и толчки
  addDust(T.land, X0, GY, { n: 12, dir: 0 }); EV.push({ t: T.land, type: 'land' });
  for (const S of SKIDS) { for (let k = 0; k < 6; k++) addDust(S[0] + k * 0.08, tp(S[0] + k * 0.08).x - 40, GY, { n: 4, dir: -1, sp: 180 }); EV.push({ t: S[0], type: 'skid', dur: S[1] - S[0] }); }
  for (const Lt of [18.05, 35.95, T.landB]) { const k = kState(Lt); addDust(Lt, k.x, ground(k.x), { n: 12, dir: 0 }); EV.push({ t: Lt, type: 'land' }); }
  for (const J of JUMPS) EV.push({ t: J.t0, type: J.h > 500 ? 'launch' : 'spring' });
  EV.push({ t: T.loop1, type: 'loop' }, { t: T.loop2, type: 'loop' });
  SHAKES.push([30.72, 9, 6], [T.slam + 0.05, 22, 4], [WOLF.tCrash, 12, 6], [T.landB, 8, 7]);
  addDust(30.72, WX, GY, { n: 14, dir: 0, sp: 320 }); EV.push({ t: 30.72, type: 'thud' });
  addDust(WOLF.tCrash, WOLF.p0.x + WOLF.vx * (WOLF.tCrash - WOLF.tFall), GY, { n: 18, dir: 0, sp: 380 }); EV.push({ t: WOLF.tCrash, type: 'crash' });
  addDust(T.slam + 0.05, BX - 90, GY, { n: 20, dir: 0, sp: 420, size: 26 });
  addDust(28.35, KH + 250, GY, { n: 12, dir: 0 }); EV.push({ t: 28.35, type: 'faceplant' });
  for (let k = 0; k < 4; k++) addDust(27.6 + k * 0.1, KH - 30, GY, { n: 5, dir: -1, sp: 300 });
  addDust(T.dash1, KH - 20, GY, { n: 16, dir: -1, sp: 520 });
}

// ---------- колобок
function foxHead(t) { // поворот головы и челюсти лисы
  let rot = 0.03 * Math.sin(t * 1.3), jaw = 0;
  rot -= 0.2 * ss(54.5, 55.6, t) - 0.08 * ss(56.0, 56.6, t);
  rot -= 0.45 * ss(58.0, 58.25, t); jaw = ss(58.02, 58.26, t) + (win(t, 50.15, 53.3) || win(t, 53.55, 56.2) ? 0.16 * Math.abs(Math.sin(t * 17)) : 0);
  return { rot, jaw };
}
function foxPivot() { return { x: FX - 70, y: GY - 95 }; }
function foxNose(t) {
  const p = foxPivot(), h = foxHead(t), c = Math.cos(h.rot), s = Math.sin(h.rot), lx = -140, ly = 4;
  return { x: p.x + lx * c - ly * s, y: p.y + lx * s + ly * c };
}
function kState(t) {
  const s = { x: 0, y: 0, rot: 0, spin: 0, sx: 1, sy: 1, mode: 'run', vx: 0 };
  if (t < T.jump) {
    s.x = SILL.x; s.y = SILL.y; s.mode = 'sill';
    const c = bump(t, 10.3, 10.62); s.sy = 1 - 0.24 * c; s.sx = 1 + 0.16 * c;
    const w = bump(t, 8.35, 8.9); s.sx *= 1 + 0.12 * Math.sin(t * 40) * w; s.sy *= 1 - 0.12 * Math.sin(t * 40) * w;
    return s;
  }
  if (t < T.land) {
    const p = prog(t, T.jump, T.land);
    s.x = lerp(SILL.x, X0, p); s.y = lerp(SILL.y, ground(X0) - KR, p) - 170 * 4 * p * (1 - p);
    s.spin = p * Math.PI * 2; s.rot = -0.3 + p * 0.3; s.mode = 'air'; s.vx = (X0 - SILL.x) / (T.land - T.jump);
    return s;
  }
  const u = U(t), tp = track(u);
  s.x = tp.x; s.y = tp.y; s.rot = tp.rot; s.spin = u / KR; s.loop = tp.loop; s.vx = vel(t);
  for (const J of JUMPS) if (t >= J.t0 && t <= J.t1) {
    const p = prog(t, J.t0, J.t1); s.y -= J.h * 4 * p * (1 - p); s.mode = 'air'; s.rot = lerp(-0.25, 0.2, p) * (J.h > 500 ? 0.4 : 1);
  }
  for (const Lt of LANDS) { const dt = t - Lt; if (dt >= 0 && dt < 0.7) { const k = 0.3 * damp(dt, 24, 8); s.sx *= 1 + k; s.sy *= 1 - k; } }
  for (const J of JUMPS) { const c = bump(t, J.t0 - 0.12, J.t0 + 0.02); s.sy *= 1 - 0.2 * c; s.sx *= 1 + 0.12 * c; }
  for (const S of SKIDS) s.rot -= 0.3 * bump(t, S[0], S[1] + 0.2);
  if (s.mode === 'run') s.sy *= 1 + 0.025 * Math.sin(t * 22) * clamp(s.vx / 1300, 0, 1);
  if (t >= T.charge1 && t < 28.5) { s.mode = 'dash'; if (t < T.dash1) s.spin += (t - T.charge1) * (t - T.charge1) * 120; s.spin += (t - T.charge1) * 30; }
  if (t >= 18.6 && t < 28.0) s.sy *= 1 + 0.03 * Math.sin(t * 9); // дыхание в диалоге
  // лиса: лента поднимает на нос
  if (t >= T.lift) {
    const P0 = { x: KF, y: GY - KR }, N = foxNose(t), P3 = { x: N.x, y: N.y - 9 - KR };
    if (t < T.onNose) {
      const p = eio(prog(t, 54.9, T.onNose)), P1 = { x: KF - 60, y: GY - 380 }, P2 = { x: P3.x - 140, y: P3.y - 300 };
      const q = 1 - p;
      s.x = q * q * q * P0.x + 3 * q * q * p * P1.x + 3 * q * p * p * P2.x + p * p * p * P3.x;
      s.y = q * q * q * P0.y + 3 * q * q * p * P1.y + 3 * q * p * p * P2.y + p * p * p * P3.y;
      s.y -= 6 * Math.sin((t - T.lift) * 8) * (1 - p); s.rot = 0.25 * Math.sin((t - T.lift) * 3) * (1 - p); s.mode = 'float';
    } else {
      s.x = P3.x; s.y = P3.y - 6 * Math.abs(Math.sin((t - 56.8) * 8)) * win2(t, 56.8, 58.1, 0.1);
      s.rot = foxHead(t).rot * 0.6; s.mode = 'nose';
      const toss = t - 58.05; if (toss > 0) { s.y -= 260 * toss - 1900 * toss * toss; s.x -= 120 * toss; s.spin = toss * 20; }
      const dt = t - T.onNose; if (dt < 0.6) { const k = 0.25 * damp(dt, 22, 7); s.sx *= 1 + k; s.sy *= 1 - k; }
    }
  }
  return s;
}
function kFace(t) {
  const f = { lx: 1, ly: 0.05, blink: 0, mouth: 'smile', open: 0, blush: 0, happy: 0, eyeScale: 1, brow: 0, faceVis: 1, worried: 0 };
  const bl = (t * 1.0) % 3.3; if (bl < 0.12) f.blink = Math.sin(bl / 0.12 * Math.PI);
  if (t < 9.6) { f.eyeScale = 0; f.faceVis = 0; return f; }
  if (t < T.jump) {
    f.eyeScale = eob(prog(t, 9.6, 9.82)); f.lx = t < 9.85 ? 0 : t < 10.05 ? -1 : t < 10.25 ? 1 : 0.6; f.ly = 0;
    f.mouth = t < 9.75 ? 'none' : t < 10.2 ? 'o' : 'grin'; f.open = 0.5; f.brow = t > 10.2 ? 1 : 0; return f;
  }
  if (t < T.land) { f.mouth = 'grin'; f.lx = 0.8; f.ly = 0.6; return f; }
  for (const S of SKIDS) if (win(t, S[0], S[1] + 0.3)) { f.mouth = 'o'; f.open = 0.7; f.eyeScale = 1.15; }
  if (win(t, T.threat1, 20.7)) { f.mouth = 'o'; f.open = 0.5; f.eyeScale = 1.12; }
  if (win(t, 20.7, T.song1)) { f.mouth = 'grin'; f.brow = 1; f.lx = 0.9; }
  const syl = curSyl(t);
  if (syl) { f.mouth = 'sing'; f.open = Math.pow(Math.sin(Math.PI * clamp((t - syl.t) / (syl.dur * 0.9), 0, 1)), 0.6); f.lx = 0.6; f.ly = -0.6; f.brow = 0.6; }
  if (win(t, T.charge1, 28.5)) f.faceVis = 0;
  if (win(t, 28.5, 30.2) || win(t, 36.0, 39.3)) { f.mouth = 'grin'; f.brow = 1; }
  if (win(t, 30.75, T.refr2)) { f.mouth = 'o'; f.open = 0.4; f.eyeScale = 1.1; f.lx = 1; }
  if (win(t, 35.2, 36.0)) { f.mouth = 'grin'; f.lx = 1; f.ly = 0.5; }
  if (win(t, T.roar, T.refr3)) { f.mouth = 'o'; f.open = 0.8; f.happy = 0; f.eyeScale = 0.6; f.brow = -1; }
  if (win(t, T.launch, T.landB)) { f.mouth = 'o'; f.open = 1; f.happy = 1; f.lx = 1; f.ly = 0.3; }
  if (t >= 49.6) { f.blush = ss(50.4, 52.4, t); f.lx = 1; f.ly = -0.2; f.mouth = 'smile'; }
  if (win(t, 52.6, 57.97)) { f.happy = 1; f.blush = 1; f.mouth = syl ? 'sing' : 'smile'; }
  if (t >= 57.97) { f.happy = 0; f.mouth = 'o'; f.open = 0.9; f.eyeScale = 1.25; f.lx = 0.3; f.ly = 0.9; f.worried = 1; f.blush = 0.4; }
  return f;
}
function drawKolobok(c, t, k, f, opt = {}) {
  const r = KR;
  c.save(); c.translate(k.x, k.y); c.rotate(k.rot); c.translate(0, r); c.scale(k.sx, k.sy); c.translate(0, -r);
  // тело
  const golden = opt.golden ?? 1;
  const g = c.createRadialGradient(-r * 0.35, -r * 0.42, 4, 0, 0, r * 1.2);
  g.addColorStop(0, mixc('#fbf3e4', '#fff3bf', golden)); g.addColorStop(0.35, mixc('#f2e2c4', '#ffc94a', golden));
  g.addColorStop(0.78, mixc('#dcc49a', '#e8932a', golden)); g.addColorStop(1, mixc('#b8a07a', '#a9561a', golden));
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  // корочка вращается
  c.save(); c.clip();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39 + k.spin, rr = r * (0.3 + 0.55 * hash(i + 3));
    c.beginPath(); c.ellipse(Math.cos(a) * rr, Math.sin(a) * rr, 7 + 6 * hash(i), 4 + 3 * hash(i + 9), a, 0, Math.PI * 2);
    c.fillStyle = `rgba(140,60,10,${0.22 * golden + 0.05})`; c.fill();
  }
  for (let i = 0; i < 14; i++) { const a = i * 1.7 + k.spin, rr = r * 0.85 * hash(i + 20); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 2.5, 2.5); }
  c.restore();
  c.lineWidth = 5; c.strokeStyle = OL; c.stroke();
  c.beginPath(); c.arc(-4, -4, r * 0.82, -2.6, -1.4); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke();
  // лицо
  if (f.faceVis > 0) {
    c.globalAlpha = f.faceVis;
    const fx = f.lx * r * 0.13, fy = f.ly * r * 0.06;
    if (f.blush > 0) { c.fillStyle = `rgba(255,90,110,${0.25 + 0.4 * f.blush})`; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(fx + sx * r * 0.52, fy + r * 0.16, r * 0.17 * (1 + f.blush * 0.3), r * 0.1, 0, 0, Math.PI * 2); c.fill(); } }
    const es = f.eyeScale;
    for (const sx of [-1, 1]) {
      const ex = fx + sx * r * 0.3, ey = fy - r * 0.18;
      if (f.happy > 0.5) { c.beginPath(); c.arc(ex, ey + 6, r * 0.13, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 5; c.strokeStyle = OL; c.stroke(); continue; }
      if (es <= 0.01) continue;
      const er = r * 0.2 * es, lid = f.blink;
      c.beginPath(); c.ellipse(ex, ey, er * 0.82, er * (1 - lid * 0.92), 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = OL; c.stroke();
      if (lid < 0.7) {
        c.beginPath(); c.arc(ex + f.lx * er * 0.32, ey + f.ly * er * 0.32, er * 0.48, 0, Math.PI * 2); c.fillStyle = '#1a1020'; c.fill();
        c.beginPath(); c.arc(ex + f.lx * er * 0.32 - er * 0.18, ey + f.ly * er * 0.32 - er * 0.2, er * 0.16, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
      }
      if (f.brow) { c.beginPath(); const by = ey - er * 1.25 - f.brow * 4; c.moveTo(ex - er * 0.8, by + sx * f.brow * 3 + (f.worried ? -sx * 6 : 0)); c.lineTo(ex + er * 0.8, by - sx * f.brow * 3 + (f.worried ? sx * 6 : 0)); c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = OL; c.stroke(); }
    }
    const mx = fx * 1.1, my = fy + r * 0.32;
    c.lineWidth = 4; c.strokeStyle = OL; c.lineCap = 'round';
    if (f.mouth === 'smile') { c.beginPath(); c.arc(mx, my - 8, r * 0.26, 0.35, Math.PI - 0.35); c.stroke(); }
    else if (f.mouth === 'grin') { c.beginPath(); c.moveTo(mx - r * 0.3, my - 4); c.quadraticCurveTo(mx, my + r * 0.32, mx + r * 0.3, my - 6); c.closePath(); c.fillStyle = '#7a1f2a'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(mx - r * 0.24, my - 2); c.lineTo(mx + r * 0.24, my - 3); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); }
    else if (f.mouth === 'o' || f.mouth === 'sing') {
      const o = f.mouth === 'sing' ? 0.25 + 0.75 * f.open : 0.4 + 0.6 * f.open;
      c.beginPath(); c.ellipse(mx, my, r * 0.15 + r * 0.05 * o, r * 0.06 + r * 0.17 * o, 0, 0, Math.PI * 2); c.fillStyle = '#7a1f2a'; c.fill(); c.stroke();
      c.beginPath(); c.ellipse(mx, my + r * 0.1 * o, r * 0.09, r * 0.05 * o, 0, 0, Math.PI * 2); c.fillStyle = '#ff7a8a'; c.fill();
    }
    c.globalAlpha = 1;
  }
  c.restore();
  // вихрь при спин-дэше
  if (opt.swirl > 0) {
    c.save(); c.translate(k.x, k.y);
    for (let i = 0; i < 3; i++) { c.beginPath(); const a = k.spin * 1.3 + i * 2.1; c.arc(0, 0, r + 8 + i * 5, a, a + 1.9); c.lineWidth = 7 - i * 2; c.strokeStyle = `rgba(255,240,190,${0.7 * opt.swirl})`; c.lineCap = 'round'; c.stroke(); }
    c.restore();
  }
}

// ---------- персонажи (мульт-вектор с обводкой)
function E(c, x, y, rx, ry, rot, fill, lw = 5) { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = OL; c.stroke(); } }
function P(c, pts, fill, lw = 5) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = OL; c.lineJoin = 'round'; c.stroke(); } }
function eye(c, x, y, r, lx, ly, lid = 0, iris = '#1a1020', lidCol = null) {
  c.save(); c.beginPath(); c.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.clip();
  c.beginPath(); c.arc(x + lx * r * 0.35, y + ly * r * 0.35, r * 0.5, 0, Math.PI * 2); c.fillStyle = iris; c.fill();
  c.beginPath(); c.arc(x + lx * r * 0.35, y + ly * r * 0.35, r * 0.25, 0, Math.PI * 2); c.fillStyle = '#120a18'; c.fill();
  c.beginPath(); c.arc(x + lx * r * 0.35 - r * 0.2, y + ly * r * 0.35 - r * 0.22, r * 0.16, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
  if (lid > 0 && lidCol) { c.fillStyle = lidCol; c.fillRect(x - r * 2, y - r * 2, r * 4, r + 2 * r * lid); }
  c.restore();
  c.beginPath(); c.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2); c.lineWidth = 3.5; c.strokeStyle = OL; c.stroke();
  if (lid > 0 && lidCol) { c.beginPath(); c.moveTo(x - r * 0.9, y - r + 2 * r * lid); c.lineTo(x + r * 0.9, y - r + 2 * r * lid); c.lineWidth = 4; c.stroke(); }
}
function stars(c, x, y, t, n = 4) {
  for (let i = 0; i < n; i++) {
    const a = t * 5 + i * Math.PI * 2 / n, px = x + Math.cos(a) * 70, py = y + Math.sin(a) * 18;
    c.save(); c.translate(px, py); c.rotate(t * 4 + i); c.beginPath();
    for (let j = 0; j < 10; j++) { const rr = j % 2 ? 7 : 17, aa = j * Math.PI / 5; c.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
    c.closePath(); c.fillStyle = '#ffe14d'; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); c.restore();
  }
}
// ЗАЯЦ
function hareState(t) {
  const s = { x: HX, y: GY, rot: 0, pose: 'idle', sx: 1, sy: 1, droop: 0, tap: 0, mouth: 0, look: -1 };
  if (t < 18.5) { s.x = HX + 700; return s; }
  if (t < 19.3) {
    const hop = t < 18.9 ? 0 : 1, p = prog(t, 18.5 + hop * 0.4, 18.9 + hop * 0.4);
    s.x = lerp(HX + 520 - hop * 260, HX + 260 - hop * 260, p); s.y = GY - 120 * 4 * p * (1 - p); s.pose = 'hop';
  }
  for (const L of [18.9, 19.3]) { const dt = t - L; if (dt >= 0 && dt < 0.5) { const k = 0.25 * damp(dt, 25, 9); s.sx = 1 + k; s.sy = 1 - k; } }
  if (win(t, T.threat1, T.song1)) { s.pose = 'threat'; s.mouth = 0.5 + 0.5 * Math.abs(Math.sin(t * 14)); }
  if (win(t, T.song1, 27.85)) { s.pose = 'listen'; s.tap = t > 23 ? Math.abs(Math.sin(t * 9)) : 0; s.droop = ss(24.5, 25.5, t); s.look = -0.6; }
  if (t >= 27.85) {
    const p = prog(t, 27.85, 28.35); s.pose = 'pounce';
    s.x = lerp(HX, KH + 250, eio(p)); s.y = GY - 170 * 4 * p * (1 - p); s.rot = -1.45 * eoc(p);
    if (t >= 28.35) { s.pose = 'flat'; s.x = KH + 250; s.y = GY; s.rot = -1.45; }
  }
  return s;
}
function drawHare(c, t, s) {
  c.save(); c.translate(s.x, s.y); c.rotate(s.rot); c.scale(-s.sx, s.sy); // смотрит влево
  const G = '#bfc3d6', Wt = '#f6f6fb', ear = Math.sin(t * 3) * 0.05 + s.droop * 0.6;
  const up = s.pose === 'threat' || s.pose === 'pounce';
  // уши
  for (const [ex, er] of [[-14, -0.18 - ear], [16, 0.16 + ear * 1.3]]) {
    c.save(); c.translate(ex, -196); c.rotate(er + (up ? 0 : 0)); E(c, 0, -48, 14, 52, 0, G); E(c, 0, -44, 6, 38, 0, '#ffb3c8', 0); c.restore();
  }
  // ноги
  E(c, -26, -10 + s.tap * -10, 30, 12, 0, Wt); E(c, 26, -10, 30, 12, 0, Wt);
  E(c, 0, -78, 48, 64, 0, G); E(c, 8, -70, 30, 44, 0, Wt, 0);
  // лапы
  if (up) { for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 32, -110); c.lineTo(sx * 62, -168); c.lineWidth = 16; c.strokeStyle = OL; c.lineCap = 'round'; c.stroke(); c.lineWidth = 10; c.strokeStyle = G; c.stroke(); E(c, sx * 64, -172, 13, 13, 0, Wt); } }
  else { E(c, 30, -92, 12, 24, 0.4, G); E(c, -22, -92, 12, 24, -0.3, G); }
  // голова
  E(c, 0, -160, 44, 40, 0, G); E(c, 14, -146, 24, 17, 0, Wt, 0);
  eye(c, -6, -170, 11, 1, 0, s.pose === 'listen' ? 0.35 + 0.25 * ss(26, 27, t) : 0, '#3a2a6a', G); eye(c, 22, -170, 11, 1, 0, s.pose === 'listen' ? 0.35 + 0.25 * ss(26, 27, t) : 0, '#3a2a6a', G);
  E(c, 36, -152, 6, 5, 0, '#ff7fa0', 2);
  if (s.mouth > 0) { E(c, 26, -134, 9, 6 + 8 * s.mouth, 0, '#6a1a2a', 3); c.fillStyle = '#fff'; c.fillRect(22, -142, 8, 9); c.strokeRect(22, -142, 8, 9); }
  else { c.beginPath(); c.moveTo(18, -138); c.quadraticCurveTo(26, -132, 34, -138); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); c.fillStyle = '#fff'; c.fillRect(23, -137, 7, 8); }
  c.restore();
  if (s.pose === 'flat' && t < 30) stars(c, s.x - 60, s.y - 100, t);
}
// ВОЛК
function wolfState(t) {
  const s = { x: WX, y: GY, rot: 0, pose: 'stand', face: -1, sx: 1, sy: 1, jaw: 0, run: 0, lick: 0 };
  if (t < 30.2) { s.x = WX + 900; s.y = GY - 400; return s; }
  if (t < 30.72) { const p = prog(t, 30.2, 30.72); s.x = lerp(WX + 420, WX, p); s.y = lerp(GY - 300, GY, p) - 180 * 4 * p * (1 - p); s.pose = 'leap'; s.rot = lerp(0.4, 0, p); return s; }
  { const dt = t - 30.72; if (dt < 0.5) { const k = 0.3 * damp(dt, 24, 9); s.sx = 1 + k; s.sy = 1 - k; } }
  if (win(t, 30.8, 33.3)) { s.pose = 'snarl'; s.jaw = 0.5 + 0.4 * Math.abs(Math.sin(t * 12)); }
  if (win(t, 33.3, 35.45)) { s.pose = 'stand'; s.lick = bump(t, 33.9, 34.5); s.sy *= 1 - 0.12 * ss(34.7, 35.3, t); }
  if (win(t, 35.45, 35.9)) { const p = prog(t, 35.45, 35.9); s.y = GY - 280 * 4 * p * (1 - p); s.pose = 'leap'; s.jaw = t < 35.6 ? 1 : 0; s.rot = -0.3 * (1 - p); }
  if (t >= 35.9) { s.face = 1; s.pose = 'run'; s.run = t * 14; }
  if (t >= WOLF.t0) {
    const uw = WOLF.u0 + WOLF.v * (t - WOLF.t0);
    if (t < WOLF.tFall) { const tp = track(uw); s.x = tp.x - KR * Math.sin(-tp.rot) * 0 ; s.y = tp.y + KR; if (tp.loop) { s.x = tp.loop.cx + tp.loop.R * Math.sin(tp.a); s.y = tp.loop.cy + tp.loop.R * Math.cos(tp.a); } s.rot = tp.rot; }
    else if (t < WOLF.tCrash) { const d = t - WOLF.tFall; s.x = WOLF.p0.x + WOLF.vx * d; s.y = WOLF.p0.y + WOLF.vy * d + 0.5 * WOLF.g * d * d; s.rot = -2.45 + d * 5; s.pose = 'fall'; s.jaw = 1; }
    else { s.x = WOLF.p0.x + WOLF.vx * (WOLF.tCrash - WOLF.tFall); s.y = GY; s.rot = 0; s.pose = 'flat'; const dt = t - WOLF.tCrash; s.sy = 0.4 + 0.15 * damp(dt, 20, 6); s.sx = 1.5; }
  }
  return s;
}
function drawWolf(c, t, s) {
  c.save(); c.translate(s.x, s.y); c.rotate(s.rot); c.scale(s.face * s.sx, s.sy);
  const G = '#6f7ea1', Lt = '#c7d0e4', D = '#4b5677';
  const leg = (x, ph) => { const a = s.pose === 'run' || s.pose === 'fall' ? Math.sin(s.run + ph + t * 30 * (s.pose === 'fall')) * 0.7 : s.pose === 'leap' ? 0.6 : 0; c.save(); c.translate(x, -70); c.rotate(a); E(c, 0, 32, 13, 38, 0, D); E(c, 4, 68, 16, 9, 0, D); c.restore(); };
  leg(-60, 0); leg(55, 2);
  // хвост
  c.save(); c.translate(-95, -110); c.rotate(-0.7 + 0.2 * Math.sin(t * 6)); E(c, -50, 0, 60, 24, 0, G); E(c, -98, 0, 18, 15, 0, Lt); c.restore();
  E(c, 0, -100, 100, 48, 0, G); E(c, 10, -78, 70, 22, 0, Lt, 0);
  leg(-30, 3); leg(80, 1);
  // голова
  c.save(); c.translate(100, -150);
  P(c, [-25, -35, -10, -95, 15, -40], G); P(c, [10, -30, 30, -88, 45, -25], G);
  E(c, 0, 0, 48, 40, 0, G);
  // морда, челюсть
  c.save(); c.translate(45, 22); c.rotate(s.jaw * 0.55); E(c, 32, 6, 40, 13, 0, Lt); if (s.jaw > 0.05) { c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) P(c, [12 + i * 15, -6, 19 + i * 15, -18, 26 + i * 15, -6], '#fff', 2); } c.restore();
  E(c, 52, 8, 46, 17, 0, Lt);
  if (s.jaw > 0.05) { for (let i = 0; i < 4; i++) P(c, [32 + i * 14, 22, 39 + i * 14, 34, 46 + i * 14, 22], '#fff', 2); }
  E(c, 98, 2, 10, 8, 0, '#1a1020', 3);
  if (s.lick > 0) E(c, 70, 28, 12, 8 + 10 * s.lick, 0.3, '#ff6a7a', 3);
  if (s.pose === 'flat') { for (const ex of [8, 34]) { c.beginPath(); c.moveTo(ex - 8, -20); c.lineTo(ex + 8, -6); c.moveTo(ex + 8, -20); c.lineTo(ex - 8, -6); c.lineWidth = 4; c.strokeStyle = OL; c.stroke(); } }
  else { eye(c, 8, -14, 11, 1, 0, s.pose === 'stand' ? 0.3 : 0, '#d8a21a', G); eye(c, 34, -14, 11, 1, 0, s.pose === 'stand' ? 0.3 : 0, '#d8a21a', G);
    c.beginPath(); c.moveTo(-6, -32); c.lineTo(22, -24); c.moveTo(24, -24); c.lineTo(48, -30); c.lineWidth = 5; c.strokeStyle = OL; c.stroke(); }
  c.restore(); c.restore();
  if (s.pose === 'flat' && t < WOLF.tCrash + 2) stars(c, s.x, s.y - 70, t);
}
// МЕДВЕДЬ
function bearState(t) {
  const s = { x: BX, y: GY, pose: 'idle', roar: 0, arm: 0, slam: 0, hive: 0, sx: 1, sy: 1, eyes: 0 };
  if (win(t, T.roar, T.refr3)) { s.pose = 'roar'; s.roar = ss(40.75, 40.95, t) * (1 - ss(42.2, 42.4, t)); }
  if (win(t, T.refr3, 44.6)) s.eyes = ss(42.6, 44, t);
  s.arm = ss(44.6, 45.05, t) * (1 - ss(T.slam - 0.02, T.slam + 0.06, t));
  s.slam = ss(T.slam - 0.03, T.slam + 0.05, t) * (1 - ss(45.6, 46.0, t));
  if (t > T.slam) { const dt = t - T.slam; s.sy = 1 - 0.12 * damp(dt, 20, 6); s.sx = 1 + 0.08 * damp(dt, 20, 6); }
  if (t > 45.75) { s.pose = 'stung'; s.hive = 1; }
  return s;
}
function drawBear(c, t, s) {
  c.save(); c.translate(s.x, s.y); c.scale(-s.sx, s.sy); // смотрит влево
  const B = '#8b5a34', L = '#c99560', D = '#6a4026';
  E(c, -50, -30, 42, 34, 0, D); E(c, 50, -30, 42, 34, 0, D);
  E(c, 0, -170, 122, 150, 0, B); E(c, 12, -150, 76, 102, 0, L, 0);
  // лапы
  const flail = s.pose === 'stung' ? Math.sin(t * 22) * 0.6 : 0;
  c.save(); c.translate(-90, -230); c.rotate(-0.4 + flail); E(c, -10, 50, 30, 60, 0.2, B); c.restore();
  c.save(); c.translate(95, -240); c.rotate(0.3 - s.arm * 2.6 + s.slam * 0.9 - flail + (s.pose === 'roar' ? -0.8 : 0)); E(c, 10, 55, 32, 64, -0.2, B);
  for (let i = 0; i < 3; i++) P(c, [-2 + i * 12, 112, 2 + i * 12, 128, 8 + i * 12, 112], '#f5efe0', 2); c.restore();
  // голова
  c.save(); c.translate(12, -335 + s.roar * -8); c.rotate(s.roar * 0.12);
  E(c, -52, -60, 26, 26, 0, B); E(c, 58, -62, 26, 26, 0, B); E(c, -52, -60, 12, 12, 0, L, 0); E(c, 58, -62, 12, 12, 0, L, 0);
  E(c, 0, 0, 78, 70, 0, B);
  E(c, 18, 30, 44, 32, 0, L);
  E(c, 26, 12, 15, 11, 0, '#1a1020', 3);
  if (s.roar > 0.05) { E(c, 24, 50, 30, 10 + 32 * s.roar, 0, '#5e1622', 4); for (let i = 0; i < 3; i++) P(c, [6 + i * 14, 50 - 26 * s.roar, 12 + i * 14, 38 - 26 * s.roar, 18 + i * 14, 50 - 26 * s.roar], '#fff', 2); }
  else { c.beginPath(); c.moveTo(4, 44); c.quadraticCurveTo(24, 54, 44, 42); c.lineWidth = 4; c.strokeStyle = OL; c.stroke(); }
  const lid = s.pose === 'roar' ? 0.35 : s.eyes * 0.55;
  eye(c, -14, -18, 12, 1, 0.1, lid, '#3a2414', B); eye(c, 38, -20, 12, 1, 0.1, lid, '#3a2414', B);
  if (s.pose === 'roar' || s.eyes > 0.3) { c.beginPath(); c.moveTo(-30, -38); c.lineTo(0, -28); c.moveTo(22, -30); c.lineTo(52, -40); c.lineWidth = 6; c.strokeStyle = OL; c.stroke(); }
  if (s.hive) { // улей на голове
    c.save(); c.translate(6, -58); E(c, 0, 0, 52, 40, 0, '#e2a72e'); for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(0, i * 13, 50 - Math.abs(i) * 8, 4, 0, 0, Math.PI * 2); c.fillStyle = '#9a6414'; c.fill(); } E(c, 0, 18, 9, 7, 0, '#3a2414', 2); c.restore();
  }
  c.restore(); c.restore();
  if (s.hive) for (let i = 0; i < 7; i++) {
    const a = t * (6 + i) + i * 2, bx = s.x + Math.cos(a) * (90 + 20 * Math.sin(t * 3 + i)), by = s.y - 410 + Math.sin(a * 1.3) * 60;
    E(c, bx, by, 9, 7, 0, '#ffd23f', 2); c.fillStyle = OL; c.fillRect(bx - 2, by - 7, 3, 14); E(c, bx - 2, by - 9, 6, 4, -0.5, 'rgba(255,255,255,0.7)', 1.5);
  }
}
// ЛИСА (смотрит влево, лежит)
function drawFox(c, t) {
  const O = '#ef7a2a', Wt = '#fff6ea', D = '#2a1a1a', h = foxHead(t), p = foxPivot();
  c.save(); c.translate(FX, GY);
  // хвост
  c.save(); c.translate(100, -55); c.rotate(-0.55 + 0.18 * Math.sin(t * 1.6));
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(90, -90, 170, -40); c.quadraticCurveTo(110, 20, 0, 20); c.closePath(); c.fillStyle = O; c.fill(); c.lineWidth = 5; c.strokeStyle = OL; c.stroke();
  E(c, 160, -38, 26, 18, -0.3, Wt); c.restore();
  E(c, 95, -15, 42, 17, 0, O); E(c, 20, -50, 118, 47, 0, O); E(c, -12, -30, 70, 20, 0, Wt, 0);
  for (const dy of [-6, -22]) { E(c, -95, -12 + dy * 0.3, 58, 12, 0, O); E(c, -148, -12 + dy * 0.3, 14, 11, 0, D); }
  c.restore();
  // голова
  c.save(); c.translate(p.x, p.y); c.rotate(h.rot);
  P(c, [-10, -30, -22, -98, 20, -42], O); P(c, [-17, -78, -22, -98, -6, -70], D, 0);
  P(c, [18, -30, 28, -98, 55, -30], O); P(c, [26, -78, 28, -98, 38, -74], D, 0);
  E(c, -25, -2, 58, 44, 0, O);
  P(c, [-10, 30, 25, 20, 40, 48], Wt, 3);
  // челюсть
  c.save(); c.translate(-60, 16); c.rotate(h.jaw * 0.75); E(c, -40, 4, 52, 12, 0, Wt); if (h.jaw > 0.05) for (let i = 0; i < 4; i++) P(c, [-80 + i * 14, -6, -74 + i * 14, -20, -68 + i * 14, -6], '#fff', 2); c.restore();
  E(c, -92, 4, 54, 18, 0, O); E(c, -88, 12, 42, 8, 0, Wt, 0);
  if (h.jaw > 0.05) for (let i = 0; i < 4; i++) P(c, [-122 + i * 14, 18, -116 + i * 14, 30, -110 + i * 14, 18], '#fff', 2);
  E(c, -140, 4, 10, 9, 0, D, 3);
  // глаз: хитрый, на «АМ» — распахнут
  const open = ss(57.9, 57.98, t), sleepy = win(t, 56.0, 57.9) ? 1 : 0;
  if (sleepy && !open) { c.beginPath(); c.arc(-50, -12, 13, 0.2, Math.PI - 0.2); c.lineWidth = 5; c.strokeStyle = OL; c.stroke(); }
  else { eye(c, -50, -12, 14, -1, 0, 0.55 * (1 - open), '#3d8a2a', O); c.beginPath(); c.moveTo(-64, -26); c.lineTo(-72, -32); c.moveTo(-58, -28); c.lineTo(-62, -36); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); }
  if (open > 0 && t < 58.4) { const g = bump(t, 57.92, 58.15); c.save(); c.translate(-44, -20); c.rotate(t * 3); c.fillStyle = `rgba(255,255,255,${g})`; c.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? 4 : 22, a = j * Math.PI / 4; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.fill(); c.restore(); }
  if (h.jaw < 0.05) { c.beginPath(); c.moveTo(-120, 16); c.quadraticCurveTo(-95, 26, -70, 16); c.lineWidth = 3.5; c.strokeStyle = OL; c.stroke(); }
  c.restore();
}

// ---------- окружение
const PAL = [
  { skyT: '#2a6be0', skyB: '#a8e2ff', far: '#7f95dc', farS: '#ffffff', cloud: '#ffffff', hillA: '#2f9a46', hillB: '#3fb456', stripe: '#2a8a3e', grass: '#4fd04e', grassD: '#1d7a30', dirtA: '#c8732a', dirtB: '#93501a' },
  { skyT: '#141a40', skyB: '#5b4a92', far: '#2f3466', farS: '#8b8fc9', cloud: '#3d3f78', hillA: '#174a46', hillB: '#1f5f57', stripe: '#14413c', grass: '#2ea36a', grassD: '#13583b', dirtA: '#80507a', dirtB: '#55325a' },
  { skyT: '#3a86de', skyB: '#ffdc8c', far: '#b796d4', farS: '#fff4e0', cloud: '#fff6e6', hillA: '#b08a2c', hillB: '#c9a33a', stripe: '#9a7826', grass: '#97d23e', grassD: '#4f7d1e', dirtA: '#d58a2c', dirtB: '#9c5a1a' },
  { skyT: '#3b2470', skyB: '#ff9a66', far: '#9a4f7e', farS: '#ffc8b0', cloud: '#ffb8a0', hillA: '#6a3354', hillB: '#83405f', stripe: '#5a2a48', grass: '#d6a53c', grassD: '#7d5520', dirtA: '#b95b3b', dirtB: '#7c3426' },
];
const zoneF = x => ss(ZB[0] - 1600, ZB[0] + 1600, x) + ss(ZB[1] - 1600, ZB[1] + 1600, x) + ss(ZB[2] - 1800, ZB[2] + 1800, x);
function palAt(x) { const z = zoneF(x), i = Math.min(2, Math.floor(z)), f = z - i, A = PAL[i], B = PAL[i + 1], o = { z }; for (const k in A) o[k] = mixc(A[k], B[k], f); return o; }
const patCache = {};
function checker(c, pal) {
  const key = pal.dirtA + pal.dirtB; if (patCache[key]) return patCache[key];
  const s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d');
  g.fillStyle = pal.dirtA; g.fillRect(0, 0, 128, 128); g.fillStyle = pal.dirtB; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 61, 61); g.strokeRect(65.5, 65.5, 61, 61);
  g.strokeStyle = 'rgba(255,255,255,0.12)'; g.strokeRect(65.5, 1.5, 61, 61); g.strokeRect(1.5, 65.5, 61, 61);
  const keys = Object.keys(patCache); if (keys.length > 40) delete patCache[keys[0]];
  return (patCache[key] = c.createPattern(s, 'repeat'));
}
function setWorld(c, cam) { c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2, H / 2); c.rotate(cam.rot); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); }
function setLayer(c, cam, f) { c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2, H / 2); c.rotate(cam.rot * f); const z = 1 + (cam.z - 1) * f; c.scale(z, z); c.translate(-cam.x * f, -(cam.y - CY0) * f - 540); }
function viewX(cam, f = 1) { const z = 1 + (cam.z - 1) * f, hw = W / 2 / z * 1.35 + 260; return [cam.x * f - hw, cam.x * f + hw]; }

function drawSky(c, cam, pal, t) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal.skyT); g.addColorStop(1, pal.skyB); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const z = pal.z, w0 = 1 - ss(0, 1, z), w1 = bump(z, 0, 2), w2 = bump(z, 1, 3), w3 = ss(2, 3, z);
  const py = (cam.y - CY0) * -0.03;
  if (w1 > 0.01) { c.globalAlpha = w1; for (let i = 0; i < 70; i++) { c.fillStyle = '#fff'; c.fillRect(hash(i) * W, hash(i + 99) * H * 0.6, 2.5, 2.5); } c.globalAlpha = 1; }
  const sun = (x, y, r, col, glow, a) => { if (a < 0.01) return; c.globalAlpha = a; const gg = c.createRadialGradient(x, y, r * 0.6, x, y, r * glow); gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gg; c.fillRect(x - r * glow, y - r * glow, r * glow * 2, r * glow * 2); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.globalAlpha = 1; };
  const sy0 = VERT ? 330 : 0; sun(W * 0.78, 170 + py + sy0, 62, '#fff7d0', 4, w0 + w2 * 0.9);
  sun(W * 0.76, 200 + py + sy0, 50, '#e8ecff', 3, w1);
  sun(W * 0.6, 620 + py + 60 * (1 - w3) + (VERT ? 420 : 0), 150, '#ffd9a0', 3.2, w3);
}
function drawFar(c, cam, pal, t) {
  setLayer(c, cam, 0.1);
  const [a, b] = viewX(cam, 0.1);
  c.fillStyle = pal.far;
  for (let i = Math.floor(a / 520) - 1; i <= b / 520 + 1; i++) {
    const x = i * 520, hgt = 220 + 140 * hash(i), w = 380 + 160 * hash(i + 5);
    c.beginPath(); c.moveTo(x - w, 760); c.lineTo(x, 760 - hgt); c.lineTo(x + w, 760); c.closePath(); c.fill();
    c.save(); c.clip(); c.fillStyle = pal.farS; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(x - w, 760 - hgt + 280); c.lineTo(x, 760 - hgt - 5); c.lineTo(x + w, 760 - hgt + 280); c.lineTo(x + w * 0.2, 760 - hgt + 95); c.lineTo(x - w * 0.15, 760 - hgt + 120); c.closePath(); c.fill(); c.restore(); c.fillStyle = pal.far;
  }
  // купола вдали (ориентир у деревни)
  if (a < 400) { c.save(); c.translate(240, 640); c.fillStyle = mixc(pal.far, '#ffffff', 0.25); c.fillRect(-40, -80, 80, 120); for (const [dx, s] of [[0, 1], [-30, 0.6], [30, 0.6]]) { c.beginPath(); c.moveTo(dx, -170 * s - 40); c.quadraticCurveTo(dx + 38 * s, -110 * s - 40, dx + 26 * s, -80 - 10 * s); c.lineTo(dx - 26 * s, -80 - 10 * s); c.quadraticCurveTo(dx - 38 * s, -110 * s - 40, dx, -170 * s - 40); c.fill(); } c.restore(); }
  // облака (свой параллакс + дрейф)
  setLayer(c, cam, 0.17);
  const drift = t * 18 * (1 - ss(51, 57, t) * 0.9);
  const [ca, cb] = viewX(cam, 0.17);
  c.fillStyle = pal.cloud;
  for (let i = Math.floor((ca + drift) / 430) - 1; i <= (cb + drift) / 430 + 1; i++) {
    const x = i * 430 - drift, y = 150 + 170 * hash(i * 3), s = 0.7 + 0.6 * hash(i + 11);
    c.globalAlpha = 0.85;
    for (let j = 0; j < 4; j++) { c.beginPath(); c.ellipse(x + (j - 1.5) * 50 * s, y - (j % 2) * 22 * s, 62 * s, 36 * s, 0, 0, Math.PI * 2); c.fill(); }
  }
  c.globalAlpha = 1;
}
function birch(c, x, y, s, pal) {
  c.fillStyle = '#f2efe6'; c.fillRect(x - 9 * s, y - 230 * s, 18 * s, 230 * s);
  c.fillStyle = '#2a2a2a'; for (let k = 0; k < 6; k++) c.fillRect(x - 9 * s, y - (30 + k * 36 + 10 * hash(x + k)) * s, (7 + 6 * hash(x * 3 + k)) * s, 4 * s);
  c.fillStyle = mixc(pal.hillB, '#ffffff', 0.12); for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + (hash(x + k) - 0.5) * 80 * s, y - (210 + 45 * hash(x * 2 + k)) * s, 60 * s, 46 * s, 0, 0, Math.PI * 2); c.fill(); }
}
function pine(c, x, y, s, col) { c.fillStyle = '#3a2a2a'; c.fillRect(x - 8 * s, y - 40 * s, 16 * s, 40 * s); c.fillStyle = col; for (let k = 0; k < 4; k++) { const w = (90 - k * 18) * s, yy = y - (40 + k * 55) * s; c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - 110 * s); c.lineTo(x + w, yy); c.closePath(); c.fill(); } }
function drawMid(c, cam, pal, t) {
  setLayer(c, cam, 0.35);
  let [a, b] = viewX(cam, 0.35);
  const crestA = x => 650 + 60 * Math.sin(x / 420) + 30 * Math.sin(x / 170 + 1);
  c.beginPath(); c.moveTo(a, 2400); for (let x = a; x <= b; x += 16) c.lineTo(x, crestA(x)); c.lineTo(b, 2400); c.closePath(); c.fillStyle = pal.hillA; c.fill();
  c.save(); c.clip(); c.fillStyle = pal.stripe; for (let k = 0; k < 6; k++) { c.fillRect(a, 720 + k * 70, b - a, 22); } c.restore();
  setLayer(c, cam, 0.6);
  [a, b] = viewX(cam, 0.6);
  const crestB = x => 735 + 40 * Math.sin(x / 300 + 2);
  for (let i = Math.floor(a / 190); i <= b / 190; i++) {
    const x = i * 190 + 70 * hash(i), z = zoneF(x / 0.6), y = crestB(x) + 10, s = 0.75 + 0.5 * hash(i + 4);
    if (z < 0.5) { if (hash(i + 2) < 0.55) birch(c, x, y, s, pal); }
    else if (z < 1.5) pine(c, x, y, s * 1.1, mixc('#0f3b3a', '#1c4f4a', hash(i)));
    else if (z < 2.5) { if (i % 4 === 0) { // скала с водопадом
      c.fillStyle = '#8a6a8a'; c.beginPath(); c.moveTo(x - 90, y + 40); c.lineTo(x - 70, y - 330); c.lineTo(x + 80, y - 350); c.lineTo(x + 100, y + 40); c.fill();
      c.save(); c.beginPath(); c.rect(x - 30, y - 330, 60, 370); c.clip(); c.fillStyle = '#9fe0ff'; c.fillRect(x - 30, y - 330, 60, 370); c.fillStyle = 'rgba(255,255,255,0.75)';
      for (let k = 0; k < 14; k++) c.fillRect(x - 28 + (k % 5) * 12, y - 330 + ((k * 53 + t * 520) % 370), 4, 40); c.restore();
      c.fillStyle = 'rgba(255,255,255,0.85)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x - 30 + k * 15, y + 36 + 5 * Math.sin(t * 9 + k), 14, 0, Math.PI * 2); c.fill(); } }
      else if (hash(i + 7) < 0.5) birch(c, x, y, s, pal); }
    else { c.fillStyle = mixc('#3a1a38', '#5a2a50', hash(i)); c.beginPath(); c.ellipse(x, y - 120 * s, 40 * s, 140 * s, 0, 0, Math.PI * 2); c.fill(); c.fillRect(x - 5, y - 30 * s, 10, 40 * s); }
  }
  c.beginPath(); c.moveTo(a, 2400); for (let x = a; x <= b; x += 16) c.lineTo(x, crestB(x)); c.lineTo(b, 2400); c.closePath(); c.fillStyle = pal.hillB; c.fill();
  c.fillStyle = 'rgba(0,0,0,0.08)'; for (let x = Math.floor(a / 60) * 60; x < b; x += 60) { c.beginPath(); c.arc(x, crestB(x) + 60, 20, 0, Math.PI * 2); c.fill(); }
}
function sunflower(c, x, y, s, t) {
  c.strokeStyle = '#2f8a2f'; c.lineWidth = 7 * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6 * s, y - 60 * s, x, y - 110 * s); c.stroke();
  c.save(); c.translate(x, y - 115 * s); c.rotate(0.15 * Math.sin(t * 2 + x));
  for (let k = 0; k < 10; k++) { c.rotate(Math.PI / 5); E(c, 0, -26 * s, 9 * s, 18 * s, 0, '#ffd23f', 3 * s); }
  E(c, 0, 0, 17 * s, 17 * s, 0, '#7a3e12', 3 * s); c.restore();
}
function drawProps(c, cam, pal, t) {
  const [a, b] = viewX(cam);
  const avoid = [X_IZ, KH, HX, KW, WX, KB, BX + 150, KF, FX, ...LOOPS.map(L => L.cx), ...SPRINGS.map(S => S.x)];
  for (let i = Math.floor(a / 230); i <= b / 230; i++) {
    const x = i * 230 + 90 * hash(i + 1); if (avoid.some(v => Math.abs(v - x) < 330)) continue;
    const y = ground(x), z = zoneF(x), h = hash(i + 30);
    if (z < 0.5) { if (h < 0.45) sunflower(c, x, y + 6, 1, t); else if (h < 0.7) { c.fillStyle = '#8a5530'; for (let k = -1; k <= 1; k++) c.fillRect(x + k * 34 - 6, y - 70, 12, 76); c.fillRect(x - 50, y - 60, 100, 10); c.fillRect(x - 50, y - 30, 100, 10); } }
    else if (z < 1.5) { if (h < 0.5) { E(c, x, y - 34, 8, 30, 0, '#f4ecdc', 3); E(c, x, y - 64, 30, 18, 0, '#e2332f', 4); for (let k = 0; k < 4; k++) E(c, x - 16 + k * 11, y - 70 + (k % 2) * 6, 3, 3, 0, '#fff', 0); } }
    else if (z < 2.5) { if (h < 0.4) E(c, x, y - 16, 40, 26, 0, '#9a8a9a', 4); else if (h < 0.7) for (let k = 0; k < 3; k++) E(c, x + k * 18, y - 22 - k * 6, 10, 10, 0, '#ff8ab0', 3); }
    else { if (h < 0.6) for (let k = 0; k < 5; k++) { c.strokeStyle = '#8a5a28'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + k * 10, y + 4); c.quadraticCurveTo(x + k * 10 - 14, y - 50, x + k * 10 - 4 + 10 * Math.sin(t + k), y - 90 - 20 * hash(k + i)); c.stroke(); } }
  }
}
function drawIzba(c, t) {
  const x = X_IZ, y = GY;
  c.save();
  // труба и дым
  c.fillStyle = '#7a3a2a'; c.fillRect(x + 140, 350, 44, 110); c.strokeStyle = OL; c.lineWidth = 5; c.strokeRect(x + 140, 350, 44, 110);
  for (let k = 0; k < 5; k++) { const p = ((t * 0.35 + k / 5) % 1); c.globalAlpha = 0.6 * (1 - p); c.fillStyle = '#f2f0ee'; c.beginPath(); c.arc(x + 162 + 40 * p + 10 * Math.sin(t + k), 340 - 220 * p, 18 + 30 * p, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1;
  // сруб
  for (let k = 0; k < 7; k++) { const yy = 520 + k * 40; c.fillStyle = k % 2 ? '#8e5a32' : '#9c6638'; c.fillRect(x - 280, yy, 560, 40); c.strokeRect(x - 280, yy, 560, 40); E(c, x - 288, yy + 20, 14, 20, 0, '#c58a52', 4); E(c, x + 288, yy + 20, 14, 20, 0, '#c58a52', 4); }
  // крыша
  P(c, [x - 340, 528, x, 320, x + 340, 528], '#b03a2a', 6);
  c.save(); c.beginPath(); c.moveTo(x - 340, 528); c.lineTo(x, 320); c.lineTo(x + 340, 528); c.closePath(); c.clip(); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 4; for (let k = -10; k < 10; k++) { c.beginPath(); c.moveTo(x + k * 40, 300); c.lineTo(x + k * 40 + 60, 540); c.stroke(); } c.restore();
  P(c, [x - 60, 470, x, 410, x + 60, 470], '#f5efe2', 4); E(c, x, 450, 16, 16, 0, '#3a6fd8', 3);
  // окно: интерьер
  c.save(); c.beginPath(); c.rect(x - 85, 570, 170, 138); c.clip();
  const flash = bump(t, 8.75, 9.25), gl = c.createRadialGradient(x + 40, 690, 10, x + 20, 640, 220);
  gl.addColorStop(0, mixc('#ffb35a', '#fff4c0', flash)); gl.addColorStop(1, '#5a2a1a'); c.fillStyle = gl; c.fillRect(x - 85, 570, 170, 138);
  c.fillStyle = '#efe6d6'; c.fillRect(x + 20, 620, 70, 90); E(c, x + 55, 680, 22, 20, 0, mixc('#ff7a2a', '#ffffff', flash), 3);
  drawGrandparents(c, t, x);
  c.restore();
  // наличник
  c.fillStyle = '#f5efe2'; c.strokeStyle = OL; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x - 110, 570); c.quadraticCurveTo(x, 500, x + 110, 570); c.lineTo(x + 110, 584); c.lineTo(x - 110, 584); c.closePath(); c.fill(); c.stroke();
  E(c, x, 548, 14, 14, 0, '#3a6fd8', 3);
  for (const sx of [-1, 1]) { c.fillRect(x + sx * 97 - 13, 570, 26, 140); c.strokeRect(x + sx * 97 - 13, 570, 26, 140); E(c, x + sx * 97, 640, 6, 18, 0, '#3a6fd8', 3); }
  c.fillRect(x - 118, 708, 236, 22); c.strokeRect(x - 118, 708, 236, 22);
  c.strokeRect(x - 85, 570, 170, 138); c.beginPath(); c.moveTo(x, 584); c.lineTo(x, 708); c.stroke();
  c.restore();
}
function drawGrandparents(c, t, x) {
  if (t > 13) return;
  const shock = ss(10.6, 10.8, t), bob = Math.sin(t * 2) * 3;
  // баба
  c.save(); c.translate(x - 45, 640 + bob);
  E(c, 0, 70, 40, 50, 0, '#c8433a'); E(c, 0, 0, 30, 32, 0, '#f2c7a5');
  c.beginPath(); c.arc(0, -4, 36, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(30, 30); c.lineTo(-30, 30); c.closePath(); c.fillStyle = '#e04a3a'; c.fill(); c.lineWidth = 4; c.strokeStyle = OL; c.stroke();
  E(c, 0, 0, 22, 22, 0, '#f2c7a5', 0); eye(c, -9, -4, 6, 0.6, 0.2); eye(c, 9, -4, 6, 0.6, 0.2);
  if (shock) E(c, 0, 14, 6, 4 + 6 * shock, 0, '#6a1a2a', 3); else { c.beginPath(); c.arc(0, 8, 8, 0.3, Math.PI - 0.3); c.stroke(); }
  if (shock) { E(c, -36, 20 - 40 * shock, 10, 10, 0, '#f2c7a5', 3); E(c, 36, 20 - 40 * shock, 10, 10, 0, '#f2c7a5', 3); }
  c.restore();
  // дед
  c.save(); c.translate(x + 48, 630 - bob);
  E(c, 0, 80, 42, 50, 0, '#4a6aa8'); E(c, 0, 0, 30, 32, 0, '#f2c7a5');
  for (let k = 0; k < 5; k++) E(c, -16 + k * 8, 26 + (k % 2) * 6, 14, 18, 0, '#f4f4f4', 0);
  E(c, 0, -26, 30, 10, 0, '#f4f4f4', 0); eye(c, -9, -4, 6, -0.6, 0.2); eye(c, 9, -4, 6, -0.6, 0.2); E(c, 0, 6, 7, 6, 0, '#e8a080', 2);
  if (shock) { E(c, -38, 20 - 42 * shock, 10, 10, 0, '#f2c7a5', 3); E(c, 38, 20 - 42 * shock, 10, 10, 0, '#f2c7a5', 3); }
  c.restore();
}
function drawTerrain(c, cam, pal, t) {
  const [a, b] = viewX(cam), st = 8;
  c.beginPath(); c.moveTo(a, 4000); for (let x = a; x <= b; x += st) c.lineTo(x, ground(x)); c.lineTo(b, 4000); c.closePath();
  c.fillStyle = checker(c, pal); c.fill();
  c.save(); c.clip(); const g = c.createLinearGradient(0, GY, 0, GY + 700); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,0,20,0.55)'); c.fillStyle = g; c.fillRect(a, GY - 300, b - a, 1400); c.restore();
  c.beginPath(); for (let x = a; x <= b; x += st) c.lineTo(x, ground(x) + 9); c.lineWidth = 34; c.strokeStyle = pal.grass; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); for (let x = a; x <= b; x += st) c.lineTo(x, ground(x) + 28); c.lineWidth = 7; c.strokeStyle = pal.grassD; c.stroke();
  c.fillStyle = pal.grass;
  for (let x = Math.floor(a / 20) * 20; x <= b; x += 20) { const y = ground(x) - 4, hh = 10 + 12 * hash(x * 0.37); c.beginPath(); c.moveTo(x - 9, y + 4); c.lineTo(x - 2 + 4 * Math.sin(t * 3 + x), y - hh); c.lineTo(x + 9, y + 4); c.fill(); }
}
function drawLoops(c, pal) {
  for (const L of LOOPS) {
    c.beginPath(); c.arc(L.cx, L.cy, L.R + 74, 0, Math.PI * 2); c.arc(L.cx, L.cy, L.R, 0, Math.PI * 2, true);
    c.fillStyle = checker(c, pal); c.fill('evenodd'); c.lineWidth = 6; c.strokeStyle = OL; c.stroke();
    c.beginPath(); c.arc(L.cx, L.cy, L.R + 9, 0, Math.PI * 2); c.lineWidth = 20; c.strokeStyle = pal.grass; c.stroke();
    c.beginPath(); c.arc(L.cx, L.cy, L.R + 22, 0, Math.PI * 2); c.lineWidth = 5; c.strokeStyle = pal.grassD; c.stroke();
  }
}
function drawSprings(c, t) {
  for (const S of SPRINGS) {
    const y = ground(S.x), dt = t - S.t; let hh = 34;
    if (dt > -0.12 && dt < 0) hh = 34 - 20 * bump(dt, -0.12, 0.05); if (dt >= 0) hh = 34 + 30 * damp(dt, 30, 7);
    P(c, [S.x - 46, y + 6, S.x - 46, y - 24, S.x + 46, y - 24, S.x + 46, y + 6], '#e23a3a');
    c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(S.x + (k % 2 ? 28 : -28), y - 24 - hh * k / 6); c.lineWidth = 7; c.strokeStyle = '#ffd23f'; c.stroke();
    P(c, [S.x - 44, y - 24 - hh, S.x + 44, y - 24 - hh, S.x + 44, y - 38 - hh, S.x - 44, y - 38 - hh], '#ffd23f');
  }
}
function drawBagels(c, t) {
  for (const B of BAGELS) {
    if (t < B.t) {
      const ph = t * 4.5 + B.x * 0.01, sx = Math.abs(Math.cos(ph)) * 0.85 + 0.15;
      c.save(); c.translate(B.x, B.y + 4 * Math.sin(t * 3 + B.x)); c.scale(sx, 1);
      c.beginPath(); c.arc(0, 0, 25, 0, Math.PI * 2); c.lineWidth = 20; c.strokeStyle = OL; c.stroke(); c.lineWidth = 13; c.strokeStyle = '#f0a83a'; c.stroke();
      c.beginPath(); c.arc(0, 0, 25, -2.5, -1.2); c.lineWidth = 5; c.strokeStyle = '#ffe6a8'; c.stroke();
      for (let k = 0; k < 6; k++) { const a = k * 1.05; c.fillStyle = '#fff6dc'; c.fillRect(Math.cos(a) * 25 - 2, Math.sin(a) * 25 - 1, 4, 2); }
      c.restore();
    } else if (t < B.t + 0.35) {
      const p = prog(t, B.t, B.t + 0.35);
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + p; c.save(); c.translate(B.x + Math.cos(a) * 60 * eoc(p), B.y + Math.sin(a) * 60 * eoc(p)); c.rotate(p * 4); c.globalAlpha = 1 - p; c.fillStyle = '#fff3b0'; c.fillRect(-7, -2, 14, 4); c.fillRect(-2, -7, 4, 14); c.restore(); }
    }
  }
}
function drawDust(c, t) {
  for (const D of DUSTS) {
    const dt = t - D.t; if (dt < 0 || dt > D.life) continue; const p = dt / D.life;
    for (let k = 0; k < D.n; k++) {
      const h1 = hash(D.seed + k), h2 = hash(D.seed + k + 50), ang = D.dir === 0 ? Math.PI * (1 + h1) : Math.PI * (D.dir < 0 ? 1 - 0.35 * h1 : 0.35 * h1) * -1 + (D.dir < 0 ? 0 : 0);
      const vx = (D.dir === 0 ? Math.cos(ang) : D.dir * (0.4 + h1)) * D.sp, vy = -Math.abs(Math.sin(ang)) * D.sp * D.up - 40 * h2;
      const x = D.x + vx * dt * (1 - p * 0.5), y = D.y - 10 + vy * dt + 300 * dt * dt;
      c.globalAlpha = 0.75 * (1 - p); c.fillStyle = D.col; c.beginPath(); c.arc(x, y, D.size * (0.5 + h2) * (0.6 + p), 0, Math.PI * 2); c.fill();
    }
  }
  c.globalAlpha = 1;
}
function drawBearTree(c, t) {
  const x = BX + 210, y = GY, sh = 0.05 * damp(t - T.slam, 30, 4) * (t > T.slam ? 1 : 0);
  c.save(); c.translate(x, y); c.rotate(sh);
  P(c, [-26, 0, -18, -420, 18, -420, 26, 0], '#7a4a2a');
  c.beginPath(); c.moveTo(-10, -360); c.quadraticCurveTo(-120, -420, -210, -440); c.lineWidth = 22; c.strokeStyle = OL; c.stroke(); c.lineWidth = 14; c.strokeStyle = '#7a4a2a'; c.stroke();
  for (let k = 0; k < 6; k++) E(c, -60 + (hash(k) - 0.5) * 200, -470 - 60 * hash(k + 3), 90, 60, 0, k % 2 ? '#3f9a3a' : '#4fb04a', 5);
  c.restore();
  // улей висит, потом падает
  const hx = x - 170, hy0 = y - 395;
  if (t < 45.35) { c.beginPath(); c.moveTo(hx, y - 440); c.lineTo(hx, hy0 - 38); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); drawHive(c, hx + 10 * Math.sin(t * 2) * (t > T.slam ? 3 : 0.3), hy0); }
  else if (t < 45.75) { const p = prog(t, 45.35, 45.75); drawHive(c, lerp(hx, BX - 6, p), lerp(hy0, GY - 393, p * p), p * 3); }
}
function drawHive(c, x, y, r = 0) { c.save(); c.translate(x, y); c.rotate(r); E(c, 0, 0, 44, 38, 0, '#e2a72e'); for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(0, i * 12, 42 - Math.abs(i) * 8, 4, 0, 0, Math.PI * 2); c.fillStyle = '#9a6414'; c.fill(); } E(c, 0, 16, 8, 6, 0, '#3a2414', 2); c.restore(); }
function drawShockwave(c, t) {
  const dt = t - T.slam; if (dt < 0 || dt > 0.7) return;
  for (const dir of [-1, 1]) {
    const x = BX - 90 + dir * 1300 * dt; c.globalAlpha = 1 - dt / 0.7;
    c.beginPath(); c.ellipse(x, GY - 6, 70, 26, 0, Math.PI, Math.PI * 2); c.lineWidth = 10; c.strokeStyle = '#fff3c0'; c.stroke();
    c.beginPath(); c.ellipse(x - dir * 40, GY - 6, 40, 16, 0, Math.PI, Math.PI * 2); c.lineWidth = 6; c.stroke();
  }
  c.globalAlpha = 1;
}
function drawFg(c, cam, pal, t) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  const f = 1.55, z = Math.min(cam.z, 1.25), base = H + 70 + (CY0 - cam.y) * 0.9 * z; c.globalAlpha = 1 - ss(1.4, 1.8, cam.z); if (c.globalAlpha <= 0) return;
  const a = cam.x * f - W / z, b = cam.x * f + W / z;
  for (let i = Math.floor(a / 470); i <= b / 470; i++) {
    const fx = i * 470 + 200 * hash(i + 3), sx = W / 2 + (fx - cam.x * f) * z * 1.1, s = (1.1 + 0.6 * hash(i)) * z;
    if (sx < -300 || sx > W + 300) continue;
    const zz = zoneF(fx / f), col = mixc(pal.grassD, '#0a0a14', 0.35);
    c.fillStyle = col;
    for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(sx + (k - 3) * 22 * s, base); c.quadraticCurveTo(sx + (k - 3) * 30 * s, base - 120 * s, sx + (k - 3) * 40 * s + 20 * Math.sin(t * 1.5 + k + i), base - (150 + 80 * hash(i + k)) * s); c.lineTo(sx + (k - 3) * 22 * s + 14 * s, base); c.fill(); }
    if (hash(i + 8) < 0.6) { const fc = zz < 0.5 ? '#ffe04a' : zz < 1.5 ? '#9effc2' : zz < 2.5 ? '#ff8ab0' : '#ffb070'; c.fillStyle = fc; c.beginPath(); c.arc(sx + 30 * s, base - 170 * s, 22 * s, 0, Math.PI * 2); c.fill(); }
  }
}

// ---------- типографика
const F = { ms: (s, it = '') => `${it} 900 ${s}px Montserrat`, im: s => `${s}px Impact`, sc: s => `${s}px "Marck Script"` };
function glyph(c, ch, x, y, o) {
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx ?? 1, o.sy ?? 1); if (o.skew) c.transform(1, 0, o.skew, 1, 0, 0);
  c.font = o.font; c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic'; c.globalAlpha *= o.alpha ?? 1; c.lineJoin = 'round';
  if (o.shadow) { c.lineWidth = o.lw; c.strokeStyle = o.shadow; c.strokeText(ch, 0, o.lw * 0.55); c.fillStyle = o.shadow; c.fillText(ch, 0, o.lw * 0.55); }
  if (o.lw) { c.lineWidth = o.lw; c.strokeStyle = o.stroke || OL; c.strokeText(ch, 0, 0); }
  c.fillStyle = o.fill; c.fillText(ch, 0, 0); c.restore();
}
let SONG = [], WALL = [], WOLFL = [], BEARL = [], REFR = [], MEAS;
function measure(txt, font) { MEAS.font = font; return MEAS.measureText(txt).width; }
function fit(txt, ff, size, maxW) { const w = measure(txt, ff(size)); return w > maxW ? Math.floor(size * maxW / w) : size; }
function songLine(t0, parts, cx, y, size, who) {
  const toks = []; let t = t0;
  for (const p of parts) { toks.push({ txt: p[0], t, dur: p[1] * 0.2, midi: p[2], space: p[3], who, size }); t += p[1] * 0.2; }
  const full = parts.map(p => p[0] + (p[3] ? ' ' : '')).join(''); size = fit(full, F.ms, size, VERT ? 1000 : 1150); for (const k of toks) k.size = size;
  const font = F.ms(size), sp = measure(' ', font); let tot = 0;
  for (const k of toks) { k.w = measure(k.txt, font); tot += k.w + (k.space ? sp : 0); }
  let x = cx - tot / 2; for (const k of toks) { k.x = x + k.w / 2; k.y = y; x += k.w + (k.space ? sp : 0); }
  for (const k of toks) { SONG.push(k); EV.push({ t: k.t, type: 'syl', dur: k.dur, midi: k.midi, who }); }
  return toks;
}
function curSyl(t) { for (const s of SONG) if (t >= s.t && t < s.t + s.dur) return s; return null; }
function letters(txt, font, cx, y, t0, step, extra = {}, spm = 1, trk = 0) {
  const sw = measure(' ', font) * (spm - 1), out = [], tot = measure(txt, font) + sw * (txt.split(' ').length - 1) + trk * (txt.length - 1); let x = cx - tot / 2;
  [...txt].forEach((ch, i) => { const w = measure(ch, font) + (ch === ' ' ? sw : 0) + trk; if (ch !== ' ') out.push(Object.assign({ ch, x: x + (w - trk) / 2, y, t: t0 + i * step, font, i }, extra)); x += w; });
  return out;
}
// когда колобок впервые оказывается правее x (после t0)
function kPass(x, t0, t1) { for (let t = t0; t < t1; t += 1 / 240) if (kState(t).x >= x) return t; return t1; }
function initText() {
  MEAS = document.createElement('canvas').getContext('2d');
  // ЗАЯЦ: стена угроз
  const wcx = KH + 390;
  const s2 = fit(S.eat, F.im, 84, 560), s1 = fit(S.call, F.im, 66, 580);
  WALL = [...letters(S.eat, F.im(s2), wcx, GY - 4, 19.65, 0.07, { line: 2 }), ...letters(S.call, F.im(s1), wcx, GY - 4 - s2 * 0.83, 20.25, 0.042, { line: 1 })];
  for (const L of WALL) { L.hit = kPass(L.x - 50, T.dash1, 29); EV.push({ t: L.t, type: L.line === 2 ? 'slam' : 'slamS' }); SHAKES.push([L.t, L.line === 2 ? 5 : 3, 10]); }
  EV.push({ t: T.dash1, type: 'dash' }, { t: T.charge1, type: 'rev' }, { t: 27.8, type: 'rev' });
  // ЗАЯЦ: песня
  const scx = KH + 380;
  songLine(21.2, S.song[0], scx, 280, 58, 'hare');
  songLine(22.8, S.song[1], scx, 355, 58, 'hare');
  songLine(24.4, S.song[2], scx, 430, 58, 'hare');
  songLine(26.0, S.song[3], scx, 505, 62, 'hare');
  // ВОЛК
  const wx = KW + 280;
  WOLFL = letters(S.eat, F.im(fit(S.eat, F.im, 88, 640)), wx, 568, 31.25, 0.075 * 12 / S.eat.length, {}, 1.9, 10);
  for (const L of WOLFL) { L.hit = kPass(L.x - 40, T.spring2, 36.2); EV.push({ t: L.t, type: 'bite' }); }
  REFR.push({ txt: S.refr[0], t: 32.8, x: wx, y: 268, size: 40, hit: kPass(wx - 200, T.spring2, 36.2) },
    { txt: S.refr[1], t: 33.0, x: wx, y: 318, size: 40, hit: kPass(wx - 100, T.spring2, 36.2) },
    { txt: S.refr[2], t: 33.2, x: wx, y: 368, size: 40, hit: kPass(wx, T.spring2, 36.2) });
  songLine(33.6, S.songW, wx, 448, 60, 'wolf');
  // МЕДВЕДЬ
  const bx = KB + 470;
  const pcx = KB + 300, bs = Math.min(fit(S.bear2[0], F.im, 104, 380), fit(S.bear2[1], F.im, 104, 380)), top = letters(S.bear2[0], F.im(bs), pcx, GY - 2 - bs * 0.92, 41.45, 0.09, { row: 0 }), bot = letters(S.bear2[1], F.im(bs), pcx, GY - 2, 40.95, 0.09, { row: 1 });
  BEARL = [...bot, ...top];
  for (const L of BEARL) { L.fly = T.slam + Math.abs(L.x - (BX - 90)) / 1300; EV.push({ t: L.t + 0.3, type: 'boom' }); SHAKES.push([L.t + 0.3, 7, 8]); }
  REFR.push({ txt: S.refr[0], t: 42.4, x: bx, y: 132, size: 34, fly: 45.5 }, { txt: S.refr[1], t: 42.55, x: bx, y: 174, size: 34, fly: 45.55 },
    { txt: S.refr[2], t: 42.7, x: bx, y: 216, size: 34, fly: 45.6 }, { txt: S.refr[3], t: 42.85, x: bx, y: 258, size: 34, fly: 45.65 });
  songLine(43.2, S.songB, bx, 348, 56, 'bear');
  if (VERT) for (const grp of [REFR.slice(0, 3), REFR.slice(3)]) { const last = grp[grp.length - 1].y, sp = grp.length > 1 ? grp[1].y - grp[0].y : 0; grp.forEach((R, i) => { R.size = Math.round(R.size * 1.35); R.y = last - (grp.length - 1 - i) * sp * 1.35; }); }
  for (const R of REFR) EV.push({ t: R.t, type: 'stamp' });
  // ЛИСА: колобок поёт медленно на носу
  const N = foxNose(57), fcx = N.x - 60;
  const fs = [56.8, 57.05, 57.32, 57.62, 57.96, 58.3].map((t, i) => [t, S.songF[i], [67, 71, 74, 74, 72, 71][i], S.songFsp[i]]);
  const font = F.ms(54), sp = measure(' ', font); let tot = 0; const toks = fs.map((f, i) => ({ txt: f[1], t: f[0], dur: (fs[i + 1] ? fs[i + 1][0] : 58.6) - f[0], midi: f[2], space: f[3], who: 'fox', size: 54 }));
  for (const k of toks) { k.w = measure(k.txt, font); tot += k.w + (k.space ? sp : 0); }
  let x = fcx - tot / 2; for (const k of toks) { k.x = x + k.w / 2; k.y = N.y - 230; x += k.w + (k.space ? sp : 0); SONG.push(k); EV.push({ t: k.t, type: 'syl', dur: k.dur, midi: k.midi, who: 'fox' }); }
  // прочие события
  EV.push({ t: 6.5, type: 'flour' }, { t: 7.6, type: 'swirl' }, { t: 8.4, type: 'squish' }, { t: 8.6, type: 'squish' }, { t: 8.8, type: 'oven' }, { t: 9.6, type: 'pop' }, { t: T.jump, type: 'jump' },
    { t: 10.75, type: 'kuda' }, { t: 11.2, type: 'title' }, { t: 13.25, type: 'whoosh' }, { t: T.zone2, type: 'zone' }, { t: T.zone3, type: 'zone' }, { t: T.zone4, type: 'zone' },
    { t: 18.9, type: 'hop' }, { t: 19.3, type: 'hop' }, { t: 30.2, type: 'wolfjump' }, { t: 35.6, type: 'snap' }, { t: WOLF.tFall, type: 'fall' }, { t: T.roar, type: 'roar' },
    { t: 44.6, type: 'windup' }, { t: T.slam, type: 'slamB' }, { t: 45.75, type: 'hive' }, { t: 45.8, type: 'buzz', dur: 2.3 }, { t: 50.1, type: 'ribbon' }, { t: 53.5, type: 'ribbon' },
    { t: 54.4, type: 'wrap' }, { t: T.onNose, type: 'perch' }, { t: T.glint, type: 'glint' }, { t: 58.05, type: 'toss' }, { t: T.am, type: 'am' }, { t: 59.1, type: 'crumble' });
  for (const [i, b] of BADGES.entries()) EV.push({ t: b.t, type: b.bad ? 'fail' : 'badge' });
  for (const [i, b] of ENDB.entries()) EV.push({ t: b.t, type: b.bad ? 'fail' : 'stamp' });
  EV.push({ t: 61.9, type: 'write' }, { t: 63.0, type: 'crumb' }, { t: 63.28, type: 'crumb', v: 0.6 }, { t: 63.46, type: 'crumb', v: 0.35 });
  SHAKES.push([40.85, 10, 1.6], [T.am, 26, 6]);
}
// буквы в мире
function drawSongTok(c, t, k) {
  if (t < k.t - 0.16) return;
  const p = prog(t, k.t - 0.16, k.t + 0.06), ks = kState(Math.min(t, k.t)), mx = ks.x + 10, my = ks.y + 12;
  let x = lerp(mx, k.x, eoc(p)), y = lerp(my, k.y, eoc(p)) - Math.sin(Math.PI * p) * 70, sc = lerp(0.25, 1, eob(p, 2.2)), rot = (1 - eoc(p)) * -0.6, alpha = 1;
  const act = t >= k.t && t < k.t + k.dur; if (act) { y -= 14 * Math.sin(Math.PI * prog(t, k.t, k.t + Math.min(0.2, k.dur))); }
  // финал: разлёт
  const kill = k.who === 'hare' ? T.dash1 : k.who === 'wolf' ? kPass(k.x - 30, T.spring2, 36.2) : k.who === 'bear' ? 45.5 + (k.x - KB) * 0.0004 : 58.4;
  if (t > kill) { const d = t - kill; x += (300 + 400 * hash(k.x)) * d; y += -500 * d + 1600 * d * d; rot += d * (4 - 8 * hash(k.x + 1)); alpha = 1 - prog(d, 0.4, 0.9); }
  if (k.who === 'fox') { const d = t - k.t; y += 20 * d * d; rot += 0.05 * d; }
  const fill = act ? '#ffffff' : k.who === 'fox' ? '#ffe7a0' : '#ffd23f';
  glyph(c, k.txt, x, y, { font: F.ms(k.size), fill, lw: 11, sx: sc, sy: sc, rot, alpha, shadow: '#7a3e12' });
}
function drawWorldText(c, t) {
  // мучные буквы
  if (win(t, 6.4, 8.5)) {
    for (const L of FLOUR) {
      const a = prog(t, L.t, L.t + 0.3); if (a <= 0) continue;
      const sw = prog(t, 7.6 + L.i * 0.012, 8.35 + L.i * 0.004), ang = sw * 5 + L.i * 0.3, rr = (1 - eio(sw)) * Math.hypot(L.x - SILL.x, L.y - SILL.y);
      const x = sw > 0 ? SILL.x + Math.cos(ang + L.a0) * rr : L.x, y = sw > 0 ? SILL.y + Math.sin(ang + L.a0) * rr * 0.7 : L.y + (1 - eoc(a)) * 20;
      c.save(); c.shadowColor = 'rgba(255,255,255,0.9)'; c.shadowBlur = 14;
      glyph(c, L.ch, x, y, { font: L.font, fill: '#fffaf0', lw: 6, stroke: '#8a5a2a', alpha: a * (1 - prog(sw, 0.85, 1)), sx: 1 - sw * 0.7, sy: 1 - sw * 0.7, rot: sw * 3 });
      c.restore();
      if (a < 1) for (let k = 0; k < 3; k++) { c.globalAlpha = (1 - a) * 0.6; c.fillStyle = '#fff'; c.beginPath(); c.arc(L.x + (hash(L.i * 3 + k) - 0.5) * 40, L.y - 10 - 30 * a * hash(k + L.i), 4, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    }
  }
  // «КУДА?!»
  if (win(t, 10.72, 11.9)) { const p = eob(prog(t, 10.72, 10.92)), a = 1 - prog(t, 11.6, 11.9); glyph(c, S.kuda, X_IZ + 10, 528, { font: F.sc(46), fill: '#fff', lw: 8, sx: p, sy: p, rot: -0.12, alpha: a, stroke: '#7a2a1a' }); }
  // стена зайца
  for (const L of WALL) {
    if (t < L.t - 0.3) continue;
    let y = L.y, x = L.x, rot = 0, sy = 1, sx = 1, alpha = 1;
    if (t < L.t) { const p = prog(t, L.t - 0.3, L.t); y = L.y - 700 * (1 - p * p); }
    else { const d = t - L.t; sy = 1 - 0.35 * damp(d, 28, 10); sx = 1 + 0.2 * damp(d, 28, 10); rot = t < T.song1 ? 0.04 * Math.sin(t * 30 + L.i) : 0.01 * Math.sin(t * 3 + L.i); }
    if (t > L.hit) { const d = t - L.hit, h = hash(L.i + L.line * 10); x += (400 + 700 * h) * d; y += (-900 - 500 * h) * d + 2600 * d * d; rot += d * (6 - 12 * h); alpha = 1 - prog(d, 0.6, 1.0); }
    glyph(c, L.ch, x, y, { font: L.font, fill: L.line === 2 ? '#ff3b30' : '#ff8a1c', lw: 12, sx, sy, rot, alpha, shadow: '#5a0a10' });
  }
  // волчьи «клыки»
  for (const L of WOLFL) {
    if (t < L.t) continue;
    const p = prog(t, L.t, L.t + 0.18); let x = L.x, y = L.y, rot = (L.i % 2 ? 0.04 : -0.04) + (t < T.refr2 ? 0.05 * Math.sin(t * 40 + L.i) : 0), alpha = 1, sy = eob(p, 3), sx = 1;
    if (t > L.hit) { const d = t - L.hit, h = hash(L.i + 7); x += (500 + 400 * h) * d; y += (-600 - 400 * h) * d + 2600 * d * d; rot += d * (8 - 16 * h); alpha = 1 - prog(d, 0.4, 0.8); }
    glyph(c, L.ch, x, y, { font: L.font, fill: '#e8f0ff', lw: 12, stroke: '#141a3a', sx, sy, rot, alpha, shadow: '#5a6a9a' });
  }
  // припевные строки-штампы
  for (const R of REFR) {
    if (t < R.t) continue; const p = prog(t, R.t, R.t + 0.16); let s = lerp(1.6, 1, eob(p, 2)), x = R.x, y = R.y, rot = (1 - p) * 0.08, alpha = p;
    const kill = R.hit ?? R.fly; if (t > kill) { const d = t - kill; x += 500 * d; y += -400 * d + 1800 * d * d; rot += d * 2; alpha = 1 - prog(d, 0.3, 0.8); }
    glyph(c, R.txt, x, y, { font: F.ms(R.size), fill: '#ffe9a0', lw: 9, sx: s, sy: s, rot, alpha, shadow: '#7a3e12' });
  }
  for (const k of SONG) drawSongTok(c, t, k);
  drawFoxText(c, t);
}
function drawBearLetters(c, t) { // за персонажами
  for (const L of BEARL) {
    const tl = L.t + 0.3; if (t < L.t) continue;
    let x, y, rot = 0, sx = 1, sy = 1, alpha = 1;
    const mouth = { x: BX - 60, y: GY - 300 };
    if (t < tl) { const p = prog(t, L.t, tl); x = lerp(mouth.x, L.x, p); y = lerp(mouth.y, L.y, p) - 260 * 4 * p * (1 - p); rot = (1 - p) * 2 * (L.i % 2 ? 1 : -1); sx = sy = lerp(0.3, 1, p); }
    else { x = L.x; y = L.y; const d = t - tl; sy = 1 - 0.3 * damp(d, 26, 9); sx = 1 + 0.18 * damp(d, 26, 9); rot = 0.02 * Math.sin(t * 2 + L.i); }
    if (t > L.fly) { const d = t - L.fly, h = hash(L.i + 33); x += (-200 + 600 * h) * d; y += (-1300 - 400 * h) * d + 2400 * d * d; rot += d * (5 - 10 * h); alpha = 1 - prog(d, 0.8, 1.3); }
    glyph(c, L.ch, x, y, { font: L.font, fill: '#7a3e14', lw: 13, stroke: '#ffb02e', sx, sy, rot, alpha, shadow: '#2a1206' });
  }
}
let FLOUR = [];
// путь ленты лисы
function bez(P, p) { const q = 1 - p; return { x: q * q * q * P[0] + 3 * q * q * p * P[2] + 3 * q * p * p * P[4] + p * p * p * P[6], y: q * q * q * P[1] + 3 * q * q * p * P[3] + 3 * q * p * p * P[5] + p * p * p * P[7] }; }
function pathPts(P, n = 120) { const pts = [], len = [0]; for (let i = 0; i <= n; i++) { pts.push(bez(P, i / n)); if (i) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); } return { pts, len, L: len[n] }; }
function atLen(pp, s) { let i = 1; while (i < pp.len.length - 1 && pp.len[i] < s) i++; const a = pp.pts[i - 1], b = pp.pts[i], f = clamp((s - pp.len[i - 1]) / (pp.len[i] - pp.len[i - 1] || 1), 0, 1); return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), ang: Math.atan2(b.y - a.y, b.x - a.x) }; }
let FOXP = [];
function initFox() {
  const m = { x: FX - 170, y: GY - 80 };
  FOXP = [
    { txt: S.fox[0], t0: 50.1, t1: 52.5, out: 55.0, size: 42, P: pathPts([m.x, m.y, m.x - 40, GY - 500, KF + 200, GY - 480, KF - 540, GY - 440]) },
    { txt: S.fox[1], t0: 53.5, t1: 55.5, out: 56.4, size: 42, P: pathPts([m.x, m.y - 10, m.x - 30, GY - 330, KF + 150, GY - 310, KF - 520, GY - 290]) },
  ];
  for (const F_ of FOXP) { if (VERT) F_.size = Math.round(F_.size * 1.3); MEAS.font = F.sc(F_.size); F_.ch = [...F_.txt].map(ch => ({ ch, w: MEAS.measureText(ch).width })); let s = 30; for (const k of F_.ch) { k.s = s + k.w / 2; s += k.w; } F_.tl = s; }
  // мука
  const fl = F.sc(46);
  FLOUR = [...letters(S.flour[0], fl, SILL.x, 452, 6.5, 0.035), ...letters(S.flour[1], fl, SILL.x, 506, 6.95, 0.035)];
  FLOUR.forEach((L, i) => { L.i = i; L.a0 = Math.atan2(L.y - SILL.y, L.x - SILL.x); });
}
function drawFoxText(c, t) {
  if (t < 50.0 || t > 56.5) return;
  for (const R of FOXP) {
    // лента под текстом (вторая — обвивает колобка)
    const head = R.P.L * eoc(prog(t, R.t0, R.t1)), a = 1 - prog(t, R.out - 0.4, R.out);
    if (a <= 0) continue;
    c.save(); c.globalAlpha = a * 0.85; c.beginPath();
    for (let s = 0; s <= head; s += 10) { const p = atLen(R.P, s); const w = 6 * Math.sin(s * 0.03 + t * 3); s === 0 ? c.moveTo(p.x, p.y + 14 + w) : c.lineTo(p.x, p.y + 14 + w); }
    c.lineWidth = 18; c.strokeStyle = '#ff7eb6'; c.lineCap = 'round'; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#ffd0e6'; c.stroke(); c.restore();
    if (VERT) { // узкий кадр: реплика ровным блоком над героями, лента — декор
      const ri = FOXP.indexOf(R), fsz = R.size, words = R.txt.split(' '), rows = [];
      let cur = ''; for (const wd of words) { const tr = cur ? cur + ' ' + wd : wd; if (cur && measure(tr, F.sc(fsz)) > 820) { rows.push(cur); cur = wd; } else cur = tr; } rows.push(cur);
      const tot = R.txt.length, shown = Math.floor(tot * prog(t, R.t0, R.t1)), cx = KF + 90, y0 = GY - 640 + ri * 170; let k = 0;
      rows.forEach((row, rr) => { let x = cx - measure(row, F.sc(fsz)) / 2; [...row].forEach(ch => { const w = measure(ch, F.sc(fsz)); if (k <= shown && ch !== ' ') { const pop = eob(clamp((tot * prog(t, R.t0, R.t1) - k) / 3, 0, 1)); glyph(c, ch, x + w / 2, y0 + rr * fsz * 1.1 + 4 * Math.sin(t * 3 + k), { font: F.sc(fsz), fill: '#fff0f7', lw: 7, stroke: '#b0306a', sx: pop, sy: pop, alpha: a }); } x += w; k++; }); k++; });
      continue;
    }
    for (const k of R.ch) {
      const sp = head - k.s; if (sp < 0 || k.ch === ' ') continue; const p = atLen(R.P, sp), pop = eob(prog(sp, 0, 50));
      glyph(c, k.ch, p.x, p.y + 4 * Math.sin(t * 3 + k.s * 0.05), { font: F.sc(R.size), fill: '#fff0f7', lw: 7, stroke: '#b0306a', rot: p.ang + Math.PI, sx: pop, sy: pop, alpha: a });
    }
  }
  // лента обвивает и поднимает колобка
  if (win(t, T.lift, 56.6)) {
    const k = kState(t), m = { x: FX - 170, y: GY - 80 }, a = 1 - prog(t, 56.0, 56.6), wrap = prog(t, T.lift, 55.0);
    c.save(); c.globalAlpha = a; c.lineCap = 'round';
    c.beginPath(); c.moveTo(m.x, m.y); c.quadraticCurveTo((m.x + k.x) / 2, Math.min(m.y, k.y) - 140, k.x + KR + 10, k.y);
    for (let s = 0; s <= wrap * 2.2 * Math.PI; s += 0.12) { const rr = KR + 16 - 4 * s; c.lineTo(k.x + Math.cos(s) * rr, k.y - Math.sin(s) * rr * 0.9); }
    c.lineWidth = 16; c.strokeStyle = '#ff7eb6'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#ffd0e6'; c.stroke();
    for (let i = 0; i < 6; i++) { const p = ((t * 0.8 + i / 6) % 1), hx = k.x + Math.sin(i * 2 + t * 2) * 70, hy = k.y - 40 - p * 160; c.globalAlpha = a * (1 - p); heart(c, hx, hy, 12 + 6 * hash(i)); }
    c.restore();
  }
}
function heart(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.6); c.bezierCurveTo(x - s * 1.4, y - s * 0.3, x - s * 0.6, y - s * 1.3, x, y - s * 0.5); c.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.4, y - s * 0.3, x, y + s * 0.6); c.fillStyle = '#ff6aa8'; c.fill(); }

// ---------- интерфейс
const BADGES = [13.9, 14.1, 28.5, 37.6, 46.3].map((t, i) => ({ txt: S.badges[i], t }));
const ENDB = [60.25, 60.45, 60.65, 60.85, 61.05, 61.4].map((t, i) => ({ txt: S.endB[i], t, bad: i === 5 }));
function badge(c, txt, x, y, s, bad, alpha = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= alpha; c.font = F.ms(26, 'italic'); const w = c.measureText(txt).width + 34;
  c.beginPath(); c.roundRect(-w / 2, -24, w, 44, 22); c.fillStyle = bad ? '#e8283a' : '#2a6be0'; c.fill(); c.lineWidth = 5; c.strokeStyle = OL; c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(txt, 0, 9); c.restore(); return w;
}
function drawHUD(c, t) {
  const a = ss(13.6, 14.0, t) * (1 - ss(58.35, 58.4, t)); if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const gt = clamp(t - 11.2, 0, T.stop4 - 11.2), m = Math.floor(gt / 60), sec = Math.floor(gt % 60);
  const warn = t > T.stop4 && Math.floor(t * 3) % 2 === 0;
  const hy = VERT ? 250 : 0;
  const lab = (txt, val, y, col = '#ffd23f') => { y += hy; glyph(c, txt, 60, y, { font: F.ms(40, 'italic'), fill: col, lw: 9, align: 'left', shadow: '#0a0614' }); glyph(c, val, 330, y, { font: F.ms(40, 'italic'), fill: '#fff', lw: 9, align: 'left', shadow: '#0a0614' }); };
  lab(S.time, `${m}:${String(sec).padStart(2, '0')}`, 80, warn ? '#ff3b30' : '#ffd23f');
  const n = BAGELS.filter(B => B.t <= t).length, pop = 1 + 0.25 * Math.max(0, ...BAGELS.map(B => bump(t, B.t, B.t + 0.15)));
  lab(S.bagels, '', 140);
  glyph(c, String(n), 330 + 14, 140 + hy, { font: F.ms(40, 'italic'), fill: '#fff', lw: 9, align: 'left', sx: pop, sy: pop, shadow: '#0a0614' });
  glyph(c, S.esc, 60, 200 + hy, { font: F.ms(34, 'italic'), fill: '#ffd23f', lw: 8, align: 'left', shadow: '#0a0614' });
  let x = VERT ? 60 : 270; const by = VERT ? 200 + hy + 58 : 190;
  for (const b of BADGES) { if (t < b.t) continue; const s = eob(prog(t, b.t, b.t + 0.25), 3), w = measure(b.txt, F.ms(26, 'italic')) + 34; badge(c, b.txt, x + w / 2, by, s, false); x += w + 10; }
  c.restore();
}
function zoneCardV(c, t, t0, num, name, big) {
  const d = t - t0, dur = big ? 2.4 : 1.6; if (d < 0 || d > dur) return;
  const inP = eoc(prog(d, 0, 0.32)), outP = easeIn(prog(d, dur - 0.32, dur)), sh = (1 - inP) * -1200 + outP * 1300, y0 = big ? 700 : 560;
  c.save();
  c.save(); c.translate(sh, 0); c.fillStyle = '#2a6be0'; c.beginPath(); c.moveTo(0, y0); c.lineTo(W - 120, y0); c.lineTo(W - 170, y0 + 96); c.lineTo(0, y0 + 96); c.fill(); c.lineWidth = 6; c.strokeStyle = OL; c.stroke(); c.restore();
  c.save(); c.translate(-sh * 0.8, 0); c.fillStyle = '#ffd23f'; c.fillRect(140, y0 - 50, W, 30); c.strokeRect(140, y0 - 50, W, 30); c.restore();
  c.save(); c.translate(0, (1 - inP) * 700 - outP * 900); c.fillStyle = '#e8283a'; c.beginPath(); c.moveTo(W - 230, y0 - 150); c.lineTo(W - 60, y0 - 150); c.lineTo(W - 100, y0 + 230); c.lineTo(W - 270, y0 + 230); c.fill(); c.lineWidth = 6; c.strokeStyle = OL; c.stroke(); c.restore();
  glyph(c, `${S.zone} ${num}`, W - 165, y0 + 40 - outP * 900 + (1 - inP) * 700, { font: F.ms(52, 'italic'), fill: '#fff', lw: 9, rot: -1.43, shadow: '#3a0a10' });
  const ns = fit(name, s => F.ms(s, 'italic'), 54, W - 330);
  glyph(c, name, 40 + sh, y0 + 68, { font: F.ms(ns, 'italic'), fill: '#fff', lw: 9, align: 'left', shadow: '#0a1a4a' });
  if (big) {
    const word = S.title, bs = fit(word, s => F.ms(s, 'italic'), 170, W - 140), tot = measure(word, F.ms(bs, 'italic')) - 8 * (word.length - 1); let x = W / 2 - tot / 2;
    [...word].forEach((ch, i) => { const p = eob(prog(d, 0.1 + i * 0.05, 0.4 + i * 0.05), 2.4); const w = measure(ch, F.ms(bs, 'italic')); const gg = c.createLinearGradient(0, y0 - 300, 0, y0 - 100); gg.addColorStop(0, '#fff6c0'); gg.addColorStop(0.5, '#ffc93a'); gg.addColorStop(1, '#e07a12');
      glyph(c, ch, x + w / 2, y0 - 110 - (1 - p) * 300 - outP * 900, { font: F.ms(bs, 'italic'), fill: gg, lw: 16, sx: p, sy: p, rot: (1 - p) * 0.4, shadow: '#5a2a0a' }); x += w - 8; });
  }
  c.restore();
}
function zoneCard(c, t, t0, num, name, big) {
  if (VERT && PART && t0 >= PARTS[PART - 1][0] && t0 < PARTS[PART - 1][0] + 2.6) return; // в рилсе вместо неё хук
  if (VERT) return zoneCardV(c, t, t0, num, name, big);
  const d = t - t0, dur = big ? 2.4 : 1.6; if (d < 0 || d > dur) return;
  const inP = eoc(prog(d, 0, 0.32)), outP = easeIn(prog(d, dur - 0.32, dur));
  c.save();
  const sh = (1 - inP) * -1600 + outP * 1800;
  c.save(); c.translate(sh, 0); c.fillStyle = '#2a6be0'; c.beginPath(); c.moveTo(0, big ? 620 : 210); c.lineTo(big ? 1320 : 1100, big ? 620 : 210); c.lineTo(big ? 1240 : 1040, big ? 720 : 290); c.lineTo(0, big ? 720 : 290); c.fill(); c.lineWidth = 6; c.strokeStyle = OL; c.stroke(); c.restore();
  c.save(); c.translate(-sh * 0.8, 0); c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(W, big ? 150 : 120); c.lineTo(big ? 820 : 1180, big ? 150 : 120); c.lineTo(big ? 760 : 1140, big ? 190 : 150); c.lineTo(W, big ? 190 : 150); c.fill(); c.stroke(); c.restore();
  c.save(); c.translate(0, (1 - inP) * 600 - outP * 800); c.fillStyle = '#e8283a'; c.beginPath(); if (big) { c.moveTo(1380, 230); c.lineTo(1660, 230); c.lineTo(1580, 800); c.lineTo(1300, 800); } else { c.moveTo(1530, 60); c.lineTo(1720, 60); c.lineTo(1660, 330); c.lineTo(1470, 330); } c.fill(); c.lineWidth = 6; c.strokeStyle = OL; c.stroke(); c.restore();
  if (big) {
    const word = S.title; let x = 260;
    [...word].forEach((ch, i) => { const p = eob(prog(d, 0.1 + i * 0.05, 0.4 + i * 0.05), 2.4); const w = measure(ch, F.ms(190, 'italic')); const gg = c.createLinearGradient(0, 330, 0, 520); gg.addColorStop(0, '#fff6c0'); gg.addColorStop(0.5, '#ffc93a'); gg.addColorStop(1, '#e07a12');
      glyph(c, ch, x + w / 2, 520 - (1 - p) * 300 - outP * 900, { font: F.ms(190, 'italic'), fill: gg, lw: 18, sx: p, sy: p, rot: (1 - p) * 0.4, shadow: '#5a2a0a' }); x += w - 8; });
    glyph(c, `${S.zone} ${num}`, 1480, 520 - outP * 700, { font: F.ms(64, 'italic'), fill: '#fff', lw: 10, rot: -1.43, alpha: inP, shadow: '#3a0a10' });
    glyph(c, name, 80 + sh, 690, { font: F.ms(64, 'italic'), fill: '#fff', lw: 10, align: 'left', shadow: '#0a1a4a' });
  } else {
    glyph(c, `${S.zone} ${num}`, 1600, 230 - outP * 400 + (1 - inP) * 300, { font: F.ms(52, 'italic'), fill: '#fff', lw: 9, rot: -1.36, shadow: '#3a0a10' });
    glyph(c, name, 60 + sh, 270, { font: F.ms(52, 'italic'), fill: '#fff', lw: 9, align: 'left', shadow: '#0a1a4a' });
  }
  c.restore();
}
const easeIn = t => t * t * t;
function drawIntroText(c, t) {
  if (t > 4.9) return;
  const out = 1 - prog(t, 4.3, 4.9), dy = -t * 18;
  let lines = [S.intro];
  if (VERT) { const m = S.intro.length / 2, sp = [...S.intro].map((ch, i) => ch === ' ' ? i : -1).filter(i => i > 0).sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0]; lines = [S.intro.slice(0, sp), S.intro.slice(sp + 1)]; }
  const fsz = Math.min(...lines.map(l => fit(l, F.sc, 120, VERT ? W - 120 : 1700))), font = F.sc(fsz); let k = 0;
  lines.forEach((txt, li) => {
    const tot = measure(txt, font); let x = W / 2 - tot / 2; const yb = (VERT ? 870 : 300) + li * fsz * 1.15;
    [...txt].forEach(ch => { const i = k++;
      const w = measure(ch, font), p = prog(t, 0.6 + i * 0.055, 0.9 + i * 0.055);
      if (p > 0) glyph(c, ch, x + w / 2, yb + dy + (1 - eoc(p)) * 40, { font, fill: '#fff8e6', lw: 10, stroke: '#7a3e12', sx: eob(p), sy: eob(p), alpha: Math.min(p * 2, 1) * out, rot: (1 - p) * 0.3 });
      x += w; });
  });
  const txt = S.intro, tot = measure(lines[0], font);
  // золотая искра ведёт строку
  const hp = prog(t, 0.6, 0.6 + lines[0].length * 0.055), hx = W / 2 - tot / 2 + tot * hp, hyb = (VERT ? 870 : 300) - 30;
  if (hp > 0 && hp < 1) { c.save(); c.globalAlpha = 0.9; const g = c.createRadialGradient(hx, hyb + dy, 2, hx, hyb + dy, 40); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,210,80,0)'); c.fillStyle = g; c.fillRect(hx - 40, hyb - 40 + dy, 80, 80); c.restore(); }
}
let AMTILES = null; const AMY = H / 2 + 160;
function drawAM(c, t) {
  if (t < T.am) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const fade = 1 - prog(t, 63.2, 64); c.fillStyle = '#07040c'; c.fillRect(0, 0, W, H);
  if (!AMTILES) { const s = document.createElement('canvas'); s.width = W; s.height = H; const g = s.getContext('2d'); glyph(g, S.am, W / 2, AMY, { font: F.ms(fit(S.am, s => F.ms(s, 'italic'), 430, VERT ? W - 160 : 1450), 'italic'), fill: '#fff', lw: 26, stroke: '#ffd23f' }); AMTILES = s; }
  if (t < 60.0) {
    const d = t - T.am, s = lerp(1.7, 1, eoc(prog(d, 0, 0.12))), sh = SHAKE_AM(t);
    if (d < 0.7) { c.save(); c.translate(W / 2 + sh, H / 2); c.scale(s, s); c.translate(-W / 2, -H / 2); c.drawImage(AMTILES, 0, 0); c.restore(); }
    else { // рассыпается крошками
      const cd = t - 59.1, n = 24;
      for (let i = 0; i < n; i++) for (let j = 0; j < 14; j++) {
        const sx = W / 2 - n * 24 + i * 48, sy = AMY - 370 + j * 30, h = hash(i * 31 + j), del = j / 14 * 0.25 + h * 0.15, dd = Math.max(0, cd - del);
        const x = sx + (h - 0.5) * 140 * dd, y = sy + 900 * dd * dd + 40 * dd;
        c.save(); c.globalAlpha = 1 - prog(dd, 0.45, 0.85); c.translate(x + 24, y + 15); c.rotate(dd * (h - 0.5) * 8); c.filter = dd > 0 ? 'sepia(1) saturate(4) hue-rotate(-12deg)' : 'none';
        c.drawImage(AMTILES, sx, sy, 48, 30, -24, -15, 48, 30); c.restore();
      }
    }
    return;
  }
  // финальная карточка
  const push = 1 + 0.05 * prog(t, 60, 64);
  c.save(); c.translate(W / 2, H / 2); c.scale(push, push); c.translate(-W / 2, -H / 2); c.globalAlpha = fade;
  glyph(c, S.endT, W / 2, VERT ? 600 : 260, { font: F.ms(fit(S.endT, s => F.ms(s, 'italic'), 70, W - 100), 'italic'), fill: '#ffd23f', lw: 12, alpha: prog(t, 60, 60.25), shadow: '#3a1a04' });
  const rows = VERT ? [ENDB.slice(0, 3), ENDB.slice(3)] : [ENDB];
  rows.forEach((row, ri) => {
    const ws0 = row.map(b => (measure(b.txt + ' ✓', F.ms(26, 'italic')) + 34) * (b.bad ? 1.9 : 1.5)), k = Math.min(1, (W - 160) / (ws0.reduce((a, b) => a + b, 0) + 100)), ws = ws0.map(w => w * k), gap = 20 * k, tw = ws.reduce((a, b) => a + b, 0) + gap * (row.length - 1); let bx = W / 2 - tw / 2;
    const by = VERT ? 740 + ri * 110 : 410;
    row.forEach((b, i) => { const cx = bx + ws[i] / 2; bx += ws[i] + gap; if (t < b.t) return; const s = eob(prog(t, b.t, b.t + 0.22), 3) * (b.bad ? 1.9 : 1.5) * k; badge(c, b.txt + (b.bad ? ' ✗' : ' ✓'), cx, by + (b.bad ? 20 : 0), s, b.bad); });
  });
  const txt = S.fin, font = F.sc(fit(S.fin, F.sc, 110, VERT ? W - 120 : 1500)), tot = measure(txt, font), fy = VERT ? 1120 : 700; let x = W / 2 - tot / 2;
  const stp = Math.min(0.055, 1.1 / txt.length);
  [...txt].forEach((ch, i) => { const w = measure(ch, font), p = prog(t, 61.9 + i * stp, 62.2 + i * stp); if (p > 0) glyph(c, ch, x + w / 2, fy + (1 - eoc(p)) * 30, { font, fill: '#fff8e6', lw: 9, stroke: '#7a3e12', alpha: p, sx: eob(p), sy: eob(p) }); x += w; });
  // крошка падает и подпрыгивает на «конец»
  if (t > 62.75) { const d = t - 62.75; let y; if (d < 0.25) y = 380 + 1700 * d * d; else { const b = [[0.25, 0.53, 0.6], [0.53, 0.71, 0.35], [0.71, 0.83, 0.18]]; y = 486; for (const [a0, a1, hh] of b) if (d >= a0 && d < a1) y = 486 - 4 * hh * 90 * prog(d, a0, a1) * (1 - prog(d, a0, a1)); }
    c.save(); c.translate(W / 2 + tot / 2 - 60, y + 160 + fy - 700); c.rotate(d * 3); E(c, 0, 0, 14, 11, 0, '#ffc94a', 4); c.restore(); }
  c.restore();
}
function drawReel(c, t) {
  const [t0, t1] = PARTS[PART - 1], lt = t - t0, dur = t1 - t0;
  c.setTransform(1, 0, 0, 1, 0, 0);
  // плашка части
  const lbl = `${S.title} · ${S.part} ${PART}/${PARTS.length}`; c.font = F.ms(30, 'italic'); const bw = c.measureText(lbl).width + 50;
  c.beginPath(); c.roundRect(W / 2 - bw / 2, 168, bw, 54, 27); c.fillStyle = 'rgba(20,12,40,0.78)'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#ffd23f'; c.stroke();
  glyph(c, lbl, W / 2, 206, { font: F.ms(30, 'italic'), fill: '#ffd23f', lw: 0 });
  // хук первые 2.4 с
  if (lt < 2.5) {
    const hk = S.hooks[PART - 1], p = eob(prog(lt, 0.1, 0.45), 2.2), out = easeIn(prog(lt, 2.1, 2.5)), words = hk.split(' ');
    const mid = Math.ceil(words.length / 2), ls = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')].filter(Boolean);
    const fs = Math.min(...ls.map(l => fit(l, s => F.ms(s, 'italic'), 96, W - 120))), y0 = PART === 1 ? 470 : 640;
    c.save(); c.globalAlpha = 1 - out; c.fillStyle = 'rgba(15,8,30,0.55)'; c.fillRect(0, y0 - fs * 1.2, W * p, fs * 1.3 * ls.length + fs * 0.6); c.restore();
    ls.forEach((l, i) => glyph(c, l, W / 2, y0 + i * fs * 1.25 - out * 200, { font: F.ms(fs, 'italic'), fill: i ? '#ffffff' : '#ffd23f', lw: 12, sx: p, sy: p, rot: (1 - p) * -0.1, alpha: 1 - out, shadow: '#3a0a10' }));
  }
  // «часть N+1 →» в конце
  if (PART < 4 && lt > dur - 1.4) {
    const p = eob(prog(lt, dur - 1.4, dur - 1.1), 2.5), nx = `${S.part} ${PART + 1}`, fs = 64; c.font = F.ms(fs, 'italic'); const w = c.measureText(nx).width + 170, y = 1330;
    c.save(); c.translate(W / 2, y); c.scale(p, p); c.beginPath(); c.roundRect(-w / 2, -60, w, 110, 55); c.fillStyle = '#e8283a'; c.fill(); c.lineWidth = 7; c.strokeStyle = OL; c.stroke();
    glyph(c, nx, -40, 22, { font: F.ms(fs, 'italic'), fill: '#fff', lw: 9, shadow: '#3a0a10' });
    const ax = w / 2 - 70 + 10 * Math.sin(lt * 10); c.beginPath(); c.moveTo(ax - 22, -26); c.lineTo(ax + 22, -5); c.lineTo(ax - 22, 16); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.stroke(); c.restore();
  }
  if (lt < 0.15 && PART > 1) { c.fillStyle = `rgba(0,0,0,${1 - lt / 0.15})`; c.fillRect(0, 0, W, H); }
}
const SHAKE_AM = t => { const d = t - T.am; return d < 0.5 ? 30 * Math.exp(-d * 9) * Math.sin(d * 90) : 0; };

// ---------- камера (намерение → критически демпфированная пружина, предрасчёт)
function camIntent(t) {
  let x, y, z, rot = 0, om = 6;
  if (t < 4.8) { const p = eio(t / 4.8); x = lerp(X_IZ + 420, X_IZ + 120, p); y = lerp(-420, 560, p); z = lerp(0.72, 1.0, p); rot = lerp(-0.05, 0, p); om = 9; }
  else if (t < 6.4) { const p = eio(prog(t, 4.8, 6.4)); x = lerp(X_IZ + 120, X_IZ + 10, p); y = lerp(560, 600, p); z = lerp(1.0, 2.4, p); om = 9; }
  else if (t < T.jump) { x = X_IZ + 10 + 22 * Math.sin(t * 0.6); y = lerp(600, 628, ss(7.8, 9.2, t)) + 8 * Math.sin(t * 0.9); z = lerp(2.4, 2.85, ss(6.4, T.jump, t)); rot = 0.012 * Math.sin(t * 0.5); om = 9; }
  else {
    const k = kState(t), v = vel(t), lead = clamp(v * 0.32, 0, 520) * (t < 11.6 ? 0 : 1);
    x = k.x + lead; y = Math.min(k.y, GY - KR) - 90 - (k.loop ? 60 : 0); z = 1.13 - clamp((v - 1200) / 1800, 0, 1) * 0.14;
    rot = -Math.atan(slope(k.x)) * 0.35 + 0.008 * Math.sin(t * 0.7); om = t < 11.5 ? 13 : t < 12.0 ? 8 : 5;
    if (t < 11.25) { const p = eoc(prog(t, T.jump, 11.25)); z = lerp(2.85, z, p); x = lerp(X_IZ + 10, x, p); y = lerp(628, y, p); }
    const blend = (w, X, Y, Z, R = 0) => { if (w <= 0) return; x = lerp(x, X, w); y = lerp(y, Y, w); z = lerp(z, Z, w); rot = lerp(rot, R, w); };
    // заяц
    blend(win2(t, 18.8, 28.2, 0.7), KH + 380 + 30 * Math.sin(t * 0.55) + 50 * bump(t, 19.6, 21.0), 520 - 25 * prog(t, 21, 24) + 12 * Math.sin(t * 0.8), lerp(1.12, 1.22, prog(t, 19.5, 27.5)) + 0.06 * bump(t, 19.6, 21.2), 0.012 * Math.sin(t * 0.45));
    // волк
    blend(win2(t, 29.95, 35.45, 0.6), KW + 290 + 30 * Math.sin(t * 0.6), 500 + 12 * Math.sin(t * 0.8), lerp(1.12, 1.2, prog(t, 30.5, 35)) + 0.05 * bump(t, 31.2, 32.8), -0.01 * Math.sin(t * 0.5));
    blend(win2(t, 36.3, 38.0, 0.45), (k.x + LOOPS[1].cx) / 2 + 120, 520, 0.8, 0);
    // медведь
    blend(win2(t, 39.15, 45.75, 0.6), KB + 330 + 25 * Math.sin(t * 0.5), 405 + 10 * Math.sin(t * 0.7), lerp(1.0, 1.08, prog(t, 39.8, 44.8)), 0.01 * Math.sin(t * 0.4));
    blend(win2(t, 45.6, 47.95, 0.35), k.x + 380, (k.y + GY) / 2 - 80, 0.64, -0.03);
    // лиса
    const nose = foxNose(t);
    if (t > 49.0) {
      const w1 = ss(49.0, 51.6, t);
      blend(w1, KF + 90, 560 - 40 * prog(t, 52, 54.4), lerp(1.05, 1.42, ss(50, 55.5, t)), 0.008 * Math.sin(t * 0.4));
      blend(ss(54.6, 56.2, t), nose.x - 30, nose.y - 140, lerp(1.5, 2.05, ss(54.8, 56.6, t)) + 0.35 * ss(56.6, 57.8, t) - 0.6 * ss(57.9, 58.3, t), 0);
      om = t > 56 ? 4 : 5;
    }
  }
  return [x, y, z, rot, om];
}
const DTC = 1 / 240, NC = Math.ceil(DUR / DTC) + 2, CAM = new Float32Array(NC * 4);
function initCamera() {
  let s = camIntent(0).slice(0, 4), v = [0, 0, 0, 0];
  for (let i = 0; i < NC; i++) {
    const it = camIntent(i * DTC), om = it[4];
    for (let j = 0; j < 4; j++) { const a = om * om * (it[j] - s[j]) - 2 * om * v[j]; v[j] += a * DTC; s[j] += v[j] * DTC; CAM[i * 4 + j] = s[j]; }
  }
}
function camRaw(t) { const f = clamp(t / DTC, 0, NC - 1.001), i = Math.floor(f), r = f - i, o = []; for (let j = 0; j < 4; j++) o.push(CAM[i * 4 + j] * (1 - r) + CAM[(i + 1) * 4 + j] * r); return o; }
function shakeAt(t) {
  let sx = 0, sy = 0;
  for (const [t0, amp, dec] of SHAKES) { const d = t - t0; if (d < 0 || d > 2.5) continue; const e = amp * Math.exp(-d * dec); sx += e * Math.sin(d * 61 + t0); sy += e * Math.cos(d * 53 + t0 * 2); }
  if (win(t, T.roar, 42.3)) { const e = 9 * bump(t, T.roar, 42.3); sx += e * Math.sin(t * 70); sy += e * Math.cos(t * 83); }
  return [sx, sy];
}
function camAt(t) { const r = camRaw(t), sh = shakeAt(t), z = r[2] * (VERT ? 0.8 : 1); return { x: r[0] + sh[0] / z, y: r[1] + sh[1] / z - (VERT ? 100 : 0), z, rot: r[3] }; }

// ---------- слои и композитинг (послойный motion blur)
const cv = document.getElementById('c'); cv.width = W; cv.height = H; const OUT = cv.getContext('2d');
function mk() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
const LY = { far: mk(), mid: mk(), main: mk(), hero: mk(), front: mk(), fg: mk(), ui: mk(), tmp: mk() }, CX = {};
for (const k in LY) CX[k] = LY[k].getContext('2d');
const SHUT = 1 / 120;
function comp(src, vx, vy, filter = 'none', clipY = 0) {
  const len = Math.hypot(vx, vy) * SHUT, n = clamp(Math.ceil(len / 3), 1, 9);
  if (n === 1) { OUT.filter = filter; OUT.drawImage(src, 0, 0); OUT.filter = 'none'; return; }
  const T_ = CX.tmp; T_.setTransform(1, 0, 0, 1, 0, 0); T_.clearRect(0, 0, W, H); T_.globalCompositeOperation = 'lighter'; T_.globalAlpha = 1 / n;
  for (let i = 0; i < n; i++) { const f = (i / (n - 1) - 0.5) * SHUT; T_.drawImage(src, vx * f, vy * f); }
  T_.globalCompositeOperation = 'source-over'; T_.globalAlpha = 1;
  OUT.filter = filter; OUT.drawImage(LY.tmp, 0, 0); OUT.filter = 'none';
}
function clr(c) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); }
function renderAt(t) {
  t = clamp(t, 0, DUR - 1e-4);
  const cam = camAt(t), c1 = camAt(Math.max(0, t - 1 / 120)), c2 = camAt(Math.min(DUR - 1e-3, t + 1 / 120));
  const cvx = (c2.x - c1.x) * 60, cvy = (c2.y - c1.y) * 60, pal = palAt(cam.x);
  const sat = 1 - 0.55 * ss(57.4, 58.38, t), grade = sat < 0.999 ? `saturate(${sat.toFixed(3)})` : 'none';
  OUT.setTransform(1, 0, 0, 1, 0, 0);
  if (t < T.am) {
    drawSky(OUT, cam, pal, t);
    clr(CX.far); drawFar(CX.far, cam, pal, t); const dof = t > 54.5 ? `blur(${(6 * ss(54.5, 56.5, t)).toFixed(1)}px)` : 'none';
    comp(LY.far, -cvx * 0.12 * cam.z, -cvy * 0.12 * cam.z, dof);
    clr(CX.mid); drawMid(CX.mid, cam, pal, t);
    comp(LY.mid, -cvx * 0.47 * cam.z, -cvy * 0.47 * cam.z, t > 54.5 ? `blur(${(9 * ss(54.5, 56.5, t)).toFixed(1)}px)` : 'none');
    const m = CX.main; clr(m); setWorld(m, cam);
    drawTerrain(m, cam, pal, t); drawLoops(m, pal); drawProps(m, cam, pal, t);
    if (t < 16) drawIzba(m, t);
    drawSprings(m, t); drawBagels(m, t);
    if (win(t, 40.9, 47)) drawBearLetters(m, t);
    if (win(t, 38, 50)) { drawBearTree(m, t); drawBear(m, t, bearState(t)); drawShockwave(m, t); }
    if (win(t, 18, 31)) drawHare(m, t, hareState(t));
    if (win(t, 30, 39.5)) drawWolf(m, t, wolfState(t));
    if (t > 48.5) drawFox(m, t);
    drawDust(m, t);
    // тень-контакт колобка
    const k = kState(t);
    if (k.mode !== 'nose') { const gy = k.mode === 'sill' ? 708 : k.loop ? null : ground(k.x); if (gy !== null) { const h = clamp((gy - (k.y + KR)) / 500, 0, 1); m.fillStyle = `rgba(20,10,30,${0.32 * (1 - h)})`; m.beginPath(); m.ellipse(k.x, gy + 3, KR * (1 - h * 0.5) * k.sx, 10 * (1 - h * 0.5), 0, 0, Math.PI * 2); m.fill(); } }
    comp(LY.main, -cvx * cam.z, -cvy * cam.z, t > 55.5 ? `blur(${(2.5 * ss(55.5, 57, t)).toFixed(1)}px)` : 'none');
    // колобок
    const h_ = CX.hero; clr(h_); setWorld(h_, cam);
    const f = kFace(t), sw = (k.mode === 'dash' || (k.mode === 'air' && t > T.launch)) ? (k.mode === 'dash' ? 1 : 0.5) : 0;
    if (k.mode === 'dash') f.faceVis = t < T.dash1 ? 0 : clamp((t - 28.25) * 4, 0, 1);
    const golden = t < 8.85 ? 0 : t < 9.3 ? prog(t, 8.85, 9.3) : 1;
    if (t >= 7.9) { const grow = eob(prog(t, 7.9, 8.4)); if (grow > 0) { const kk = Object.assign({}, k, { sx: k.sx * grow, sy: k.sy * grow }); drawKolobok(h_, t, kk, f, { golden, swirl: sw }); } }
    const kp = kState(Math.max(0, t - 1 / 120)), kn = kState(Math.min(DUR - 1e-3, t + 1 / 120));
    comp(LY.hero, ((kn.x - kp.x) * 60 - cvx) * cam.z, ((kn.y - kp.y) * 60 - cvy) * cam.z, 'none');
    // мировой текст — резкий
    const fr = CX.front; clr(fr); setWorld(fr, cam); drawWorldText(fr, t); OUT.drawImage(LY.front, 0, 0);
    clr(CX.fg); drawFg(CX.fg, cam, pal, t); comp(LY.fg, -cvx * 1.55 * cam.z, -cvy * 1.2 * cam.z, `blur(${(7 * cam.z).toFixed(1)}px)`);
    // свет: вспышка печи, закатное свечение, виньетка
    const ov = bump(t, 8.75, 9.25); if (ov > 0) { OUT.fillStyle = `rgba(255,170,60,${0.35 * ov})`; OUT.fillRect(0, 0, W, H); }
    if (pal.z > 2.2) { const gx = W * 0.6, gy = 640 + (VERT ? 420 : 0), g = OUT.createRadialGradient(gx, gy, 50, gx, gy, 1300); g.addColorStop(0, `rgba(255,190,120,${0.22 * ss(2.2, 3, pal.z)})`); g.addColorStop(1, 'rgba(255,120,80,0)'); OUT.globalCompositeOperation = 'screen'; OUT.fillStyle = g; OUT.fillRect(0, 0, W, H); OUT.globalCompositeOperation = 'source-over'; }
    if (grade !== 'none') { CX.tmp.setTransform(1, 0, 0, 1, 0, 0); CX.tmp.clearRect(0, 0, W, H); CX.tmp.drawImage(cv, 0, 0); OUT.filter = grade; OUT.drawImage(LY.tmp, 0, 0); OUT.filter = 'none'; }
  }
  // интерфейс
  const u = CX.ui; clr(u);
  drawIntroText(u, t);
  zoneCard(u, t, 11.2, 1, S.zones[0], true);
  zoneCard(u, t, T.zone2, 2, S.zones[1]); zoneCard(u, t, T.zone3, 3, S.zones[2]); zoneCard(u, t, T.zone4, 4, S.zones[3]);
  drawHUD(u, t);
  if (t < T.am) OUT.drawImage(LY.ui, 0, 0);
  drawAM(OUT, t);
  const vg = OUT.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,0,20,0.42)'); OUT.fillStyle = vg; OUT.fillRect(0, 0, W, H);
  const fin = prog(t, 0, 0.35); if (fin < 1) { OUT.fillStyle = `rgba(0,0,0,${1 - fin})`; OUT.fillRect(0, 0, W, H); }
  if (VERT && PART) drawReel(OUT, t);
}
function getEvents() { return { events: EV.slice().sort((a, b) => a.t - b.t), dur: DUR, wolfCrash: WOLF.tCrash }; }
initWorld(); initCamera();
Promise.all([document.fonts.load('900 60px Montserrat'), document.fonts.load('italic 900 60px Montserrat'), document.fonts.load('60px Impact'), document.fonts.load('60px "Marck Script"')]).then(() => {
  initText(); initFox(); window.READY = true; window.dispatchEvent(new Event('kolobok-ready'));
});
