'use strict';
// РЕПКА — кубический мир, объёмное 3D (three.js r159, WebGL). renderAt(t) рисует любой кадр; getEvents() отдаёт синхроточки для звука.
// Всё — функции от t (детерминизм). Мир — блоки 1×1×1 (InstancedMesh по типам), герои — воксельные, интерфейс — 2D-холст поверх.
const QS = new URLSearchParams(location.search), LANG = QS.get('lang') === 'en' ? 'en' : 'ru', VERT = QS.get('fmt') === 'v', PART = parseInt(QS.get('part') || '0');
const W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080, FPS = 60, DUR = 64, BEAT = 0.4;
const PARTS = [[0, 16.0], [15.6, 30.4], [30.0, 46.4], [46.0, 64.0]];

// ==================== СЮЖЕТ: строки, тайминг ====================
const S = {
  ru: { loading: 'ГЕНЕРАЦИЯ МИРА', sub: 'КУБИЧЕСКАЯ СКАЗКА', title: 'РЕПКА', day: 'ДЕНЬ', power: 'СИЛА', eh: 'ЭХ!', cant1: 'НЕ МОЖЕТ!', cant: 'НЕ МОГУТ!', chainT: 'ЦЕПОЧКА',
    chain: ['ДЕДКА ЗА РЕПКУ', 'БАБКА ЗА ДЕДКУ', 'ВНУЧКА ЗА БАБКУ', 'ЖУЧКА ЗА ВНУЧКУ', 'КОШКА ЗА ЖУЧКУ', 'МЫШКА ЗА КОШКУ'],
    names: { ded: 'Дед', babka: 'Бабка', vnuchka: 'Внучка', zhuchka: 'Жучка', koshka: 'Кошка', myshka: 'Мышка' },
    ach1: 'ДОСТИЖЕНИЕ ПОЛУЧЕНО!', ach2: 'Вытянули репку', tally: 'РЕПКУ ТЯНУЛИ:', repka: 'РЕПКА', end: 'ТУТ И СКАЗКЕ КОНЕЦ',
    hooks: ['СКАЗКА В КУБИЧЕСКОМ МИРЕ', 'РЕПКА НЕ ПОДДАЁТСЯ!', 'ВСЯ НАДЕЖДА НА МЫШКУ', 'ВЫТЯНУЛИ?!'], part: 'ЧАСТЬ' },
  en: { loading: 'GENERATING WORLD', sub: 'A BLOCKY TALE', title: 'TURNIP', day: 'DAY', power: 'POWER', eh: 'HEAVE!', cant1: "WON'T BUDGE!", cant: "WON'T BUDGE!", chainT: 'CHAIN',
    chain: ['GRANDPA → TURNIP', 'GRANDMA → GRANDPA', 'GIRL → GRANDMA', 'DOG → GIRL', 'CAT → DOG', 'MOUSE → CAT'],
    names: { ded: 'Grandpa', babka: 'Grandma', vnuchka: 'Girl', zhuchka: 'Zhuchka', koshka: 'Cat', myshka: 'Mouse' },
    ach1: 'ACHIEVEMENT UNLOCKED!', ach2: 'Pulled the turnip', tally: 'WHO PULLED:', repka: 'TURNIP', end: "THAT'S THE END OF THE TALE",
    hooks: ['A FAIRY TALE IN A BLOCK WORLD', "THE TURNIP WON'T BUDGE!", "IT'S ALL UP TO THE MOUSE", 'DID THEY DO IT?!'], part: 'PART' },
}[LANG];
const CHAT = { ru: { d1: 'Бабка, помогай!', b1: 'Внучка, сюда!', v1: 'Жучка, ко мне!', z1: 'Гав! Кошка, сюда!', k1: 'Мяу! Мышка, выручай!', m1: 'Пи! Иду-иду!' },
  en: { d1: 'Grandma, help!', b1: 'Granddaughter, come here!', v1: 'Zhuchka! Here, girl!', z1: 'Woof! Kitty, come!', k1: 'Meow! Mouse, help us!', m1: 'Squeak! Coming!' } }[LANG];
const SPEAKER = { d1: 'ded', b1: 'babka', v1: 'vnuchka', z1: 'zhuchka', k1: 'koshka', m1: 'myshka' };
const VO_AT = { n1: 7.4, n2: 11.6, n3: 16.4, d1: 20.9, b1: 24.1, v1: 27.3, z1: 30.5, k1: 33.7, m1: 35.7, n4: 38.4, n5: 44.0, n6: 55.0 }; // = lines.json at

const T = { title: 3.2, dedOut: 6.2, plant: 9.6, grow0: 11.2, grow1: 15.2, pull: 16.0, fail1: 19.2, xray: 19.3, xrayBack: 20.45,
  helpers: [20.8, 24.0, 27.2, 30.4], heads: 34.0, mouseOut: 35.2, mouseGrab: 37.2, final: 38.4, success: 46.4, party: 51.2, end: 57.6 };
const TEAM = ['ded', 'babka', 'vnuchka', 'zhuchka', 'koshka', 'myshka'];
const SLOT = { ded: -3.55, babka: -4.8, vnuchka: -6.0, zhuchka: -7.25, koshka: -8.35, myshka: -9.05 };
const JOIN = { ded: T.pull, babka: T.helpers[0] + 1.6, vnuchka: T.helpers[1] + 1.6, zhuchka: T.helpers[2] + 1.6, koshka: T.helpers[3] + 1.6, myshka: T.mouseGrab };
const POWER = { ded: 15, babka: 30, vnuchka: 45, zhuchka: 60, koshka: 75, myshka: 82 };
const TUGS = [16.8, 17.6, 18.4], FAILS = [T.fail1];
T.helpers.forEach(h => { TUGS.push(h + 2.0, h + 2.4); FAILS.push(h + 2.8); });
for (let k = 0; k < 20; k++) TUGS.push(T.final + k * BEAT);
const DOOR = [-13, 0, -3.1], HOLE = [-11.4, 0, 0];
const PARTY = { ded: [0.6, 3.9], babka: [2.4, 4.7], vnuchka: [4.4, 5.0], zhuchka: [6.3, 4.5], koshka: [8.0, 3.4] };
const LAND_X = 4.5, LAND_Z = -0.8;

// ==================== утилиты ====================
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, prog = (t, a, b) => clamp((t - a) / (b - a));
const ss = k => { k = clamp(k); return k * k * (3 - 2 * k); }, eo = k => 1 - Math.pow(1 - clamp(k), 3), ei = k => Math.pow(clamp(k), 3);
const back = k => { k = clamp(k); return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const h3 = (x, y, z) => hash(x * 12.9898 + y * 78.233 + z * 37.719);
const bump = (t, a, b) => (t <= a || t >= b) ? 0 : Math.sin(Math.PI * (t - a) / (b - a));
const mixc = (a, b, k) => { const A = new THREE.Color(a), B = new THREE.Color(b); return A.lerp(B, clamp(k)); };
// мировое время: после рывка замедление ×0.35, потом разгон обратно (камера и интерфейс живут в реальном t)
function WT(t) { const a = T.success, b = a + 1.2, c = b + 0.4; if (t < a) return t; if (t < b) return a + 0.35 * (t - a);
  if (t < c) { const u = t - b; return a + 0.42 + 0.35 * u + 0.65 * u * u / 0.8; } return a + 0.42 + 0.14 + 0.13 + (t - c); }
const LAND_TAU = T.success + 1.49, REST_Y = 7.05; // приземление репки (мировое время) = реальное T.success + 2.4; REST_Y — центр репки на земле
function flightPos(tau) { const s = tau - T.success, sL = LAND_TAU - T.success; if (s <= 0) return [0, 0, 0]; if (s >= sL) return [LAND_X, REST_Y, LAND_Z];
  const k = s / sL; return [LAND_X * ss(k), s < 0.6 ? 14 * eo(s / 0.6) : lerp(14, REST_Y, ei((s - 0.6) / (sL - 0.6))), LAND_Z * ss(k)]; }

// ==================== текстуры ====================
function canvasTex(w, h, paint) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); paint(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const hsl = (h, s, l) => `hsl(${h},${s}%,${clamp(l, 0, 100)}%)`;
function nz(g, H_, S_, L_, amp, seed, x0 = 0, y0 = 0, w = 16, h = 16) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { g.fillStyle = hsl(H_, S_, L_ + (h3(x, y, seed) - 0.5) * amp); g.fillRect(x, y, 1, 1); } }
const tex16 = paint => canvasTex(16, 16, paint);
function mapPaint(rows, pal) { return (g) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } })); }
const mapTex = (rows, pal) => canvasTex(rows[0].length, rows.length, mapPaint(rows, pal));
const mirrorTex = (rows, pal) => mapTex(rows.map(r => [...r].reverse().join('')), pal);

const TEX = {};
function initTextures() {
  TEX.grassTop = tex16(g => nz(g, 98, 46, 41, 14, 1));
  TEX.dirt = tex16(g => { nz(g, 27, 34, 34, 11, 2); for (let k = 0; k < 7; k++) { g.fillStyle = hsl(27, 30, 24); g.fillRect(Math.floor(hash(k * 3.1) * 15), Math.floor(hash(k * 5.7) * 15), 2, 1); } });
  TEX.grassSide = tex16(g => { nz(g, 27, 34, 34, 11, 2); for (let x = 0; x < 16; x++) { const d = 3 + (h3(x, 5, 3) > 0.55 ? 1 : 0) + (h3(x, 6, 3) > 0.82 ? 1 : 0); for (let y = 0; y < d; y++) { g.fillStyle = hsl(98, 46, 39 + (h3(x, y, 4) - 0.5) * 12); g.fillRect(x, y, 1, 1); } } });
  TEX.farmTop = tex16(g => { nz(g, 24, 38, 22, 8, 5); for (let y = 1; y < 16; y += 4) { g.fillStyle = hsl(24, 34, 15); g.fillRect(0, y, 16, 1); g.fillStyle = hsl(24, 34, 30); g.fillRect(0, y + 1, 16, 1); } });
  TEX.pathTop = tex16(g => nz(g, 36, 30, 48, 10, 6));
  TEX.pathSide = tex16(g => { nz(g, 27, 34, 34, 11, 2); nz(g, 36, 30, 48, 10, 6, 0, 0, 16, 2); });
  TEX.stone = tex16(g => { nz(g, 210, 4, 50, 10, 7); for (let k = 0; k < 6; k++) { g.fillStyle = hsl(210, 4, 40); g.fillRect(Math.floor(hash(k * 2.3) * 13), Math.floor(hash(k * 4.9) * 14), 3, 2); } });
  TEX.ore = tex16(g => { nz(g, 210, 4, 50, 10, 7); for (let k = 0; k < 5; k++) { g.fillStyle = hsl(28, 80, 58); g.fillRect(Math.floor(hash(k * 7.3) * 13) + 1, Math.floor(hash(k * 8.9) * 13) + 1, 2, 2); } });
  TEX.logSide = tex16(g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) { g.fillStyle = hsl(28, 36, (x % 4 === 0 ? 20 : 30) + (h3(x, y >> 2, 9) - 0.5) * 8); g.fillRect(x, y, 1, 1); } });
  TEX.logTop = tex16(g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); g.fillStyle = d > 6.5 ? hsl(28, 36, 26) : hsl(36, 42, (Math.floor(d) % 2 ? 50 : 42)); g.fillRect(x, y, 1, 1); } });
  TEX.logH = tex16(g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) { g.fillStyle = hsl(28, 38, (y % 8 === 7 ? 18 : y % 8 === 0 ? 40 : 32) + (h3(x >> 2, y, 11) - 0.5) * 7); g.fillRect(x, y, 1, 1); } });
  TEX.planks = tex16(g => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const row = y >> 2, seam = (y % 4 === 3) || ((x + row * 5) % 8 === 0); g.fillStyle = hsl(33, 46, seam ? 32 : 50 + (h3(x, y, 12) - 0.5) * 7); g.fillRect(x, y, 1, 1); } });
  TEX.roof = tex16(g => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const seam = (y % 4 === 3) || ((x + (y >> 2) * 3) % 6 === 0); g.fillStyle = hsl(8, 48, seam ? 20 : 33 + (h3(x, y, 13) - 0.5) * 7); g.fillRect(x, y, 1, 1); } });
  TEX.leaves = tex16(g => { nz(g, 112, 46, 33, 16, 14); for (let k = 0; k < 18; k++) { g.fillStyle = hsl(112, 46, 18); g.fillRect(Math.floor(hash(k * 1.7) * 16), Math.floor(hash(k * 3.3) * 16), 1, 1); } });
  TEX.glass = tex16(g => { g.fillStyle = '#bfe8f2'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#e8fbff'; for (let k = 0; k < 4; k++) g.fillRect(3 + k, 9 - k, 1, 1), g.fillRect(8 + k, 12 - k, 1, 1); g.fillStyle = '#8a5a2b'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); g.fillRect(7, 0, 2, 16); g.fillRect(0, 7, 16, 2); });
  TEX.cobble = tex16(g => { nz(g, 210, 5, 52, 12, 15); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (((x * 7 + (y >> 2) * 5) % 6 === 0) || y % 5 === 4) { g.fillStyle = hsl(210, 5, 34); g.fillRect(x, y, 1, 1); } });
  TEX.sand = tex16(g => nz(g, 46, 48, 74, 8, 16));
  TEX.water = tex16(g => { nz(g, 208, 70, 46, 8, 17); for (let k = 0; k < 6; k++) { g.fillStyle = hsl(200, 80, 62); g.fillRect(Math.floor(hash(k * 2.9) * 12), Math.floor(hash(k * 6.1) * 15), 4, 1); } });
  TEX.hole = tex16(g => { nz(g, 27, 34, 34, 11, 2); g.fillStyle = '#140c08'; g.beginPath(); g.fillRect(5, 9, 6, 7); g.fillRect(6, 8, 4, 1); });
  TEX.sun = canvasTex(8, 8, g => { g.fillStyle = '#fff6b0'; g.fillRect(0, 0, 8, 8); g.fillStyle = '#ffe36a'; g.fillRect(1, 1, 6, 6); g.fillStyle = '#fff9d8'; g.fillRect(2, 2, 3, 3); });
  TEX.moon = canvasTex(8, 8, g => { g.fillStyle = '#e8ecf4'; g.fillRect(0, 0, 8, 8); g.fillStyle = '#b8bfcc'; g.fillRect(1, 2, 2, 2); g.fillRect(5, 4, 2, 2); g.fillRect(3, 6, 1, 1); });
  TEX.vox = canvasTex(8, 8, g => nz(g, 0, 0, 92, 12, 18, 0, 0, 8, 8));
  const spr = (paint) => canvasTex(16, 16, g => { g.clearRect(0, 0, 16, 16); paint(g); });
  TEX.tuft = spr(g => { for (let k = 0; k < 7; k++) { const x = 2 + k * 2, h = 5 + Math.floor(hash(k * 4.4) * 8); g.fillStyle = hsl(100, 50, 34 + k % 3 * 6); g.fillRect(x, 16 - h, 1, h); } });
  TEX.flowerR = spr(g => { g.fillStyle = hsl(110, 50, 32); g.fillRect(7, 8, 2, 8); g.fillRect(5, 11, 2, 1); g.fillStyle = '#e8384f'; g.fillRect(6, 3, 4, 4); g.fillRect(5, 4, 6, 2); g.fillStyle = '#ffd84a'; g.fillRect(7, 4, 2, 2); });
  TEX.flowerY = spr(g => { g.fillStyle = hsl(110, 50, 32); g.fillRect(7, 8, 2, 8); g.fillStyle = '#ffd400'; g.fillRect(6, 4, 4, 4); g.fillStyle = '#ffa800'; g.fillRect(7, 5, 2, 2); });
  TEX.crop = spr(g => { g.fillStyle = hsl(105, 55, 38); g.fillRect(4, 9, 2, 7); g.fillRect(9, 7, 2, 9); g.fillRect(3, 9, 1, 2); g.fillRect(11, 7, 2, 1); g.fillRect(6, 11, 3, 1); });
}

// ==================== герои: пиксельные лица и одежда ====================
const PAL = {
  ded: { h: '#d8d8dc', s: '#e9b48c', l: '#c48a66', b: '#f6f6f6', w: '#ffffff', e: '#2b3a67', n: '#d9967a', B: '#f2f2f2', m: '#8a4a3a', o: '#5a1a1a', K: '#c48a66', r: '#c0392b', R: '#8f2b20', Y: '#d4a020', W: '#f4efe0', p: '#4b5d7e', k: '#3d2b1f' },
  babka: { K: '#d62e3a', D: '#fff2f2', g: '#a8a8ae', s: '#eab08a', l: '#c48a66', w: '#ffffff', e: '#2b3a67', c: '#f08080', n: '#d9967a', m: '#9a4a3a', o: '#5a1a1a', G: '#2e8b57', Y: '#f2c230', W: '#f1f1f1', k: '#4a3426' },
  vnuchka: { y: '#f1c84b', Y: '#d9a830', s: '#f2c29e', l: '#d29a78', w: '#ffffff', e: '#2b6cb0', c: '#f39a9a', n: '#e6a98a', m: '#b0505a', o: '#5a1a1a', b: '#2f6fd6', W: '#f6f6f6', r: '#e8384f', k: '#c0392b' },
  zhuchka: { K: '#26262c', k: '#3a3a42', W: '#efefef', w: '#ffffff', e: '#1a1a1a', N: '#111111', p: '#f08aa0', o: '#5a1a1a', r: '#d62e3a' },
  koshka: { O: '#e8892e', S: '#b85f17', W: '#f6f0e6', g: '#7cd34a', e: '#1a1a1a', p: '#f08aa0', o: '#5a1a1a' },
  myshka: { G: '#9a9aa6', g: '#7c7c88', p: '#f0a0b8', e: '#111111', w: '#ffffff' },
};
// лица 8×8: обычное; моргание и открытый рот — подмена строк
const FACE = {
  ded: { rows: ['hhhhhhhh', 'hssssssh', 'sbbssbbs', 'swessews', 'sssnnsss', 'sBBBBBBs', 'BBBmmBBB', 'BBBBBBBB'], blink: [3, 'sllsslls'], open: [[6, 'BBBooBBB'], [7, 'BBBooBBB']] },
  babka: { rows: ['KDKKKKDK', 'KggggggK', 'KssssssK', 'KwessewK', 'KcsnnscK', 'KssmmssK', 'KKssssKK', 'KKKKKKKK'], blink: [3, 'KllsslLK'.replace('L', 'l')], open: [[5, 'KssoossK'], [6, 'KKsoosKK']] },
  vnuchka: { rows: ['yyyyyyyy', 'yYyyyyYy', 'yssssssy', 'ywessewy', 'ycsnnscy', 'yssmmssy', 'yssssssy', 'yssssssy'], blink: [3, 'yllsslly'], open: [[5, 'yssoossy'], [6, 'ysssossy'.replace('sso', 'soo')]] },
  zhuchka: { rows: ['KKKKKKKK', 'KkKKKKkK', 'KweKKewK', 'KKKKKKKK', 'KKWWWWKK', 'KWWWWWWK', 'KWWWWWWK', 'KKWWWWKK'], blink: [2, 'KKKKKKKK'], open: [] },
  koshka: { rows: ['OSOSSOSO', 'OOOOOOOO', 'OgeOOegO', 'OOOOOOOO', 'OOOppOOO', 'OWWWWWWO', 'OWWmmWWO'.replace(/m/g, 'W'), 'OOWWWWOO'], blink: [2, 'OSSOOSSO'], open: [[6, 'OWWooWWO']] },
  myshka: { rows: ['GGGGGGGG', 'GGGGGGGG', 'GweGGewG', 'GGGGGGGG', 'GGGppGGG', 'GGGGGGGG', 'GgGGGGgG', 'GGGGGGGG'], blink: [2, 'GggGGggG'], open: [[5, 'GGGooGGG']] },
};
function faceRows(id, st) { const F = FACE[id], r = F.rows.slice(); if (st.blink) r[F.blink[0]] = F.blink[1]; if (st.open) for (const [i, row] of F.open) r[i] = row; return r; }
const ICON = {
  seed: { rows: ['........', '....gg..', '...g.g..', '...g....', '..bbb...', '.bBBBb..', '.bBBBb..', '..bbb...'], pal: { g: '#4caf50', b: '#6b4a22', B: '#a8783a' } },
  turnip: { rows: ['..g.g...', '...gg...', '..pppp..', '.pppppp.', '.wwwwww.', '..wwww..', '...ww...', '....w...'], pal: { g: '#3fa34d', p: '#8b3fa8', w: '#f2e6c2' } },
};

// ==================== three.js: сцена ====================
let R, SC, CAM, SUN, HEMI, FILL, SKYTEX, SKYG, STARS, SUNM, MOONM, GLASSM, glcv, OUT;
const MESH = {}, CELLS = {}, CH = {};
const BOXG = () => new THREE.BoxGeometry(1, 1, 1);
const lam = (tex, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ map: tex }, o));
const M6 = (side, top = side, bottom = side) => [side, side, top, bottom, side, side].map(t => lam(t));

function put(type, x, y, z, o = {}) { (CELLS[type] = CELLS[type] || []).push(Object.assign({ x, y, z, ta: 0.25 + Math.hypot(x, z * 1.15) * 0.045 + h3(x, y, z) * 0.12 + Math.max(0, y) * 0.03 }, o)); }
// репка: профиль радиуса по высоте (низ луковицы y = -6.4, макушка +0.6)
const RB = -7.0, RH = 8.2;
function rProf(y) { const u = (y - RB) / RH; if (u < 0 || u > 1) return 0; return 3.7 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9)), 0.62); } // широкая середина, купол сверху
const inTurnip = (x, y, z) => Math.hypot(x, z) < rProf(y) + 0.4;
const R_GROUND = rProf(-0.5) + 0.4;
function heightAt(x, z) {
  const out = Math.max(Math.abs(x + 3) - 19, -z - 11, z - 10);
  if (out <= 0) return -0.5;
  const hgt = out * 0.32 + 2.2 * Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.13) + 1.5 * Math.sin(x * 0.07 - z * 0.11) + 1.2;
  return -0.5 + Math.max(0, Math.round(hgt * clamp(out / 5)));
}
const IZBA = { x0: -16, x1: -10, z0: -8, z1: -4 };
const inIzba = (x, z) => x >= IZBA.x0 - 1 && x <= IZBA.x1 + 1 && z >= IZBA.z0 - 1 && z <= IZBA.z1 + 1;
const isPond = (x, z) => x >= 7 && x <= 11 && z >= -10 && z <= -6;
const onPath = (x, z) => (x >= -13.5 && x <= -12.5 && z >= -3 && z <= 1) || (z >= 1 && z <= 1.5 && x >= -13 && x <= -3.5);
const TREES = [];
function initWorld() {
  for (let x = -44; x <= 36; x++) for (let z = -40; z <= 13; z++) {
    const deep = Math.abs(x) <= 12 && z >= -8, top = heightAt(x, z);
    const garden = Math.abs(x) <= 3 && Math.abs(z) <= 2;
    const slab = z >= 1 && Math.abs(x) <= 9;
    const bottom = deep ? -13.5 : Math.min(-1.5, top - 3);
    for (let y = top; y >= bottom; y--) {
      if (deep && y < 0 && inTurnip(x, y, z)) { if (y === -0.5) put('farm', x, y, z, { ring: Math.hypot(x, z) }); continue; }
      let type = y === top ? (garden ? 'farm' : onPath(x, z) ? 'path' : 'grass') : y > top - 3 ? 'dirt' : (h3(x, y, z) > 0.94 ? 'ore' : 'stone');
      if (isPond(x, z) && y === top) type = 'water'; else if (isPond(x, z) && y === top - 1) type = 'sand';
      if (y === top && !isPond(x, z) && (Math.abs(x - 9) <= 3 && Math.abs(z + 8) <= 3)) type = 'sand';
      put(type, x, y, z, slab && y <= -0.5 ? { slab: true } : {});
    }
    if (garden && !inTurnip(x, -0.5, z) && h3(x, 1, z) > 0.35 && Math.abs(z) === 2) put('S_crop', x, 0.5, z);
    if (!garden && !deep && !inIzba(x, z) && !isPond(x, z) && !onPath(x, z) && Math.abs(x - 9) > 3 && h3(x, 7, z) > 0.86) put(['S_tuft', 'S_tuft', 'S_flowerR', 'S_flowerY'][Math.floor(h3(x, 8, z) * 4)], x, top + 1, z);
    if (deep && !garden && !(z === 0 && x < -2) && !onPath(x, z) && Math.abs(z) > 2 && !(z >= 2 && x > -3 && x < 7) && h3(x, 9, z) > 0.8) put(['S_tuft', 'S_flowerR', 'S_flowerY'][Math.floor(h3(x, 10, z) * 3)], x, 0.5, z, z >= 1 && Math.abs(x) <= 9 ? { slab: true } : {});
  }
  // изба: стены из брёвен, окна, дверь, двускатная крыша, труба
  const { x0, x1, z0, z1 } = IZBA;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = 0.5; y <= 3.5; y++) {
    const edge = x === x0 || x === x1 || z === z0 || z === z1; if (!edge) continue;
    const corner = (x === x0 || x === x1) && (z === z0 || z === z1);
    if (z === z1 && x === -13 && y < 2) continue; // дверной проём
    const win = y === 1.5 && ((z === z1 && (x === -15 || x === -11)) || ((x === x0 || x === x1) && z === -6));
    put(corner ? 'log' : win ? 'glass' : 'logH', x, y, z);
  }
  for (let k = 0; k < 4; k++) for (let x = x0 - 1; x <= x1 + 1; x++) for (const z of k === 3 ? [-6] : [z0 - 1 + k, z1 + 1 - k]) put('roof', x, 4.5 + k, z);
  for (const x of [x0, x1]) for (let k = 0; k < 3; k++) for (let z = z0 + k; z <= z1 - k; z++) put('planks', x, 4.5 + k, z);
  for (let y = 4.5; y <= 8.5; y++) put('cobble', -11, y, -7);
  put('hole', -12, 0.5, 0);
  // деревья
  for (let k = 0; k < 140; k++) {
    const x = Math.round(-42 + hash(k * 3.7) * 76), z = Math.round(-36 + hash(k * 5.3) * 46);
    if ((z > -10 && Math.abs(x + 2) < 21) || inIzba(x, z) || isPond(x, z) || (Math.abs(x - 9) < 5 && z > -12)) continue;
    if (TREES.some(t => Math.hypot(t[0] - x, t[1] - z) < 4.5)) continue;
    TREES.push([x, z]); const gy = heightAt(x, z), th = 4 + Math.floor(hash(k * 9.1) * 3);
    for (let y = 1; y <= th; y++) put('log', x, gy + y, z);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 2; dy++) {
      const r = dy >= 1 ? 1 : 2; if (Math.abs(dx) > r || Math.abs(dz) > r) continue;
      if (Math.abs(dx) === r && Math.abs(dz) === r && h3(x + dx, dy, z + dz) > 0.4) continue;
      if (dx === 0 && dz === 0 && dy < 1) continue;
      put('leaves', x + dx, gy + th + dy, z + dz);
    }
  }
  // меши по типам
  const MAT = {
    grass: M6(TEX.grassSide, TEX.grassTop, TEX.dirt), dirt: M6(TEX.dirt), stone: M6(TEX.stone), ore: M6(TEX.ore), farm: M6(TEX.dirt, TEX.farmTop, TEX.dirt),
    path: M6(TEX.pathSide, TEX.pathTop, TEX.dirt), log: M6(TEX.logSide, TEX.logTop, TEX.logTop), logH: M6(TEX.logH, TEX.logTop, TEX.logTop), planks: M6(TEX.planks),
    roof: M6(TEX.roof), leaves: M6(TEX.leaves), cobble: M6(TEX.cobble), sand: M6(TEX.sand),
    glass: [0, 0, 0, 0, 0, 0].map(() => (GLASSM = GLASSM || lam(TEX.glass, { emissive: new THREE.Color('#ffb24a'), emissiveIntensity: 0 }))),
    water: [0, 0, 0, 0, 0, 0].map(() => lam(TEX.water, { transparent: true, opacity: 0.78, depthWrite: false })),
    hole: [lam(TEX.hole), lam(TEX.dirt), lam(TEX.grassTop), lam(TEX.dirt), lam(TEX.dirt), lam(TEX.dirt)],
  };
  const cross = (() => { const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [];
    [[1, 0], [0, 1]].forEach(([a, b], k) => { const o = k * 4; p.push(-0.5 * a, -0.5, -0.5 * b, 0.5 * a, -0.5, 0.5 * b, 0.5 * a, 0.5, 0.5 * b, -0.5 * a, 0.5, -0.5 * b); uv.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  for (const [type, list] of Object.entries(CELLS)) {
    const sprite = type.startsWith('S_'), mat = sprite ? lam(TEX[type.slice(2)], { alphaTest: 0.5, side: THREE.DoubleSide }) : MAT[type];
    const m = new THREE.InstancedMesh(sprite ? cross : BOXG(), mat, list.length); m.frustumCulled = false;
    m.castShadow = !sprite && type !== 'water'; m.receiveShadow = true; MESH[type] = m; SC.add(m);
  }
}
function writeCells(t) {
  const sTurn = bulbScale(t);
  for (const [type, list] of Object.entries(CELLS)) {
    const a = MESH[type].instanceMatrix.array;
    for (let i = 0; i < list.length; i++) {
      const c = list[i], o = i * 16; let s = 1, dy = 0;
      const u = (t - c.ta) / 0.4;
      if (u < 0) s = 0; else if (u < 1) { s = lerp(0.25, 1, eo(u)); dy = -4 * (1 - eo(u)); }
      if (c.slab && s > 0) { const s0 = T.xray - 0.1 + 0.022 * (13 - c.z) + 0.01 * Math.abs(c.x) + 0.04 * h3(c.x, c.y, c.z), s1 = T.xrayBack + 0.3 + 0.02 * (c.z - 1) + 0.03 * h3(c.z, c.x, c.y);
        const k = prog(t, s0, s0 + 0.42) * (1 - prog(t, s1, s1 + 0.3)); if (k > 0.98) s = 0; else if (k > 0) { dy -= 26 * k * k; s *= 1 - 0.4 * k; } }
      if (c.ring !== undefined && sTurn * R_GROUND > c.ring - 0.45) s = 0;
      a[o] = s; a[o + 1] = 0; a[o + 2] = 0; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = s; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = 0; a[o + 9] = 0; a[o + 10] = s; a[o + 11] = 0;
      a[o + 12] = c.x; a[o + 13] = c.y + dy + (type === 'water' ? -0.12 : 0) + (type.startsWith('S_') ? -0.02 : 0); a[o + 14] = c.z; a[o + 15] = 1;
    }
    MESH[type].instanceMatrix.needsUpdate = true;
  }
}

// ==================== репка (воксели 0.5) ====================
let TURN, TBULB, TLEAF, TWOB;
const LEAFSTALKS = [[Math.PI, 0.55, 2.3], [Math.PI * 0.62, 1.0, 3.8], [Math.PI * 1.35, 1.0, 3.6], [Math.PI * 0.15, 0.95, 4.2], [Math.PI * 1.85, 0.9, 3.9], [Math.PI * 0.4, 1.05, 4.6], [Math.PI * 1.6, 1.1, 4.4]];
function initTurnip() {
  const v = 0.5, bulb = [], leaf = [];
  for (let y = RB - 2; y <= 0.75; y += v) for (let x = -3.5; x <= 3.5; x += v) for (let z = -3.5; z <= 3.5; z += v) {
    const r = Math.hypot(x, z), R0 = y < RB ? 0.45 * (y - (RB - 2.2)) / 2.2 : rProf(y); if (r > R0) continue;
    const nb = [[v, 0, 0], [-v, 0, 0], [0, 0, v], [0, 0, -v], [0, v, 0], [0, -v, 0]].some(([dx, dy, dz]) => { const yy = y + dy, rr = Math.hypot(x + dx, z + dz), RR = yy < RB ? 0.45 * (yy - (RB - 2.2)) / 2.2 : rProf(yy); return rr > RR; });
    if (!nb) continue;
    const u = (y - RB) / RH, n = h3(x * 2, y * 2, z * 2);
    const col = u > 0.74 ? mixc('#7a2f9a', '#a04ac0', (u - 0.74) / 0.26 + (n - 0.5) * 0.3) : u > 0.62 ? mixc('#e8d8c8', '#9a4ab0', (u - 0.62) / 0.12 + (n - 0.5) * 0.4) : mixc('#f4ead0', '#e6d4a6', n + (u < 0.2 ? 0.5 : 0));
    if (u < 0.6 && h3(x, y, z * 3) > 0.92) col.set('#c8b48a');
    bulb.push([x, y, z, col]);
  }
  for (const [phi, lowK, len] of LEAFSTALKS) {
    if (lowK < 0.6) continue;
    for (let s = 0; s <= 1.0001; s += 0.05) {
      const a = len * 0.62 * Math.pow(s, 1.25), b = len * (0.95 * s - 0.25 * s * s), snap = q => Math.round(q / v) * v;
      const px = Math.cos(phi) * a, pz = Math.sin(phi) * a, py = 0.9 + b;
      leaf.push([snap(px), snap(py), snap(pz), mixc('#86c83a', '#b4ec5a', s)]);
      if (s > 0.35) { const w = Math.round(1.3 * Math.sin(Math.PI * (s - 0.35) / 0.65)); for (let k = -w; k <= w; k++) if (k) leaf.push([snap(px - Math.sin(phi) * k * v), snap(py + Math.abs(k) * 0.1), snap(pz + Math.cos(phi) * k * v), mixc('#5cc84a', '#a8f070', h3(s * 9, k, phi) * 0.7 + (Math.abs(k) === w ? 0.3 : 0))]); }
    }
  }
  // лист-«ручка»: от макушки к рукам деда (за него тянут)
  for (let s = 0; s <= 1.0001; s += 0.04) { const snap = q => Math.round(q / v) * v, px = lerp(-0.5, -2.75, s), py = lerp(1.25, 1.5, s) + 0.25 * Math.sin(Math.PI * s);
    leaf.push([snap(px), snap(py), 0, mixc('#6aa83a', '#8ccf5a', s)]); if (s > 0.25) for (const k of [-1, 1]) leaf.push([snap(px), snap(py + 0.05), k * v, mixc('#3fa34d', '#6cd46a', h3(s * 7, k, 3) * 0.7)]); }
  const mk = (list) => { const uniq = new Map(); for (const e of list) uniq.set(e.slice(0, 3).map(q => q.toFixed(2)).join(','), e);
    const arr = [...uniq.values()], m = new THREE.InstancedMesh(new THREE.BoxGeometry(v, v, v), lam(TEX.vox), arr.length), M = new THREE.Matrix4();
    arr.forEach(([x, y, z, c], i) => { M.makeTranslation(x, y, z); m.setMatrixAt(i, M); m.setColorAt(i, c); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  TURN = new THREE.Group(); TWOB = new THREE.Group(); TBULB = mk(bulb); TLEAF = mk(leaf); TWOB.add(TBULB); TWOB.add(TLEAF); TURN.add(TWOB); SC.add(TURN);
}
function bulbScale(t) { if (t < T.grow0) return 0; const k = (t - T.grow0 - 0.4) / BEAT; if (k < 0) return 0.04; const i = Math.min(9, Math.floor(k)), f = k - Math.floor(k);
  const st = j => Math.pow(Math.min(1, (j + 1) / 10), 0.85); return i >= 9 ? 1 : lerp(i ? st(i - 1) : 0.04, st(i), back(f * 2.2)); }
function leafScale(t) { if (t < T.plant + 0.15) return 0; if (t < T.grow0) return 0.1 * back(prog(t, T.plant + 0.15, T.plant + 0.5)); return Math.max(0.1, Math.pow(bulbScale(t), 0.55)); }
function tugPulse(t, delay = 0) { let p = 0; for (const tt of TUGS) { const u = t - (tt + delay); if (u > -0.09 && u < 0.6) p = Math.max(p, u < 0 ? 1 + u / 0.09 : Math.exp(-u * 6.5)); } return p; }
function poseTurnip(t, tau) {
  const sb = bulbScale(t), sl = leafScale(t);
  TURN.visible = t > T.plant + 0.1; TBULB.scale.setScalar(Math.max(0.001, sb)); TLEAF.scale.setScalar(Math.max(0.001, sl));
  TURN.position.set(0, 0, 0); TURN.rotation.set(0, 0, 0); TWOB.scale.set(1, 1, 1); TWOB.position.set(0, 0, 0); TWOB.rotation.set(0, 0, 0);
  if (t >= T.grow0 && t < T.grow1 + 0.6) { const k = (t - T.grow0 - 0.4) / BEAT, f = k - Math.floor(k); if (k > 0) TWOB.scale.y = 1 + 0.06 * Math.exp(-f * 5); }
  if (t >= T.pull && t < T.success) { const fin = t >= T.final ? 1 + 1.6 * prog(t, T.final, T.success) : 1, p = tugPulse(t, 0.03) * fin;
    TWOB.rotation.z = 0.035 * p; TWOB.position.y = 0.05 * p + (t > T.final ? 0.04 * Math.sin(t * 60) * prog(t, T.success - 2.2, T.success) : 0); }
  if (tau >= T.success) {
    const s = tau - T.success, sL = LAND_TAU - T.success;
    TURN.position.set(...flightPos(tau));
    if (s < sL) { const k = s / sL; TURN.rotation.z = -0.9 * Math.sin(Math.PI * k); TURN.rotation.y = 1.2 * k; }
    else { const u = t - (T.success + 2.4); TURN.rotation.y = 1.2; TWOB.scale.y = 1 - 0.18 * Math.exp(-u * 6) * Math.cos(u * 22);
      if (t > T.party) TWOB.scale.y *= 1 + 0.04 * Math.exp(-((t - T.party) % BEAT) * 8); }
  }
}

// ==================== персонажи ====================
function bx(w, h, d, mats, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
const solid = (rows, pal) => lam(mapTex(rows, pal));
const fill = (w, h, ch) => Array.from({ length: h }, () => ch.repeat(w));
function headMats(id, side, back, top) {
  const P = PAL[id], st = { n: mapTex(faceRows(id, {}), P), b: mapTex(faceRows(id, { blink: 1 }), P), o: mapTex(faceRows(id, { open: 1 }), P), bo: mapTex(faceRows(id, { blink: 1, open: 1 }), P) };
  const mats = [lam(mapTex(side, P)), lam(mirrorTex(side, P)), lam(mapTex(top, P)), lam(mapTex(top, P)), lam(st.n), lam(mapTex(back, P))];
  return { mats, st };
}
function makeHuman(id, sp) {
  const root = new THREE.Group(), yaw = new THREE.Group(), lean = new THREE.Group(); root.add(yaw); yaw.add(lean); SC.add(root);
  const P = PAL[id], { legH: L, bodyH: B, head: HD } = sp;
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * sp.legX, L, 0); p.add(bx(sp.legW, L, sp.legW, solid(sp.leg, P), 0, -L / 2, 0)); lean.add(p); return p; });
  const bodyM = [lam(mapTex(sp.bodySide, P)), lam(mapTex(sp.bodySide, P)), lam(mapTex(fill(8, 4, sp.topC), P)), lam(mapTex(fill(8, 4, sp.topC), P)), lam(mapTex(sp.bodyFront, P)), lam(mapTex(sp.bodyBack || sp.bodySide, P))];
  lean.add(bx(sp.bodyW, B, sp.bodyD, bodyM, 0, L + B / 2, 0));
  if (sp.skirt) lean.add(bx(sp.bodyW * 1.12, L * 0.82, sp.bodyD * 1.25, solid(sp.skirt, P), 0, L * 0.59, 0));
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * (sp.bodyW / 2 + sp.armW / 2), L + B - 0.06, 0); p.add(bx(sp.armW, sp.armH, sp.armW, solid(sp.arm, P), 0, -sp.armH / 2 + 0.06, 0)); lean.add(p); return p; });
  const head = new THREE.Group(); head.position.set(0, L + B, 0); lean.add(head);
  const hm = headMats(id, sp.headSide, sp.headBack, sp.headTop); const hmesh = bx(HD, HD, HD, hm.mats, 0, HD / 2, 0); head.add(hmesh);
  if (sp.extra) sp.extra(head, HD, P);
  return { id, kind: 'h', root, yaw, lean, legs, arms, head, hmesh, face: hm.st, sp };
}
function makeQuad(id, sp) {
  const root = new THREE.Group(), yaw = new THREE.Group(), lean = new THREE.Group(); root.add(yaw); yaw.add(lean); SC.add(root);
  const P = PAL[id], { L, BL, BW, BH, HD } = sp;
  lean.add(bx(BW, BH, BL, [0, 1, 2, 3, 4, 5].map(i => lam(mapTex(i === 4 ? sp.chest : i === 3 ? sp.belly : sp.fur, P))), 0, L + BH / 2, 0));
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const p = new THREE.Group(); p.position.set(sx * (BW / 2 - sp.LW / 2), L, sz * (BL / 2 - sp.LW / 2)); p.add(bx(sp.LW, L, sp.LW, solid(sp.leg, P), 0, -L / 2, 0)); lean.add(p); return p; });
  const head = new THREE.Group(); head.position.set(0, L + BH * 0.75, BL / 2); lean.add(head);
  const hm = headMats(id, sp.headSide, fill(8, 8, sp.furC), fill(8, 8, sp.furC)); const hmesh = bx(HD, HD, HD, hm.mats, 0, HD * 0.35, HD * 0.38); head.add(hmesh);
  let jaw = null; if (sp.snout) { head.add(bx(HD * 0.5, HD * 0.26, HD * 0.34, solid(sp.snout, P), 0, HD * 0.18, HD * 0.98)); jaw = new THREE.Group(); jaw.position.set(0, HD * 0.05, HD * 0.82); jaw.add(bx(HD * 0.46, HD * 0.12, HD * 0.34, solid(sp.jaw, P), 0, -0.02, HD * 0.16)); head.add(jaw); }
  for (const s of [-1, 1]) head.add(bx(sp.ear[0], sp.ear[1], sp.ear[2], solid(sp.earT, P), s * HD * 0.34, HD * 0.85 + sp.ear[1] / 2 - (sp.floppy ? HD * 0.35 : 0), HD * 0.25));
  const tail = new THREE.Group(); tail.position.set(0, L + BH * 0.8, -BL / 2); tail.add(bx(sp.tail[0], sp.tail[0], sp.tail[1], solid(fill(4, 4, sp.tailC), P), 0, 0, -sp.tail[1] / 2)); lean.add(tail);
  return { id, kind: 'q', root, yaw, lean, legs, head, hmesh, jaw, tail, face: hm.st, sp };
}
function initCharacters() {
  CH.ded = makeHuman('ded', { legH: 0.72, legW: 0.34, legX: 0.2, bodyW: 0.84, bodyH: 0.86, bodyD: 0.46, armW: 0.3, armH: 0.84, head: 0.76, topC: 'r',
    leg: ['pppp', 'pppp', 'pppp', 'pppp', 'pppp', 'pppp', 'kkkk', 'kkkk'], arm: ['rrrr', 'rrrr', 'rrrr', 'rrrr', 'rrrr', 'WrWr', 'ssss', 'ssss'],
    bodyFront: ['rrrssrrr', 'rrrsrrrr', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr', 'YYYYYYYY', 'rrrrrrrr', 'WrWrWrWr'], bodySide: ['rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr', 'YYYYYYYY', 'rrrrrrrr', 'WrWrWrWr'],
    headSide: ['hhhhhhhh', 'hhhhhhhh', 'ssshhhhh', 'sssKhhhh', 'sssKhhhh', 'BBBBhhhh', 'BBBBhhhh', 'BBBBBhhh'], headBack: fill(8, 8, 'h'), headTop: fill(8, 8, 'h'),
    extra: (hd, HD, P) => hd.add(bx(HD * 0.9, HD * 0.3, HD * 0.3, solid(fill(4, 2, 'B'), P), 0, -HD * 0.08, HD * 0.38)) });
  CH.babka = makeHuman('babka', { legH: 0.66, legW: 0.3, legX: 0.18, bodyW: 0.86, bodyH: 0.82, bodyD: 0.5, armW: 0.3, armH: 0.8, head: 0.74, topC: 'G',
    leg: fill(4, 8, 'k'), arm: ['WWWW', 'WWWW', 'WWWW', 'WWWW', 'WWWW', 'WWWW', 'ssss', 'ssss'],
    bodyFront: ['GGWWWWGG', 'GGWWWWGG', 'GGGYYGGG', 'GGGYYGGG', 'GGGYYGGG', 'GGGYYGGG', 'GGGYYGGG', 'GGGYYGGG'], bodySide: fill(8, 8, 'G'),
    skirt: ['GGGYYGGG', 'GGGYYGGG', 'GGGYYGGG', 'GGGYYGGG', 'GGGYYGGG', 'YYYYYYYY'],
    headSide: ['KKDKKKDK', 'KKKKKKKK', 'sKKKDKKK', 'sKKKKKKD', 'sKKKKKKK', 'KKKKKKKK', 'KKDKKKKK', 'KKKKKKKK'], headBack: ['KKDKKKDK', 'KKKKKKKK', 'KDKKKDKK', 'KKKKKKKK', 'KKKDKKKK', 'KKKKKKDK', 'KDKKKKKK', 'KKKKKKKK'], headTop: ['KKDKKKDK', 'KKKKKKKK', 'KDKKKDKK', 'KKKKKKKK', 'KKKDKKKK', 'KKKKKKDK', 'KDKKKKKK', 'KKKKKKKK'],
    extra: (hd, HD, P) => hd.add(bx(HD * 0.3, HD * 0.24, HD * 0.2, solid(fill(2, 2, 'K'), P), 0, HD * 0.06, HD * 0.56)) });
  CH.vnuchka = makeHuman('vnuchka', { legH: 0.5, legW: 0.24, legX: 0.13, bodyW: 0.62, bodyH: 0.62, bodyD: 0.36, armW: 0.22, armH: 0.6, head: 0.68, topC: 'b',
    leg: ['ssss', 'ssss', 'ssss', 'ssss', 'ssss', 'ssss', 'kkkk', 'kkkk'], arm: ['WWWW', 'WWWW', 'WWWW', 'WWWW', 'WWWW', 'WWWW', 'ssss', 'ssss'],
    bodyFront: ['bbWWWWbb', 'bbWrrWbb', 'bbbbbbbb', 'bbbrbbbb', 'bbbbbbbb', 'bbbrbbbb', 'bbbbbbbb', 'WWWWWWWW'], bodySide: fill(8, 8, 'b'),
    skirt: ['bbbbbbbb', 'bbbbbbbb', 'bbbbbbbb', 'bbbbbbbb', 'WWWWWWWW'],
    headSide: ['yyyyyyyy', 'yyyyyyyy', 'ssyyyyyy', 'sssyyyyy', 'sssyyyyy', 'ssyyyyyy', 'ssyyyyyy', 'syyyyyyy'], headBack: fill(8, 8, 'y'), headTop: fill(8, 8, 'y'),
    extra: (hd, HD, P) => { for (const s of [-1, 1]) { hd.add(bx(0.13, 0.5, 0.13, solid(['yY', 'Yy', 'yY', 'Yy', 'yY', 'rr'], P), s * HD * 0.4, HD * 0.05, -HD * 0.5)); } hd.add(bx(HD * 0.5, 0.08, 0.06, solid(fill(4, 1, 'r'), P), 0, HD * 1.02, 0)); } });
  CH.zhuchka = makeQuad('zhuchka', { L: 0.36, LW: 0.16, BL: 0.95, BW: 0.44, BH: 0.42, HD: 0.46, fur: fill(8, 8, 'K'), chest: ['KKWWWWKK', 'KWWWWWWK', 'KWWWWWWK', 'KWWWWWWK', 'KKWWWWKK', 'KKKWWKKK', 'KKKKKKKK', 'KKKKKKKK'], belly: fill(8, 8, 'k'), furC: 'K',
    leg: ['KKKK', 'KKKK', 'KKKK', 'WWWW'], headSide: fill(8, 8, 'K'), snout: ['WWNNWW', 'WWWWWW', 'WWWWWW'], jaw: ['pppp', 'WWWW'], ear: [0.12, 0.28, 0.16], earT: fill(2, 4, 'k'), floppy: true, tail: [0.1, 0.42], tailC: 'K' });
  CH.koshka = makeQuad('koshka', { L: 0.26, LW: 0.12, BL: 0.72, BW: 0.32, BH: 0.32, HD: 0.38, fur: ['OOSOOSOO', 'OOSOOSOO', 'OOOOOOOO', 'OSOOSOOS', 'OSOOSOOS', 'OOOOOOOO', 'OOSOOSOO', 'OOOOOOOO'], chest: ['OOWWWWOO', 'OWWWWWWO', 'OWWWWWWO', 'OOWWWWOO', 'OOOOOOOO', 'OOOOOOOO', 'OOOOOOOO', 'OOOOOOOO'], belly: fill(8, 8, 'W'), furC: 'O',
    leg: ['OOOO', 'OOOO', 'OOOO', 'WWWW'], headSide: ['OSOOOOSO', 'OOOOOOOO', 'OOOOOOOO', 'OOOOOOOO', 'OOOOOOOO', 'WOOOOOOO', 'WWOOOOOO', 'OOOOOOOO'], snout: null, ear: [0.1, 0.13, 0.06], earT: ['OO', 'pO'], tail: [0.07, 0.42], tailC: 'O' });
  CH.myshka = makeQuad('myshka', { L: 0.06, LW: 0.05, BL: 0.3, BW: 0.17, BH: 0.15, HD: 0.15, fur: fill(8, 8, 'G'), chest: fill(8, 8, 'G'), belly: fill(8, 8, 'g'), furC: 'G',
    leg: fill(4, 4, 'p'), headSide: fill(8, 8, 'G'), snout: null, ear: [0.08, 0.08, 0.02], earT: fill(2, 2, 'p'), tail: [0.025, 0.42], tailC: 'p' });
}
let LIPS = null;
function lipOf(id, t) { if (!LIPS) return 0; for (const [lid, who] of Object.entries(SPEAKER)) { if (who !== id || !LIPS[lid]) continue; const L = LIPS[lid], i = Math.floor((t - L.t) * FPS); if (i >= 0 && i < L.a.length) return L.a[i] / 99; } return 0; }

// ---------- состояния героев (от времени)
const ORDER = { ded: 0, babka: 1, vnuchka: 2, zhuchka: 3, koshka: 4, myshka: 5 };
function pathPos(pts, k) { const seg = [], tot = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); seg.push(d); L += d; }
  let d = clamp(k) * L, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const u = seg[i] ? d / seg[i] : 0, a = pts[i], b = pts[i + 1];
  return { x: lerp(a[0], b[0], u), z: lerp(a[2], b[2], u), yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), len: L }; }
const CALL = { ded: T.helpers[0], babka: T.helpers[1], vnuchka: T.helpers[2], zhuchka: T.helpers[3], koshka: T.heads - 0.4 };
function stateOf(id, t, tau) {
  const st = { vis: true, x: 0, y: 0, z: 0, yaw: Math.PI / 2, lean: 0, walk: 0, phase: 0, armL: 'down', armR: 'down', headYaw: 0, headPitch: 0, open: 0, fall: 0, roll: 0, tail: 0 };
  const join = JOIN[id], ord = ORDER[id];
  const runIn = (tA, tB, pts, speedPh = 11) => { const k = prog(t, tA, tB), p = pathPos(pts, ss(k)); Object.assign(st, { x: p.x, z: p.z, yaw: p.yaw, walk: k > 0 && k < 1 ? 1 : 0, phase: (t - tA) * speedPh }); };
  if (id === 'ded') {
    if (t < T.dedOut) { st.vis = false; return st; }
    if (t < 9.2) runIn(T.dedOut, 9.2, [DOOR, [-12.6, 0, 0.4], [-6, 0, 1.25], [-1.9, 0, 0.9]], 9);
    else if (t < 9.9) { Object.assign(st, { x: -1.9, z: 0.9, yaw: lerp(Math.PI, Math.atan2(1.9, -0.9), ss(prog(t, 9.2, 9.45))) }); st.armR = t > 9.5 ? 'plant' : 'fwd'; st.lean = -0.25 * bump(t, 9.45, 9.95); }
    else if (t < 10.6) runIn(9.9, 10.6, [[-1.9, 0, 0.9], [-3.6, 0, 1.9]], 9);
    else if (t < T.grow1) { Object.assign(st, { x: -3.6, z: 1.9, yaw: Math.atan2(3.6, -1.9) }); st.headPitch = -0.35 * prog(t, T.grow0, T.grow1); st.armL = st.armR = t > 13.6 ? 'up' : 'down'; }
    else if (t < join) runIn(T.grow1, join, [[-3.6, 0, 1.9], [-3.4, 0, 0.6], [SLOT.ded, 0, 0]], 8);
  } else if (id === 'myshka') {
    if (t < T.mouseOut) { st.vis = false; return st; }
    if (t < join) { Object.assign(st, { x: HOLE[0] + 0.55, z: 0 }); if (t > T.mouseOut + 0.3) runIn(T.mouseOut + 0.3, join - 0.15, [[HOLE[0] + 0.55, 0, 0], [-10.4, 0, 0.35], [SLOT.myshka, 0, 0]], 24); else st.x = HOLE[0] + 0.1 + 0.45 * eo(prog(t, T.mouseOut, T.mouseOut + 0.3)); }
  } else {
    const h = join - 1.6;
    if (t < h + 0.3) { st.vis = false; return st; }
    if (t < join) runIn(h + 0.3, join - 0.1, [DOOR, [-12.6, 0, 0.6], [SLOT[id] - 0.6, 0, 1.45], [SLOT[id], 0, 0]], id === 'zhuchka' || id === 'koshka' ? 16 : 12);
  }
  if (t >= join && tau < T.success) { // в цепочке
    const p = tugPulse(t, ord * 0.035), fin = t >= T.final ? 1.3 : 1;
    const failK = FAILS.reduce((a, f) => Math.max(a, bump(t, f, f + 0.45)), 0);
    Object.assign(st, { x: SLOT[id] - 0.14 * p * fin, z: 0, yaw: Math.PI / 2, lean: (0.2 + 0.17 * p * fin) * (1 - 0.6 * failK), armL: 'fwd', armR: 'fwd', open: p > 0.5 ? 1 : 0 });
    if (st.lean > 0 && id !== 'ded' && t < join + 0.25) st.lean *= prog(t, join, join + 0.25);
    const c = CALL[id]; if (c && t > c - 0.1 && t < c + 1.4) { const k = bump(t, c - 0.1, c + 1.4); st.headYaw = 1.25 * k; st.armL = 'wave'; st.lean *= 0.6; }
    if (t > T.heads && t < T.mouseGrab + 0.4) { const k = bump(t, T.heads, T.mouseGrab + 0.4); st.headYaw = Math.max(st.headYaw, 1.4 * Math.min(1, k * 2)); st.headPitch = 0.25 * k; }
    if (id === 'myshka' || id === 'koshka' || id === 'zhuchka') st.tail = 0.6;
  }
  if (tau >= T.success) {
    const f0 = T.success + 0.07 * ord, fk = prog(tau, f0, f0 + 0.4), sit = prog(t, T.success + 3.2, T.success + 3.8), run = prog(t, T.success + 3.8, T.party - 0.05);
    const px = SLOT[id] - 0.7 * eo(fk);
    if (run <= 0) { Object.assign(st, { x: px, z: 0, yaw: Math.PI / 2, armL: 'up', armR: 'up' }); if (st.vis) { if (id === 'ded' || id === 'babka' || id === 'vnuchka') st.lean = -1.45 * eo(fk) * (1 - sit) + 0.05 * Math.sin(fk * 9) * (1 - fk); else st.roll = 1.45 * eo(fk) * (1 - sit); } }
    else if (id === 'myshka') { runIn(T.success + 3.8, T.party, [[px, 0, 0], [LAND_X - 1.2, 0, 1.6], [LAND_X, 0, LAND_Z + 0.4]], 24); st.y = (REST_Y + 1.15) * ss(prog(t, T.party - 0.5, T.party)) + 1.2 * bump(t, T.party - 0.5, T.party); }
    else runIn(T.success + 3.8, T.party, [[px, 0, 0], [px + 1, 0, 2.5], [PARTY[id][0], 0, PARTY[id][1]]], 12);
    if (t >= T.party) {
      const pos = id === 'myshka' ? [LAND_X, LAND_Z + 0.4] : PARTY[id]; Object.assign(st, { x: pos[0], z: pos[1], walk: 0, lean: 0, roll: 0, armL: 'up', armR: 'up', open: 1 });
      st.yaw = 0.25 * Math.sin(t * 2 + ord); // лицом к камере
      const ph = ((t - T.party) / BEAT + ord * 0.5) % 1, jumping = t < T.end + 1.6;
      st.y = (id === 'myshka' ? REST_Y + 1.15 : 0) + (jumping ? 0.75 * Math.sin(Math.PI * ph) * (id === 'myshka' ? 0.5 : 1) : 0);
      if (t > T.end + 1.6) { st.armL = 'down'; st.armR = 'wave'; st.open = 0; }
    }
  }
  return st;
}
function armRot(pose, t, side) {
  switch (pose) { case 'fwd': return [-1.42, 0]; case 'up': return [-2.9, side * 0.35]; case 'wave': return [-2.7, side * (0.3 + 0.35 * Math.sin(t * 16))]; case 'plant': return [-1.0, 0]; default: return [0, side * 0.06]; }
}
function poseChar(C, st, t) {
  C.root.visible = st.vis; if (!st.vis) return;
  C.root.position.set(st.x, st.y, st.z); C.yaw.rotation.y = st.yaw; C.lean.rotation.set(-st.lean, 0, st.roll);
  const sw = st.walk ? Math.sin(st.phase) : 0;
  if (C.kind === 'h') {
    C.legs[0].rotation.x = 0.75 * sw; C.legs[1].rotation.x = -0.75 * sw;
    if (st.lean < -0.5) { C.legs[0].rotation.x = C.legs[1].rotation.x = 0; }
    [st.armL, st.armR].forEach((pose, i) => { const side = i ? 1 : -1, [rx, rz] = st.walk && pose === 'down' ? [-0.7 * sw * side, side * 0.06] : armRot(pose, t, side); C.arms[i].rotation.set(rx + (pose === 'fwd' ? st.lean * 0.6 : 0), 0, rz); });
    C.head.rotation.set(st.headPitch, st.headYaw, 0); C.root.position.y += st.walk ? 0.06 * Math.abs(Math.sin(st.phase)) : 0;
  } else {
    C.legs.forEach((l, i) => l.rotation.x = (i === 0 || i === 3 ? 1 : -1) * 0.8 * sw);
    C.head.rotation.set(st.headPitch - (st.lean > 0.1 ? 0.15 : 0), st.headYaw, 0); C.tail.rotation.set(0.7 + st.tail + 0.25 * Math.sin(t * 9), 0.35 * Math.sin(t * 7), 0);
    if (C.jaw) C.jaw.rotation.x = 0.5 * Math.max(st.open * 0.6, lipOf(C.id, t) * 1.3);
  }
  const lip = lipOf(C.id, t), blink = ((t + ORDER[C.id] * 1.37) % 3.6) < 0.13;
  const key = (blink ? 'b' : '') + (lip > 0.3 || st.open ? 'o' : '') || 'n'; const map = { n: 'n', b: 'b', o: 'o', bo: 'bo' }[key];
  if (C.hmesh.material[4].map !== C.face[map]) { C.hmesh.material[4].map = C.face[map]; C.hmesh.material[4].needsUpdate = true; }
}

// ==================== частицы ====================
let PDIRT, PCOL; const EMIT = [];
function initParticles() {
  PDIRT = new THREE.InstancedMesh(BOXG(), M6(TEX.dirt, TEX.grassTop, TEX.dirt), 400); PDIRT.frustumCulled = false; PDIRT.castShadow = true; SC.add(PDIRT);
  PCOL = new THREE.InstancedMesh(BOXG(), new THREE.MeshBasicMaterial({ fog: false }), 500); PCOL.frustumCulled = false; for (let i = 0; i < 500; i++) PCOL.setColorAt(i, new THREE.Color('#fff')); SC.add(PCOL);
  const em = (o) => EMIT.push(o);
  em({ k: 'col', t0: T.plant + 0.12, n: 10, o: [0, 0.2, 0], v: 2.2, up: 3, g: 9, life: 0.8, size: 0.1, cols: ['#7cd34a', '#ffe36a'] });
  for (let b = 0; b < 10; b++) em({ k: 'dirt', t0: T.grow0 + 0.4 + b * BEAT, n: 6, o: [0, 0.1, 0], ring: R_GROUND * Math.pow((b + 1) / 10, 0.85), v: 2, up: 4, g: 14, life: 0.7, size: 0.22 });
  em({ k: 'dirt', t0: T.xray, n: 30, o: [0, -1, 3], spread: [9, 3, 3], v: 1, up: 1, g: 18, life: 1.0, size: 0.35 });
  em({ k: 'dirt', t0: T.success, n: 90, o: [0, 0.2, 0], ring: R_GROUND, v: 6, up: 12, g: 22, life: 2.4, size: 0.42, world: 1 });
  em({ k: 'dirt', t0: T.success + 2.4, n: 40, o: [LAND_X, 0.1, LAND_Z], ring: 2.6, v: 4, up: 5, g: 22, life: 1.2, size: 0.3 });
  [52.0, 53.6, 55.2, 56.8, 58.4].forEach((tf, i) => em({ k: 'col', t0: tf, n: 70, o: [LAND_X - 6 + i * 3.5, 15 + (i % 2) * 3, -9], v: 7, up: 0, g: 3, life: 1.6, size: 0.32, cols: [['#ff4a6a', '#ffd400'], ['#4ae0ff', '#ffffff'], ['#a0ff4a', '#ffd400'], ['#ff8a2a', '#ff4ad8'], ['#ffd400', '#4ae0ff']][i], burst: 1 }));
}
function writeParticles(t, tau) {
  let nd = 0, nc = 0; const Mx = new THREE.Matrix4(), C = new THREE.Color();
  for (const [ei, e] of EMIT.entries()) {
    const tt = e.world ? tau : t, u = tt - e.t0; if (u < 0 || u > e.life) continue;
    for (let i = 0; i < e.n; i++) {
      const a = hash(ei * 31 + i * 7.1) * Math.PI * 2, r1 = hash(ei * 17 + i * 3.3), r2 = hash(ei * 13 + i * 5.9);
      let x = e.o[0], y = e.o[1], z = e.o[2];
      if (e.ring) { x += Math.cos(a) * e.ring; z += Math.sin(a) * e.ring; }
      if (e.spread) { x += (r1 - 0.5) * 2 * e.spread[0]; y += (r2 - 0.5) * e.spread[1]; z += (hash(i * 9.7 + ei) - 0.5) * e.spread[2]; }
      let vx = Math.cos(a) * e.v * (0.4 + r1), vz = Math.sin(a) * e.v * (0.4 + r1), vy = e.up * (0.5 + r2);
      if (e.burst) { const ph = Math.acos(2 * r2 - 1); vx = Math.sin(ph) * Math.cos(a) * e.v * (0.7 + 0.3 * r1); vy = Math.cos(ph) * e.v * (0.7 + 0.3 * r1); vz = Math.sin(ph) * Math.sin(a) * e.v * (0.7 + 0.3 * r1); }
      x += vx * u; z += vz * u; y += vy * u - 0.5 * e.g * u * u; if (!e.burst) y = Math.max(y, 0.1 + (e.k === 'dirt' && e.t0 === T.xray ? -12 : 0));
      const s = e.size * (0.6 + 0.6 * r1) * (1 - Math.pow(u / e.life, 3));
      Mx.makeRotationY(a + u * 3).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);
      if (e.k === 'dirt' && nd < 400) PDIRT.setMatrixAt(nd++, Mx);
      else if (e.k === 'col' && nc < 500) { PCOL.setMatrixAt(nc, Mx); PCOL.setColorAt(nc++, C.set(e.cols[i % e.cols.length])); }
    }
  }
  // дым из трубы
  for (let i = 0; i < 8 && nc < 500; i++) { const ph = ((t * 0.35 + i / 8) % 1), s = 0.35 + 0.5 * ph; Mx.makeScale(s, s, s).setPosition(-11 + 0.4 * Math.sin(i * 2 + t), 9.2 + ph * 4, -7 + 0.3 * ph); PCOL.setMatrixAt(nc, Mx); PCOL.setColorAt(nc++, C.set('#cfcfd6').multiplyScalar(0.85 + 0.15 * (1 - ph))); }
  const Z = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = nd; i < 400; i++) PDIRT.setMatrixAt(i, Z); for (let i = nc; i < 500; i++) PCOL.setMatrixAt(i, Z);
  PDIRT.instanceMatrix.needsUpdate = PCOL.instanceMatrix.needsUpdate = true; PCOL.instanceColor.needsUpdate = true;
}

// ==================== титул из блоков ====================
let TITLE, TVOX = [];
function initTitle() {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); g.font = '8px Px'; const w = Math.ceil(g.measureText(S.title).width); cv.width = w + 2; cv.height = 10;
  g.font = '8px Px'; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.fillText(S.title, 1, 1); const d = g.getImageData(0, 0, cv.width, cv.height).data, px = [];
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 128) px.push([x, y]);
  const v = 0.62, n = px.length * 2; TITLE = new THREE.InstancedMesh(new THREE.BoxGeometry(v, v, v), lam(TEX.vox), n); TITLE.frustumCulled = false; TITLE.castShadow = true;
  px.forEach(([x, y], i) => { const base = { x: (x - cv.width / 2) * v, y: (cv.height / 2 - y) * v, col: x, letter: Math.floor((x - 1) / 8) };
    TVOX.push(Object.assign({ z: 0 }, base)); TVOX.push(Object.assign({ z: -v }, base));
    TITLE.setColorAt(i * 2, mixc('#b45ad8', '#f4ead0', y / 8)); TITLE.setColorAt(i * 2 + 1, new THREE.Color('#3a1a4a')); });
  SC.add(TITLE);
}
function poseTitle(t) {
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), anchor = new THREE.Vector3(-3.5, 9.6, -7), cam = camAt(4.6);
  q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(cam.pos[0] - anchor.x, cam.pos[2] - anchor.z));
  TVOX.forEach((b, i) => { const ta = T.title + b.col * 0.016 + hash(i * 0.37) * 0.06, u = prog(t, ta, ta + 0.35), out = prog(t, 6.7 + hash(i) * 0.4, 7.1 + hash(i) * 0.4);
    const s = (t < ta ? 0 : 1) * (1 - out) * 1, p = new THREE.Vector3(b.x, b.y + 7 * (1 - eo(u)) - 0.25 * bump(u, 0.7, 1) + 6 * out * out, b.z).applyQuaternion(q).add(anchor);
    M.compose(p, q, new THREE.Vector3(s, s, s)); TITLE.setMatrixAt(i, M); });
  TITLE.instanceMatrix.needsUpdate = true; TITLE.visible = t > T.title - 0.1 && t < 7.6;
}

// ==================== камера: планы ====================
const follow = (id, dx, dy, dz) => t => { const s = stateOf(id, t, WT(t)); return [s.x + dx, s.y + dy, s.z + dz]; };
const SHOTS = [
  { t: 0, keys: [[0, [3.5, 1.7, 8.5], [0, 0.3, 0], 52], [2.6, [8, 6, 18], [-2.5, 1.5, -3], 52], [6.2, [9, 10.5, 24], [-4, 6, -6], 50]] },
  { t: 6.2, keys: [[6.2, [-8.5, 3.2, 7.5], [-12.6, 1.4, -2.5], 44], [7.6, follow('ded', 3.2, 1.9, 6.4), follow('ded', 0, 1.1, 0), 44], [9.3, [-1.6, 2.7, 6.6], [-1.4, 0.9, 0.3], 42]] },
  { t: 9.3, keys: [[9.3, [0.6, 2.0, 4.0], [-0.9, 0.55, 0.3], 38], [11.2, [1.4, 2.3, 4.8], [-0.5, 0.6, 0], 40]] },
  { t: 11.2, orbit: { c: [0, 1.6, 0], r0: 12.5, r1: 10, a0: -0.75, a1: 0.85, y0: 6.5, y1: 4.2, fov: 48, t1: T.grow1 } },
  { t: T.grow1, keys: [[T.grow1, [3.4, 0.7, 7.6], [0, 2.4, 0], 58], [T.pull, [3.9, 0.6, 8.2], [0, 2.7, 0], 60]] },
  { t: T.pull, keys: [[T.pull, [-0.8, 2.7, 9.6], [-1.8, 1.3, 0], 46], [T.fail1, [-1.2, 2.4, 8.3], [-1.8, 1.3, 0], 44]] },
  { t: T.fail1, keys: [[T.fail1, [-1.2, 2.4, 8.3], [-1.8, 1.3, 0], 44], [T.fail1 + 0.6, [-0.8, 1.6, 14.0], [-0.6, -0.6, 0], 48], [T.helpers[0], [0, -1.6, 22], [0, -3.4, 0], 50]] },
  { t: T.helpers[0], keys: [] },
  { t: T.heads, keys: [[T.heads, [-4.6, 2.3, 10.5], [-6.0, 1.0, 0], 48], [T.mouseOut - 0.4, [-5.2, 2.0, 10.0], [-7.0, 0.8, 0], 46]] },
  { t: T.mouseOut - 0.4, keys: [[T.mouseOut - 0.4, [-9.9, 0.5, 3.2], [-11.0, 0.35, 0], 36], [T.mouseOut + 0.3, [-9.9, 0.5, 3.1], t => { const m = stateOf('myshka', t, t); return [m.vis ? m.x : -11.0, 0.32, 0]; }, 36], [T.mouseGrab, [-8.3, 0.42, 2.0], t => { const m = stateOf('myshka', t, t); return [m.x, 0.3, 0]; }, 34]] },
  { t: T.mouseGrab, keys: [[T.mouseGrab, [-8.0, 0.36, 1.6], [-8.5, 0.24, 0], 32], [T.final, [-8.3, 0.7, 2.8], [-8.0, 0.5, 0], 40]] },
  { t: T.final, keys: [[T.final, [-9.2, 1.0, 3.8], [-7.4, 0.9, 0], 44], [44.2, [0.2, 1.7, 4.8], [-1.4, 1.4, 0], 48], [T.success, [-1.4, 3.2, 12], [-3.0, 1.5, 0], 46]] },
  { t: T.success, keys: [[T.success, [3.6, 0.35, 8.2], t => { const p = flightPos(WT(t)); return [p[0] * 0.5, 2.5 + p[1] * 0.7, 0]; }, 62], [T.success + 2.4, [3.4, 0.5, 8.0], t => { const p = flightPos(WT(t)); return [p[0] * 0.6, 2.5 + p[1] * 0.55, 0]; }, 64]] },
  { t: T.success + 2.4, keys: [[T.success + 2.4, [-0.8, 7.5, 21.5], [-1.0, 2.2, -0.5], 48], [T.party, [0.3, 7.2, 21.0], [1.5, 3.4, -0.5], 48]] },
  { t: T.party, orbit: { c: [4.3, 4.2, 0.6], r0: 17, r1: 15.5, a0: 0.95, a1: -0.35, y0: 6.4, y1: 5.6, fov: 50, t1: T.end } },
  { t: T.end, keys: [[T.end, [-0.6, 4.8, 13.6], [4.0, 2.6, 0], 48], [DUR, [1.0, 22, 38], [1.5, 9, -12], 50]] },
];
(function helperKeys() { const sh = SHOTS.find(s => s.t === T.helpers[0]); T.helpers.forEach((h, i) => { for (const [dt, n] of [[0, i + 1], [1.6, i + 2]]) { const last = SLOT[TEAM[n - 1]], xc = (SLOT.ded + last) / 2 + 0.4, d = 8.6 + 1.1 * n;
  sh.keys.push([h + dt, [xc + 1.3, 2.5 + 0.15 * n, d], [xc - 0.6, 1.15, -0.4], 46]); } }); sh.keys.push([T.heads, [-3.6, 3.3, 13.6], [-5.0, 1.1, -0.4], 46]); })();
const KEYS_SORTED = SHOTS.map(s => s.t);
const ev3 = (v, t) => typeof v === 'function' ? v(t) : v;
function catmull(p0, p1, p2, p3, u) { const u2 = u * u, u3 = u2 * u; return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); }
const SHAKES = [];
function camAt(t) {
  let si = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].t) si = i; const sh = SHOTS[si];
  let pos, tgt, fov;
  if (sh.orbit) { const o = sh.orbit, k = ss(prog(t, sh.t, o.t1)), a = lerp(o.a0, o.a1, k), r = lerp(o.r0, o.r1, k); pos = [o.c[0] + Math.sin(a) * r, lerp(o.y0, o.y1, k), o.c[2] + Math.cos(a) * r]; tgt = o.c; fov = o.fov; }
  else { const K = sh.keys; let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
    const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[Math.min(K.length - 1, i + 1)], k3 = K[Math.min(K.length - 1, i + 2)];
    let u = K.length < 2 ? 0 : clamp((t - k1[0]) / (k2[0] - k1[0] || 1)); if (K.length === 2) u = ss(u);
    const P = j => [k0, k1, k2, k3].map(k => ev3(k[j], t));
    const [a0, a1, a2, a3] = P(1), [b0, b1, b2, b3] = P(2);
    pos = [0, 1, 2].map(c => catmull(a0[c], a1[c], a2[c], a3[c], u)); tgt = [0, 1, 2].map(c => catmull(b0[c], b1[c], b2[c], b3[c], u)); fov = catmull(k0[3], k1[3], k2[3], k3[3], u); }
  for (const s of SHAKES) { const u = t - s.t; if (u > 0 && u < 0.7) { const a = s.a * Math.exp(-u * 7); pos = [pos[0] + a * Math.sin(u * 71), pos[1] + a * Math.cos(u * 57), pos[2]]; } }
  if (VERT) { pos = [tgt[0] + (pos[0] - tgt[0]) * 1.22, pos[1] + 0.2, tgt[2] + (pos[2] - tgt[2]) * 1.22]; fov = Math.min(80, fov * 1.55); tgt = [tgt[0], tgt[1] + 0.25, tgt[2]]; } // вертикаль: отодвинуть только по горизонтали (не уйти под землю)
  return { pos, tgt, fov };
}

// ==================== небо, свет ====================
function todAt(t) { if (t < T.grow0) return lerp(0.27, 0.35, ss(t / T.grow0)); if (t < T.grow1) return 0.35 + 2 * ss(prog(t, T.grow0, T.grow1)); if (t < T.party) return lerp(0.35, 0.58, prog(t, T.grow1, T.party)); return lerp(0.58, 0.735, prog(t, T.party, DUR)); }
function initSky() {
  const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256; SKYG = cv.getContext('2d'); SKYTEX = new THREE.CanvasTexture(cv); SKYTEX.colorSpace = THREE.SRGBColorSpace; SC.background = SKYTEX;
  SC.fog = new THREE.Fog('#a8d8ff', 40, 115);
  SUN = new THREE.DirectionalLight('#fff4e0', 2.6); SUN.castShadow = true; SUN.shadow.mapSize.set(4096, 4096); SUN.shadow.bias = -0.0004; SUN.shadow.normalBias = 0.035;
  Object.assign(SUN.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 220 }); SC.add(SUN); SC.add(SUN.target);
  HEMI = new THREE.HemisphereLight('#cfe8ff', '#5a4a38', 1.0); SC.add(HEMI);
  FILL = new THREE.DirectionalLight('#fff0dc', 0); SC.add(FILL); SC.add(FILL.target);
  const sq = (tex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, fog: false, transparent: true })); SC.add(m); return m; };
  SUNM = sq(TEX.sun); MOONM = sq(TEX.moon);
  const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 400; i++) { const a = hash(i * 3.1) * Math.PI * 2, e = Math.asin(0.1 + 0.9 * hash(i * 7.7)); p.push(Math.cos(a) * Math.cos(e) * 200, Math.sin(e) * 200, Math.sin(a) * Math.cos(e) * 200); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); STARS = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: VERT ? 3 : 2.5, sizeAttenuation: false, fog: false, transparent: true })); SC.add(STARS);
  const cl = new THREE.InstancedMesh(BOXG(), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.92 }), 14); cl.frustumCulled = false; MESH.clouds = cl; SC.add(cl);
}
function poseSky(t, cam) {
  const tod = todAt(t), a = (tod - 0.25) * Math.PI * 2, el = Math.sin(a), dayK = ss((el + 0.12) / 0.4), warm = clamp(1 - Math.abs(el - 0.08) / 0.3) * dayK;
  const top = mixc('#0c1538', '#3f8fe6', dayK).lerp(new THREE.Color('#3b4f9a'), warm * 0.6), hor = mixc('#2a3c78', '#b4defc', dayK).lerp(new THREE.Color('#ff9e5e'), warm * 0.85);
  const gr = SKYG.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(0.62, '#' + hor.getHexString()); gr.addColorStop(1, '#' + hor.getHexString()); SKYG.fillStyle = gr; SKYG.fillRect(0, 0, 2, 256); SKYTEX.needsUpdate = true;
  SC.fog.color.copy(hor);
  const sunDir = new THREE.Vector3(Math.cos(a) * 0.85, el, 0.42).normalize(), moonDir = sunDir.clone().multiplyScalar(-1); moonDir.y = Math.abs(moonDir.y) * 0.9 + 0.1;
  const tg = new THREE.Vector3(...cam.tgt); const useSun = el > -0.05, dir = useSun ? sunDir : moonDir.normalize();
  SUN.position.copy(tg).addScaledVector(dir, 90); SUN.target.position.copy(tg);
  SUN.intensity = useSun ? 2.7 * dayK : 1.5 * (1 - dayK);
  FILL.position.set(...cam.pos); FILL.target.position.copy(tg); FILL.intensity = 1.6 * bump(t, T.xray - 0.2, T.xrayBack + 0.6); SUN.color.copy(useSun ? mixc('#fff4e0', '#ffae6a', warm) : new THREE.Color('#9fb4ff'));
  HEMI.intensity = 0.8 + 0.4 * dayK; HEMI.color.copy(mixc('#6a7ac0', '#cfe8ff', dayK)); HEMI.groundColor.copy(mixc('#2a2a40', '#6a5440', dayK));
  const cp = new THREE.Vector3(...cam.pos);
  for (const [m, d, sz] of [[SUNM, sunDir, 16], [MOONM, moonDir, 12]]) { m.position.copy(cp).addScaledVector(d, 170); m.scale.setScalar(sz); m.lookAt(cp); m.visible = d.y > -0.1; }
  STARS.material.opacity = clamp(1 - dayK * 1.6); STARS.position.copy(cp);
  GLASSM.emissiveIntensity = 1.4 * (1 - dayK);
  const M = new THREE.Matrix4(); for (let i = 0; i < 14; i++) { const sx = 6 + hash(i * 2.2) * 10, sz = 3 + hash(i * 4.4) * 6; let x = -60 + ((hash(i * 9.9) * 140 + t * 0.9 * (1 + (t > T.grow0 && t < T.grow1 ? 0 : 0))) % 140);
    if (t > T.grow0) x = -60 + ((hash(i * 9.9) * 140 + T.grow0 * 0.9 + 18 * ss(prog(t, T.grow0, T.grow1)) + Math.max(0, t - T.grow1) * 0.9) % 140);
    M.makeScale(sx, 1.1, sz).setPosition(x, 30 + hash(i * 6.6) * 6, -50 + hash(i * 5.5) * 70); MESH.clouds.setMatrixAt(i, M); }
  MESH.clouds.instanceMatrix.needsUpdate = true; MESH.clouds.material.color.copy(mixc('#4a5070', '#ffffff', dayK).lerp(new THREE.Color('#ffd0b0'), warm * 0.6));
  return { dayK, warm };
}

// ==================== кадр ====================
let DOORM;
function renderScene(t) {
  const tau = WT(t), cam = camAt(t);
  CAM.position.set(...cam.pos); CAM.fov = cam.fov; CAM.updateProjectionMatrix(); CAM.lookAt(...cam.tgt);
  poseSky(t, cam); writeCells(t); poseTurnip(t, tau); poseTitle(t); writeParticles(t, tau);
  for (const id of TEAM) poseChar(CH[id], stateOf(id, t, tau), t);
  const dOpen = [[T.dedOut - 0.3, T.dedOut + 0.8], ...T.helpers.map(h => [h + 0.1, h + 1.0])].reduce((a, [x, y]) => Math.max(a, bump(t, x, y) > 0 ? Math.min(1, bump(t, x, y) * 2) : 0), 0);
  DOORM.rotation.y = -1.6 * dOpen;
  R.render(SC, CAM); return cam;
}
function initDoor() { DOORM = new THREE.Group(); DOORM.position.set(-13.5, 0, -3.55); const tex = tex16(g => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = hsl(28, 40, (x % 4 === 0 ? 22 : 34) + (h3(x, y, 21) - 0.5) * 6); g.fillRect(x, y, 1, 1); } g.fillStyle = '#d4a020'; g.fillRect(12, 8, 2, 2); });
  const m = bx(1, 2, 0.15, M6(tex), 0.5, 1, 0); DOORM.add(m); SC.add(DOORM); }

// ==================== интерфейс (2D поверх) ====================
let UI;
const PXF = s => `${s}px Px`;
function px(str, x, y, size, col, o = {}) {
  const c = UI; c.save(); c.font = PXF(size); c.textBaseline = 'middle'; c.textAlign = o.align || 'center'; c.globalAlpha *= o.a ?? 1;
  if (o.s && o.s !== 1) { c.translate(x, y); c.scale(o.s, o.s); c.rotate(o.rot || 0); x = 0; y = 0; }
  const sh = Math.max(2, Math.round(size / 8)); c.fillStyle = o.shadow || 'rgba(20,12,30,0.85)'; c.fillText(str, x + sh, y + sh); c.fillStyle = col; c.fillText(str, x, y); c.restore();
}
function fitPx(str, size, maxW) { UI.font = PXF(size); const w = UI.measureText(str).width; return w > maxW ? Math.max(8, Math.floor(size * maxW / w / 4) * 4) : size; }
function panel(x, y, w, h, a = 0.62) { const c = UI; c.fillStyle = `rgba(16,14,24,${a})`; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); }
function drawMap(rows, pal, x, y, sc) { const c = UI; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { c.fillStyle = pal[ch]; c.fillRect(x + i * sc, y + j * sc, sc + 0.5, sc + 0.5); } })); }
const headIcon = (id, x, y, sc) => drawMap(FACE[id].rows, PAL[id], x, y, sc);
function powerAt(t) {
  let lvl = 0, last = -1; for (const id of TEAM) if (t >= JOIN[id]) { lvl = POWER[id]; last = JOIN[id]; }
  if (t < T.pull) return 0;
  if (t >= T.success) return 100;
  if (t >= T.final) { const v = lerp(POWER.myshka, 99, prog(t, T.final, 44.2)); return t > 44.2 ? 97 + 2 * Math.abs(Math.sin(t * 23)) : v + 4 * tugPulse(t); }
  const failK = FAILS.reduce((a, f) => Math.max(a, prog(t, f, f + 0.3) * (1 - prog(t, f + 0.8, f + 1.2))), 0);
  return lvl * (0.45 + 0.55 * tugPulse(t)) * (1 - 0.6 * failK) + (t - last < 0.3 ? 0 : 0);
}
function drawHUD(t) {
  const c = UI, sc = VERT ? 6 : 6, slot = 16 * sc / 1.5 | 0, n = 7, hw = n * slot, hx = W / 2 - hw / 2, hy = H - (VERT ? 380 : 118);
  const vis = prog(t, 6.6, 7.0) * (1 - prog(t, T.end, T.end + 0.4)); if (vis <= 0) return; c.save(); c.globalAlpha = vis;
  const sel = t < T.plant + 0.2 ? 0 : TEAM.reduce((a, id, i) => t >= JOIN[id] ? i + 1 : a, 0);
  for (let i = 0; i < n; i++) { const x = hx + i * slot; c.fillStyle = 'rgba(20,18,28,0.72)'; c.fillRect(x, hy, slot, slot); c.strokeStyle = 'rgba(140,140,150,0.9)'; c.lineWidth = 4; c.strokeRect(x + 2, hy + 2, slot - 4, slot - 4);
    if (i === 0) drawMap(ICON.seed.rows, ICON.seed.pal, x + slot * 0.18, hy + slot * 0.18, slot * 0.08);
    else { const id = TEAM[i - 1], j = JOIN[id]; if (t >= j) { const k = back(prog(t, j, j + 0.3)); c.save(); c.translate(x + slot / 2, hy + slot / 2); c.scale(k, k); headIcon(id, -slot * 0.32, -slot * 0.32, slot * 0.08); c.restore(); } } }
  if (sel >= 0) { const x = hx + sel * slot, fl = t < T.plant + 0.2 ? 0 : Math.exp(-(t - JOIN[TEAM[sel - 1]] || 9) * 4); c.strokeStyle = `rgb(255,255,${Math.round(255 - 255 * fl)})`; c.lineWidth = 6; c.strokeRect(x - 3, hy - 3, slot + 6, slot + 6); }
  // полоска силы
  const pk = prog(t, T.pull - 0.2, T.pull + 0.2) * (1 - prog(t, T.party, T.party + 0.4));
  if (pk > 0) { const p = powerAt(t), by = hy - 46, full = p >= 99.9; c.globalAlpha = vis * pk;
    c.fillStyle = 'rgba(20,18,28,0.8)'; c.fillRect(hx, by, hw, 22); const segs = 20; for (let i = 0; i < segs; i++) { const on = (i + 1) / segs <= p / 100 + 0.001; c.fillStyle = on ? (full ? (Math.floor(t * 12) % 2 ? '#fff36a' : '#7dff5a') : p > 90 ? '#ffd23a' : '#6bd84a') : 'rgba(80,80,90,0.6)'; c.fillRect(hx + 4 + i * (hw - 8) / segs, by + 4, (hw - 8) / segs - 3, 14); }
    px(`${S.power} ${Math.round(p)}%`, W / 2, by - 24, 24, full ? '#fff36a' : '#bfff9a'); }
  c.restore();
}
function drawChain(t) {
  let vis = prog(t, T.pull + 0.1, T.pull + 0.4) * (1 - prog(t, T.party - 0.6, T.party));
  if (VERT && PART) { const [a, b] = PARTS[PART - 1]; vis *= prog(t, a + 2.4, a + 2.8) * (1 - prog(t, b - 1.5, b - 1.3)); } if (vis <= 0) return;
  const lines = TEAM.map((id, i) => [JOIN[id], S.chain[i], id]).filter(([j]) => t >= j).reverse(), fs = VERT ? 26 : 24, lh = fs + 16, x = VERT ? 50 : 40, y = VERT ? 210 : 36;
  const w = Math.max(...lines.map(([, s]) => (UI.font = PXF(fs), UI.measureText(s).width))) + 64;
  UI.save(); UI.globalAlpha = vis; panel(x, y, w, 56 + lines.length * lh, 0.55); px(S.chainT, x + 20, y + 30, fs - 6, '#ffd23a', { align: 'left' });
  let hl = -1; const L4 = LIPS && LIPS.n4; if (L4 && t >= L4.t && t < L4.t + L4.a.length / FPS) hl = Math.floor((t - L4.t) / (L4.a.length / FPS) * 6);
  lines.forEach(([j, s, id], i) => { const k = eo(prog(t, j, j + 0.3)), yy = y + 62 + i * lh + lh / 2, on = i === hl; if (on) { UI.fillStyle = 'rgba(255,210,58,0.28)'; UI.fillRect(x + 8, yy - lh / 2 + 2, w - 16, lh - 4); }
    px(s, x + 20 - 40 * (1 - k), yy, fs, on ? '#fff36a' : t - j < 0.5 ? '#9affd0' : '#ffffff', { align: 'left', a: k }); });
  UI.restore();
}
function drawChat(t) {
  const x = VERT ? 50 : 40, base = H - (VERT ? 520 : 236), fs = VERT ? 26 : 24; let row = 0;
  for (const [lid, txt] of Object.entries(CHAT).reverse()) { const t0 = VO_AT[lid] - 0.1, a = prog(t, t0, t0 + 0.15) * (1 - prog(t, t0 + 2.6, t0 + 3.0)); if (a <= 0) continue;
    const who = S.names[SPEAKER[lid]], str = `<${who}> ${txt}`; UI.font = PXF(fs); const w = UI.measureText(str).width + 28, y = base - row * (fs + 22);
    UI.save(); UI.globalAlpha = a; UI.fillStyle = 'rgba(16,14,24,0.6)'; UI.fillRect(x, y - fs / 2 - 9, w, fs + 18); px(`<${who}>`, x + 14, y, fs, '#ffd23a', { align: 'left' }); UI.font = PXF(fs); px(txt, x + 14 + UI.measureText(`<${who}> `).width, y, fs, '#ffffff', { align: 'left' }); UI.restore(); row++; }
}
function drawPops(t) {
  const y = VERT ? 760 : 250;
  const tugs1 = TUGS.filter(x => x < T.final);
  for (const tt of tugs1) { const u = t - tt + 0.05; if (u < 0 || u > 0.75) continue; px(S.eh, W / 2 + (hash(tt) - 0.5) * (VERT ? 300 : 500), y + (hash(tt * 3) - 0.5) * 80, VERT ? 56 : 64, '#ffffff', { s: back(u / 0.18) * (1 + 0.2 * u), a: 1 - prog(u, 0.5, 0.75), rot: (hash(tt * 7) - 0.5) * 0.3 }); }
  FAILS.forEach((f, i) => { const u = t - f; if (u < -0.05 || u > 1.4) return; const s = fitPx(i ? S.cant : S.cant1, VERT ? 64 : 80, W - 80);
    px(i ? S.cant : S.cant1, W / 2 + 6 * Math.sin(u * 60) * Math.exp(-u * 6), y + 10, s, '#ff4a4a', { s: back(prog(u, -0.05, 0.15)), a: 1 - prog(u, 1.1, 1.4) }); });
}
function drawLoading(t) {
  const a = 1 - prog(t, 2.7, 3.1); if (a <= 0) return; const p = clamp((t - 0.2) / 2.6), w = VERT ? 700 : 820, x = W / 2 - w / 2, y = VERT ? 600 : H / 2 - 260;
  UI.save(); UI.globalAlpha = a; panel(x, y, w, 120, 0.55); px(S.loading + '.'.repeat(1 + Math.floor(t * 4) % 3), W / 2, y + 38, fitPx(S.loading + '...', 28, w - 40), '#ffffff');
  UI.fillStyle = 'rgba(60,60,70,0.9)'; UI.fillRect(x + 30, y + 72, w - 60, 22); UI.fillStyle = '#6bd84a'; UI.fillRect(x + 30, y + 72, (w - 60) * p, 22); px(`${Math.round(p * 100)}%`, W / 2, y + 84, 18, '#ffffff'); UI.restore();
}
function drawSub(t) { const a = prog(t, 4.3, 4.7) * (1 - prog(t, 6.3, 6.7)); if (a <= 0) return; px(S.sub, W / 2, VERT ? 980 : H * 0.6, fitPx(S.sub, VERT ? 40 : 48, W - 100), '#ffe36a', { a }); }
function drawDay(t) { if (t < T.grow0 - 0.1 || t > T.grow1 + 0.6) return; const d = 1 + Math.min(2, Math.floor(2 * ss(prog(t, T.grow0, T.grow1)) + 0.15)), a = prog(t, T.grow0, T.grow0 + 0.2) * (1 - prog(t, T.grow1 + 0.2, T.grow1 + 0.6));
  px(`${S.day} ${d}`, VERT ? W - 60 : W - 50, VERT ? 220 : 60, VERT ? 36 : 40, '#ffffff', { align: 'right', a }); }
function drawAch(t) { const t0 = T.success + 1.0, k = eo(prog(t, t0, t0 + 0.35)) * (1 - ei(prog(t, t0 + 3.6, t0 + 4.0))); if (k <= 0) return;
  const fs = VERT ? 26 : 26, w = Math.max(fitW(S.ach1, fs), fitW(S.ach2, fs)) + 150, h = 112, x = VERT ? W / 2 - w / 2 : W - w - 40 + (1 - k) * (w + 60), y = VERT ? 260 - (1 - k) * 400 : 40;
  UI.save(); panel(x, y, w, h, 0.85); drawMap(ICON.turnip.rows, ICON.turnip.pal, x + 22, y + 24, 8); px(S.ach1, x + 110, y + 38, fs, '#ffd23a', { align: 'left' }); px(S.ach2, x + 110, y + 76, fs, '#ffffff', { align: 'left' }); UI.restore(); }
const fitW = (s, fs) => { UI.font = PXF(fs); return UI.measureText(s).width; };
function drawTally(t) {
  const t0 = T.end + 0.2, a = prog(t, t0, t0 + 0.4); if (a <= 0) return; const sc = VERT ? 10 : 9, slot = 8 * sc + 26, w = 6 * slot + 60, x = W / 2 - w / 2, y = VERT ? 520 : 60;
  UI.save(); UI.globalAlpha = a * (1 - prog(t, DUR - 0.5, DUR)); panel(x, y, w, slot + 250, 0.66); px(S.tally, W / 2, y + 44, fitPx(S.tally, 32, w - 40), '#ffd23a');
  TEAM.forEach((id, i) => { const xx = x + 30 + i * slot, yy = y + 84, tc = t0 + 0.6 + i * BEAT, k = back(prog(t, tc - 0.1, tc + 0.15));
    UI.fillStyle = 'rgba(30,28,40,0.9)'; UI.fillRect(xx + 6, yy, slot - 12, slot - 12); headIcon(id, xx + 13, yy + 7, sc * 0.95);
    if (k > 0) { UI.save(); UI.translate(xx + slot - 22, yy + slot - 26); UI.scale(k, k); UI.fillStyle = '#3fd84a'; UI.fillRect(-16, -16, 32, 32); px('✓', 0, 2, 22, '#ffffff', { shadow: 'rgba(0,0,0,0)' }); UI.restore(); } });
  const rk = back(prog(t, t0 + 3.1, t0 + 3.4)); if (rk > 0) px(`${S.repka} ✓`, W / 2, y + slot + 130, 40, '#9affb0', { s: rk });
  const ek = prog(t, t0 + 3.8, t0 + 4.2); if (ek > 0) px(S.end, W / 2, y + slot + 200, fitPx(S.end, 24, w - 40), '#ffffff', { a: ek });
  UI.restore();
}
function drawReel(t) {
  const [a, b] = PARTS[PART - 1], fs = 36; UI.save();
  UI.fillStyle = 'rgba(16,14,24,0.7)'; UI.fillRect(40, 70, 300, 64); px(`${S.part} ${PART}/${PARTS.length}`, 190, 103, 28, '#ffd23a');
  const hk = 1 - prog(t, a + 2.2, a + 2.6); if (hk > 0) { const words = S.hooks[PART - 1].split(' '), lines = []; let cur = ''; UI.font = PXF(56);
    for (const w of words) { const s = cur ? cur + ' ' + w : w; if (UI.measureText(s).width > W - 120 && cur) { lines.push(cur); cur = w; } else cur = s; } lines.push(cur);
    lines.forEach((l, i) => px(l, W / 2, 330 + i * 80, 56, '#ffffff', { s: back(prog(t, a, a + 0.3)), a: hk })); }
  if (PART < 4 && t > b - 1.3) { const k = back(prog(t, b - 1.3, b - 1.0)); UI.fillStyle = 'rgba(255,210,58,0.92)'; UI.fillRect(W / 2 - 220, 300, 440, 84); px(`${S.part} ${PART + 1} >`, W / 2, 342, fs, '#1a1426', { s: k, shadow: 'rgba(0,0,0,0)' }); }
  UI.restore();
}

// ==================== события для звука ====================
const EV = [];
function initEvents() {
  const ev = (t, type, x = {}) => EV.push(Object.assign({ t: +t.toFixed(3), type }, x));
  for (let k = 0; k < 14; k++) ev(0.2 + k * 0.2, 'block', { v: 1 - k / 18 });
  for (let l = 0; l < S.title.length; l++) ev(T.title + (l * 8 + 4) * 0.016 + 0.3, 'stamp', { v: 0.7 });
  ev(T.title - 0.3, 'title'); ev(6.7, 'crumble');
  for (let k = 0; k < 9; k++) ev(T.dedOut + 0.35 + k * 0.34, 'step', { v: 0.6 });
  ev(T.plant, 'squish'); ev(T.plant + 0.12, 'glint');
  for (let b = 0; b < 10; b++) ev(T.grow0 + 0.4 + b * BEAT, 'grow', { v: 0.5 + b / 20 });
  ev(T.grow1, 'boom');
  for (const tt of TUGS) ev(tt, 'tug', { v: tt >= T.final ? 0.55 + 0.45 * prog(tt, T.final, T.success) : 1 });
  FAILS.forEach(f => ev(f, 'fail'));
  ev(T.xray + 0.05, 'crumble'); ev(T.xrayBack + 0.3, 'rev'); ev(T.xrayBack + 0.45, 'crumble');
  T.helpers.forEach((h, i) => { for (let k = 0; k < 6; k++) ev(h + 0.35 + k * 0.19, 'step', { v: i >= 2 ? 0.35 : 0.5 }); ev(h + 1.6, 'join'); ev(h + 0.15, 'door'); });
  ev(T.dedOut - 0.25, 'door'); ev(T.heads, 'hop'); ev(T.mouseOut, 'pop'); for (let k = 0; k < 8; k++) ev(T.mouseOut + 0.35 + k * 0.2, 'crumb', { v: 0.5 }); ev(T.mouseGrab, 'join');
  ev(T.final - 0.8, 'roll'); ev(T.success, 'crash'); ev(T.success + 0.02, 'launch'); ev(T.success + 0.05, 'crumble');
  TEAM.forEach((id, i) => ev(T.success + 0.25 + 0.2 * i, 'land', { v: 0.5 }));
  ev(T.success + 1.0, 'achieve'); ev(T.success + 2.4, 'slamB'); ev(T.success + 3.2, 'hop');
  for (let k = 0; k < 16; k += 2) ev(T.party + k * BEAT, 'jump', { v: 0.4 });
  [52.0, 53.6, 55.2, 56.8, 58.4].forEach(tf => ev(tf - 0.6, 'firework'));
  for (let i = 0; i < 6; i++) ev(T.end + 0.8 + i * BEAT, 'badge'); ev(T.end + 3.3, 'glint');
  SHAKES.push({ t: T.xray, a: 0.12 }, { t: T.success, a: 0.35 }, { t: T.success + 2.4, a: 0.6 });
  for (let l = 0; l < S.title.length; l++) SHAKES.push({ t: T.title + (l * 8 + 4) * 0.016 + 0.3, a: 0.05 });
}
function getEvents() { return { events: EV.slice().sort((a, b) => a.t - b.t), dur: DUR }; }

// ==================== сборка кадра ====================
function renderAt(t) {
  const c0 = camAt(t), c1 = camAt(Math.max(0, t - 1 / FPS)), sp = Math.hypot(c0.pos[0] - c1.pos[0], c0.pos[1] - c1.pos[1], c0.pos[2] - c1.pos[2]) * FPS + Math.hypot(c0.tgt[0] - c1.tgt[0], c0.tgt[1] - c1.tgt[1], c0.tgt[2] - c1.tgt[2]) * FPS * 0.6;
  const n = 1 + Math.min(3, Math.floor(sp / 7)) + (t > T.success && t < T.success + 2.6 ? 1 : 0);
  OUT.globalAlpha = 1;
  for (let k = 0; k < n; k++) { renderScene(t - k * 0.5 / FPS / Math.max(1, n - 1) * (n > 1 ? 1 : 0)); OUT.globalAlpha = 1 / (k + 1); OUT.drawImage(R.domElement, 0, 0); }
  OUT.globalAlpha = 1; UI = OUT;
  drawLoading(t); drawSub(t); drawDay(t); drawHUD(t); drawChain(t); drawChat(t); drawPops(t); drawAch(t); drawTally(t);
  if (VERT && PART) drawReel(t);
  const vg = OUT.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(6,4,18,0.38)'); OUT.fillStyle = vg; OUT.fillRect(0, 0, W, H);
  const f = Math.min(prog(t, 0, 0.25), 1 - prog(t, DUR - 0.45, DUR)); if (f < 1) { OUT.fillStyle = `rgba(0,0,0,${1 - f})`; OUT.fillRect(0, 0, W, H); }
}

function init() {
  const cv = document.getElementById('c'); cv.width = W; cv.height = H; OUT = cv.getContext('2d');
  glcv = document.createElement('canvas'); glcv.width = W; glcv.height = H;
  R = new THREE.WebGLRenderer({ canvas: glcv, antialias: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  SC = new THREE.Scene(); CAM = new THREE.PerspectiveCamera(50, W / H, 0.05, 400);
  initTextures(); initSky(); initWorld(); initTurnip(); initCharacters(); initParticles(); initTitle(); initDoor(); initEvents();
  window.READY = true; window.dispatchEvent(new Event('kolobok-ready'));
}
const lipsLoad = new Promise(res => { const s = document.createElement('script'); s.src = `lips_${LANG}.js`; s.onload = () => { LIPS = window.LIPS || null; res(); }; s.onerror = () => res(); document.head.appendChild(s); });
Promise.all([document.fonts.load('16px Px'), lipsLoad]).then(init);
