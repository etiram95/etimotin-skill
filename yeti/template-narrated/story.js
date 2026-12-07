// Dam Break: 7 Days Trapped Inside a Water Tower — scenes + shot list (see STORYBOARD.md)
const PARTS = [[0, DUR]];
const MUD = '#5E4E36', MUD2 = '#3E3424', BRICK = '#8A4A35';
const T0 = id => LINE[id].t0 - .12;                       // shot starts slightly before its line

// ---------- shared pieces
function sky(night, t) {
  const g = c.createLinearGradient(0, 0, 0, 1080);
  if (night) { g.addColorStop(0, '#070A12'); g.addColorStop(.6, NIGHT.bg1); g.addColorStop(1, '#1B2438'); }
  else { g.addColorStop(0, '#C9CCBD'); g.addColorStop(.7, DAY.sky2); g.addColorStop(1, '#9AAAA8'); }
  c.fillStyle = g; c.fillRect(-200, -100, 2320, 1300);
  if (night) { c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 70; i++) { const x = hash(i) * 2200 - 140, y = hash(i + 99) * 420, r = .8 + hash(i + 7) * 1.4; c.globalAlpha = .3 + .5 * Math.abs(Math.sin(t * .7 + i)); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } c.globalAlpha = 1; }
}
function water(y, t, x0 = -200, x1 = 2120, col = MUD, night = true) {
  const g = c.createLinearGradient(0, y, 0, 1100); g.addColorStop(0, col); g.addColorStop(1, MUD2);
  c.beginPath(); c.moveTo(x0, 1200); for (let x = x0; x <= x1; x += 20) c.lineTo(x, y + Math.sin(x * .012 + t * 1.6) * 5 + Math.sin(x * .031 - t * 2.3) * 2.5); c.lineTo(x1, 1200); c.closePath();
  c.fillStyle = g; c.fill();
  c.strokeStyle = night ? 'rgba(255,200,140,.18)' : 'rgba(255,255,255,.25)'; c.lineWidth = 3;
  for (let i = 0; i < 26; i++) { const xx = x0 + ((hash(i) * (x1 - x0) + t * (20 + hash(i + 3) * 30)) % (x1 - x0)), yy = y + 14 + hash(i + 5) * 300; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 40 + hash(i) * 60, yy); c.stroke(); }
}
const HOUSES = Array.from({ length: 26 }, (_, i) => ({ x: -120 + i * 86 + hash(i) * 30, w: 70 + hash(i + 1) * 40, h: 70 + hash(i + 2) * 90, roof: hash(i + 3) > .45 }));
function town(base, t, night, lit = .5) {
  c.fillStyle = night ? '#1A2233' : '#7D8B84'; c.beginPath(); c.moveTo(-200, base - 120); for (let x = -200; x <= 2120; x += 60) c.lineTo(x, base - 150 - Math.sin(x * .004) * 60 - Math.sin(x * .011) * 25); c.lineTo(2120, base); c.lineTo(-200, base); c.fill(); // hills
  for (const [i, h] of HOUSES.entries()) {
    const col = night ? mix('#2A3346', '#202838', hash(i)) : mix('#B9B39C', '#A2A08A', hash(i));
    c.fillStyle = col; c.fillRect(h.x, base - h.h, h.w, h.h);
    if (h.roof) poly([[h.x - 6, base - h.h], [h.x + h.w / 2, base - h.h - 34], [h.x + h.w + 6, base - h.h]], night ? '#161C2A' : '#8E5A4A');
    for (let k = 0; k < 3; k++) { const wx = h.x + 12 + k * 22, wy = base - h.h + 22; if (wx > h.x + h.w - 14) break; const on = night && hash(i * 7 + k) < lit; c.fillStyle = on ? NIGHT.warm : (night ? '#141A26' : '#6E7A78'); c.fillRect(wx, wy, 12, 16); if (on) { c.fillStyle = 'rgba(255,184,77,.12)'; c.fillRect(wx - 6, wy - 6, 24, 28); } }
  }
}
// brick water tower: x centre, base y, s = px per metre/16. o: {night, tarp, flash, glow}
function tower(x, base, s, t, o = {}) {
  const m = 16 * s, bw = 150 * s, tw = 230 * s, night = o.night;
  const body = night ? '#5A3328' : BRICK, ln = shade(body, .5);
  const g = c.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0); g.addColorStop(0, shade(body, .25)); g.addColorStop(.55, body); g.addColorStop(1, tint(body, night ? .05 : .15));
  c.fillStyle = g; c.fillRect(x - bw / 2, base - 28 * m, bw, 28 * m); c.strokeStyle = ln; c.lineWidth = 2.5; c.strokeRect(x - bw / 2, base - 28 * m, bw, 28 * m);
  c.strokeStyle = alpha(shade(body, .4), .35); c.lineWidth = 1.5; for (let yy = base - 8; yy > base - 28 * m; yy -= 9 * s) { c.beginPath(); c.moveTo(x - bw / 2, yy); c.lineTo(x + bw / 2, yy); c.stroke(); }
  if (night) { c.strokeStyle = 'rgba(255,200,140,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + bw / 2 - 2, base); c.lineTo(x + bw / 2 - 2, base - 28 * m); c.stroke(); }
  for (let k = 1; k <= 6; k++) { const wy = base - k * 4 * m - 1.6 * m, wx = x + (k % 2 ? -.18 : .18) * bw; rr(wx - 9 * s, wy - 18 * s, 18 * s, 34 * s, 9 * s); c.fillStyle = o.glow && k === 5 ? NIGHT.warm : '#1A1410'; c.fill(); }
  // tank
  const ty = base - 28 * m; const tg = c.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0); tg.addColorStop(0, night ? '#2E3440' : '#6B7378'); tg.addColorStop(.6, night ? '#454D5C' : '#8D969B'); tg.addColorStop(1, night ? '#3A4150' : '#A3AAAE');
  c.fillStyle = tg; c.fillRect(x - tw / 2, ty - 4 * m, tw, 4 * m); c.strokeStyle = night ? '#1C2028' : '#4F565A'; c.strokeRect(x - tw / 2, ty - 4 * m, tw, 4 * m);
  for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x - tw / 2 + k * tw / 6, ty - 4 * m); c.lineTo(x - tw / 2 + k * tw / 6, ty); c.stroke(); }
  poly([[x - tw / 2 - 10 * s, ty - 4 * m], [x, ty - 6.6 * m], [x + tw / 2 + 10 * s, ty - 4 * m]], night ? '#262B35' : '#5A6266', night ? '#14171D' : '#3C4246');
  const top = [x + tw * .18, ty - 2 * m];
  rr(top[0] - 14 * s, top[1] - 18 * s, 28 * s, 30 * s, 6 * s); c.fillStyle = o.glow ? NIGHT.warm : '#14110E'; c.fill();
  if (o.tarp) { const sw = Math.sin(t * 1.3) * 6 * s; poly([[top[0] - 16 * s, top[1] + 10 * s], [top[0] + 18 * s, top[1] + 10 * s], [top[0] + 26 * s + sw, top[1] + 150 * s], [top[0] - 10 * s + sw, top[1] + 160 * s]], '#E8742A', '#9A4A1A', 2); }
  if (o.flash) { const ph = (t * 1.6) % 3.2, on = ph < 2 && (ph % .66) < .36; if (on) { const fg = c.createRadialGradient(top[0], top[1], 2, top[0], top[1], 160 * s); fg.addColorStop(0, 'rgba(255,245,210,1)'); fg.addColorStop(.15, 'rgba(255,236,170,.7)'); fg.addColorStop(1, 'rgba(255,236,170,0)'); c.fillStyle = fg; c.beginPath(); c.arc(top[0], top[1], 160 * s, 0, TAU); c.fill(); } }
  return top;
}
function heli(x, y, s, t, dir = 1) {
  c.save(); c.translate(x, y); c.scale(s * dir, s); c.fillStyle = '#2A3036';
  ell(0, 0, 46, 22, '#2A3036'); c.fillRect(30, -6, 70, 10); c.fillRect(92, -18, 8, 24); c.fillRect(-20, 20, 50, 4);
  ell(-18, -4, 18, 12, 'rgba(140,180,200,.8)');
  c.fillStyle = 'rgba(42,48,54,.6)'; const r = 90 * Math.abs(Math.cos(t * 30)); c.fillRect(-r, -28, r * 2, 5); c.restore();
}
function boat(x, y, s, t, o = {}) {
  c.save(); c.translate(x, y + Math.sin(t * 1.8) * 4); c.rotate(Math.sin(t * 1.3) * .03); c.scale(s, s);
  c.beginPath(); c.moveTo(-150, -30); c.lineTo(150, -30); c.quadraticCurveTo(120, 30, 60, 34); c.lineTo(-110, 34); c.quadraticCurveTo(-150, 20, -150, -30); c.closePath();
  c.fillStyle = '#C9C2AE'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#5E584A'; c.stroke(); c.fillStyle = '#2F6F8F'; c.fillRect(-140, -30, 286, 10);
  if (o.oars) { c.strokeStyle = '#7A5A30'; c.lineWidth = 7; c.beginPath(); c.moveTo(-40, -40); c.lineTo(-190, 40 + Math.sin(t * 2) * 10); c.stroke(); }
  if (o.lamp) { const g = c.createRadialGradient(40, -60, 2, 40, -60, 120); g.addColorStop(0, 'rgba(120,255,140,.9)'); g.addColorStop(1, 'rgba(120,255,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(40, -60, 120, 0, TAU); c.fill(); ell(40, -42, 16, 8, '#2a2a2a'); ell(40, -50, 8, 7, '#C9FFD0'); }
  c.restore();
}
function brickWall(night, t, glow = 0) {
  const base = night ? '#3A2420' : '#9A5A42';
  const g = c.createLinearGradient(-200, 0, 2120, 0); g.addColorStop(0, shade(base, .35)); g.addColorStop(.5, base); g.addColorStop(1, shade(base, .4));
  c.fillStyle = g; c.fillRect(-200, -100, 2320, 1300);
  c.strokeStyle = alpha(shade(base, .55), .5); c.lineWidth = 2;
  for (let r = 0; r < 34; r++) { const y = r * 34 - 40; c.beginPath(); c.moveTo(-200, y); c.lineTo(2120, y); c.stroke(); for (let k = 0; k < 26; k++) { const x = -200 + k * 96 + (r % 2) * 48; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 34); c.stroke(); } }
  if (glow) { const lg = c.createRadialGradient(900, 620, 30, 900, 620, 760); lg.addColorStop(0, `rgba(255,190,110,${.32 * glow})`); lg.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = lg; c.fillRect(-200, -100, 2320, 1300); }
}
function archWindow(x, y, w, h, fn) { c.save(); c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); c.clip(); fn(); c.restore();
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.lineWidth = 14; c.strokeStyle = '#2A1A14'; c.stroke(); c.fillStyle = '#5A4030'; c.fillRect(x - 20, y + h, w + 40, 22); }
function floor(y, night) { c.fillStyle = night ? '#2A2622' : '#6E655A'; c.fillRect(-200, y, 2320, 400); c.fillStyle = night ? '#1C1916' : '#5A5248'; c.fillRect(-200, y, 2320, 8); }
function marks(x, y0, n, t, at, labels) { c.strokeStyle = 'rgba(245,235,210,.85)'; c.lineWidth = 4; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const k = eo(prog(t, at + i * .25, at + i * .25 + .3)); if (k <= 0) break; const y = y0 - i * 34; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 70 * k, y + 3); c.stroke(); if (labels && labels[i]) { c.globalAlpha = k; c.font = MONO(24); c.fillStyle = 'rgba(245,235,210,.9)'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(labels[i], x + 84, y); c.globalAlpha = 1; } } }
function title(str, x, y, size, col = '#fff', o = {}) { text(str, x, y, fitSize(str, size, o.maxW || 1600, o.font || SANS), col, { ...o, stroke: o.stroke ?? 0 }); }

// ---------- schematics (night blueprint style)
function blueprint(t) { c.fillStyle = NIGHT.bg0; c.fillRect(-200, -100, 2320, 1300); c.strokeStyle = 'rgba(59,142,234,.08)'; c.lineWidth = 1; for (let x = -200; x < 2120; x += 60) { c.beginPath(); c.moveTo(x, -100); c.lineTo(x, 1200); c.stroke(); } for (let y = -100; y < 1200; y += 60) { c.beginPath(); c.moveTo(-200, y); c.lineTo(2120, y); c.stroke(); } }
// tower section: x centre, base, px per metre; o: {level, mark (m list), climb 0..1, dots, gap (missing step m), hl (landing)}
const SEC = { x: 640, base: 990, m: 24 };
function stairPts() { const P = [], { x, base, m } = SEC; for (let L = 0; L < 7; L++) { const y0 = base - L * 4 * m, y1 = base - (L + 1) * 4 * m; P.push([L % 2 ? x + 60 : x - 60, y0 - 6], [L % 2 ? x - 60 : x + 60, Math.max(y1, base - 28 * m) - 6]); } return P; }
function along(P, k) { const seg = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); tot += d; } let r = clamp(k) * tot; for (let i = 0; i < seg.length; i++) { if (r <= seg[i]) { const f = r / seg[i]; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; } r -= seg[i]; } return P[P.length - 1]; }
function section(t, o = {}) {
  blueprint(t); const { x, base, m } = SEC, B = NIGHT.line, w = 230;
  c.lineWidth = 3; c.strokeStyle = B; c.shadowColor = B; c.shadowBlur = 8;
  c.strokeRect(x - w / 2, base - 28 * m, w, 28 * m); c.strokeRect(x - w / 2 - 50, base - 32 * m, w + 100, 4 * m);
  c.beginPath(); c.moveTo(x - w / 2 - 60, base - 32 * m); c.lineTo(x, base - 34.5 * m); c.lineTo(x + w / 2 + 60, base - 32 * m); c.stroke(); c.shadowBlur = 0;
  c.beginPath(); c.moveTo(-200, base); c.lineTo(2120, base); c.stroke();
  // water
  if (o.level > 0) { const wy = base - o.level * m; c.save(); c.beginPath(); c.rect(-200, wy, 2320, 1200); c.fillStyle = 'rgba(122,96,58,.55)'; c.fill(); c.strokeStyle = '#C9A06A'; c.lineWidth = 3; c.beginPath(); for (let xx = -200; xx < 2120; xx += 16) c.lineTo(xx, wy + Math.sin(xx * .03 + t * 3) * 3); c.stroke(); c.restore(); }
  // landings + stair
  c.strokeStyle = alpha(B, .9); c.lineWidth = 3; for (let L = 1; L <= 7; L++) { const y = base - L * 4 * m; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); }
  const P = stairPts(); c.strokeStyle = alpha(B, .55); c.lineWidth = 2.5; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
  if (o.gap) { const y = base - o.gap * m; c.strokeStyle = NIGHT.bad; c.lineWidth = 6; c.shadowColor = NIGHT.bad; c.shadowBlur = 14 + 8 * Math.sin(t * 6); c.beginPath(); c.moveTo(x - 50, y); c.lineTo(x + 10, y - 20); c.stroke(); c.shadowBlur = 0; }
  if (o.hl) { const y = base - o.hl * 4 * m; c.fillStyle = 'rgba(255,184,77,.16)'; c.fillRect(x - w / 2, y - 4 * m, w, 4 * m); }
  // scale
  c.font = MONO(26); c.fillStyle = alpha(B, .9); c.textAlign = 'right'; c.textBaseline = 'middle';
  for (let k = 0; k <= 32; k += 4) { const y = base - k * m; c.fillText(`${k} M`, x - w / 2 - 70, y); c.fillRect(x - w / 2 - 60, y - 1, 20, 2); }
  if (o.marks) o.marks.forEach((mm, i) => { const k = eo(prog(t, o.marksAt + i * .2, o.marksAt + i * .2 + .3)); if (k <= 0) return; const y = base - mm * m; c.strokeStyle = NIGHT.warm; c.lineWidth = 4; c.beginPath(); c.moveTo(x + w / 2 - 6, y); c.lineTo(x + w / 2 - 6 + 40 * k, y); c.stroke(); });
  if (o.climb != null) { const ph = along(P, o.climb), pd = along(P, Math.min(1, o.climb + .04)); ell(pd[0], pd[1] - 10, 9, 9, '#fff'); ell(ph[0], ph[1] - 12, 11, 11, NIGHT.res); }
  if (o.dots) { const [a, b] = o.dots; ell(x + a, base - b * m - 12, 11, 11, NIGHT.res); ell(x + a + 34, base - b * m - 10, 9, 9, '#fff'); }
}
function levelAt(t, keys) { let v = keys[0][1]; for (let i = 1; i < keys.length; i++) { const [ta, va] = keys[i - 1], [tb, vb] = keys[i]; if (t >= ta) v = lerp(va, vb, eio(prog(t, ta, tb))); } return v; }
// top-down valley map
function valleyMap(t, o = {}) {
  blueprint(t); const B = NIGHT.line; c.save(); c.translate(0, 70);
  const river = [[960, -80], [930, 120], [1010, 300], [940, 470], [1000, 640], [920, 820], [980, 1160]];
  const path = () => { c.beginPath(); river.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
  ell(950, 40, 210, 90, 'rgba(59,142,234,.25)', B, 3); // upper reservoir
  c.lineWidth = 26; c.strokeStyle = 'rgba(59,142,234,.25)'; path(); c.stroke(); c.lineWidth = 3; c.strokeStyle = B; path(); c.stroke();
  c.strokeStyle = o.broken ? NIGHT.bad : B; c.lineWidth = 8; c.beginPath(); c.moveTo(900, 300); c.lineTo(1120, 300); c.stroke(); // lower dam
  c.lineWidth = 8; c.strokeStyle = B; c.beginPath(); c.moveTo(820, 150); c.lineTo(1090, 150); c.stroke(); // upper dam
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const bx = 640 + i * 110 - (j % 2) * 20, by = 640 + j * 90; if (Math.abs(bx + 40 - 960) < 70) continue; c.strokeStyle = alpha(B, .6); c.lineWidth = 2; c.strokeRect(bx, by, 80, 60); }
  c.strokeStyle = alpha('#C9A06A', .9); c.lineWidth = 4; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(560, 760); c.lineTo(1400, 700); c.stroke(); c.setLineDash([]); // railway
  if (o.wave != null) { const y = lerp(300, 900, o.wave); const g = c.createLinearGradient(0, y - 220, 0, y); g.addColorStop(0, 'rgba(122,96,58,0)'); g.addColorStop(1, 'rgba(160,120,70,.75)'); c.fillStyle = g; c.fillRect(600, 300, 760, y - 300); c.strokeStyle = NIGHT.bad; c.lineWidth = 5; c.beginPath(); c.moveTo(620, y); c.quadraticCurveTo(960, y + 40, 1340, y); c.stroke(); }
  // tower + underpass markers
  const tw = [1300, 900]; c.fillStyle = NIGHT.warm; c.beginPath(); c.arc(tw[0], tw[1], 12, 0, TAU); c.fill(); c.strokeStyle = NIGHT.warm; c.lineWidth = 2; c.beginPath(); c.arc(tw[0], tw[1], 22 + 6 * Math.sin(t * 4), 0, TAU); c.stroke();
  if (o.light != null) { const p = [lerp(1040, 900, o.light), lerp(160, 1060, o.light)]; c.setLineDash([6, 10]); c.strokeStyle = 'rgba(120,255,140,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(1040, 160); c.lineTo(p[0], p[1]); c.stroke(); c.setLineDash([]); const g = c.createRadialGradient(p[0], p[1], 2, p[0], p[1], 40); g.addColorStop(0, '#B8FFC2'); g.addColorStop(1, 'rgba(120,255,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], 40, 0, TAU); c.fill(); }
  c.font = MONO(26); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = alpha(B, .95); c.fillText('UPPER RESERVOIR', 1190, 40); c.fillText('UPPER DAM', 1110, 150); c.fillText('LOWER DAM', 1140, 300); c.fillText('TOWN', 450, 700); c.fillStyle = NIGHT.warm; c.fillText('TOWER', 1330, 900); c.fillStyle = '#C9A06A'; c.fillText('RAILWAY', 1410, 690);
  c.restore(); return { tower: [1300, 970], under: [760, 818], res: [950, 110], dam: [1010, 370], updam: [955, 220] };
}

// ---------- scenes
function sceneTown(t, o = {}) {
  const night = o.night !== false;
  layer(.4, () => sky(night, t));
  layer(.7, () => town(780, t, night, o.lit ?? .45));
  if (o.helis) layer(.8, () => { for (let i = 0; i < 3; i++) heli(260 + i * 260 + Math.sin(t * .5 + i) * 60, 300 + i * 40 + Math.sin(t + i) * 10, .7, t, -1); });
  layer(1, () => {
    if (o.water != null) water(o.water, t, -200, 2120, MUD, night);
    const top = tower(1400, 840, 1, t, { night, tarp: o.tarp, flash: o.flash, glow: o.glow });
    if (o.water != null) { c.save(); c.globalAlpha = .9; water(Math.max(o.water, 830), t, 1300, 1520, MUD, night); c.restore(); }
    if (o.light != null) { const lx = lerp(-100, 2000, o.light), ly = 900 + Math.sin(t) * 6; const g = c.createRadialGradient(lx, ly, 2, lx, ly, 70); g.addColorStop(0, '#C9FFD0'); g.addColorStop(.3, 'rgba(120,255,140,.5)'); g.addColorStop(1, 'rgba(120,255,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(lx, ly, 70, 0, TAU); c.fill(); c.fillStyle = 'rgba(120,255,140,.25)'; c.fillRect(lx - 30, ly + 14, 60, 4); }
    SCN.top = top;
  });
  if (o.rain) { c.strokeStyle = 'rgba(220,230,240,.35)'; c.lineWidth = 2; for (let i = 0; i < 140; i++) { const x = (hash(i) * 2300 + t * 200) % 2300 - 200, y = (hash(i + 50) * 1200 + t * 900) % 1200 - 100; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 34); c.stroke(); } }
}
const SCN = {};
function sceneStreet(t, o = {}) {
  layer(.4, () => sky(true, t));
  layer(.7, () => town(700, t, true, .65));
  layer(1, () => {
    c.fillStyle = '#20242E'; c.fillRect(-200, 760, 2320, 400); c.fillStyle = '#2A2F3A'; c.fillRect(-200, 740, 2320, 26);
    for (let i = 0; i < 4; i++) { const x = 200 + i * 520; c.fillStyle = '#30343E'; c.fillRect(x - 5, 420, 10, 330); const g = c.createRadialGradient(x, 430, 4, x, 640, 380); g.addColorStop(0, 'rgba(255,200,120,.22)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 10, 430); c.lineTo(x - 200, 780); c.lineTo(x + 200, 780); c.closePath(); c.fill(); ell(x, 424, 16, 9, '#FFD9A0'); }
    const hx = o.walk ? 760 + (t - o.at) * 60 : 860;
    if (o.phone) drawHero(860, 790, 1.15, POSES.phone, { t, item: 'phone', brow: -.6 });
    else drawHero(hx, 790, 1.15, walkPose((t - (o.at || 0)) * 6.5), { t });
    const pace = Math.sin(t * 1.9), dx = (o.phone ? 1080 : hx + 200) + pace * 70;
    drawDog(dx, 800, 1.05, o.phone ? 'bark' : 'walk', { t, dir: Math.cos(t * 1.9) > 0 ? 1 : -1, ph: t * 11 });
  });
}
function scenePhone(t, at) {
  c.fillStyle = '#0D1018'; c.fillRect(-200, -100, 2320, 1300);
  const k = spring(prog(t, at, at + .5)), sh = (t - at) < 1.2 ? Math.sin(t * 60) * 4 : 0;
  c.save(); c.translate(960 + sh, 560 + (1 - k) * 300); c.rotate(-.04);
  ell(-180, 240, 120, 80, '#EFC6A0', '#9A7050', 3);
  rr(-200, -400, 400, 760, 50); c.fillStyle = '#16181E'; c.fill(); rr(-180, -380, 360, 720, 36); const g = c.createLinearGradient(0, -380, 0, 340); g.addColorStop(0, '#2A0E12'); g.addColorStop(1, '#130A0E'); c.fillStyle = g; c.fill();
  const flash = (Math.floor((t - at) * 3) % 2 === 0) && t - at < 2;
  rr(-160, -300, 320, 330, 24); c.fillStyle = flash ? '#E53935' : '#B3261E'; c.fill();
  icon('warn', 0, -220, 70, '#fff');
  c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = SANS(40, 900); c.fillText('EMERGENCY', 0, -130); c.fillText('ALERT', 0, -84);
  c.font = SANS(28, 700); c.fillText('DAM FAILURE', 0, -30);
  c.font = SANS(26, 600); c.fillStyle = 'rgba(255,255,255,.75)'; ['Lower dam breached.', 'Move to high ground', 'NOW.'].forEach((s, i) => c.fillText(s, 0, 80 + i * 38));
  c.restore();
}
function sceneUnderpass(t, o = {}) {
  layer(.4, () => sky(true, t));
  layer(.7, () => town(600, t, true, .3));
  layer(1, () => {
    c.fillStyle = '#262A33'; c.beginPath(); c.moveTo(-200, 640); c.lineTo(500, 640); c.lineTo(760, 900); c.lineTo(1160, 900); c.lineTo(1420, 640); c.lineTo(2120, 640); c.lineTo(2120, 1200); c.lineTo(-200, 1200); c.fill(); // road dips
    c.fillStyle = '#3A3530'; c.fillRect(560, 520, 800, 90); c.fillStyle = '#4A443D'; c.fillRect(560, 520, 800, 18); // bridge deck
    c.fillStyle = '#2E2A26'; c.fillRect(600, 610, 60, 300); c.fillRect(1260, 610, 60, 300);
    c.strokeStyle = '#6A6258'; c.lineWidth = 6; c.beginPath(); c.moveTo(540, 512); c.lineTo(1380, 512); c.stroke();
    // car
    const cy = 890 - (o.float ? clamp(o.float) * 40 : 0) + (o.float ? Math.sin(t * 2) * 4 : 0);
    c.save(); c.translate(960, cy); c.rotate(o.float ? Math.sin(t * 1.4) * .03 : 0);
    rr(-150, -70, 300, 60, 18); c.fillStyle = '#7A8E9A'; c.fill(); rr(-90, -116, 170, 54, 16); c.fillStyle = '#6A7D88'; c.fill(); rr(-76, -106, 66, 36, 8); c.fillStyle = '#1C2A33'; c.fill(); rr(0, -106, 66, 36, 8); c.fill();
    ell(-90, -6, 30, 30, '#16181C'); ell(95, -6, 30, 30, '#16181C');
    if (o.lights) { const g = c.createRadialGradient(150, -40, 2, 150, -40, 200); g.addColorStop(0, `rgba(255,240,200,${o.lights})`); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(140, -160, 220, 240); }
    if (o.man) drawHero(10, -116, .55, POSES.crouch, { t, pal: { hood: '#5C6E8A', cap: '#333', tab: '#555' } });
    c.restore();
    if (o.water != null) water(o.water, t, -200, 2120, MUD, true);
  });
}
function sceneDepth(t, at) {
  blueprint(t); const B = NIGHT.line, base = 820, cm = 4.2;
  const items = [{ x: 420, lab: '15 CM', sub: 'knocks you down', d: 15 }, { x: 960, lab: '30 CM', sub: 'floats a car', d: 30 }, { x: 1500, lab: '60 CM', sub: 'carries off an SUV', d: 60 }];
  c.strokeStyle = B; c.lineWidth = 3; c.beginPath(); c.moveTo(-200, base); c.lineTo(2120, base); c.stroke();
  items.forEach((it, i) => {
    const k = eo(prog(t, at[i], at[i] + .5)); c.save(); c.globalAlpha = .25 + .75 * clamp(k * 3);
    c.strokeStyle = '#fff'; c.lineWidth = 4;
    if (i === 0) { c.beginPath(); c.arc(it.x, base - 250, 26, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(it.x, base - 222); c.lineTo(it.x, base - 110); c.moveTo(it.x, base - 110); c.lineTo(it.x - 30, base); c.moveTo(it.x, base - 110); c.lineTo(it.x + 30, base); c.moveTo(it.x - 50, base - 190); c.lineTo(it.x, base - 200); c.lineTo(it.x + 50, base - 190); c.stroke(); }
    if (i === 1) { rr(it.x - 170, base - 120, 340, 76, 20); c.stroke(); rr(it.x - 90, base - 180, 180, 62, 18); c.stroke(); c.beginPath(); c.arc(it.x - 100, base - 40, 36, 0, TAU); c.arc(it.x + 100, base - 40, 36, 0, TAU); c.stroke(); }
    if (i === 2) { rr(it.x - 200, base - 170, 400, 120, 22); c.stroke(); rr(it.x - 140, base - 250, 260, 84, 18); c.stroke(); c.beginPath(); c.moveTo(it.x - 70, base - 40); c.arc(it.x - 120, base - 46, 48, 0, TAU); c.moveTo(it.x + 170, base - 40); c.arc(it.x + 120, base - 46, 48, 0, TAU); c.stroke(); }
    const wy = base - it.d * cm * k; c.fillStyle = 'rgba(160,120,70,.65)'; c.fillRect(it.x - 250, wy, 500, base - wy + 2);
    c.strokeStyle = '#C9A06A'; c.lineWidth = 3; c.beginPath(); for (let x = it.x - 250; x <= it.x + 250; x += 12) c.lineTo(x, wy + Math.sin(x * .05 + t * 4) * 3); c.stroke();
    c.restore();
    if (k > 0) { text(it.lab, it.x, 360 - 0, 64, i === 2 ? NIGHT.bad : NIGHT.res, { font: MONO(64), shadow: false }); text(it.sub.toUpperCase(), it.x, 430, 34, '#fff', { w: 800, shadow: false }); }
  });
  c.strokeStyle = alpha(B, .5); c.lineWidth = 2; for (let x = -200; x < 2120; x += 40) { c.beginPath(); c.moveTo(x, base + 30); c.lineTo(x + 30, base + 6); c.stroke(); }
}
function sceneLanding(t, o = {}) {
  const night = o.night !== false;
  layer(.7, () => { brickWall(night, t, night ? .9 : .2); archWindow(1230, 180, 300, 480, () => { if (o.view === 'light') { sky(true, t); water(520, t, 1100, 1700); const lx = lerp(1180, 1560, o.lightK ?? .5), g = c.createRadialGradient(lx, 560, 2, lx, 560, 50); g.addColorStop(0, '#C9FFD0'); g.addColorStop(1, 'rgba(120,255,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(lx, 560, 50, 0, TAU); c.fill(); } else { sky(night, t); c.save(); c.translate(1380, 520); c.scale(.4, .4); c.translate(-960, -780); town(780, t, night, .1); c.restore(); water(560, t, 1100, 1700, MUD, night); } if (o.rain) { c.strokeStyle = 'rgba(220,230,240,.5)'; c.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = 1230 + (hash(i) * 300 + t * 60) % 300, y = 180 + (hash(i + 9) * 480 + t * 700) % 480; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y + 22); c.stroke(); } } }); });
  layer(1, () => {
    floor(860, night);
    if (o.marks) marks(940, 700, o.marks, t, o.marksAt ?? 0, o.labels);
    if (o.hero) drawHero(o.hx ?? 720, 870, 1.25, POSES[o.hero], { t, item: o.item, brow: o.brow ?? .3, dir: o.hdir || 1 });
    if (o.dog) drawDog(o.dx ?? 1060, 880, 1.15, o.dog, { t, dir: o.ddir || -1, pant: o.pant });
    if (o.items) { const k = eo(prog(t, o.items, o.items + .5)); c.globalAlpha = k; rr(980, 820, 46, 60, 8); c.fillStyle = 'rgba(160,210,240,.9)'; c.fill(); rr(1040, 846, 80, 26, 6); c.fillStyle = '#C8963E'; c.fill(); rr(1130, 846, 80, 26, 6); c.fill(); rr(1230, 830, 60, 44, 10); c.fillStyle = '#7A4A2A'; c.fill(); rr(1310, 850, 30, 50, 6); c.fillStyle = '#20232B'; c.fill(); c.globalAlpha = 1; }
  });
  layer(1.35, () => { c.filter = 'blur(6px)'; c.fillStyle = night ? '#120C0A' : '#3A2A22'; c.fillRect(-260, 960, 520, 200); c.fillRect(1700, 940, 500, 200); c.filter = 'none'; });
}
function sceneContam(t, at) {
  blueprint(t); const k = eo(prog(t, at, at + .5));
  c.save(); c.translate(960, 560); c.scale(.9 + .1 * k, .9 + .1 * k);
  c.beginPath(); c.moveTo(0, -330); c.bezierCurveTo(150, -120, 250, 20, 250, 110); c.arc(0, 110, 250, 0, Math.PI); c.bezierCurveTo(-250, 20, -150, -120, 0, -330); c.closePath();
  c.fillStyle = 'rgba(122,96,58,.6)'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#C9A06A'; c.stroke();
  [['flame', -90, 40, 'FUEL'], ['warn', 90, 40, 'SEWAGE'], ['can', 0, 190, 'CHEMICALS']].forEach(([ic, x, y, lab], i) => { const kk = eo(prog(t, at + .3 + i * .25, at + .7 + i * .25)); c.globalAlpha = kk; icon(ic, x, y - 20, 70, '#F6F2E7'); c.font = SANS(28, 800); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(lab, x, y + 40); c.globalAlpha = 1; });
  c.restore();
  const xk = eo(prog(t, at + 1.4, at + 1.8)); if (xk > 0) { c.strokeStyle = NIGHT.bad; c.lineWidth = 26; c.lineCap = 'round'; c.shadowColor = NIGHT.bad; c.shadowBlur = 20; c.beginPath(); c.moveTo(700, 260); c.lineTo(lerp(700, 1220, xk), lerp(260, 900, xk)); c.moveTo(1220, 260); c.lineTo(lerp(1220, 700, xk), lerp(260, 900, xk)); c.stroke(); c.shadowBlur = 0; }
}
function sceneTarp(t, o = {}) {
  layer(.5, () => { sky(false, t); c.fillStyle = 'rgba(80,90,100,.25)'; c.fillRect(-200, -100, 2320, 1300); });
  layer(1, () => {
    c.fillStyle = '#5A6266'; c.beginPath(); c.moveTo(-200, 1100); c.lineTo(700, 640); c.lineTo(1300, 640); c.lineTo(2120, 1100); c.fill(); // roof cone
    rr(830, 700, 260, 120, 8); c.fillStyle = '#2A2A2A'; c.fill(); // hatch
    const sag = 30 + Math.sin(t * 1.5) * 4; c.fillStyle = '#E8742A'; c.beginPath(); c.moveTo(520, 520); c.lineTo(1400, 520); c.quadraticCurveTo(960, 560 + sag * 4, 520, 520); c.fill(); c.strokeStyle = '#9A4A1A'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = '#2A2A2A'; c.lineWidth = 3; [[520, 520, 600, 720], [1400, 520, 1320, 720]].forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); });
    const fill = clamp(o.fill ?? 0); for (let i = 0; i < 4; i++) { const bx = 870 + i * 60; rr(bx, 760, 44, 120, 10); c.fillStyle = 'rgba(200,225,240,.35)'; c.fill(); const h = 110 * clamp(fill * 4 - i); rr(bx + 3, 877 - h, 38, h, 8); c.fillStyle = 'rgba(80,160,230,.85)'; c.fill(); c.strokeStyle = '#3A6A8A'; c.lineWidth = 2; rr(bx, 760, 44, 120, 10); c.stroke(); }
    c.strokeStyle = 'rgba(80,160,230,.8)'; c.lineWidth = 6; c.beginPath(); c.moveTo(960, 560 + sag * 1.6); c.lineTo(960, 760); c.stroke();
    c.strokeStyle = 'rgba(220,230,240,.5)'; c.lineWidth = 2; for (let i = 0; i < 120; i++) { const x = (hash(i) * 2300 + t * 80) % 2300 - 200, y = (hash(i + 50) * 1200 + t * 800) % 1200 - 100; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 28); c.stroke(); }
  });
}
function sceneEars(t, at) {
  layer(.6, () => { brickWall(true, t, .7); });
  layer(1, () => { const up = eo(prog(t, at + .5, at + 1.0)); drawDog(1148, 1010, 4, 'alert', { t, dir: -1, ears: up, tiltHead: (1 - up) * .15 }); });
}
function sceneLog(t, at, rows) {
  layer(.6, () => { c.fillStyle = '#1A1512'; c.fillRect(-200, -100, 2320, 1300); const g = c.createRadialGradient(960, 520, 50, 960, 520, 800); g.addColorStop(0, 'rgba(255,190,110,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-200, -100, 2320, 1300); });
  layer(1, () => {
    const k = eo(prog(t, at, at + .4)); c.save(); c.translate(960, 520 + (1 - k) * 80); c.rotate(-.02);
    rr(-520, -330, 1040, 660, 8); c.fillStyle = DAY.paper; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 30; c.fill(); c.shadowColor = 'transparent';
    c.font = SANS(44, 900); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('WATER LOG', -460, -260);
    const cols = [-460, -180, 120]; ['NIGHT', 'GREEN LIGHT', 'RISE'].forEach((h, i) => { c.font = MONO(30); c.fillStyle = '#3B8EEA'; c.fillText(h, cols[i], -180); });
    c.strokeStyle = 'rgba(42,38,32,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-480, -150); c.lineTo(480, -150); c.stroke();
    rows.forEach((r, i) => { const kk = eo(prog(t, r.at, r.at + .35)); if (kk <= 0) return; c.globalAlpha = kk; r.v.forEach((v, j) => { c.font = MONO(40); c.fillStyle = j === 2 ? NIGHT.bad : INK; c.fillText(v, cols[j], -90 + i * 80); }); c.globalAlpha = 1; });
    c.restore();
  });
}
function sceneThree(t, at) {
  blueprint(t);
  title('3 = HELP', 960, 300, 150, NIGHT.res, { font: MONO, shadow: false });
  [['light', 'FLASHES'], ['radio', 'WHISTLES'], ['flame', 'FIRES']].forEach(([ic, lab], i) => {
    const k = eo(prog(t, at + .4 + i * .35, at + .8 + i * .35)); if (k <= 0) return; c.globalAlpha = k; const x = 560 + i * 400;
    for (let j = 0; j < 3; j++) icon(ic, x - 70 + j * 70, 560, 56, j === 1 ? '#fff' : NIGHT.warm);
    text(lab, x, 680, 44, '#fff', { w: 900, shadow: false }); c.globalAlpha = 1;
  });
}
function sceneStairs(t, o = {}) {
  layer(.6, () => { brickWall(true, t, 0); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(-200, -100, 2320, 1300); });
  layer(1, () => {
    for (let i = 0; i < 9; i++) { if (i === 6) continue; const x = 160 + i * 170, y = 330 + i * 75; c.fillStyle = '#5A4E46'; c.fillRect(x, y, 180, 26); c.fillStyle = '#2E2723'; c.fillRect(x, y + 26, 180, 60); }
    c.fillStyle = '#1A1512'; c.fillRect(1180, 806, 180, 86); // the hole where step 7 was
    water(790, t, -200, 2120, MUD, true);
    if (o.gap) { const k = .5 + .5 * Math.sin(t * 5); c.strokeStyle = alpha(NIGHT.bad, .5 + .5 * k); c.lineWidth = 5; c.setLineDash([12, 8]); c.strokeRect(1176, 770, 188, 60); c.setLineDash([]); }
    const g = c.createRadialGradient(560, 300, 10, 1000, 700, 760); g.addColorStop(0, 'rgba(255,226,150,.28)'); g.addColorStop(1, 'rgba(255,226,150,0)'); c.fillStyle = g; c.fillRect(-200, -100, 2320, 1300);
    drawHero(560, 500, 1.0, POSES.hold, { t, item: 'flashlight', brow: -.3 });
    drawDog(1080, 705, .95, o.dog || 'alert', { t, dir: 1 });
  });
}
function sceneManhole(t, at) {
  blueprint(t); const B = NIGHT.line, road = 620;
  c.fillStyle = 'rgba(59,142,234,.12)'; c.fillRect(-200, road, 2320, 600); c.strokeStyle = B; c.lineWidth = 3; c.beginPath(); c.moveTo(-200, road); c.lineTo(880, road); c.moveTo(1040, road); c.lineTo(2120, road); c.stroke();
  c.strokeRect(880, road, 160, 420); const k = eo(prog(t, at, at + .8)); c.fillStyle = 'rgba(160,120,70,.8)'; c.fillRect(-200, road - 120, 2320, 120); c.fillRect(880, road, 160, 420);
  c.save(); c.translate(960, road - 10 - 90 * k); c.rotate(.3 * k); c.fillStyle = '#C9C9C9'; c.fillRect(-90, -10, 180, 20); c.restore();
  for (let i = 0; i < 6; i++) { const y = road + 380 - ((t * 160 + i * 70) % 400); c.strokeStyle = '#C9A06A'; c.lineWidth = 4; c.beginPath(); c.moveTo(930, y); c.lineTo(960, y - 26); c.lineTo(990, y); c.stroke(); }
  c.setLineDash([10, 8]); c.strokeStyle = NIGHT.bad; c.lineWidth = 3; c.beginPath(); c.moveTo(-200, road - 120); c.lineTo(2120, road - 120); c.stroke(); c.setLineDash([]);
  hudCard(t, at + .4, 1200, 260, 'warn', 'LID LIFTED', 'by the water pressure', 'bad', [1040, road - 100]); hudCard(t, at + 1.0, 330, 260, 'eye', 'HIDDEN HOLE', 'you cannot see it', 'res', [880, road + 60]);
}
function sceneBoat(t, o = {}) {
  layer(.4, () => sky(true, t));
  layer(.7, () => { c.save(); c.translate(960, 520); c.scale(.5, .5); c.translate(-960, -780); town(780, t, true, .05); c.restore(); });
  layer(1, () => {
    water(700, t, -200, 2120, '#4A3E2C', true);
    c.save(); c.beginPath(); c.rect(1300, -100, 820, 1300); c.clip(); brickWall(true, t, 0); c.fillStyle = 'rgba(40,20,14,.35)'; c.fillRect(1300, -100, 820, 1300); c.restore(); c.fillStyle = 'rgba(255,200,140,.35)'; c.fillRect(1300, -100, 5, 1300);
    rr(1380, 340, 200, 360, 10); c.fillStyle = '#1A120E'; c.fill(); // doorway
    for (let i = 0; i < 3; i++) { c.fillStyle = '#4A403A'; c.fillRect(1240 - i * 90, 640 + i * 40, 200, 40); }
    if (o.bag) { const k = eo(prog(t, o.bag, o.bag + .4)); c.globalAlpha = k; rr(1120, 600, 90, 70, 18); c.fillStyle = '#E8742A'; c.fill(); c.fillStyle = '#9A4A1A'; c.fillRect(1130, 596, 70, 12); c.globalAlpha = 1; }
    if (o.boat != null) { const bx = lerp(o.boatFrom ?? 300, o.boatTo ?? 760, eio(o.boat)); boat(bx, 760, 1, t, { lamp: !o.empty, oars: !o.empty });
      if (!o.empty) drawHero(bx - 20, 730, .95, POSES.sit, { t, pal: { hood: '#D6E33A', cap: '#2A2A2A', tab: '#C9C9C9', jeans: '#2E3440' }, lamp: 'rgba(120,255,140,.95)', brow: -.2, dir: -1 });
      else { const g = c.createRadialGradient(bx + 40, 700, 2, bx + 40, 700, 140); g.addColorStop(0, 'rgba(120,255,140,.9)'); g.addColorStop(1, 'rgba(120,255,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(bx + 40, 700, 140, 0, TAU); c.fill(); ell(bx + 40, 716, 14, 9, '#2a2a2a'); ell(bx + 40, 710, 7, 6, '#C9FFD0'); } }
    drawDog(o.dx ?? 1180, 640, 1.0, o.dog || 'bark', { t, dir: -1 });
  });
}
function sceneQuote(t, at, lines) {
  c.fillStyle = '#0A0D14'; c.fillRect(-200, -100, 2320, 1300);
  lines.forEach((s, i) => { const k = eo(prog(t, at + i * .5, at + i * .5 + .4)); if (k <= 0) return; c.globalAlpha = k; title(s, 960, 440 + i * 140, 110, i === lines.length - 1 ? NIGHT.bad : '#F6F2E7', { shadow: false }); c.globalAlpha = 1; });
}
function scenePhoneSig(t, at, o = {}) {
  layer(.5, () => { sky(false, t); });
  layer(1, () => {
    c.save(); c.translate(960, 560); c.rotate(.03); ell(140, 250, 110, 70, '#EFC6A0', '#9A7050', 3);
    rr(-180, -380, 360, 700, 46); c.fillStyle = '#16181E'; c.fill(); rr(-160, -360, 320, 660, 30); c.fillStyle = '#E9EEF2'; c.fill();
    c.font = MONO(26); c.fillStyle = INK; c.textAlign = 'left'; c.fillText(o.pct ?? '9%', -130, -320); c.textAlign = 'right'; c.fillText(o.air ? '✈' : '▂', 130, -320);
    if (!o.air) { const k = eo(prog(t, at + .3, at + .7)); c.globalAlpha = k; rr(-140, -260, 280, 300, 20); c.fillStyle = '#FFF4D6'; c.fill(); c.strokeStyle = NIGHT.res; c.lineWidth = 4; c.stroke();
      c.textAlign = 'center'; c.fillStyle = INK; c.font = SANS(28, 900); c.fillText('COUNTY ALERT', 0, -210); c.font = SANS(24, 700); ['Upper reservoir', 'at 98%.', 'Manual gate', 'releases', 'continuing.'].forEach((s, i) => c.fillText(s, 0, -160 + i * 36)); c.globalAlpha = 1; }
    else { c.textAlign = 'center'; c.font = SANS(30, 900); c.fillStyle = INK; c.fillText('AIRPLANE MODE', 0, -60); icon('battery', 0, 30, 90, NIGHT.bad); c.font = MONO(60); c.fillStyle = NIGHT.bad; c.fillText(o.pct, 0, 140); }
    c.restore();
  });
}
function gauge(t, at, x, y, pct0, pct1, label) {
  const k = eo(prog(t, at, at + 1.2)), v = lerp(pct0, pct1, k), h = 440;
  rr(x - 90, y - h / 2, 180, h, 24); c.fillStyle = 'rgba(11,15,26,.9)'; c.fill(); c.strokeStyle = NIGHT.line; c.lineWidth = 3; c.stroke();
  const fh = (h - 20) * v / 100; rr(x - 80, y + h / 2 - 10 - fh, 160, fh, 16); c.fillStyle = v > 96 ? NIGHT.bad : NIGHT.line; c.fill();
  text(`${Math.round(v)}%`, x, y - h / 2 - 50, 64, v > 96 ? NIGHT.bad : '#fff', { font: MONO(64), shadow: false });
  text(label, x, y + h / 2 + 46, 34, '#fff', { w: 800, shadow: false });
}
function sceneChain(t, at) {
  blueprint(t); const N = [['drop', 'RESERVOIR'], ['lock', 'GATES'], ['drop', 'RIVER'], ['house', 'TOWN']], xs = [300, 740, 1180, 1620];
  N.forEach(([ic, lab], i) => { const k = eo(prog(t, at + i * .45, at + i * .45 + .4)), col = k > .5 ? (i === 1 ? NIGHT.res : NIGHT.line) : '#2A3346';
    if (i) { c.strokeStyle = col; c.lineWidth = 6; c.setLineDash([16, 10]); c.lineDashOffset = -t * 40; c.beginPath(); c.moveTo(xs[i - 1] + 110, 520); c.lineTo(xs[i] - 110, 520); c.stroke(); c.setLineDash([]); }
    c.beginPath(); c.arc(xs[i], 520, 100, 0, TAU); c.fillStyle = 'rgba(11,15,26,.9)'; c.fill(); c.lineWidth = 5; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = k > .5 ? 18 : 0; c.stroke(); c.shadowBlur = 0;
    icon(ic, xs[i], 520, 80, col); text(lab, xs[i], 680, 38, '#fff', { w: 900, shadow: false }); });
  const k2 = eo(prog(t, at + 2.2, at + 2.6)); if (k2 > 0) { c.globalAlpha = k2; text('BY HAND · 03:10 · +40 CM', 960, 300, 48, NIGHT.res, { font: MONO(48), shadow: false }); c.globalAlpha = 1; }
}
function sceneClock(t, at, str, sub) {
  c.fillStyle = '#06080D'; c.fillRect(-200, -100, 2320, 1300);
  const k = eo(prog(t, at, at + .4)); c.globalAlpha = k; text(str, 960, 470, 240, '#E9EEF2', { font: MONO(240), shadow: false }); text(sub, 960, 680, 64, NIGHT.bad, { font: MONO(64), shadow: false }); c.globalAlpha = 1;
}
function sceneOutro(t, at) {
  layer(.5, () => { sky(true, t); c.fillStyle = 'rgba(5,7,12,.55)'; c.fillRect(-200, -100, 2320, 1300); });
  layer(1, () => { water(860, t); tower(1500, 900, .9, t, { night: true }); });
  const k = eo(prog(t, at, at + .5)); c.globalAlpha = k;
  hudCard(t, at + .2, 260, 380, 'warn', 'STAY IN THE TOWER?', 'the water is still climbing', 'bad');
  hudCard(t, at + .7, 260, 540, 'ship', 'ROW NORTH?', 'towards the upper reservoir', 'res');
  c.globalAlpha = 1;
}
function sceneEp2(t, at) {
  c.fillStyle = '#06080D'; c.fillRect(-200, -100, 2320, 1300);
  const k = eo(prog(t, at, at + .6)); c.globalAlpha = k;
  text('EPISODE 2', 960, 400, 60, NIGHT.warm, { font: MONO(60), shadow: false });
  title('THE BOAT CAME BACK EMPTY', 960, 540, 110, '#fff', { shadow: false });
  boat(960, 700, .8, t, {}); c.globalAlpha = 1;
}
function sceneFormula(t, at) {
  blueprint(t); const B = NIGHT.line;
  c.save(); c.translate(560, 560); c.transform(1, 0, -.5, .5, 0, 0); c.strokeStyle = B; c.lineWidth = 5; c.shadowColor = B; c.shadowBlur = 10; c.strokeRect(-200, -200, 400, 400); c.fillStyle = 'rgba(59,142,234,.18)'; c.fillRect(-200, -200, 400, 400); c.restore();
  c.strokeStyle = 'rgba(200,225,240,.6)'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = 360 + hash(i) * 420, y = (hash(i + 7) * 400 + t * 500) % 400 + 80; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y + 30); c.stroke(); }
  text('1 M²', 560, 720, 64, B, { font: MONO(64), shadow: false }); text('1 MM OF RAIN', 560, 200, 44, '#fff', { font: MONO(44), shadow: false });
  const k = eo(prog(t, at + .6, at + 1.2)); c.globalAlpha = k; text('=', 960, 560, 120, '#fff', { font: MONO(120), shadow: false });
  rr(1260, 380, 150, 330, 30); c.fillStyle = 'rgba(200,225,240,.2)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); rr(1300, 350, 70, 40, 8); c.fillStyle = '#2F7FC0'; c.fill();
  const f = eo(prog(t, at + 1, at + 2.4)); rr(1268, 700 - 300 * f, 134, 300 * f, 24); c.fillStyle = 'rgba(80,160,230,.9)'; c.fill();
  text('1 L', 1335, 765, 72, NIGHT.ok, { font: MONO(72), shadow: false }); c.globalAlpha = 1;
}
function sceneTitle(t, at) { // episode title overlay on the town
  const k = eo(prog(t, at, at + .5)), out = 1 - prog(t, at + 3.6, at + 4.1); if (k <= 0 || out <= 0) return;
  c.save(); c.globalAlpha = k * out; if (VERT) { c.translate((VIEW[0] + VIEW[1]) / 2, 330); c.scale(.62, .62); } else c.translate(560, 420);
  text('DAM BREAK', 0, -70, 120, NIGHT.bad, { shadow: true, blur: 30, ls: 6 });
  text('7 DAYS TRAPPED INSIDE', 0, 40, 56, '#fff', {});
  text('A WATER TOWER', 0, 110, 56, '#fff', {}); c.restore();
}

// ---------- shot list
let DS = []; // day stamps [at, str]
function initAll() {
  prepLines(); buildChunks();
  const S = (at, draw, o = {}) => SHOTS.push({ at, draw, ...o });
  const lv = t => levelAt(t, [[0, 0], [T0('d1h') + 1, 0], [T0('d1i') + 2.5, 4.2], [T0('d1l') + 1, 6.4]]);
  // hook
  S(0, (t, lt) => { sceneTown(t, { water: 820, lit: .05, glow: true }); }, { z: [1.12, 1.0], pan: [40, 0], fx: 1400, tr: 'cut' });
  S(wt('h1', 'stood'), (t) => { sceneTown(t, { water: 830, lit: .05, glow: false }); hudCard(t, wt('h1', 'thirty') , 1520, 420, 'clock', 'EMPTY', '30 years', 'info', [1460, 560]); }, { tr: 'zoom', z: [1.55, 1.62], pan: [440, 450], cy: 560, fx: 1400 });
  S(T0('h2'), (t) => sceneTown(t, { water: lerp(880, 790, eio(prog(t, T0('h2'), LINE.h2.t1))), lit: .05, glow: true, rain: true }), { tr: 'slide', z: [1.0, 1.06], pan: [200, 230], fx: 1400 });
  S(wt('h3', 'every'), (t, lt, s) => { section(t, { level: 6.4 + .4 * eo(prog(t, wt('h3', 'climbs'), wt('h3', 'climbs') + 1.2)), dots: [-40, 20] }); timerBox(t, wt('h3', 'every') + .2, 1360, 300, 3 * 60 + 10, 'AM', 'res'); hudCard(t, wt('h3', '40'), 1150, 520, 'drop', '+40 CM', 'every night', 'bad', [SEC.x + 115, SEC.base - 6.8 * SEC.m]); }, { fx: 900, vz: .9 });
  S(wt('h3', 'as if'), (t, lt) => { sceneTown(t, { water: 820, lit: .05, glow: true, light: .3 + (t - wt('h3', 'as if')) * .08 }); sceneTitle(t, wt('h3', 'as if') + .3); }, { tr: 'zoom', fx: 900 });
  // day 1
  S(T0('d1a'), (t) => sceneStreet(t, { walk: true, at: T0('d1a') }), { tr: 'dark', fx: 1000 });
  S(wt('d1a', 'scout'), (t) => sceneStreet(t, { walk: true, at: T0('d1a') }), { tr: 'cut', z: [1.45, 1.5], pan: [330, 360], cy: 700, fx: 1200 });
  S(T0('d1b'), (t) => sceneStreet(t, { phone: true }), { tr: 'cut', z: [1.05, 1.12], fx: 960 });
  S(wt('d1b', 'screams'), (t) => scenePhone(t, wt('d1b', 'screams')), { tr: 'zoom', fx: 960, vz: 1.2 });
  S(wt('d1c', 'wave'), (t) => { const m = valleyMap(t, { broken: true, wave: prog(t, wt('d1c', 'wave'), wt('d1c', 'wave') + 8) * .4 }); timerBox(t, wt('d1c', '25'), 1500, 200, 25 * 60 - Math.max(0, t - wt('d1c', '25')) * 3, 'TO IMPACT'); hudCard(t, wt('d1c', 'dam'), 1330, 470, 'warn', 'LOWER DAM', 'failed', 'bad', m.dam, { anchor: 'l' }); }, { tr: 'wipe', fx: 1100, vz: .85 });
  S(T0('d1d'), (t) => { sceneUnderpass(t, { lights: .0 }); drawHero(1600, 650, .9, POSES.look, { t, dir: -1, brow: -.4 }); drawDog(1760, 656, .8, 'alert', { t, dir: -1 }); hudCard(t, wt('d1d', '300'), 660, 300, 'eye', '300 M', 'your car, under the railway', 'res', [960, 800]); }, { tr: 'slide', fx: 1200 });
  S(wt('d1d', 'every part'), (t) => { sceneUnderpass(t, {}); drawHero(1600, 650, .9, POSES.look, { t, dir: -1, brow: -.7 }); drawDog(1760, 656, .8, 'alert', { t, dir: -1 }); }, { tr: 'zoom', z: [1.7, 1.78], pan: [620, 630], cy: 560, fx: 1600 });
  S(wt('d1e', '15'), (t) => sceneDepth(t, [wt('d1e', '15'), wt('d1e', '30 floats'), wt('d1e', '60')]), { tr: 'zoom', fx: 960, vz: .7, z: [1, 1.02] });
  S(T0('d1f'), (t) => { sceneTown(t, { water: null, lit: .5 }); ribbon(t, wt('d1f', 'go up'), 'GO UP, NOT OUT', 520, 2.6); }, { tr: 'wipe', fx: 1300 });
  S(T0('d1g'), (t) => { const a = wt('d1g', '32'), k = prog(t, a - .5, LINE.d1g.t1 + .3); section(t, { level: 0, climb: k * .72 }); hudCard(t, a, 1100, 330, 'house', '32 M', 'brick water tower', 'info'); hudCard(t, wt('d1g', '168'), 1100, 470, 'paw', '168 STEPS', 'Scout takes them two at a time', 'ok'); }, { tr: 'slide', fx: 900, vz: .9 });
  S(T0('d1h'), (t) => sceneTown(t, { water: lerp(840, 700, eo(prog(t, wt('d1h', 'wave'), wt('d1h', 'wave') + 2.5))), lit: .3 }), { tr: 'dark', z: [1.0, 1.06], fx: 1300 });
  S(T0('d1i'), (t) => { section(t, { level: lv(t), dots: [-40, 20] }); timerBox(t, wt('d1i', 'six'), 1380, 300, Math.min(360, (t - wt('d1i', 'six') + .3) * 140), 'MIN'); }, { tr: 'zoom', fx: 900, vz: .9 });
  S(T0('d1j'), (t) => sceneUnderpass(t, { lights: .8 * (1 - prog(t, wt('d1j', 'stall'), wt('d1j', 'stall') + .3)), water: lerp(1000, 830, eo(prog(t, T0('d1j'), wt('d1j', 'man')))), float: prog(t, wt('d1j', 'man') - .5, wt('d1j', 'man') + 1), man: t > wt('d1j', 'man') }), { tr: 'slide', fx: 960 });
  S(T0('d1k'), (t) => sceneLanding(t, { hero: 'point', hx: 640, dog: 'sit', dx: 1060, marks: 1 + Math.floor(prog(t, wt('d1k', 'every'), LINE.d1k.t1 + 1.5) * 4), marksAt: wt('d1k', 'scratch'), labels: ['00:00', '00:30', '01:00', '01:30'] }), { tr: 'wipe', fx: 860 });
  S(T0('d1l'), (t) => { section(t, { level: lv(t), dots: [-40, 20], marks: [4.2, 5.4, 6.1, 6.4], marksAt: T0('d1l') }); { const k = spring(prog(t, wt('d1l', '6.4'), wt('d1l', '6.4') + .5)); if (k > 0) { c.save(); c.translate(1400, 380); c.scale(k, k); text('6.4 M', 0, 0, 150, NIGHT.bad, { font: MONO(150) }); c.restore(); } } hudCard(t, wt('d1l', '6.4') + .9, 1250, 560, 'drop', 'PEAK 6.4 M', '01:30', 'bad', [SEC.x + 115, SEC.base - 6.4 * SEC.m]); }, { tr: 'cut', fx: 900, vz: .9 });
  // day 2
  S(T0('d2a'), (t) => sceneLanding(t, { night: false, hero: 'floor', hx: 680, dog: 'lie', dx: 1080, marks: 4, marksAt: -10, items: wt('d2a', 'count') }), { tr: 'dark', fx: 900 });
  S(T0('d2b'), (t) => { sceneLanding(t, { night: false, hero: 'write', hx: 640, item: 'notebook', dog: 'lie', dx: 1080, marks: 4, marksAt: -10, items: -10 }); paperCard(t, T0('d2b') + .1, 1150, 120, 'SUPPLIES', [{ ic: 'drop', label: 'Water', val: '1.5 L', k: .15, col: '#3B8EEA' }, { ic: 'can', label: 'Protein bars', val: '2', k: .2, col: '#C8963E' }, { ic: 'paw', label: 'Dog treats', val: '150 g', k: .35, col: '#A8322A' }, { ic: 'battery', label: 'Phone', val: '34%', k: .34, col: '#3DDC84' }]); }, { tr: 'zoom', fx: 1300, z: [1, 1.02] });
  S(T0('d2c'), (t) => { sceneTown(t, { night: false, water: 780 }); hudCard(t, wt('d2c', 'surrounded'), 300, 300, 'drop', 'WATER: EVERYWHERE', null, 'info'); hudCard(t, wt('d2c', 'drop'), 300, 420, 'warn', 'DRINKABLE: 0', null, 'bad'); }, { tr: 'slide', fx: 900 });
  S(T0('d2d'), (t) => sceneContam(t, T0('d2d') + .3), { tr: 'wipe', fx: 960, vz: .9 });
  S(T0('d2e'), (t) => { sceneTarp(t, { fill: 0 }); hudCard(t, wt('d2e', 'three'), 200, 200, 'drop', '3 M² TARP', 'from the roof hatch', 'res'); hudCard(t, wt('d2e', '1 millimetre'), 1250, 200, 'drop', '1 MM × 1 M² = 1 L', null, 'ok'); }, { tr: 'zoom', fx: 960 });
  S(wt('d2e', '1 millimetre'), (t) => sceneFormula(t, wt('d2e', '1 millimetre')), { tr: 'wipe', fx: 960, vz: .7 });
  S(T0('d2f'), (t) => { sceneTarp(t, { fill: prog(t, T0('d2f'), LINE.d2f.t1) }); counter(t, wt('d2f', '11 litres'), .8, 1500, 300, 0, 11, 140, NIGHT.line, ' L'); }, { tr: 'cut', z: [1.04, 1.1], fx: 960 });
  // day 3 night
  S(T0('d3a'), (t) => sceneEars(t, T0('d3a')), { tr: 'dark', fx: 960, z: [1, 1.05] });
  S(T0('d3b'), (t) => sceneLanding(t, { view: 'light', lightK: prog(t, wt('d3b', 'green'), LINE.d3b.t1 + 1), hero: 'look', hx: 820, dog: 'alert', dx: 1080, ddir: 1, marks: 4, marksAt: -10 }), { tr: 'wipe', fx: 1250 });
  S(wt('d3c', 'jumps'), (t) => { const a = wt('d3c', 'jumps'); section(t, { level: 5.2 + .4 * eo(prog(t, a, a + 1.4)), dots: [-40, 20] }); timerBox(t, a - .4, 1380, 300, 3 * 60 + 10, 'AM', 'res'); hudCard(t, wt('d3c', '40'), 1150, 520, 'drop', '+40 CM', 'in 20 minutes', 'bad', [SEC.x + 115, SEC.base - 5.6 * SEC.m]); }, { tr: 'zoom', fx: 900, vz: .9 });
  S(T0('d3d'), (t) => sceneLog(t, T0('d3d'), [{ at: wt('d3d', 'time'), v: ['3', '02:00', '+40 CM'] }]), { tr: 'slide', fx: 960, vz: .85 });
  S(T0('d3e'), (t) => { sceneTown(t, { night: false, water: 800, helis: true }); const k = eo(prog(t, wt('d3e', '2 kilo'), wt('d3e', '2 kilo') + .8)); c.strokeStyle = '#1E4E8A'; c.lineWidth = 4; c.setLineDash([12, 10]); [1, 2].forEach(r => { c.beginPath(); c.arc(1400, 560, r * 420 * k, 0, TAU); c.stroke(); }); c.setLineDash([]); if (k > 0) { text('1 KM', 1400 - 430, 520, 36, '#fff', { font: MONO(36) }); text('2 KM', 1400 - 850, 520, 36, '#fff', { font: MONO(36) }); } }, { tr: 'dark', fx: 1000, vz: .8 });
  S(wt('d3f', 'by night'), (t) => { sceneTown(t, { night: true, water: 800, lit: 0, flash: true }); }, { tr: 'cut', z: [1.25, 1.35], pan: [160, 180], cy: 420, fx: 1500 });
  S(T0('d3f'), (t) => sceneTown(t, { night: false, water: 800, tarp: true }), { tr: 'zoom', z: [1.25, 1.32], pan: [160, 170], cy: 420, fx: 1500 });
  S(T0('d3g'), (t) => sceneThree(t, T0('d3g')), { tr: 'wipe', fx: 960, vz: .75 });
  S(T0('d3h'), (t) => { sceneTown(t, { night: false, water: 800, helis: true, tarp: true }); text('HELICOPTERS', 380, 540, 40, '#fff', { font: MONO(40) }); counter(t, wt('d3h', 'three'), .6, 380, 640, 0, 3, 120, '#fff'); text('STOPPED', 800, 540, 40, '#fff', { font: MONO(40) }); if (t > wt('d3h', 'none')) text('0', 800, 640, 120, NIGHT.bad, { font: MONO(120) }); }, { tr: 'slide', fx: 700 });
  // day 4
  S(T0('d4a'), (t) => sceneLog(t, T0('d4a') - 1, [{ at: -10, v: ['3', '02:00', '+40 CM'] }, { at: T0('d4a') + .6, v: ['4', '02:00', '+40 CM'] }]), { tr: 'dark', fx: 960, vz: .85 });
  S(T0('d4b'), (t) => sceneStairs(t, { dog: t > wt('d4b', 'plants') ? 'alert' : 'walk' }), { tr: 'wipe', fx: 800 });
  S(T0('d4c'), (t) => { sceneStairs(t, { gap: true, dog: 'alert' }); hudCard(t, wt('d4c', 'gone'), 1250, 380, 'warn', 'STEP GONE', '9 m, under the water', 'bad', [1270, 790]); }, { tr: 'cut', z: [1.1, 1.18], pan: [120, 160], fx: 1150 });
  S(T0('d4d'), (t) => { sceneManhole(t, wt('d4d', 'manhole')); ribbon(t, wt('d4d', 'never'), 'NO BOTTOM = NO STEP', 300, 2.4); }, { tr: 'zoom', fx: 960, vz: .9 });
  // day 5
  S(T0('d5a'), (t) => { valleyMap(t, { light: lerp(.3, .82, prog(t, T0('d5a'), wt('d5a', 'stops'))) }); hudCard(t, wt('d5a', 'tower') , 1380, 820, 'light', 'IT STOPS HERE', null, 'ok'); }, { tr: 'dark', fx: 1100, vz: .85 });
  S(T0('d5b'), (t) => sceneBoat(t, { boat: prog(t, T0('d5b'), wt('d5b', 'rowing') + 1), boatFrom: 200, boatTo: 780 }), { tr: 'wipe', fx: 960 });
  S(T0('d5c'), (t) => { sceneBoat(t, { boat: 1, boatTo: 780, bag: wt('d5c', 'dry'), dog: 'sit', dx: 1060 }); hudCard(t, wt('d5c', 'four'), 1000, 300, 'drop', '4 L', 'dry bag on the step', 'ok', [1160, 620]); }, { tr: 'cut', z: [1.08, 1.14], fx: 900 });
  S(wt('d5d', 'seventh') - .9, (t) => sceneQuote(t, wt('d5d', 'seventh') - .8, ["DON'T BE HERE", 'ON THE SEVENTH NIGHT.']), { tr: 'zoom', fx: 960, vz: .7 });
  S(T0('d5e'), (t) => valleyMap(t, { light: lerp(.82, .05, eio(prog(t, T0('d5e'), LINE.d5e.t1 + .5))) }), { tr: 'slide', fx: 1000, vz: .85 });
  // day 6
  S(T0('d6a'), (t) => scenePhoneSig(t, wt('d6a', 'one bar'), { pct: '11%' }), { tr: 'dark', fx: 960, vz: 1.1 });
  S(T0('d6b'), (t) => { blueprint(t); gauge(t, wt('d6b', '98%'), 960, 440, 92, 98, 'UPPER RESERVOIR'); }, { tr: 'zoom', fx: 960, vz: .9 });
  S(T0('d6c'), (t) => sceneChain(t, wt('d6c', 'every night')), { tr: 'wipe', fx: 960, vz: .6 });
  S(T0('d6d'), (t) => scenePhoneSig(t, 0, { pct: '9%', air: true }), { tr: 'slide', fx: 960, vz: 1.1 });
  // day 7
  S(T0('d7a'), (t) => sceneClock(t, T0('d7a') + .3, '02:00', 'NO GREEN LIGHT'), { tr: 'dark', fx: 960, vz: .8 });
  S(T0('d7b'), (t) => sceneClock(t, T0('d7b'), '03:10', 'NO RISE'), { tr: 'cut', fx: 960, vz: .8 });
  S(T0('d7c'), (t) => { const a = wt('d7c', 'climbing'); section(t, { level: levelAt(t, [[0, 4.8], [a, 4.8], [wt('d7c', '40'), 5.2], [wt('d7c', '90'), 5.7], [wt('d7c', 'metre'), 6.3], [LINE.d7c.t1 + 3, 7.4]]), dots: [-40, 20] }); hudCard(t, wt('d7c', 'stop'), 1150, 330, 'warn', 'STILL RISING', null, 'bad'); counter(t, wt('d7c', '40'), 2.6, 1400, 560, 40, 150, 120, NIGHT.bad, ' CM'); }, { tr: 'zoom', fx: 900, vz: .9 });
  S(T0('d7d'), (t) => sceneBoat(t, { boat: prog(t, T0('d7d'), wt('d7d', 'bumps') + .3), boatFrom: 100, boatTo: 820, empty: true, dog: 'alert', dx: 1180 }), { tr: 'dark', fx: 900 });
  S(wt('d7e', 'empty') - .4, (t) => sceneBoat(t, { boat: 1, boatTo: 820, empty: true, dog: t > T0('d7f') ? 'howl' : 'alert', dx: 1150 }), { tr: 'cut', z: [1.15, 1.25], pan: [80, 120], fx: 950 });
  S(T0('o1'), (t) => sceneOutro(t, T0('o1') + .2), { tr: 'dark', fx: 900 });
  S(T0('o2'), (t) => sceneEp2(t, T0('o2')), { tr: 'zoom', fx: 960, vz: .8 });
  finalizeShots();
  // day stamps
  DS = [[T0('d1a'), 'DAY 1 — 23:15'], [T0('d1h'), 'DAY 1 — 23:41'], [T0('d2a'), 'DAY 2 — 07:00'], [T0('d3a'), 'DAY 3 — 02:00'], [T0('d3e'), 'DAY 3 — 13:00'], [T0('d4a'), 'DAY 4 — 03:10'], [T0('d5a'), 'DAY 5 — 02:00'], [T0('d6a'), 'DAY 6 — 11:00'], [T0('d7a'), 'DAY 7 — 02:00']];
  initEvents();
}
// ---------- events for audio
const EV = []; const ev = (t, type, x = {}) => EV.push({ t: +t.toFixed(3), type, ...x });
function initEvents() {
  ev(0, 'mood', { v: 'tense' }); ev(T0('d1a'), 'mood', { v: 'calm' }); ev(wt('d1b', 'screams'), 'alert'); ev(wt('d1b', 'screams'), 'mood', { v: 'tense' });
  ev(wt('d1h', 'wave'), 'sting'); ev(T0('d2a'), 'mood', { v: 'warm' }); ev(T0('d3a'), 'mood', { v: 'calm' }); ev(wt('d3c', 'jumps'), 'sting');
  ev(T0('d3e'), 'mood', { v: 'warm' }); ev(T0('d4a'), 'mood', { v: 'tense' }); ev(wt('d4c', 'gone'), 'thud');
  ev(T0('d5a'), 'mood', { v: 'calm' }); ev(wt('d5d', 'seventh'), 'sting'); ev(T0('d6a'), 'mood', { v: 'warm' }); ev(T0('d7a'), 'mood', { v: 'hush' });
  ev(T0('d7c'), 'mood', { v: 'tense' }); ev(wt('d7d', 'bumps'), 'thud'); ev(T0('o1'), 'mood', { v: 'calm' });
  ev(wt('d4b', 'plants'), 'click'); ev(T0('d1h'), 'wind', { d: 6, g: 1 }); ev(T0('d2e'), 'wind', { d: 8, g: .5 });
  for (const s of SHOTS) if (s.i && s.tr !== 'cut') ev(s.at, 'whoosh');
}
function getEvents() { return { events: EV.slice().sort((a, b) => a.t - b.t), dur: DUR }; }

function renderAt(t) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  if (t < 0) return thumb();
  drawShots(t);
  let ds = null; for (const d of DS) if (t >= d[0]) ds = d; if (ds && t < T0('o1')) dayStamp(t, ds[1], ds[0]);
  vignette(.3); drawCaptions(t); grain(t);
  if (VERT) reelTop(t);
  if (VERT && t >= DUR) reelEnd(t - DUR);
}
function reelEnd(lt) { // 9:16 only: end card rendered past DUR
  const k = eo(lt / .4); c.save(); c.globalAlpha = k; c.fillStyle = '#06080D'; c.fillRect(0, 0, W, H); sky(true, lt); water(1500, lt); tower(W / 2 + 220, 1560, .8, lt, { night: true, glow: true });
  text('WHAT HAPPENS', W / 2, 700, 92, '#fff', {}); text('ON NIGHT 7?', W / 2, 810, 92, NIGHT.bad, {});
  rr(W / 2 - 400, 960, 800, 110, 16); c.fillStyle = '#FFD43B'; c.fill(); text('FULL EPISODE ON THE CHANNEL', W / 2, 1016, 40, '#111', { shadow: false });
  c.restore();
}
function reelTop(t) { // 9:16 header above the picture band
  const k = clamp((t - 0) / .3); c.save(); c.globalAlpha = k;
  text('DAM BREAK · 7 DAYS IN A WATER TOWER', W / 2, 260, 40, '#fff', { w: 900 }); c.restore();
}

function thumb() { // YouTube cover: hero big on the left, scene blurred/darkened on the right, <= 8 words
  const t = 3.3; c.save(); c.filter = 'blur(3px)'; sceneTown(t, { water: 760, lit: .05, glow: true, light: .55 }); c.restore();
  const g = c.createLinearGradient(700, 0, 1920, 0); g.addColorStop(0, 'rgba(6,8,13,0)'); g.addColorStop(.35, 'rgba(6,8,13,.78)'); g.addColorStop(1, 'rgba(6,8,13,.9)'); c.fillStyle = g; c.fillRect(0, 0, 1920, 1080);
  const rim = c.createRadialGradient(420, 560, 40, 420, 560, 520); rim.addColorStop(0, 'rgba(255,184,77,.28)'); rim.addColorStop(1, 'rgba(255,184,77,0)'); c.fillStyle = rim; c.fillRect(0, 0, 1000, 1080);
  drawHero(430, 1240, 2.7, POSES.hold, { t, item: 'flashlight', brow: -.8 });
  drawDog(820, 1130, 2.0, 'alert', { t: 1, dir: -1 });
  c.save(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = SANS(118, 900); c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 20;
  c.fillText('THE WATER', 1010, 270); c.fillText('RISES AT', 1010, 400);
  c.font = MONO(190); c.fillStyle = '#FF3B30'; c.shadowColor = 'rgba(255,59,48,.75)'; c.shadowBlur = 40; c.fillText('3:10', 1000, 560); c.restore();
  c.save(); c.translate(1300, 760); c.rotate(-.045); rr(-300, -62, 600, 124, 10); c.fillStyle = '#FFD43B'; c.fill(); c.font = SANS(70, 900); c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EVERY NIGHT', 0, 4); c.restore();
}
