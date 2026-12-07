'use strict';
// ПРОМО скилла «Йети»: сантехник Гоша ведёт эфир. Вертикаль 1080×1920@60. renderAt(t) — любой кадр; getEvents() — синхроточки звука.
// Данные из prep.py: timeline.js (TL реплик, DUR) и lips.js (LIPS — огибающая рта, 60 к/с).
const W = 1080, H = 1920, FPS = 60, PARTS = [[0, DUR]];
const cv = document.getElementById('c'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
const OL = '#1b1530', SX = 64, SY = 224, SW = 952, SH = 602, HX = 540, HY = 1350;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a)), ease = k => k * k * (3 - 2 * k);
const back = k => { k = clamp(k); return 1 + 2.9 * Math.pow(k - 1, 3) + 1.9 * Math.pow(k - 1, 2); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const FONT = (s, w = 900) => `${w} ${s}px Montserrat`, MONO = s => `700 ${s}px Menlo, monospace`;
let T = 0; // текущее время кадра (для pop-анимаций в tx)

// ---------- таймлайн
const LINE = {};
// время слова: доля слова в произносимом тексте -> момент, когда накопленная звучащая часть (огибающая LIPS без пауз) дошла до этой доли
function voicedTime(L, f) { const a = LIPS[L.id]; let tot = 0; for (const v of a) tot += v > 10; let acc = 0; for (let i = 0; i < a.length; i++) { acc += a[i] > 10; if (acc >= f * tot) return L.t0 + i / FPS; } return L.t1; }
function wordStarts(str) { const out = []; let acc = 0; for (const w of str.split(/\s+/).filter(Boolean)) { const i = str.indexOf(w, acc); acc = i + w.length; out.push([w, i]); } return out; }
TL.forEach((L, i) => { L.i = i; L.d = L.t1 - L.t0; L.flat = L.txt.replace(/\n/g, ' '); LINE[L.id] = L;
  const sub = wordStarts(L.flat), say = wordStarts(L.say || L.flat), src = say.length === sub.length ? say : sub, n = (say.length === sub.length ? L.say : L.flat).length;
  L.words = sub.map(([w, ci], k) => ({ w, ci, t: voicedTime(L, src[k][1] / n) })); });
const OUT_T = TL[TL.length - 1].t1 + 0.25;
function wt(id, word) { const L = LINE[id], i = L.flat.toLowerCase().indexOf(word.toLowerCase()); if (i < 0) throw new Error(`нет слова «${word}» в ${id}`); let w = L.words[0]; for (const x of L.words) if (x.ci <= i) w = x; return w.t - 0.15; } // картинка чуть раньше слова
function lineAt(t) { let L = null; for (const x of TL) if (t >= x.t0 - 0.12) L = x; return L; }
function sceneAt(t) { if (t >= OUT_T) return { id: 'out', t0: OUT_T }; const L = lineAt(t); return L ? { id: L.id, t0: L.t0 - 0.12 } : { id: 'pre', t0: 0 }; }
function lipAt(t) { for (const L of TL) if (t >= L.t0 && t < L.t1) { const a = LIPS[L.id], x = (t - L.t0) * FPS, i = Math.floor(x); return lerp(a[i] ?? 0, a[i + 1] ?? 0, x - i) / 99; } return 0; }

// ---------- примитивы
function tx(str, x, y, size, fill, o = {}) {
  let s = o.s ?? 1, a = o.a ?? 1;
  if (o.at !== undefined) { s *= o.stamp ? lerp(2.3, 1, ease(prog(T, o.at - 0.06, o.at + 0.12))) : back(prog(T, o.at - 0.08, o.at + 0.24)); a *= prog(T, o.at - 0.08, o.at); }
  if (a <= 0 || s <= 0) return;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s, s); c.globalAlpha *= a;
  c.font = o.font || FONT(size); c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (o.lw !== 0) { c.lineWidth = o.lw ?? size * 0.18; c.strokeStyle = o.stroke || OL; c.strokeText(str, 0, 0); }
  c.fillStyle = fill; c.fillText(str, 0, 0); c.restore();
}
function fitSize(str, size, maxW, font = FONT) { c.font = font(size); const w = c.measureText(str).width; return w > maxW ? size * maxW / w : size; }
function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function box(x, y, w, h, r, fill, lw = 6, stroke = OL) { rr(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); } }
function popIn(at, cx, cy, fn, stamp = false) { // масштабирующее появление группы вокруг (cx, cy)
  const s = stamp ? lerp(2.3, 1, ease(prog(T, at - 0.06, at + 0.12))) : back(prog(T, at - 0.08, at + 0.24)), a = prog(T, at - 0.08, at);
  if (a <= 0) return; c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy); fn(); c.restore();
}
function stampBox(str, x, y, size, bg, at, rot = -0.07) {
  popIn(at, x, y, () => { c.save(); c.translate(x, y); c.rotate(rot); c.font = FONT(size); const w = c.measureText(str).width + size * 0.9;
    box(-w / 2, -size * 0.8, w, size * 1.6, 14, bg, 8); c.restore(); tx(str, x, y + 2, size, '#fff', { rot, lw: size * 0.14 }); }, true);
}
function cover(img, x, y, w, h, z = 1) { const s = Math.max(w / img.width, h / img.height) * z, iw = img.width * s, ih = img.height * s; c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); }
function bgGrid(t, top, bot, col) {
  const g = c.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  c.strokeStyle = col; c.lineWidth = 2; c.beginPath();
  for (let x = 0; x <= SW; x += 56) { c.moveTo(x, 0); c.lineTo(x, SH); }
  for (let y = (t * 24) % 56; y <= SH; y += 56) { c.moveTo(0, y); c.lineTo(SW, y); } c.stroke();
}
function check(x, y, at, ok = true) {
  popIn(at, x, y, () => { c.beginPath(); c.arc(x, y, 30, 0, 7); c.fillStyle = ok ? '#2ecc71' : '#ff3b4a'; c.fill(); c.lineWidth = 6; c.strokeStyle = OL; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath();
    if (ok) { c.moveTo(x - 13, y + 1); c.lineTo(x - 3, y + 11); c.lineTo(x + 14, y - 10); } else { c.moveTo(x - 11, y - 11); c.lineTo(x + 11, y + 11); c.moveTo(x + 11, y - 11); c.lineTo(x - 11, y + 11); }
    c.stroke(); });
}
function stepChip(n, col) { box(26, 26, 200, 64, 32, col, 6); tx(`ШАГ ${n}`, 126, 59, 38, '#fff', { lw: 0 }); }

// ---------- экран: контент по репликам (локальные координаты 0..SW × 0..SH)
const SCR = {};
SCR.pre = t => {
  ['#e8e8e8', '#f2d600', '#00c8d8', '#20c040', '#d020c0', '#e02020', '#2030d0'].forEach((col, i) => { c.fillStyle = col; c.fillRect(i * SW / 7, 0, SW / 7 + 1, SH * 0.72); });
  c.fillStyle = '#111'; c.fillRect(0, SH * 0.72, SW, SH);
  tx('В ЭФИРЕ', SW / 2, SH * 0.36, 120, '#fff', { s: 1 + 0.03 * Math.sin(t * 14) });
  tx('ПОЕХАЛИ!', SW / 2, SH * 0.86, 50, '#ffd400', { lw: 0 });
};
SCR.h1 = t => {
  bgGrid(t, '#2a1060', '#0b0520', 'rgba(140,100,255,0.14)');
  for (let i = 0; i < 46; i++) { const b = 0.5 + 0.5 * Math.sin(t * (2 + hash(i + 9) * 4) + i * 1.7); c.fillStyle = `rgba(255,255,255,${0.45 * b})`; c.fillRect(hash(i) * SW, hash(i + 50) * SH, 8, 8); }
  tx('КАК СОБРАТЬ?', SW / 2, SH / 2, 100, '#fff', { at: LINE.h1.t0 + 0.05, a: 1 - prog(t, wt('h1', 'мультик') - 0.1, wt('h1', 'мультик') + 0.1) });
  tx('МУЛЬТИК', SW / 2, 112, 132, '#ffd400', { at: wt('h1', 'мультик') });
  tx('УРОВНЯ ВИДЕОИГРЫ', SW / 2, 228, 74, '#fff', { at: wt('h1', 'уровня') });
  tx('ПО ЛЮБОЙ СКАЗКЕ', SW / 2, 316, 60, '#7df9ff', { at: wt('h1', 'любой') });
  stampBox('ОДНОЙ КОМАНДОЙ', SW / 2, 440, 78, '#ff2d55', wt('h1', 'одной'));
  const sm = wt('h1', 'смотри'); if (T > sm) tx('СМОТРИ ▼', SW / 2, 556, 46, '#ffd400', { at: sm, a: 0.65 + 0.35 * Math.sin(t * 12) });
};
SCR.h2 = t => {
  const L = LINE.h2, n = 5, span = L.d / n, u = clamp(t - L.t0, 0, L.d - 1e-3), k = Math.min(n - 1, Math.floor(u / span)), f = (u - k * span) / span;
  cover(IMG[`c${k + 1}_${String(1 + Math.min(35, Math.floor(f * 36))).padStart(2, '0')}`], 0, 0, SW, SH, 1.02 + 0.05 * f);
  const fl = 1 - prog(u - k * span, 0, 0.09); if (k > 0 && fl > 0) { c.fillStyle = `rgba(255,255,255,${0.55 * fl})`; c.fillRect(0, 0, SW, SH); }
  box(20, 20, 560, 66, 33, 'rgba(12,10,30,0.82)', 4, '#ffd400'); tx('КОЛОБОК × ПЛАТФОРМЕР', 300, 54, 36, '#fff', { lw: 0 });
  popIn(wt('h2', 'нарисовал'), 290, SH - 66, () => { box(20, SH - 104, 540, 76, 38, '#ffd400', 6); tx('0 КАДРОВ ВРУЧНУЮ', 290, SH - 65, 42, OL, { lw: 0 }); });
  stampBox('СОБРАЛ CLAUDE', SW - 300, SH - 200, 56, '#ff7a1a', wt('h2', 'claude'));
};
function iconStory(x, y) { for (let i = 0; i < 3; i++) box(x - 30 + i * 22, y - 18 + (i % 2) * 6, 26, 34, 4, ['#fff', '#ffd400', '#7df9ff'][i], 3); }
function iconVariants(x, y) { for (let i = 2; i >= 0; i--) box(x - 22 + i * 7, y - 22 - i * 7 + 8, 40, 40, 6, ['#fff', '#ffb347', '#ff7a1a'][i], 3); tx('3–5', x, y + 5, 20, OL, { lw: 0 }); }
function iconLoop(x, y, t) { c.save(); c.translate(x, y); c.rotate(t * 2.4); c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 22, 0.4, 5.6); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(24, -4); c.lineTo(10, -18); c.lineTo(34, -20); c.fill(); c.restore(); }
SCR.h3 = t => {
  bgGrid(t, '#0f2a3a', '#081520', 'rgba(80,200,255,0.10)');
  popIn(LINE.h3.t0 + 0.05, 126, 59, () => stepChip(1, '#ff7a1a'));
  tx('eti-motion', SW / 2, 168, 92, '#fff', { at: wt('h3', 'скилл') });
  tx('учит Claude режиссуре', SW / 2, 246, 42, '#9fe8ff', { at: wt('h3', 'учит'), lw: 7 });
  [['Раскадровка', 'раскадровка', iconStory, '#3a7bd5'], ['3–5 вариантов сцены', 'варианты', iconVariants, '#ff7a1a'], ['Обязательная доработка', 'обязательная', iconLoop, '#2ecc71']].forEach(([lab, w, ic, col], i) => {
    const at = wt('h3', w), y = 350 + i * 96;
    popIn(at, 300, y, () => { box(40, y - 42, SW - 80, 84, 22, 'rgba(255,255,255,0.08)', 3, 'rgba(255,255,255,0.25)'); box(54, y - 34, 68, 68, 16, col, 4); ic(88, y, t);
      tx(lab, 146, y + 2, fitSize(lab, 46, 640), '#fff', { align: 'left', lw: 6 }); });
    check(SW - 80, y, at + 0.45);
  });
};
function yeti(x, y, r, t) {
  c.save(); c.translate(x, y);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.32, 0, 7); c.fillStyle = '#f4f8ff'; c.fill(); }
  c.beginPath(); c.arc(0, 0, r * 0.9, 0, 7); c.fill();
  c.beginPath(); c.ellipse(0, r * 0.12, r * 0.6, r * 0.5, 0, 0, 7); c.fillStyle = '#8fc4ff'; c.fill(); c.lineWidth = 4; c.strokeStyle = OL; c.stroke();
  const bl = (t % 2.7) < 0.12 ? 0.15 : 1;
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.24, 0, r * 0.11, r * 0.14 * bl, 0, 0, 7); c.fillStyle = OL; c.fill(); }
  c.beginPath(); c.arc(0, r * 0.28, r * 0.22, 0.1, Math.PI - 0.1); c.fillStyle = OL; c.fill();
  c.fillStyle = '#fff'; c.fillRect(-r * 0.12, r * 0.28, r * 0.09, r * 0.1); c.fillRect(r * 0.03, r * 0.28, r * 0.09, r * 0.1);
  c.restore();
}
SCR.h4 = t => {
  bgGrid(t, '#161a2c', '#0a0c16', 'rgba(150,120,255,0.10)');
  popIn(LINE.h4.t0 + 0.05, 126, 59, () => stepChip(2, '#8a4dff'));
  tx('скилл «ЙЕТИ»', SW / 2 - 60, 168, 88, '#fff', { at: wt('h4', 'мой') });
  popIn(wt('h4', 'мой') + 0.12, SW - 120, 150, () => yeti(SW - 120, 150, 70, t));
  box(36, 256, SW - 72, 300, 20, '#0b0d14', 6, '#3a4266'); box(36, 256, SW - 72, 52, [20, 20, 0, 0], '#1d2238', 0);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { c.beginPath(); c.arc(70 + i * 34, 282, 11, 0, 7); c.fillStyle = col; c.fill(); });
  tx('claude', SW / 2, 283, 26, '#8b93b8', { font: MONO(26), lw: 0 });
  const ta = wt('h4', 'пишешь'), tb = LINE.h4.t1 - 0.45, ln = ['> собери мультик по скиллу', '  Йети: Колобок'], N = ln[0].length + ln[1].length;
  let k = Math.floor(prog(t, ta, tb) * N), cx = 64, cy = 360;
  c.font = MONO(42); c.textAlign = 'left'; c.textBaseline = 'middle';
  ln.forEach((s, i) => { const part = s.slice(0, Math.max(0, k)); k -= s.length; c.fillStyle = i ? '#ffd400' : '#e8ecff'; c.fillText(part, 64, 360 + i * 64); if (part.length) { cx = 64 + c.measureText(part).width; cy = 360 + i * 64; } });
  if (T < tb + 0.1 || Math.floor(t * 3) % 2) { c.fillStyle = '#7df9ff'; c.fillRect(cx + 4, cy - 24, 24, 48); }
  if (T > tb + 0.15) tx('✓ запускаю конвейер…', 64, 500, 34, '#28c840', { font: MONO(34), align: 'left', lw: 0, at: tb + 0.2 });
};
function tile(x, y, w, h, col, at, icon, l1, l2, t) {
  popIn(at, x + w / 2, y + h / 2, () => { box(x, y, w, h, 26, col, 6); c.save(); rr(x, y, w, h, 26); c.clip(); icon(x + w / 2, y + 96, t); c.restore();
    tx(l1, x + w / 2, y + h - 78, fitSize(l1, 38, w - 40), '#fff', { lw: 7 }); tx(l2, x + w / 2, y + h - 34, fitSize(l2, 32, w - 40), '#fff', { lw: 6 }); });
}
const icCode = (x, y, t) => { tx('</>', x, y, 104, '#fff', { font: MONO(104), lw: 10 }); if (Math.floor(t * 3) % 2) { c.fillStyle = '#fff'; c.fillRect(x + 100, y - 30, 14, 60); } };
const icCam = (x, y, t) => { c.save(); rr(x - 120, y - 62, 240, 124, 14); c.clip(); c.fillStyle = '#ffe2a8'; c.fillRect(x - 120, y - 62, 240, 124);
  [['#ffb347', 0.25, 40, 18], ['#e8662a', 0.6, 20, 24], ['#8a2f10', 1.4, 0, 30]].forEach(([col, sp, yo, amp]) => { c.beginPath(); c.moveTo(x - 120, y + 62);
    for (let i = 0; i <= 24; i++) { const px = x - 120 + i * 10; c.lineTo(px, y + yo - amp * Math.sin((px - x) * 0.035 + t * sp * 3)); } c.lineTo(x + 120, y + 62); c.fillStyle = col; c.fill(); });
  c.restore(); rr(x - 120, y - 62, 240, 124, 14); c.lineWidth = 6; c.strokeStyle = '#fff'; c.stroke(); };
const icWave = (x, y, t) => { c.fillStyle = '#fff'; for (let i = 0; i < 13; i++) { const h = 14 + 60 * Math.abs(Math.sin(t * 7 + i * 0.9) * Math.sin(t * 2.3 + i * 0.4)); rr(x - 150 + i * 24, y - h / 2, 14, h, 7); c.fill(); } };
const icNotes = (x, y, t) => { const b = -Math.abs(Math.sin(t * 5)) * 16; c.save(); c.translate(0, b); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 10;
  for (const dx of [-36, 36]) { c.beginPath(); c.ellipse(x + dx - 14, y + 34, 22, 16, -0.4, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + dx + 4, y + 30); c.lineTo(x + dx + 4, y - 40); c.stroke(); }
  c.fillRect(x - 34, y - 46, 76, 16); c.restore(); };
SCR.h5 = t => {
  bgGrid(t, '#1a1236', '#0c0820', 'rgba(255,120,200,0.08)');
  const w = 440, h = 265;
  tx('ВСЁ ДЕЛАЕТ САМ', SW / 2, SH / 2, 92, '#fff', { at: LINE.h5.t0 + 0.05, a: 1 - prog(t, wt('h5', 'мир'), wt('h5', 'мир') + 0.25) });
  tile(24, 24, w, h, '#2b6cff', wt('h5', 'мир'), icCode, 'МИР И ГЕРОИ', 'КОДОМ', t);
  tile(488, 24, w, h, '#ff7a1a', wt('h5', 'живую'), icCam, 'ЖИВАЯ КАМЕРА', 'С ГЛУБИНОЙ', t);
  tile(24, 313, w, h, '#14a874', wt('h5', 'голоса'), icWave, 'ГОЛОСА', 'БЕСПЛАТНО', t);
  tile(488, 313, w, h, '#e23d8f', wt('h5', 'музыку'), icNotes, 'МУЗЫКА', 'И ЗВУКИ', t);
};
SCR.h6 = t => {
  bgGrid(t, '#101820', '#070b10', 'rgba(60,255,160,0.08)');
  const t0 = LINE.h6.t0;
  tx('ПРОВЕРКА КАДРОВ', SW / 2, 66, 56, '#fff', { at: t0 + 0.05 });
  const tw = 214, th = 120, gx = (SW - 4 * tw - 3 * 12) / 2, scan = prog(t, t0 + 0.25, t0 + 1.7);
  for (let i = 0; i < 8; i++) {
    const x = gx + (i % 4) * (tw + 12), y = 130 + Math.floor(i / 4) * (th + 14);
    popIn(t0 + 0.04 * i, x + tw / 2, y + th / 2, () => { cover(IMG['s' + (i + 1)], x, y, tw, th); c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeRect(x, y, tw, th); });
    if (i === 2 || i === 5) { const bad = t0 + 0.3 + 1.45 * ((i % 4) + 0.5) / 4; if (T < t0 + 2.05) check(x + tw - 28, y + 28, bad, false); else check(x + tw - 28, y + 28, t0 + 2.1); }
  }
  if (scan > 0 && scan < 1) { const sx = gx + scan * (SW - 2 * gx); c.fillStyle = 'rgba(60,255,160,0.85)'; c.fillRect(sx - 3, 118, 6, 2 * th + 38); c.fillStyle = 'rgba(60,255,160,0.15)'; c.fillRect(sx - 60, 118, 60, 2 * th + 38); }
  tx('черновик → правка → пересборка', SW / 2, 470, fitSize('черновик → правка → пересборка', 44, SW - 60), '#3dff9f', { at: t0 + 0.9, lw: 7 });
  tx('САМ', SW / 2, 545, 50, '#ffd400', { at: t0 + 2.1 });
};
SCR.h7 = t => {
  bgGrid(t, '#0f1c2e', '#070d18', 'rgba(80,180,255,0.10)');
  const a = wt('h7', 'два'), b = wt('h7', 'восемь'), s = wt('h7', 'субтитры');
  tx('НА ВЫХОДЕ:', SW / 2, SH / 2, 100, '#fff', { at: LINE.h7.t0 + 0.05, a: 1 - prog(t, a - 0.1, a + 0.1) });
  [['s3', 'RU', 36], ['s6', 'EN', 494]].forEach(([im, lab, x], i) => popIn(a + i * 0.12, x + 211, 150, () => { cover(IMG[im], x, 32, 422, 236); c.lineWidth = 6; c.strokeStyle = '#fff'; c.strokeRect(x, 32, 422, 236);
    box(x + 12, 44, 92, 52, 12, '#ff2d55', 4); tx(lab, x + 58, 71, 34, '#fff', { lw: 0 }); tx('1920×1080 · 60', x + 211, 244, 26, '#fff', { lw: 6 }); }));
  for (let i = 0; i < 8; i++) { const x = 22 + i * 115; popIn(b + 0.07 * i, x + 50, 380, () => { cover(IMG['r' + (i + 1)], x, 291, 100, 178); c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeRect(x, 291, 100, 178); }); }
  tx('×8 РИЛСОВ', 240, 520, 46, '#ffd400', { at: b + 0.5 });
  popIn(s, 690, 520, () => { box(560, 488, 270, 66, 14, '#fff', 5); tx('+ .SRT', 695, 522, 40, OL, { lw: 0 }); });
};
function voxel(x, y, s, col) { const d = s * 0.32, sh = (k, f) => `hsl(${col[0]},${col[1]}%,${col[2] * f}%)`;
  c.lineWidth = 3; c.strokeStyle = OL; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + d, y - d); c.lineTo(x + s + d, y - d); c.lineTo(x + s, y); c.closePath(); c.fillStyle = sh(0, 1.25); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x + s, y); c.lineTo(x + s + d, y - d); c.lineTo(x + s + d, y + s - d); c.lineTo(x + s, y + s); c.closePath(); c.fillStyle = sh(0, 0.7); c.fill(); c.stroke();
  c.fillStyle = sh(0, 1); c.fillRect(x, y, s, s); c.strokeRect(x, y, s, s);
  c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x + s * 0.15, y + s * 0.15, s * 0.25, s * 0.25); }
const REPKA = ['..G.G..', '...GG..', '..PPP..', '.PPPPP.', '.YYYYY.', '..YYY..', '...Y...'], VCOL = { G: [125, 55, 42], P: [285, 50, 45], Y: [50, 70, 72] };
SCR.h8 = t => {
  const L = LINE.h8, pB = wt('h8', 'ссылке') - 0.1, pC = wt('h8', 'следующем') - 0.1;
  if (t < pB) {
    bgGrid(t, '#2a0f3a', '#12061c', 'rgba(255,200,80,0.10)');
    tx('ВАЖНО: НУЖНА МОДЕЛЬ', SW / 2, 110, 54, '#fff', { at: L.t0 + 0.05 });
    const g = c.createLinearGradient(0, -80, 0, 80); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffc928'); g.addColorStop(1, '#ff8a1f');
    tx('OPUS 5.5', SW / 2, 290, 176, g, { at: wt('h8', 'opus'), stamp: true, lw: 26 });
    stampBox('НЕ НИЖЕ!', SW / 2, 480, 66, '#ff2d55', wt('h8', 'opus') + 0.55, 0.05);
  } else if (t < pC) {
    bgGrid(t, '#0f2a1f', '#06140e', 'rgba(80,255,160,0.10)');
    tx('СКИЛЛ «ЙЕТИ»', SW / 2, 100, 66, '#fff', { at: pB + 0.1 });
    tx('ССЫЛКА В ОПИСАНИИ', SW / 2, 220, fitSize('ССЫЛКА В ОПИСАНИИ', 76, SW - 60), '#ffd400', { at: pB + 0.3 });
    popIn(pB + 0.5, SW / 2, 420, () => { const b = 18 * Math.abs(Math.sin(t * 6)); c.save(); c.translate(SW / 2, 400 + b);
      c.beginPath(); c.moveTo(-50, -110); c.lineTo(50, -110); c.lineTo(50, 0); c.lineTo(110, 0); c.lineTo(0, 110); c.lineTo(-110, 0); c.lineTo(-50, 0); c.closePath();
      c.fillStyle = '#fff'; c.fill(); c.lineWidth = 10; c.strokeStyle = OL; c.stroke(); c.restore(); });
  } else {
    bgGrid(t, '#0d2440', '#061020', 'rgba(120,255,120,0.10)');
    tx('В СЛЕДУЮЩЕМ ВЫПУСКЕ', SW / 2, 62, 50, '#7df9ff', { at: pC + 0.08 });
    const s = 44, x0 = SW / 2 - 3.5 * s, y0 = 130 + 6 * Math.sin(t * 2.2); let k = 0;
    for (let r = REPKA.length - 1; r >= 0; r--) for (let col = 0; col < 7; col++) { const ch = REPKA[r][col]; if (ch === '.') continue;
      const at = pC + 0.15 + 0.035 * k++, p = prog(t, at, at + 0.22); if (p <= 0) continue;
      c.save(); c.globalAlpha = p; voxel(x0 + col * s, y0 + r * s - 140 * (1 - ease(p)), s, VCOL[ch]); c.restore(); }
    tx('«РЕПКА» × КУБИЧЕСКИЙ МИР', SW / 2, 535, fitSize('«РЕПКА» × КУБИЧЕСКИЙ МИР', 60, SW - 50), '#ffd400', { at: pC + 0.9 });
  }
};
SCR.out = t => {
  bgGrid(t, '#3a0b1a', '#14040a', 'rgba(255,80,120,0.10)');
  const press = OUT_T + 1.05, on = T >= press, k = 1 - 0.08 * Math.sin(Math.PI * prog(t, press - 0.08, press + 0.1));
  popIn(OUT_T + 0.15, SW / 2 - 60, 250, () => { c.save(); c.translate(SW / 2 - 60, 250); c.scale(k, k); box(-330, -72, 660, 144, 72, on ? '#3a3a4e' : '#ff2d3c', 8);
    tx(on ? 'ВЫ ПОДПИСАНЫ ✓' : 'ПОДПИСАТЬСЯ', 0, 2, on ? 54 : 64, '#fff', { lw: 0 }); c.restore(); });
  popIn(OUT_T + 0.3, SW - 110, 250, () => { const r = on ? 0.45 * Math.sin((t - press) * 26) * Math.exp(-(t - press) * 2.5) : 0; c.save(); c.translate(SW - 110, 210); c.rotate(r);
    c.beginPath(); c.moveTo(-46, 80); c.quadraticCurveTo(-42, -10, 0, -14); c.quadraticCurveTo(42, -10, 46, 80); c.closePath(); c.fillStyle = '#ffd400'; c.fill(); c.lineWidth = 7; c.strokeStyle = OL; c.stroke();
    c.beginPath(); c.arc(0, 92, 14, 0, 7); c.fill(); c.stroke(); c.restore(); });
  tx('ДО ВСТРЕЧИ В ЭФИРЕ!', SW / 2, 470, 60, '#ffd400', { at: OUT_T + 0.5 });
};
function drawScreen(t) {
  const sc = sceneAt(t), k = ease(prog(t, sc.t0, sc.t0 + 0.28));
  c.save(); rr(SX, SY, SW, SH, 20); c.clip(); c.translate(SX, SY);
  if (k < 1 && sc.t0 > 0) {
    SCR[sceneAt(sc.t0 - 0.001).id](t); c.save(); c.beginPath(); c.rect(0, 0, SW * k, SH); c.clip(); SCR[sc.id](t); c.restore();
    c.fillStyle = '#fff'; c.shadowColor = '#7df9ff'; c.shadowBlur = 30; c.fillRect(SW * k - 5, 0, 10, SH); c.shadowBlur = 0;
  } else SCR[sc.id](t);
  c.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = 0; y < SH; y += 4) c.fillRect(0, y, SW, 1);
  const g = c.createLinearGradient(0, 0, SW, SH); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  c.restore();
}
const GLOW = { pre: '#ffffff', h1: '#7a4dff', h2: '#3ec1ff', h3: '#35d0ff', h4: '#8a4dff', h5: '#ff7a1a', h6: '#38e08a', h7: '#3ec1ff', h8: '#ffcc33', out: '#ff3b5c' };

// ---------- студия
const BG = document.createElement('canvas'); BG.width = W; BG.height = H;
const PIPE = [[1050, 1920], [1050, 1130], [960, 1130], [960, 850]];
function initBG() {
  const g = BG.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2b2350'); gr.addColorStop(1, '#171228'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let r = 0; r * 64 < H; r++) for (let k = -1; k * 150 < W; k++) { const x = k * 150 + (r % 2) * 75, y = r * 64;
    g.fillStyle = `rgba(255,255,255,${0.02 + 0.05 * hash(r * 31 + k)})`; g.fillRect(x + 3, y + 3, 144, 58); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 5; g.strokeRect(x + 3, y + 3, 144, 58); }
  const sp = g.createRadialGradient(HX, 1420, 50, HX, 1420, 700); sp.addColorStop(0, 'rgba(255,190,120,0.22)'); sp.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = sp; g.fillRect(0, 0, W, H);
  const pipe = (pts, w = 56) => { g.lineCap = 'butt'; g.lineJoin = 'round'; for (const [lw, col] of [[w + 12, OL], [w, '#2fa36b'], [w * 0.22, 'rgba(255,255,255,0.28)']]) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); }
    pts.forEach(([x, y]) => { g.fillStyle = '#24865a'; g.strokeStyle = OL; g.lineWidth = 6; g.beginPath(); g.roundRect(x - w * 0.68, y - w * 0.68, w * 1.36, w * 1.36, 10); g.fill(); g.stroke(); }); };
  pipe([[-40, 1130], [1120, 1130]]); pipe([[30, 860], [30, 1960]]); pipe(PIPE);
  g.save(); g.translate(200, 1130); g.strokeStyle = OL; g.lineWidth = 22; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke(); g.strokeStyle = '#e8384f'; g.lineWidth = 12; g.stroke();
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.fillStyle = '#e8384f'; g.fillRect(-4, -44, 8, 88); } g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fillStyle = OL; g.fill(); g.restore();
}
function drawFlow(t) {
  const seg = PIPE.slice(1).map((p, i) => Math.hypot(p[0] - PIPE[i][0], p[1] - PIPE[i][1])), tot = seg.reduce((a, b) => a + b);
  for (const L of TL) { const p = prog(t, L.t0 - 0.62, L.t0 - 0.14); if (p <= 0 || p >= 1) continue;
    let d = ease(p) * tot, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
    const k = d / seg[i], x = lerp(PIPE[i][0], PIPE[i + 1][0], k), y = lerp(PIPE[i][1], PIPE[i + 1][1], k), g = c.createRadialGradient(x, y, 2, x, y, 60);
    g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(0.3, 'rgba(255,220,80,0.8)'); g.addColorStop(1, 'rgba(255,200,60,0)'); c.fillStyle = g; c.fillRect(x - 60, y - 60, 120, 120); }
}
function drawGauge(t) {
  let l = 0; for (let k = 0; k < 8; k++) l += lipAt(t - k * 0.04) / 8;
  const x = 860, y = 1062; c.beginPath(); c.arc(x, y, 40, 0, 7); c.fillStyle = '#f4f1e8'; c.fill(); c.lineWidth = 8; c.strokeStyle = OL; c.stroke();
  c.fillStyle = '#e8384f'; c.beginPath(); c.arc(x, y, 30, -0.6, 0.2); c.lineTo(x, y); c.fill();
  const a = -2.6 + 2.4 * (0.15 + 0.85 * l); c.strokeStyle = OL; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); c.stroke();
  c.fillStyle = '#5a5a6e'; c.fillRect(x - 10, y + 38, 20, 30);
}
function drawMonitor(t) {
  const col = GLOW[sceneAt(t).id], g = c.createRadialGradient(540, 525, 200, 540, 525, 720); g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, W, 1250);
  box(40, 200, 1000, 650, 36, '#151522', 8); rr(50, 210, 980, 630, 30); c.lineWidth = 4; c.strokeStyle = '#33334d'; c.stroke();
  drawScreen(t);
  c.beginPath(); c.arc(540, 838, 5, 0, 7); c.fillStyle = Math.floor(t * 2) % 2 ? '#ff3b4a' : '#5a1a22'; c.fill();
}
function drawTop(t) {
  box(40, 70, 262, 76, 38, '#e8253b', 6); c.beginPath(); c.arc(84, 108, 13, 0, 7); c.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * (Math.floor(t * 2) % 2)})`; c.fill();
  tx('В ЭФИРЕ', 186, 109, 38, '#fff', { lw: 0 });
  box(W - 330, 70, 290, 76, 38, 'rgba(10,8,24,0.75)', 4, 'rgba(255,255,255,0.3)');
  c.save(); c.translate(W - 282, 108); c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(0, -24, 26, 0); c.quadraticCurveTo(0, 24, -26, 0); c.fillStyle = '#fff'; c.fill();
  c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fillStyle = OL; c.fill(); c.restore();
  const n = Math.floor(1204 + 11276 * Math.pow(t / DUR, 0.8) + 7 * hash(Math.floor(t * 4)));
  tx(n.toLocaleString('ru-RU'), W - 70, 109, 38, '#fff', { lw: 0, align: 'right' });
}
function drawReactions(t) {
  for (let k = 0; k < DUR / 0.8; k++) { const t0 = k * 0.8 + hash(k) * 0.5, p = (t - t0) / 2.6; if (p < 0 || p > 1) continue;
    const x = 985 + 26 * Math.sin(p * 7 + k), y = 1720 - p * 560, s = 0.6 + 0.5 * hash(k + 7), col = ['#ff3b5c', '#ffd400', '#ff7a1a', '#7df9ff'][k % 4];
    c.save(); c.globalAlpha = Math.min(1, p * 6) * (1 - p); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 18); c.bezierCurveTo(-34, -6, -18, -34, 0, -16); c.bezierCurveTo(18, -34, 34, -6, 0, 18);
    c.fillStyle = col; c.fill(); c.lineWidth = 5; c.strokeStyle = OL; c.stroke(); c.restore(); }
}

// ---------- ведущий: сантехник Гоша (свой персонаж)
const SL = [325, 1590], SR = [755, 1590];
const REST = { L: { e: [300, 1700], h: [350, 1752], f: 'fist' }, R: { e: [780, 1700], h: [730, 1752], f: 'fist' } };
const POSES = {
  rest: REST,
  wave: { L: REST.L, R: { e: [870, 1500], h: [880, 1290], f: 'open', wave: 1 } },
  open: { L: { e: [230, 1600], h: [190, 1440], f: 'open' }, R: { e: [850, 1600], h: [890, 1440], f: 'open' } },
  pointUp: { L: { e: [220, 1470], h: [250, 1250], f: 'point' }, R: REST.R },
  one: { L: REST.L, R: { e: [860, 1520], h: [845, 1310], f: 'one' } },
  two: { L: REST.L, R: { e: [860, 1520], h: [845, 1310], f: 'two' } },
  type: { L: { e: [300, 1720], h: [430, 1762], f: 'fist', tap: 0 }, R: { e: [780, 1720], h: [650, 1762], f: 'fist', tap: 1 } },
  thumb: { L: REST.L, R: { e: [870, 1540], h: [850, 1360], f: 'thumb' } },
  present: { L: { e: [250, 1640], h: [170, 1520], f: 'open' }, R: { e: [830, 1640], h: [910, 1520], f: 'open' } },
  pointDown: { L: REST.L, R: { e: [890, 1620], h: [935, 1795], f: 'point' } },
};
let PK = [];
function poseKeys() {
  PK = [[0, 'wave'], [LINE.h1.t0, 'open'], [LINE.h2.t0, 'pointUp'], [LINE.h3.t0, 'one'], [LINE.h4.t0, 'two'], [wt('h4', 'пишешь'), 'type'], [LINE.h5.t0, 'open'],
    [LINE.h6.t0, 'thumb'], [LINE.h7.t0, 'present'], [LINE.h8.t0, 'one'], [wt('h8', 'ссылке') - 0.2, 'pointDown'], [wt('h8', 'следующем'), 'present'], [OUT_T, 'wave']];
}
function poseAt(t) {
  let i = 0; while (i + 1 < PK.length && t >= PK[i + 1][0]) i++;
  const cur = POSES[PK[i][1]], prev = POSES[PK[Math.max(0, i - 1)][1]], m = i ? ease(prog(t, PK[i][0], PK[i][0] + 0.28)) : 1, out = { name: PK[i][1] };
  for (const s of ['L', 'R']) { const a = prev[s], b = cur[s], P = { e: [lerp(a.e[0], b.e[0], m), lerp(a.e[1], b.e[1], m)], h: [lerp(a.h[0], b.h[0], m), lerp(a.h[1], b.h[1], m)], f: m < 0.5 ? a.f : b.f, rot: 0 };
    if (b.wave) { P.h[0] += 34 * Math.sin(t * 9) * m; P.rot = 0.3 * Math.sin(t * 9) * m; }
    if (b.tap !== undefined) P.h[1] -= 12 * Math.abs(Math.sin(t * 13 + b.tap * 1.6)) * m;
    if (b.f === 'open' && !b.wave) P.h[1] -= 10 * lipAt(t) * m;
    out[s] = P; }
  return out;
}
function glove(x, y, f, ang, side) {
  c.save(); c.translate(x, y); c.rotate(ang + Math.PI / 2);
  box(-36, 24, 72, 34, 12, '#fff', 6);
  const F = { open: [[-0.5, 44], [-0.17, 52], [0.17, 52], [0.5, 44], [side * 1.3, 36]], one: [[0, 64], [side * 1.1, 28]], point: [[0, 64], [side * 1.1, 28]],
    two: [[-0.24, 60], [0.24, 60], [side * 1.1, 28]], thumb: [[0, 50]], fist: [[side * 1.2, 24]] }[f];
  for (const [lw, col] of [[38, OL], [26, '#fff']]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; for (const [a, l] of F) { c.beginPath(); c.moveTo(0, -8); c.lineTo(Math.sin(a) * (l + 26), -Math.cos(a) * (l + 26) - 8); c.stroke(); } }
  c.beginPath(); c.arc(0, 0, 44, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 6; c.strokeStyle = OL; c.stroke();
  if (f !== 'open') { c.lineWidth = 4; c.beginPath(); for (const k of [-14, 4]) { c.moveTo(-26, k); c.quadraticCurveTo(0, k - 8, 26, k); } c.stroke(); }
  c.restore();
}
function drawArm(S, P, side) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [lw, col] of [[86, OL], [72, '#f2b631']]) { c.beginPath(); c.moveTo(S[0], S[1]); c.quadraticCurveTo(P.e[0], P.e[1], P.h[0], P.h[1]); c.lineWidth = lw; c.strokeStyle = col; c.stroke(); }
  const ang = P.f === 'point' ? Math.atan2(P.h[1] - P.e[1], P.h[0] - P.e[0]) : -Math.PI / 2 + side * 0.12 + P.rot;
  glove(P.h[0], P.h[1], P.f, ang, side);
}
function ell(x, y, rx, ry, fill, lw = 7) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = OL; c.stroke(); } }
function drawHost(t, pose) {
  const lip = lipAt(t), SKIN = '#f7c49c';
  box(HX - 62, HY + 120, 124, 140, 30, SKIN, 7);
  c.beginPath(); c.moveTo(HX - 255, 1930); c.lineTo(HX - 255, 1670); c.quadraticCurveTo(HX - 248, 1592, HX - 160, 1576); c.lineTo(HX + 160, 1576); c.quadraticCurveTo(HX + 248, 1592, HX + 255, 1670); c.lineTo(HX + 255, 1930); c.closePath();
  c.fillStyle = '#f2b631'; c.fill(); c.lineWidth = 8; c.strokeStyle = OL; c.stroke();
  for (const s of [-1, 1]) for (const [lw, col] of [[56, OL], [44, '#1f9a92']]) { c.beginPath(); c.moveTo(HX + s * 118, 1690); c.lineTo(HX + s * 168, 1580); c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'butt'; c.stroke(); }
  box(HX - 152, 1660, 304, 300, 30, '#1f9a92', 8); box(HX - 62, 1716, 124, 80, 14, '#1a837c', 5);
  for (const s of [-1, 1]) { c.beginPath(); c.arc(HX + s * 118, 1692, 17, 0, 7); c.fillStyle = '#ffd400'; c.fill(); c.lineWidth = 5; c.strokeStyle = OL; c.stroke(); }
  // голова: покачивание, кивок в такт речи
  const look = pose.name === 'pointUp' ? [-10, -14] : pose.name === 'pointDown' ? [9, 13] : [(hash(Math.floor(t / 1.4)) - 0.5) * 10, (hash(Math.floor(t / 1.4) + 9) - 0.5) * 6];
  c.save(); c.translate(HX, HY + 175); c.rotate(0.03 * Math.sin(t * 1.1) + 0.015 * Math.sin(t * 2.9) + (pose.name === 'pointUp' ? -0.05 : 0)); c.translate(-HX, -HY - 175 - 6 * lip + 3 * Math.sin(t * 2));
  for (const s of [-1, 1]) { ell(HX + s * 176, HY + 18, 32, 46, SKIN); ell(HX + s * 178, HY + 18, 14, 24, '#e8a07e', 0); }
  ell(HX, HY, 175, 185, SKIN);
  for (const s of [-1, 1]) ell(HX + s * 156, HY - 48, 28, 54, '#4a2a12', 0);
  c.beginPath(); c.ellipse(HX, HY - 98, 186, 132, 0, Math.PI, 2 * Math.PI); c.closePath(); c.fillStyle = '#ff8a1f'; c.fill(); c.lineWidth = 8; c.strokeStyle = OL; c.stroke();
  c.beginPath(); c.ellipse(HX - 60, HY - 170, 60, 26, -0.4, 0, 7); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fill();
  ell(HX, HY - 96, 204, 36, '#d9650a', 8);
  ell(HX, HY - 160, 50, 46, '#fff', 6);
  c.save(); c.translate(HX, HY - 160); c.rotate(-0.75); c.fillStyle = '#1f9a92'; rr(-9, -10, 18, 44, 8); c.fill(); c.beginPath(); c.arc(0, -20, 19, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(-7, -42, 14, 20); c.restore();
  const bt = (t + 0.7) % 3.3, bl = bt < 0.14 ? Math.sin(bt / 0.14 * Math.PI) : 0;
  for (const s of [-1, 1]) {
    const ex = HX + s * 62, ey = HY - 6; c.save(); c.beginPath(); c.ellipse(ex, ey, 36, 48 * (1 - 0.92 * bl), 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.clip();
    c.beginPath(); c.arc(ex + look[0], ey + look[1] + 4, 22, 0, 7); c.fillStyle = '#2a9d8f'; c.fill(); c.beginPath(); c.arc(ex + look[0], ey + look[1] + 4, 12, 0, 7); c.fillStyle = '#111'; c.fill();
    c.beginPath(); c.arc(ex + look[0] - 7, ey + look[1] - 4, 6, 0, 7); c.fillStyle = '#fff'; c.fill(); c.restore();
    c.beginPath(); c.ellipse(ex, ey, 36, 48 * (1 - 0.92 * bl), 0, 0, 7); c.lineWidth = 6; c.strokeStyle = OL; c.stroke();
    const br = 8 * lip + 4 * Math.sin(t * 1.7); c.beginPath(); c.moveTo(HX + s * 26, HY - 66 - br); c.quadraticCurveTo(HX + s * 64, HY - 92 - br, HX + s * 104, HY - 74 - br * 0.6);
    c.lineWidth = 20; c.strokeStyle = '#4a2a12'; c.lineCap = 'round'; c.stroke();
  }
  for (const s of [-1, 1]) ell(HX + s * 112, HY + 66, 30, 22, 'rgba(255,110,110,0.32)', 0);
  // рот (под усами)
  const my = HY + 128, rx = 46 + 10 * lip, ry = 6 + 40 * lip;
  c.save(); c.beginPath(); c.ellipse(HX, my, rx, ry, 0, 0, 7); c.fillStyle = '#5a1020'; c.fill(); c.clip(); ell(HX, my + ry * 0.8, rx * 0.7, ry * 0.6, '#e0607a', 0); c.fillStyle = '#fff'; c.fillRect(HX - rx, my - ry, rx * 2, ry * 0.32); c.restore();
  c.beginPath(); c.ellipse(HX, my, rx, ry, 0, 0, 7); c.lineWidth = 6; c.strokeStyle = OL; c.stroke();
  ell(HX, HY + 50, 58, 48, '#f4a07e'); ell(HX - 18, HY + 32, 15, 10, 'rgba(255,255,255,0.55)', 0);
  const MU = [[18, 0, 32], [54, 5, 32], [90, 13, 28], [122, 27, 22]], mlift = -4 * lip;
  for (const [lw, col] of [[10, OL], [0, '#5a3418']]) for (const s of [-1, 1]) for (const [dx, dy, r] of MU) {
    c.beginPath(); c.arc(HX + s * dx, HY + 92 + dy + mlift, r + lw / 2, 0, 7); c.fillStyle = col; c.fill(); }
  c.restore();
}
function drawDesk(t) {
  const g = c.createLinearGradient(0, 1770, 0, H); g.addColorStop(0, '#4a3560'); g.addColorStop(1, '#22182f'); c.fillStyle = g; c.fillRect(0, 1772, W, H - 1772);
  box(-10, 1758, W + 20, 28, 14, '#6b5290', 6);
  box(HX - 215, 1816, 430, 70, 16, '#ffd400', 6); tx('САНТЕХНИК ГОША', HX, 1852, 36, OL, { lw: 0 });
  c.fillStyle = '#2b2b38'; c.fillRect(930, 1600, 14, 170); ell(937, 1772, 52, 12, '#2b2b38', 5);
  c.save(); c.translate(937, 1585); c.rotate(-0.45); box(-30, -84, 60, 116, 30, '#2b2b38', 7);
  c.strokeStyle = '#55556a'; c.lineWidth = 3; for (let k = -70; k < -10; k += 12) { c.beginPath(); c.moveTo(-22, k); c.lineTo(22, k); c.stroke(); } c.restore();
}

// ---------- субтитры: по 2–4 слова, текущее слово жёлтое (время слова ~ доля символов в реплике)
const CAPS = TL.map(L => { const ws = L.words;
  const pages = []; let cur = [], len = 0;
  for (const x of ws) { const last = cur[cur.length - 1]; if (cur.length && (len + x.w.length > 22 || (/[.:!?,]$/.test(last.w) && len > 8))) { const carry = last.w.length <= 2 && cur.length > 1 ? [cur.pop()] : []; pages.push(cur); cur = carry; len = carry.reduce((a, w) => a + w.w.length + 1, 0); } cur.push(x); len += x.w.length + 1; }
  if (cur.length) pages.push(cur); return { L, pages }; });
function drawCaps(t) {
  const Y = 962;
  for (const { L, pages } of CAPS) { if (t < L.t0 || t > L.t1 + 0.3) continue;
    let pg = pages[0]; for (const p of pages) if (t >= p[0].t) pg = p;
    const str = pg.map(x => x.w).join(' '), size = fitSize(str, 70, 980), k = lerp(0.82, 1, back(prog(t, pg[0].t, pg[0].t + 0.16)));
    c.font = FONT(size); const sp = c.measureText(' ').width + size * 0.14; let x = W / 2 - (c.measureText(str).width + (pg.length - 1) * size * 0.14) / 2, cur = 0; pg.forEach((w, i) => { if (t >= w.t) cur = i; });
    c.save(); c.translate(W / 2, Y); c.scale(k, k); c.translate(-W / 2, -Y);
    pg.forEach((w, i) => { c.font = FONT(size); const ww = c.measureText(w.w).width; tx(w.w, x + ww / 2, Y, size, i === cur ? '#ffd400' : '#fff', { s: i === cur ? 1.07 : 1, lw: size * 0.24 }); x += ww + sp; });
    c.restore(); }
}

// ---------- события звука и тряски
const EV = [], SHAKES = [];
const ev = (t, type, x = {}) => EV.push({ t: +t.toFixed(3), type, ...x }), stamp = t => { ev(t, 'stamp'); SHAKES.push({ t, a: 12 }); };
function initEvents() {
  ev(0.05, 'title');
  for (const L of TL) ev(L.t0 - 0.62, 'flow'), ev(L.t0 - 0.12, 'title');
  ev(OUT_T - 0.05, 'title');
  for (const w of ['мультик', 'уровня', 'любой']) ev(wt('h1', w), 'badge'); stamp(wt('h1', 'одной'));
  const h2 = LINE.h2; for (let k = 1; k < 5; k++) ev(h2.t0 + k * h2.d / 5, 'slamS');
  ev(wt('h2', 'нарисовал'), 'badge'); stamp(wt('h2', 'claude'));
  ev(LINE.h3.t0 + 0.05, 'badge'); ev(wt('h3', 'скилл'), 'badge'); for (const w of ['раскадровка', 'варианты', 'обязательная']) { ev(wt('h3', w), 'badge'); ev(wt('h3', w) + 0.45, 'glint'); }
  ev(LINE.h4.t0 + 0.05, 'badge'); ev(wt('h4', 'мой'), 'badge');
  const ta = wt('h4', 'пишешь'), tb = LINE.h4.t1 - 0.45, N = 40; for (let i = 0; i < N; i++) ev(ta + (tb - ta) * i / N, 'crumb', { v: 0.55 + 0.45 * hash(i) }); ev(tb + 0.2, 'glint');
  for (const w of ['мир', 'живую', 'голоса', 'музыку']) ev(wt('h5', w), 'badge');
  const h6 = LINE.h6.t0; ev(h6 + 0.25, 'rev'); ev(h6 + 0.3 + 1.45 * 2.5 / 4, 'pop'); ev(h6 + 0.3 + 1.45 * 1.5 / 4, 'pop'); ev(h6 + 2.1, 'glint');
  ev(wt('h7', 'два'), 'badge'); ev(wt('h7', 'два') + 0.12, 'badge'); for (let i = 0; i < 8; i++) ev(wt('h7', 'восемь') + 0.07 * i, 'crumb', { v: 1 }); ev(wt('h7', 'субтитры'), 'badge');
  stamp(wt('h8', 'opus')); stamp(wt('h8', 'opus') + 0.55); ev(wt('h8', 'ссылке'), 'badge'); ev(wt('h8', 'ссылке') + 0.4, 'pop');
  const pC = wt('h8', 'следующем') - 0.1; ev(pC + 0.08, 'badge'); for (let k = 0; k < 19; k += 3) ev(pC + 0.15 + 0.035 * k + 0.2, 'land'); ev(pC + 0.9, 'glint');
  ev(OUT_T + 0.15, 'badge'); stamp(OUT_T + 1.05); ev(OUT_T + 1.08, 'glint'); ev(OUT_T + 0.5, 'badge');
}
function camAt(t) {
  const L = lineAt(t); let z = 1, dx = 0, dy = 0;
  if (L) { const u = t - L.t0; z += 0.022 * ease(prog(t, L.t0, L.t1)) + (u > 0 ? 0.03 * Math.exp(-u * 7) : 0); }
  for (const s of SHAKES) { const u = t - s.t; if (u > 0 && u < 0.5) { const a = s.a * Math.exp(-u * 12); dx += a * Math.sin(u * 83); dy += a * Math.cos(u * 61); } }
  return { z, dx, dy };
}

// ---------- кадр
function renderAt(t) {
  T = t; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none';
  const cam = camAt(t), pose = poseAt(t);
  c.translate(540 + cam.dx, 1000 + cam.dy); c.scale(cam.z, cam.z); c.translate(-540, -1000);
  c.drawImage(BG, 0, 0); drawFlow(t); drawGauge(t); drawMonitor(t);
  drawHost(t, pose); drawDesk(t);
  drawArm(SL, pose.L, -1); drawArm(SR, pose.R, 1);
  drawReactions(t); drawTop(t);
  c.setTransform(1, 0, 0, 1, 0, 0);
  drawCaps(t);
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,0,20,0.4)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  const f = Math.min(prog(t, 0, 0.25), 1 - prog(t, DUR - 0.4, DUR)); if (f < 1) { c.fillStyle = `rgba(0,0,0,${1 - f})`; c.fillRect(0, 0, W, H); }
}
function getEvents() { return { events: EV.slice().sort((a, b) => a.t - b.t), dur: DUR }; }

const IMG = {}, NAMES = [];
for (let k = 1; k <= 5; k++) for (let i = 1; i <= 36; i++) NAMES.push(`c${k}_${String(i).padStart(2, '0')}`);
for (let i = 1; i <= 8; i++) NAMES.push('s' + i, 'r' + i);
Promise.all([document.fonts.load(FONT(60)), document.fonts.load(MONO(40)),
  ...NAMES.map(n => new Promise((res, rej) => { const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = () => rej(new Error('img ' + n)); im.src = `img/${n}.jpg`; }))
]).then(() => { initBG(); poseKeys(); initEvents(); window.READY = true; window.dispatchEvent(new Event('kolobok-ready')); });
