// Survival-animation engine (Canvas 2D, deterministic renderAt(t)). Built on the yeti/eti-motion engine ideas.
// World is 1920x1080 logical; 16:9 renders 1:1, 9:16 (fmt=v) crops around a per-beat focus.
const QS = new URLSearchParams(location.search);
const VERT = QS.get('fmt') === 'v';
const W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080, FPS = 30;
const cv = document.getElementById('c'); cv.width = W; cv.height = H; let c = cv.getContext('2d');

// ---------- utils
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eo = k => 1 - Math.pow(1 - clamp(k), 3);                       // ease-out cubic (~cubic-bezier(.16,1,.3,1))
const eio = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const spring = k => { k = clamp(k); return 1 - Math.exp(-6.5 * k) * Math.cos(9 * k); }; // damped overshoot
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;
function hex(h) { if (h.startsWith('rgb')) return h.match(/[\d.]+/g).slice(0, 3).map(Number); h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function mix(a, b, k) { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; }
function alpha(col, a) { const A = hex(col); return `rgba(${A.join(',')},${a})`; }
const shade = (col, k) => mix(col, '#000000', k), tint = (col, k) => mix(col, '#ffffff', k);

// ---------- palettes (from the channel manual)
const DAY = { sky1: '#DFDEC6', sky2: '#ADC0C2', field: '#788856', grass: '#505D36', olive: '#3B3D24', barn: '#A8322A', paper: '#F6F2E7' };
const NIGHT = { bg0: '#0B0F1A', bg1: '#121A2B', line: '#3B8EEA', warm: '#FFB84D', bad: '#E53935', ok: '#3DDC84', res: '#F5C518' };
const INK = '#2A2620';

// ---------- fonts
const SANS = (s, w = 900) => `${w} ${s}px Montserrat`, MONO = s => `800 ${s}px JBM`;
function text(str, x, y, size, fill, o = {}) {
  c.save(); c.font = o.font || SANS(size, o.w || 900); c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  if (o.ls) c.letterSpacing = o.ls + 'px';
  if (o.shadow !== false) { c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = o.blur ?? 14; c.shadowOffsetY = 3; }
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.stroke; c.strokeStyle = o.sc || 'rgba(10,12,20,.9)'; c.strokeText(str, x, y); c.shadowColor = 'transparent'; }
  c.fillStyle = fill; c.fillText(str, x, y); c.restore();
}
function fitSize(str, size, maxW, font = SANS) { c.font = font(size); const w = c.measureText(str).width; return w > maxW ? size * maxW / w : size; }
function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h), r); }

// ---------- generic shapes
function ell(x, y, rx, ry, fill, line, lw = 2.5, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), rot, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = lw; c.strokeStyle = line; c.stroke(); } }
function limb(x1, y1, x2, y2, w, col, line) { c.lineCap = 'round'; if (line) { c.strokeStyle = line; c.lineWidth = w + 5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); } c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function poly(pts, fill, line, lw = 2.5) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = lw; c.strokeStyle = line; c.lineJoin = 'round'; c.stroke(); } }
function groundShadow(x, y, rx, a = .28) { c.save(); const g = c.createRadialGradient(x, y, 0, x, y, rx); g.addColorStop(0, `rgba(20,16,10,${a})`); g.addColorStop(1, 'rgba(20,16,10,0)'); c.fillStyle = g; c.scale(1, .22); c.beginPath(); c.arc(x, y / .22, rx, 0, TAU); c.fill(); c.restore(); }

// ---------- HERO (own design: teal cap with orange tab, mustard hoodie, jeans, boots)
const HEROC = { skin: '#EFC6A0', cap: '#2F5D62', tab: '#E8742A', hood: '#C8963E', jeans: '#3E5A7A', boot: '#5A3B2A', hair: '#3A2A1E' };
// angles: + = forward (toward the face) for arms AND legs; check every pose facing both ways
// pose: {lean, head, aB:[sh,el], aF:[sh,el], lB:[hip,knee], lF:[hip,knee], drop, brow, mouth, look, item}
const POSES = {
  stand: { lean: 0, head: 0, aB: [-0.12, 0.25], aF: [0.1, 0.3], lB: [.05, 0], lF: [-.05, 0], drop: 0 },
  hold: { lean: 0, head: .05, aB: [-0.1, 0.3], aF: [0.7, 1.5], lB: [.05, 0], lF: [-.05, 0], drop: 0 },
  point: { lean: -.03, head: -.05, aB: [-0.1, 0.25], aF: [1.55, 0.1], lB: [.08, 0], lF: [-.08, 0], drop: 0 },
  carry: { lean: .06, head: .08, aB: [0.6, 1.2], aF: [0.75, 1.25], lB: [.1, 0], lF: [-.1, 0], drop: 0 },
  crouch: { lean: .4, head: -.2, aB: [0.7, 0.6], aF: [1.1, 0.4], lB: [1.25, 2.3], lF: [1.0, 2.1], drop: 58 },
  sit: { lean: -.05, head: .1, aB: [0.25, 0.9], aF: [0.45, 1.1], lB: [1.5, 1.45], lF: [1.55, 1.5], drop: 54 },
  floor: { lean: .05, head: .1, aB: [0.3, 0.8], aF: [0.6, 0.9], lB: [1.5, -.2], lF: [1.35, .3], drop: 100 },
  look: { lean: -.06, head: -.3, aB: [-0.15, 0.2], aF: [-0.05, 0.35], lB: [.06, 0], lF: [-.06, 0], drop: 0 },
  phone: { lean: .04, head: .28, aB: [-0.12, 0.3], aF: [0.35, 2.1], lB: [.05, 0], lF: [-.05, 0], drop: 0 },
  write: { lean: .3, head: .3, aB: [0.6, 1.1], aF: [0.8, 1.2], lB: [1.5, 1.45], lF: [1.55, 1.5], drop: 54 },
};
function blendPose(a, b, k) { const o = {}; for (const key in a) { const v = a[key]; o[key] = Array.isArray(v) ? v.map((x, i) => lerp(x, b[key][i], k)) : (typeof v === 'number' ? lerp(v, b[key] ?? v, k) : (k < .5 ? v : b[key])); } return o; }
function walkPose(ph, amp = 1) {
  const s = Math.sin(ph), s2 = Math.sin(ph + Math.PI);
  return { lean: .06 * amp, head: .02, aB: [.45 * s * amp, .35], aF: [-.45 * s * amp, .4], lB: [.5 * s * amp, Math.max(0, -Math.cos(ph)) * .9 * amp], lF: [.5 * s2 * amp, Math.max(0, Math.cos(ph)) * .9 * amp], drop: -Math.abs(Math.cos(ph)) * 6 * amp + 4 };
}
// dir: 1 faces right, -1 left. o: {t, brow (-1 worried..1 calm), mouth (0 line, 1 open), blinkSeed, item:'flashlight'|'phone'|'jug'|'box'|'notebook'}
function drawHero(x, y, s, P, o = {}) {
  const t = o.t || 0, dir = o.dir || 1, HERO = o.pal ? { ...HEROC, ...o.pal } : HEROC;
  c.save(); c.translate(x, y); groundShadow(0, 0, 80 * s); c.scale(s * dir, s);
  const ln = shade(HERO.hood, .55), breathe = Math.sin(t * 2.2) * 1.6;
  const hipY = -110 + P.drop, shY = -196 + P.drop + breathe * .5;
  const hipX = 0, shX = Math.sin(P.lean) * 86;
  const leg = (a, k, front) => {
    const kx = hipX + Math.sin(a) * 56, ky = hipY + Math.cos(a) * 56;
    const fa = a - k, fx = kx + Math.sin(fa) * 56, fy = ky + Math.cos(fa) * 56;
    const col = front ? HERO.jeans : shade(HERO.jeans, .18);
    limb(hipX, hipY, kx, ky, 27, col, shade(HERO.jeans, .5)); limb(kx, ky, fx, fy, 24, col, shade(HERO.jeans, .5));
    rr(fx - 13, fy - 8, 38, 20, 9); c.fillStyle = front ? HERO.boot : shade(HERO.boot, .2); c.fill(); c.lineWidth = 2.5; c.strokeStyle = shade(HERO.boot, .5); c.stroke();
  };
  const arm = (a, e, front) => {
    const ex = shX + Math.sin(a) * 48, ey = shY + Math.cos(a) * 48;
    const ha = a + e, hx = ex + Math.sin(ha) * 46, hy = ey + Math.cos(ha) * 46;
    const col = front ? HERO.hood : shade(HERO.hood, .2);
    limb(shX, shY, ex, ey, 23, col, ln); limb(ex, ey, hx, hy, 20, col, ln);
    ell(hx, hy, 11, 11, HERO.skin, shade(HERO.skin, .45), 2.5);
    return [hx, hy];
  };
  arm(P.aB[0], P.aB[1], false); leg(P.lB[0], P.lB[1], false);
  // torso (hoodie) with soft side shading + pocket
  c.save(); c.beginPath(); c.moveTo(shX - 36, shY - 4); c.quadraticCurveTo(shX, shY - 20, shX + 36, shY - 4);
  c.quadraticCurveTo(hipX + 40, (shY + hipY) / 2, hipX + 35, hipY + 10); c.quadraticCurveTo(hipX, hipY + 18, hipX - 35, hipY + 10);
  c.quadraticCurveTo(hipX - 40, (shY + hipY) / 2, shX - 36, shY - 4); c.closePath();
  const g = c.createLinearGradient(-40, 0, 40, 0); g.addColorStop(0, shade(HERO.hood, .14)); g.addColorStop(.6, HERO.hood); g.addColorStop(1, tint(HERO.hood, .16));
  c.fillStyle = g; c.fill(); c.lineWidth = 2.5; c.strokeStyle = ln; c.stroke();
  c.strokeStyle = 'rgba(255,214,150,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(shX + 34, shY + 4); c.quadraticCurveTo(hipX + 38, (shY + hipY) / 2, hipX + 33, hipY + 6); c.stroke(); // warm rim light
  rr(hipX - 22 + shX * .4, hipY - 36, 46, 22, 9); c.fillStyle = shade(HERO.hood, .12); c.fill();
  ell(shX - 10, shY - 6, 30, 13, shade(HERO.hood, .22), ln, 2); // hood collar
  c.strokeStyle = '#EFE6D2'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(shX + 4, shY + 2); c.lineTo(shX + 2, shY + 26); c.moveTo(shX + 14, shY + 2); c.lineTo(shX + 15, shY + 24); c.stroke();
  c.restore();
  leg(P.lF[0], P.lF[1], true);
  // head
  const hx = shX + Math.sin(P.lean) * 30 + 4, hy = shY - 50, hr = 48;
  c.save(); c.translate(hx, hy); c.rotate(P.head);
  const hg = c.createRadialGradient(10, -12, 8, 0, 0, hr); hg.addColorStop(0, tint(HERO.skin, .12)); hg.addColorStop(1, shade(HERO.skin, .08));
  ell(0, 0, hr, hr, hg, shade(HERO.skin, .45), 2.5);
  c.fillStyle = 'rgba(80,60,45,.55)'; for (let i = 0; i < 9; i++) { const a = .55 + i * .2; c.beginPath(); c.arc(Math.cos(a) * 34 + 6, Math.sin(a) * 30 + 8, 1.6, 0, TAU); c.fill(); } // stubble dots
  ell(-hr + 6, 4, 9, 12, HERO.skin, shade(HERO.skin, .45), 2.5); // ear
  const blink = (hash(Math.floor((t + (o.blinkSeed || 0)) / 3.3)) < .8 && ((t + (o.blinkSeed || 0)) % 3.3) < .12);
  const lk = o.look || 0, ex1 = 14 + lk * 4, ex2 = 34 + lk * 4;
  c.fillStyle = INK;
  if (blink) { c.fillRect(ex1 - 5, -2, 10, 3); c.fillRect(ex2 - 5, -2, 10, 3); } else { ell(ex1, 0, 4.6, 5.4, INK); ell(ex2, 0, 4.2, 5.2, INK); }
  const br = o.brow ?? .4; c.strokeStyle = HERO.hair; c.lineWidth = 4.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(ex1 - 8, -14 - br * 2); c.lineTo(ex1 + 6, -15 + br * 3); c.stroke(); c.beginPath(); c.moveTo(ex2 - 6, -15 + br * 3); c.lineTo(ex2 + 8, -14 - br * 2); c.stroke();
  const m = o.mouth || 0; c.lineWidth = 3.5; c.strokeStyle = shade(HERO.skin, .6);
  if (m > .15) ell(27, 22, 7, 4 + m * 5, shade(HERO.skin, .65)); else { c.beginPath(); c.moveTo(19, 22); c.quadraticCurveTo(27, 24 + br * 2, 35, 21); c.stroke(); }
  // cap: dome + brim + own orange tab
  c.beginPath(); c.arc(0, -8, hr + 2, Math.PI * 1.02, Math.PI * 2.0); c.closePath(); c.fillStyle = HERO.cap; c.fill(); c.lineWidth = 2.5; c.strokeStyle = shade(HERO.cap, .5); c.stroke();
  rr(10, -16, 58, 12, 6); c.fillStyle = shade(HERO.cap, .15); c.fill(); c.stroke();
  rr(-30, -40, 14, 10, 3); c.fillStyle = HERO.tab; c.fill();
  if (o.lamp) { ell(-6, -30, 9, 7, '#2a2a2a'); const lg = c.createRadialGradient(4, -30, 2, 4, -30, 60); lg.addColorStop(0, o.lamp); lg.addColorStop(1, alpha(o.lamp, 0)); c.fillStyle = lg; c.beginPath(); c.arc(4, -30, 60, 0, TAU); c.fill(); ell(2, -30, 6, 6, '#eaffea'); }
  c.restore();
  const hand = arm(P.aF[0], P.aF[1], true);
  if (o.item) drawItem(o.item, hand[0], hand[1], t);
  c.restore();
}
function drawItem(k, x, y, t) {
  c.save(); c.translate(x, y);
  if (k === 'flashlight') { rr(-6, -10, 44, 20, 6); c.fillStyle = '#4A4F5A'; c.fill(); rr(34, -13, 14, 26, 4); c.fillStyle = '#6A707C'; c.fill();
    const g = c.createRadialGradient(48, 0, 4, 48, 0, 260); g.addColorStop(0, 'rgba(255,226,150,.55)'); g.addColorStop(1, 'rgba(255,226,150,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(48, -10); c.lineTo(330, -110); c.lineTo(330, 110); c.lineTo(48, 10); c.fill(); }
  if (k === 'phone') { rr(-8, -26, 24, 42, 5); c.fillStyle = '#20232B'; c.fill(); rr(-5, -22, 18, 32, 3); c.fillStyle = '#7FB8FF'; c.fill(); }
  if (k === 'jug') { rr(-22, -10, 44, 54, 10); c.fillStyle = 'rgba(160,210,240,.85)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#3A6A8A'; c.stroke(); rr(-8, -18, 16, 10, 3); c.fillStyle = '#2F7FC0'; c.fill(); }
  if (k === 'box') { rr(-40, -20, 80, 56, 4); c.fillStyle = '#C49A62'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#7A5A30'; c.stroke(); c.beginPath(); c.moveTo(-40, -6); c.lineTo(40, -6); c.stroke(); }
  if (k === 'notebook') { rr(-6, -24, 40, 30, 3); c.fillStyle = DAY.paper; c.fill(); c.strokeStyle = '#9A8F78'; c.lineWidth = 2; c.stroke(); }
  c.restore();
}

// ---------- DOG: border collie (black, white chest + muzzle blaze, sharp ears). poses: stand, walk, sit, lie, bark, sniff, alert
function drawDog(x, y, s, pose, o = {}) {
  const t = o.t || 0, dir = o.dir || 1, BL = '#1E1E22', WH = '#F4F1EA', ln = '#0E0E10';
  c.save(); c.translate(x, y); groundShadow(0, 0, 70 * s, .25); c.scale(s * dir, s);
  const br = 1 + Math.sin(t * (pose === 'bark' ? 9 : 4.2)) * .035, ph = (o.ph ?? t * 9);
  const sit = pose === 'sit', lie = pose === 'lie', walking = pose === 'walk' || pose === 'run';
  const cx = sit ? -6 : 0, cy = sit ? -50 : lie ? -30 : -62, rot = sit ? -.62 : 0;
  const bp = (lx, ly) => [cx + lx * Math.cos(rot) - ly * Math.sin(rot), cy + lx * Math.sin(rot) + ly * Math.cos(rot)];
  const legs = [[38, 1, 0], [-40, 1, 1], [30, 0, 2], [-48, 0, 3]];
  const drawLeg = ([lx, front, i]) => {
    const col = front ? BL : '#141417'; let [x1, y1] = bp(lx, 10), x2, y2;
    if (sit && lx < 0) { ell(x1 + 6, -16, 26, 16, col, ln, 2.5); x2 = x1 + 30; y2 = 0; ell(x2, -5, 11, 6, col, ln, 2); return; }
    const sw = walking ? Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? .6 : 0)) * .45 : 0;
    x2 = sit ? x1 + 2 : x1 + Math.sin(sw) * 44; y2 = 0;
    if (lie) { x2 = x1 + (lx > 0 ? 44 : 30); y2 = -4; y1 = cy + 8; }
    limb(x1, y1, x2, y2 - 6, 15, col, ln); ell(x2 + 4, y2 - 5, 10, 6, lx > 0 && front ? WH : col, ln, 2);
  };
  legs.filter(l => !l[1]).forEach(drawLeg);
  const wag = Math.sin(t * (o.happy ? 14 : 5)) * (o.happy ? .5 : .22), [tx0, ty0] = bp(-58, -6);
  c.save(); c.translate(tx0, ty0); c.rotate(.9 + wag + (sit ? .5 : 0) + (lie ? .4 : 0));
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-26, 30, -10, 62); c.lineWidth = 15; c.lineCap = 'round'; c.strokeStyle = BL; c.stroke();
  c.beginPath(); c.moveTo(-14, 50); c.quadraticCurveTo(-11, 58, -10, 62); c.strokeStyle = WH; c.stroke(); c.restore();
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(1, br);
  ell(0, 0, 64, 27, BL, ln, 2.5); c.beginPath(); c.ellipse(46, 6, 22, 21, -.4, 0, TAU); c.fillStyle = WH; c.fill();
  c.restore();
  legs.filter(l => l[1]).forEach(drawLeg);
  const sniff = pose === 'sniff' ? 1 : 0, alert = pose === 'alert' || pose === 'howl' ? 1 : 0, howl = pose === 'howl' ? 1 : 0, [nx, ny] = bp(62, -18);
  const hx = nx + sniff * 16, hy = ny - 22 + sniff * 50 - alert * 8 + (pose === 'bark' ? Math.sin(t * 18) * 2 : 0) + (lie ? 4 : 0);
  c.save(); c.translate(hx, hy - howl * 14); c.rotate(sniff * .5 - howl * .75 + (o.tiltHead || 0));
  const ea = (1 - (o.ears ?? 1)) * 1.1; c.save(); c.translate(-6, -12); c.rotate(-ea); poly([[-10, 2], [-4, -32], [8, -2]], BL, ln); c.restore(); c.save(); c.translate(12, -13); c.rotate(-ea); poly([[-10, 1], [2, -33 + Math.sin(t * 3) * 2], [10, 1]], BL, ln); c.restore();
  ell(0, 0, 25, 23, BL, ln, 2.5);
  poly([[2, -22], [10, -22], [16, 10], [-2, 10]], WH);
  c.beginPath(); c.ellipse(24, 10, 21, 12, .08, 0, TAU); c.fillStyle = WH; c.fill(); c.strokeStyle = ln; c.lineWidth = 2; c.stroke();
  ell(43, 6, 6, 5, '#111');
  const blink = ((t + 1.3) % 3.9) < .13;
  if (blink) { c.fillStyle = '#111'; c.fillRect(6, -8, 10, 3); } else { ell(11, -6, 4.2, 4.6, '#2A1A0E'); c.fillStyle = '#fff'; c.beginPath(); c.arc(12.5, -7.5, 1.4, 0, TAU); c.fill(); }
  const open = pose === 'bark' ? (Math.sin(t * 18) > 0 ? 1 : .3) : howl ? .8 + .2 * Math.sin(t * 3) : (o.pant ? .5 + .5 * Math.sin(t * 9) : 0);
  if (open > .1) { c.beginPath(); c.moveTo(14, 18); c.quadraticCurveTo(28, 22 + open * 12, 40, 16); c.fillStyle = '#5A1E22'; c.fill(); if (o.pant) ell(26, 24 + open * 6, 6, 8 * open, '#E8737A'); }
  c.restore(); c.restore();
}

// ---------- icons (simple flat vectors, centred, size ~ s)
function icon(k, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s / 40, s / 40); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
  const P = d => c.fill(new Path2D(d)), S = d => c.stroke(new Path2D(d));
  switch (k) {
    case 'drop': P('M0 -18 C8 -6 14 2 14 8 A14 14 0 0 1 -14 8 C-14 2 -8 -6 0 -18Z'); break;
    case 'flame': P('M0 -18 C10 -6 14 0 12 9 A12 12 0 0 1 -12 9 C-13 2 -6 -2 -4 -10 C-2 -4 2 -2 0 -18Z'); break;
    case 'bolt': P('M4 -18 L-10 2 L0 2 L-4 18 L10 -2 L0 -2Z'); break;
    case 'snow': for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); S('M0 -16 L0 16 M-5 -12 L0 -7 L5 -12 M-5 12 L0 7 L5 12'); } break;
    case 'can': P('M-11 -14 H11 V14 H-11Z'); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-11, -4, 22, 8); break;
    case 'battery': S('M-14 -8 H12 V8 H-14Z M12 -3 H16 V3'); c.fillRect(-11, -5, 13, 10); break;
    case 'clock': S('M0 -15 A15 15 0 1 1 -0.1 -15 M0 -8 V0 L6 4'); break;
    case 'warn': P('M0 -17 L16 13 H-16Z'); c.fillStyle = '#111'; c.fillRect(-2, -6, 4, 10); c.fillRect(-2, 7, 4, 3); break;
    case 'paw': [[-9, -6], [-3, -12], [4, -12], [10, -6]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 4, 0, TAU); c.fill(); }); P('M-9 6 C-8 -3 8 -3 9 6 C10 13 -10 13 -9 6Z'); break;
    case 'house': P('M-15 0 L0 -14 L15 0 V15 H-15Z'); break;
    case 'radio': S('M-15 -4 H15 V14 H-15Z M-10 -4 L8 -16'); c.beginPath(); c.arc(6, 5, 5, 0, TAU); c.fill(); break;
    case 'thermo': S('M0 -16 V6'); c.beginPath(); c.arc(0, 10, 7, 0, TAU); c.fill(); break;
    case 'eye': S('M-16 0 Q0 -14 16 0 Q0 14 -16 0Z'); c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); break;
    case 'light': c.beginPath(); c.arc(0, -3, 10, 0, TAU); c.fill(); c.fillRect(-5, 8, 10, 7); break;
    case 'people': [[-8, 0], [8, 0]].forEach(([a]) => { c.beginPath(); c.arc(a, -8, 5, 0, TAU); c.fill(); P(`M${a - 8} 14 Q${a} -2 ${a + 8} 14Z`); }); break;
    case 'lock': S('M-7 -4 V-9 A7 7 0 0 1 7 -9 V-4'); c.fillRect(-11, -4, 22, 18); break;
    case 'ship': P('M-16 4 H16 L10 14 H-10Z'); c.fillRect(-6, -8, 12, 12); break;
  }
  c.restore();
}

// ---------- HUD card: icon + CAPS title + smaller subtitle, thin glowing frame in meaning colour, dashed leader
// col: ok (green) / res (yellow) / bad (red) / info (blue)
const CC = { ok: NIGHT.ok, res: NIGHT.res, bad: NIGHT.bad, info: NIGHT.line, warm: NIGHT.warm };
function hudCard(t, at, x, y, ic, title, sub, kind = 'info', lead = null, o = {}) {
  const k = eo(prog(t, at, at + .35)); if (k <= 0) return;
  const out = o.out ? 1 - prog(t, o.out, o.out + .25) : 1; if (out <= 0) return;
  const col = CC[kind] || kind, ts = o.ts || 36, ss = o.ss || 28;
  c.save(); c.font = SANS(ts, 800); const tw = c.measureText(title).width; c.font = SANS(ss, 600); const sw = sub ? c.measureText(sub).width : 0;
  const w = Math.round(Math.max(tw, sw) + 100), h = sub ? 104 : 72;
  const bx = Math.round(vclampX(x - (o.anchor === 'r' ? w : o.anchor === 'c' ? w / 2 : 0), w)), by = Math.round(y - h / 2);
  c.globalAlpha = out * clamp(k * 1.4);
  if (lead) { // dashed leader from card edge to object
    const sx = lead[0] < bx ? bx : (lead[0] > bx + w ? bx + w : lead[0]), sy = lead[1] < by ? by : (lead[1] > by + h ? by + h : y);
    c.setLineDash([8, 7]); c.lineDashOffset = -t * 20; c.strokeStyle = alpha(col, .9); c.lineWidth = 3;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(lerp(sx, lead[0], k), lerp(sy, lead[1], k)); c.stroke(); c.setLineDash([]);
    c.fillStyle = col; c.beginPath(); c.arc(lead[0], lead[1], 6 * k, 0, TAU); c.fill();
  }
  c.translate(bx + w / 2, y); c.scale(.94 + .06 * k, .94 + .06 * k); c.translate(-(bx + w / 2), -y);
  rr(bx, by, w, h, 14); c.fillStyle = 'rgba(11,15,26,.88)'; c.fill();
  c.shadowColor = col; c.shadowBlur = 14; c.lineWidth = 3; c.strokeStyle = col; c.stroke(); c.shadowBlur = 0;
  icon(ic, bx + 40, y, 34, col);
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = SANS(ts, 800);
  c.fillText(title, bx + 72, sub ? y - 18 : y + 1);
  if (sub) { c.font = SANS(ss, 600); c.fillStyle = 'rgba(255,255,255,.72)'; c.fillText(sub, bx + 72, y + 22); }
  c.restore();
}
// red diagonal ribbon with a phrase (accent, 1-2 per video)
function ribbon(t, at, str, y = 540, dur = 2.2) {
  const k = eo(prog(t, at, at + .3)), out = prog(t, at + dur, at + dur + .25); if (k <= 0 || out >= 1) return;
  const cx = VERT ? (VIEW[0] + VIEW[1]) / 2 : 960, mw = VERT ? (VIEW[1] - VIEW[0]) * .86 : 1500;
  c.save(); c.translate(cx, y); c.rotate(-.07); c.globalAlpha = 1 - out;
  const w = 2400 * k; c.fillStyle = NIGHT.bad; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 20; c.fillRect(-w / 2, -62, w, 124); c.shadowBlur = 0;
  const fs = fitSize(str, 84, mw); text(str, 0, 4, fs, '#fff', { shadow: false, ls: 4 }); c.restore();
}
// paper notebook card with resource bars
function paperCard(t, at, x, y, title, rows, o = {}) {
  const k = eo(prog(t, at, at + .4)); if (k <= 0) return; const out = o.out ? 1 - prog(t, o.out, o.out + .3) : 1; if (out <= 0) return;
  const w = o.w || 520, h = 96 + rows.length * 74;
  c.save(); c.globalAlpha = out; c.translate(vclampX(x, w), y + (1 - k) * 60); c.rotate(o.rot ?? -.025);
  c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 24; c.shadowOffsetY = 8; rr(0, 0, w, h, 6); c.fillStyle = DAY.paper; c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(59,142,234,.25)'; c.lineWidth = 2; for (let yy = 70; yy < h; yy += 37) { c.beginPath(); c.moveTo(16, yy); c.lineTo(w - 16, yy); c.stroke(); }
  c.strokeStyle = 'rgba(229,57,53,.45)'; c.beginPath(); c.moveTo(56, 0); c.lineTo(56, h); c.stroke();
  c.fillStyle = INK; c.font = SANS(36, 900); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(title, 74, 46);
  rows.forEach((r, i) => {
    const kk = eo(prog(t, at + .25 + i * .1, at + .7 + i * .1)), ry = 112 + i * 74;
    icon(r.ic, 34, ry, 30, r.col || INK);
    c.fillStyle = INK; c.font = SANS(30, 800); c.fillText(r.label, 74, ry - 14);
    c.textAlign = 'right'; c.fillText(r.val, w - 22, ry - 14); c.textAlign = 'left';
    rr(74, ry + 10, w - 96, 14, 7); c.fillStyle = 'rgba(42,38,32,.12)'; c.fill();
    rr(74, ry + 10, (w - 96) * clamp(r.k) * kk, 14, 7); c.fillStyle = r.col || '#3B8EEA'; c.fill();
  });
  c.restore();
}
// timer in red frame, e.g. "04:29 LEFT"
function timerBox(t, at, x, y, secs, label = 'LEFT', kind = 'bad') {
  const k = eo(prog(t, at, at + .3)); if (k <= 0) return; const col = CC[kind];
  const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(Math.floor(secs % 60)).padStart(2, '0');
  const str = `${mm}:${ss}`; c.save(); c.globalAlpha = k; c.font = MONO(64); const w = c.measureText(str).width + 170;
  rr(x - w / 2, y - 50, w, 100, 12); c.fillStyle = 'rgba(11,15,26,.9)'; c.fill(); c.shadowColor = col; c.shadowBlur = 16; c.lineWidth = 4; c.strokeStyle = col; c.stroke(); c.shadowBlur = 0;
  c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(str, x - w / 2 + 26, y + 2);
  c.font = MONO(30); c.fillStyle = '#fff'; c.fillText(label, x + w / 2 - 128, y + 4); c.restore();
}
// big number that counts (single number only; ranges appear whole)
function counter(t, at, dur, x, y, from, to, size, col, suffix = '') {
  const k = eo(prog(t, at, at + dur)); if (t < at) return; const v = Math.round(lerp(from, to, k));
  text(`${v}${suffix}`, x, y, size, col, { font: MONO(size) });
}

// ---------- day stamp (top-left, mono, types in)
function dayStamp(t, str, at) {
  const n = Math.floor(clamp((t - at) / .55) * str.length); if (n <= 0) return;
  const s = str.slice(0, n), x = VERT ? 60 : 64, y = VERT ? 150 : 70, fs = VERT ? 44 : 38;
  c.save(); c.font = MONO(fs); const w = c.measureText(str).width + 44;
  rr(x, y - 34, w, 68, 10); c.fillStyle = 'rgba(11,15,26,.78)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,184,77,.6)'; c.stroke();
  c.fillStyle = NIGHT.warm; c.textBaseline = 'middle'; c.fillText(s + (n < str.length || (t - at < 2.5 && (t * 2 % 1) < .5) ? '▌' : ''), x + 22, y + 2); c.restore();
}

// ---------- film grain (2-3%) + vignette
const GR = document.createElement('canvas'); GR.width = GR.height = 256;
{ const g = GR.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = hash(i * .37) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
function grain(t) { c.save(); c.globalAlpha = .028; c.globalCompositeOperation = 'overlay'; const f = Math.floor(t * FPS); c.translate(-(hash(f) * 256), -(hash(f + 9) * 256)); c.fillStyle = c.createPattern(GR, 'repeat'); c.fillRect(0, 0, W + 256, H + 256); c.restore(); }
function vignette(a = .35) { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }

// ---------- narration timeline, word times (voiced envelope), karaoke captions
const LINE = {};
function voicedTime(L, f) { const a = L.env; let tot = 0; for (const v of a) tot += v > 10; let acc = 0; for (let i = 0; i < a.length; i++) { acc += a[i] > 10; if (acc >= f * tot) return L.t0 + i / FPS; } return L.t1; }
function prepLines() {
  for (const L of TL) {
    const clean = L.txt.replace(/[*!]/g, ''), words = []; let acc = 0;
    const raw = L.txt.split(/\s+/).filter(Boolean);
    for (const w of raw) { const pw = w.replace(/[*!]/g, ''), i = clean.indexOf(pw, acc); acc = i + pw.length; words.push({ w: pw, mark: w.startsWith('*') ? 'y' : w.startsWith('!') ? 'r' : '', ci: i, t: voicedTime(L, i / clean.length) }); }
    L.words = words; L.flat = clean; LINE[L.id] = L;
  }
}
function wt(id, word, early = .15) { const L = LINE[id]; if (!L) throw new Error('no line ' + id); const i = L.flat.toLowerCase().indexOf(word.toLowerCase()); if (i < 0) throw new Error(`no word "${word}" in ${id}`); let w = L.words[0]; for (const x of L.words) if (x.ci <= i) w = x; return w.t - early; }
// chunks of up to 6 words (2 lines of 2-4); a chunk shows from its first word until the next chunk
let CHUNKS = [];
function buildChunks() {
  CHUNKS = [];
  for (const L of TL) {
    const ws = L.words; let i = 0;
    while (i < ws.length) {
      let n = Math.min(6, ws.length - i); if (ws.length - i - n > 0 && ws.length - i - n < 3) n = Math.ceil((ws.length - i) / 2);
      for (let j = i; j < i + n - 1; j++) if (/[.,;:?—]$/.test(ws[j].w) && j - i >= 1) { n = j - i + 1; break; }
      const part = ws.slice(i, i + n); CHUNKS.push({ L, ws: part, t0: part[0].t - .05 }); i += n;
    }
  }
  CHUNKS.forEach((ch, k) => { const nx = CHUNKS[k + 1]; ch.t1 = nx && nx.L === ch.L ? nx.t0 : ch.L.t1 + .25; if (nx && ch.t1 > nx.t0) ch.t1 = nx.t0; });
}
function drawCaptions(t) {
  const ch = CHUNKS.find(x => t >= x.t0 && t < x.t1); if (!ch) return;
  const fs = VERT ? 74 : 62, cy = VERT ? H * .64 : H * .835, k = eo(prog(t, ch.t0, ch.t0 + .14)), sc = .94 + .06 * k;
  const ws = ch.ws.map(x => ({ ...x, s: x.w.toUpperCase() }));
  const n1 = ws.length <= 3 ? ws.length : Math.ceil(ws.length / 2), rows = [ws.slice(0, n1), ws.slice(n1)].filter(r => r.length);
  c.save(); c.translate(W / 2, cy); c.scale(sc, sc); c.font = SANS(fs, 900); c.textBaseline = 'middle'; c.lineJoin = 'round';
  const maxW = W * (VERT ? .86 : .7);
  rows.forEach((r, ri) => {
    const sp = fs * .28; let tw = r.reduce((a, x) => a + c.measureText(x.s).width, 0) + sp * (r.length - 1);
    const f = tw > maxW ? maxW / tw : 1; c.save(); c.scale(f, f); let x = -tw / 2; const y = (ri - (rows.length - 1) / 2) * fs * 1.08;
    for (const w of r) {
      const said = t >= w.t - .03, col = w.mark === 'y' ? '#F5C518' : w.mark === 'r' ? '#E53935' : '#fff';
      c.lineWidth = 7; c.strokeStyle = 'rgba(10,12,20,.85)'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 14; c.shadowOffsetY = 3; c.strokeText(w.s, x, y);
      c.shadowColor = 'transparent'; c.fillStyle = said ? col : 'rgba(255,255,255,.5)'; c.textAlign = 'left'; c.fillText(w.s, x, y);
      x += c.measureText(w.s).width + sp;
    }
    c.restore();
  });
  c.restore();
}

// ---------- shots: world-space scenes with live camera, transitions, 9:16 recomposition
// shot = {at, draw(t, lt, S), tr:'cut'|'wipe'|'dark'|'zoom'|'slide', z:[z0,z1], pan:[x0,x1], cy, fx (9:16 focus x), vz (9:16 zoom)}
const WC = [0, 1].map(() => { const k = document.createElement('canvas'); k.width = 1920; k.height = 1080; return k; });
let SHOTS = [], PAN = 0, VIEW = [0, 1920];
// 9:16: keep world-space cards inside the visible focus band
const vclampX = (x, w) => VERT ? clamp(x, VIEW[0] + 24, VIEW[1] - w - 24) : x;
const TRS = ['wipe', 'zoom', 'slide', 'cut'];
function finalizeShots() {
  SHOTS.sort((a, b) => a.at - b.at);
  SHOTS.forEach((s, i) => { s.i = i; s.end = SHOTS[i + 1] ? SHOTS[i + 1].at : DUR; s.tr = s.tr || TRS[i % TRS.length];
    if (i && s.tr === SHOTS[i - 1].tr && s.tr !== 'cut') s.tr = TRS[(TRS.indexOf(s.tr) + 1) % TRS.length]; });
}
function shotAt(t) { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.at) s = x; return s; }
// parallax helper inside shot.draw: layer(f, fn) — f<1 far, f>1 near
function layer(f, fn) { c.save(); c.translate(-PAN * (f - 1), 0); fn(); c.restore(); }
function drawShot(S, t, k) {
  const ctx0 = c; c = WC[k].getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
  const lt = t - S.at, dur = Math.max(.5, S.end - S.at), q = eio(clamp(lt / dur));
  { const vz = S.vz || 1.25, fx = clamp(S.fx ?? 960, 540 / vz, 1920 - 540 / vz); VIEW = [fx - 540 / vz + (S.pan ? 0 : 14), fx + 540 / vz - 14]; }
  const z = lerp(...(S.z || [1, 1.04]), q), pan = lerp(...(S.pan || [-14, 14]), q); PAN = pan;
  c.fillStyle = '#0B0F1A'; c.fillRect(0, 0, 1920, 1080);
  c.save(); c.translate(960, S.cy || 540); c.scale(z, z); c.translate(-960 - pan, -(S.cy || 540)); S.draw(t, lt, S); c.restore();
  const out = WC[k]; c = ctx0; return out;
}
// place a world canvas onto the output (16:9 = 1:1; 9:16 = blurred fill + focus band)
function present(img, S, o = {}) {
  c.save(); c.globalAlpha = o.a ?? 1;
  if (!VERT) { c.translate(W / 2 + (o.dx || 0), H / 2); c.scale(o.s || 1, o.s || 1); c.drawImage(img, -960, -540); c.restore(); return; }
  const vz = S.vz || 1.25, fx = clamp(S.fx ?? 960, 540 / vz, 1920 - 540 / vz), bandH = 1080 * vz, by = (S.vy ?? 880) - bandH / 2;
  if (!o.noBg) { c.save(); c.filter = 'blur(28px) brightness(.55)'; const s2 = H / 1080 * 1.08; c.drawImage(img, fx - W / s2 / 2, 0, W / s2, 1080, -20, -40, W + 40, H + 80); c.restore(); }
  c.translate(W / 2 + (o.dx || 0), by + bandH / 2); c.scale(o.s || 1, o.s || 1);
  c.drawImage(img, fx - 540 / vz, 0, 1080 / vz, 1080, -540, -bandH / 2, 1080, bandH);
  c.restore();
}
function drawShots(t) {
  const S = shotAt(t), P = SHOTS[S.i - 1], lt = t - S.at, TD = { wipe: .45, zoom: .35, slide: .45, dark: .6, cut: 0 }[S.tr];
  const cur = drawShot(S, t, 0);
  if (!P || lt >= TD) { present(cur, S); return; }
  const k = eo(lt / TD), prev = drawShot(P, t, 1);
  if (S.tr === 'wipe') { present(prev, P); c.save(); const x = lerp(-W * .2, W * 1.35, k); c.beginPath(); c.moveTo(-W, 0); c.lineTo(x + 260, 0); c.lineTo(x - 260, H); c.lineTo(-W, H); c.closePath(); c.clip(); present(cur, S); c.restore(); }
  else if (S.tr === 'zoom') { present(prev, P, { s: 1 + .06 * k }); present(cur, S, { s: 1.1 - .1 * k, a: clamp(k * 2.2), noBg: false }); }
  else if (S.tr === 'slide') { present(prev, P, { dx: -W * k }); present(cur, S, { dx: W * (1 - k) }); }
  else if (S.tr === 'dark') { const a = lt < TD * .4 ? 1 - lt / (TD * .4) * .85 : .15 + .85 * eo((lt - TD * .4) / (TD * .6)); present(lt < TD * .4 ? prev : cur, lt < TD * .4 ? P : S); c.fillStyle = `rgba(5,7,12,${1 - a})`; c.fillRect(0, 0, W, H); }
}
