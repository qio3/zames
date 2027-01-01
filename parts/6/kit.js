// Общее для части 6: команды и их цвета, Дед Мороз и Санта, трибуны, гирлянды, лес, сугробы.
// Команда 0 – синие Деда Мороза, всегда слева. Команда 1 – красные Санты, всегда справа.
import { T, V, G, TAU, std, glow, metal, mesh, group, emo, label, goat, gift, rnd, pick, clamp, lerp, ease, bi, note, rankBy, canvasTex, picture, santaHat } from '/engine.js';

export const TC = ['#2b7bff', '#ff2b40'], TL = ['#7db4ff', '#ff8a94'], TN = [bi('СИНИЕ', 'BLUE'), bi('КРАСНЫЕ', 'RED')], WHO = [bi('за Деда Мороза', 'for Ded Moroz'), bi('за Санту', 'for Santa')];
export const WIN = [bi('СИНИЕ!', 'BLUE!'), bi('КРАСНЫЕ!', 'RED!')], DRAW = bi('НИЧЬЯ!', 'A DRAW!');
const FUN = { bad: ['bruh', 'oof', 'fart', 'nukak', 'vsmysle', 'v_kapec', 'v_minus', 'v_cringe', 'v_zhest'], good: ['krasava', 'yay', 'auf', 'eshkere', 'v_imba', 'v_baza', 'v_67', 'gol'] };
export const bad = (o, v = .5) => o.sfx(pick(FUN.bad), v), good = (o, v = .5) => o.sfx(pick(FUN.good), v);

// ---------- герои: тело, шапка и круг под ногами цвета команды; шарф и ободок лица – свои
export const style = {
  hat: p => { const m = std(TC[p.tm] || '#e01030', { roughness: .6 }), w = std('#fff', { roughness: .9 }), h = group(mesh(G.cone, m, 0, .42, 0, .54, .95, .54), mesh(G.sph, w, 0, .95, 0, .2), mesh(G.cyl, w, 0, 0, 0, .6, .2, .6)); h.rotation.z = -.16; h.mt = m; return h; },
  suit: (p, b) => { const w = std('#fff', { roughness: .9 }), s = std(p.color, { roughness: .6 }); b.add(mesh(G.cyl, w, 0, .4, 0, .52, .15, .48), mesh(G.tor, s, 0, 1.24, 0, .42, .42, 1).rotateX(Math.PI / 2), mesh(G.box, s, .26, .98, .42, .2, .5, .1)); },
};
export function dress(p, scale = 1.2) {
  const c = TC[p.tm]; p.m.u.b.children[0].material.color.set(c); if (p.m.u.hat && p.m.u.hat.mt) p.m.u.hat.mt.color.set(c);
  if (!p.disc) { const d = mesh(G.disc, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, depthWrite: false }), 0, .05, 0, .95); d.rotation.x = -Math.PI / 2; d.castShadow = false; p.disc = d; p.m.add(d); } p.disc.material.color.set(c); p.m.scale.setScalar(scale); return p;
}
// раскладывает игроков по командам. k – во сколько раз чаще действует человек в меньшей команде, чтобы силы были равны
export function teams(o, ps, scale = 1.2) {
  const m = (o.mem && o.mem.team) || {}, L = [[], []]; ps.forEach(p => { p.tm = m[p.id] === 0 || m[p.id] === 1 ? m[p.id] : null; if (p.tm !== null) L[p.tm].push(p); }); ps.forEach(p => { if (p.tm === null) { p.tm = L[0].length <= L[1].length ? 0 : 1; L[p.tm].push(p); } });
  if (ps.length > 1) for (const s of [0, 1]) while (!L[s].length) { const p = L[1 - s].pop(); p.tm = s; L[s].push(p); }
  const mx = Math.max(L[0].length, L[1].length); ps.forEach(p => { p.k = mx / L[p.tm].length; dress(p, scale); }); return L;
}
// стрелка и имя над каждым в первые секунды: «вот он я»
export function pointers(B, ps, h = 4.3) {
  const L = ps.map((p, i) => { const up = i % 2 * .75, g = group(mesh(G.cone, glow(TC[p.tm], 2.2), 0, 0, 0, .34, .7, .34)); g.children[0].rotation.x = Math.PI; const l = label(p.name, '#fff', .8, TC[p.tm] + 'dd'); l.position.y = .85 + up; g.add(l); B.sc.add(g); return { p, g }; });
  return t => { for (const x of L) { x.g.visible = t < 4; if (t < 4) { const v = x.p.m.position; x.g.position.set(v.x, v.y + h + Math.abs(Math.sin(t * 5)) * .5, v.z + .1); } } };
}
// итог игры: личный вклад решает место, в note кладём победившую команду – по ней сервер выдаёт командные очки
export const result = (ps, win, f, txt) => ({ ranks: rankBy(ps, f), note: note(ps, p => ({ ...txt(p), tm: p.tm, tw: win })), team: 1 });
export const crown = (o, B, win) => { o.big(win < 0 ? DRAW : WIN[win]); o.sfx('airhorn', .4); setTimeout(() => good(o, .7), 700); o.sfx('applause', .6); B.shake(.8); };
// цифра счёта в мире: перерисовывается, только когда меняется
export function counter(B, x, y, z, s, col) { let l = null, v = null; return n => { if (n === v) return; v = n; if (l) { B.sc.remove(l); l.material.map.dispose(); } l = label(String(n), '#fff', s, col); l.position.set(x, y, z); B.sc.add(l); return l; }; }

// ---------- деды. 0 – Дед Мороз, 1 – Санта
export function ded(k, s = 1) {
  const c = std(k ? '#d6142a' : '#1c5fe0', { roughness: .6 }), w = std('#ffffff', { roughness: .95 }), sk = std('#ffcba4'), bk = std('#15151d', { roughness: .3 }), gold = metal('#ffcf40'), g = group(), b = group(); g.add(b);
  const cyl = (rt, rb, h, m, y) => { const q = new T.Mesh(new T.CylinderGeometry(rt, rb, h, 28), m); q.position.y = y; q.castShadow = true; return q; };
  if (k) b.add(mesh(G.sph, c, 0, 1.75, 0, 1.28, 1.3, 1.15), cyl(1.15, 1.3, .8, c, .85), cyl(1.36, 1.36, .28, w, .5), cyl(1.3, 1.3, .3, bk, 1.45), mesh(G.box, gold, 0, 1.45, 1.27, .55, .48, .12), mesh(G.box, bk, 0, 1.45, 1.31, .3, .24, .1));
  else { b.add(cyl(.78, 1.42, 2.7, c, 1.5), cyl(1.48, 1.5, .34, w, .3), mesh(G.box, w, 0, 1.5, 1.08, .34, 2.5, .2)); b.children[2].rotation.x = -.23; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, e = mesh(G.low, w, Math.sin(a) * 1.28, .95, Math.cos(a) * 1.28, .14); b.add(e); } }
  b.add(mesh(G.box, bk, -.5, .12, .25, .6, .34, .95), mesh(G.box, bk, .5, .12, .25, .6, .34, .95));
  const head = group(mesh(G.sph, sk, 0, 0, 0, .82), mesh(G.sph, std('#ff6a6a'), 0, -.02, .84, .2), mesh(G.sph, std('#ff9a8a'), -.45, -.12, .62, .2, .16, .1), mesh(G.sph, std('#ff9a8a'), .45, -.12, .62, .2, .16, .1)); head.position.y = 3.35; b.add(head);
  const eyes = [-.3, .3].map(x => { const e = group(mesh(G.sph, w, 0, 0, 0, .18), mesh(G.sph, bk, 0, 0, .12, .1)); e.position.set(x, .2, .7); head.add(e); return e; }), brow = [-.3, .3].map(x => { const e = mesh(G.box, w, x, .5, .74, .46, .15, .16); head.add(e); return e; });
  const mouth = mesh(G.sph, std('#5a0f18'), 0, -.42, .78, .2, .05, .12), beard = group(k ? mesh(G.sph, w, 0, -.62, .34, .86, .72, .56) : group(mesh(G.sph, w, 0, -.72, .34, .8, .85, .5), mesh(G.cone, w, 0, -1.75, .5, .62, 1.7, .36).rotateX(Math.PI))); head.add(beard, mesh(G.sph, w, -.24, -.24, .8, .32, .14, .16), mesh(G.sph, w, .24, -.24, .8, .32, .14, .16), mouth); mouth.position.z = .98;
  if (k) { const h = santaHat(); h.scale.setScalar(1.45); h.position.y = .62; head.add(h); for (const x of [-.3, .3]) head.add(mesh(G.tor, gold, x, .18, .86, .24, .24, .3)); } else head.add(mesh(G.sph, c, 0, .62, 0, .84, .72, .84), cyl(.96, .96, .4, w, .56), mesh(G.sph, glow('#bfe8ff', 2), 0, .75, .9, .12));
  const arm = d => { const a = group(mesh(G.cap, c, 0, -.62, 0, .5, .78, .5), mesh(G.cyl, w, 0, -1.15, 0, .32, .2, .32), mesh(G.sph, k ? bk : std('#e8262f'), 0, -1.4, 0, .3)); a.position.set(d * (k ? 1.15 : .92), 2.55, 0); a.rotation.z = d * .5; b.add(a); return a; }, al = arm(-1), ar = arm(1);
  if (!k) { const st = group(mesh(G.cyl, metal('#dfe9ff'), 0, 0, 0, .07, 4.6, .07), mesh(G.low, glow('#a8e4ff', 2.6), 0, 2.5, 0, .36)); st.position.set(0, -1.3, .25); ar.add(st); g.staff = st; }
  g.u = { b, head, al, ar, mouth, beard, brow }; g.scale.setScalar(s); g.h = 5;
  g.pose = (t, m = 'idle') => { // idle | yell | cheer | dance | sad
    const q = Math.sin(t * 9), d = k ? 1 : 0; b.rotation.set(0, 0, 0); b.position.y = 0; head.rotation.set(0, 0, 0); mouth.scale.y = .05; brow[0].rotation.z = -.1; brow[1].rotation.z = .1; al.rotation.set(0, 0, -.5); ar.rotation.set(0, 0, .5);
    if (m === 'yell') { mouth.scale.y = .1 + Math.abs(Math.sin(t * 13)) * .2; brow[0].rotation.z = -.5; brow[1].rotation.z = .5; b.rotation.x = .1 + Math.abs(q) * .05; al.rotation.set(-1.1 + Math.sin(t * 11) * .5, 0, -.3); ar.rotation.set(-.5 + Math.cos(t * 7) * .2, 0, .5); head.rotation.z = q * .06; }
    else if (m === 'cheer') { b.position.y = Math.abs(Math.sin(t * 7 + d)) * .7; al.rotation.z = -2.5 + q * .25; ar.rotation.z = 2.5 - q * .25; mouth.scale.y = .22; }
    else if (m === 'dance') { b.position.y = Math.abs(Math.sin(t * 7)) * .35; b.rotation.z = Math.sin(t * 7) * .16; b.rotation.y = Math.sin(t * 3.5) * .6; al.rotation.z = -1.5 + Math.sin(t * 7) * 1.1; ar.rotation.z = 1.5 + Math.sin(t * 7) * 1.1; mouth.scale.y = .18; }
    else if (m === 'sad') { head.rotation.x = .35; b.rotation.x = .12; brow[0].rotation.z = .45; brow[1].rotation.z = -.45; al.rotation.z = -.2; ar.rotation.z = .2; }
    else { b.rotation.z = Math.sin(t * 2 + d) * .03; head.rotation.y = Math.sin(t * .9 + d) * .25; } }; g.pose(0); return g;
}

// ---------- Мега-коза: пузо набито подарками, на морде – рисунок игроков, если его нарисовали
export const mugUrl = o => { const m = o.mug || (o.mem && o.mem.mug); const u = !m ? null : typeof m === 'string' ? m : m.img || m.url || m.art || m.v || null; return u ? String(u).replace(/^\//, '') : null; };
export function megaGoat(o, s = 4) {
  const g = goat(1, { evil: 1, hat: null }), b = g.b, u = mugUrl(o); g.belly = mesh(G.sph, std('#f4efe6', { roughness: .9 }), 0, 1.1, -.05, .85, .8, 1.05); b.add(g.belly); const tooth = std('#fff');
  g.jaw = group(mesh(G.box, std('#7a1020'), 0, 0, 0, .44, .2, .5), mesh(G.box, tooth, -.12, .12, .22, .12, .12, .06), mesh(G.box, tooth, .12, .12, .22, .12, .12, .06)); g.jaw.position.set(0, 1.62, 1.16); b.add(g.jaw);
  const r = std('#ffd34d'); for (const [x, y, z, c] of [[-.5, 1.75, -.2, '#ff3b5c'], [.45, 1.8, -.35, '#3b93ff'], [0, 1.9, -.65, '#2ed573']]) { const q = gift(c, .42); q.position.set(x, y, z); q.rotation.set(rnd(-.5, .5), rnd(0, 3), rnd(-.5, .5)); b.add(q); } const cr = group(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cr.add(mesh(G.cone, r, Math.cos(a) * .26, .16, Math.sin(a) * .26, .09, .3, .09)); } cr.add(mesh(G.cyl, metal('#ffcf40'), 0, 0, 0, .33, .14, .33)); cr.position.set(0, 2.36, .95); cr.visible = false; b.add(cr); g.crown = cr;
  if (u) { const f = picture(u, 1.35, 'circle', '#ff2010'); f.position.set(0, 2.02, 1.72); b.add(f); g.mug = f; }
  else for (const x of [-.27, .27]) { const y = mesh(G.box, std('#3a1a12'), x, 2.3, 1.42, .36, .09, .1); y.rotation.z = x > 0 ? .45 : -.45; b.add(mesh(G.sph, std('#fff'), x, 2.1, 1.36, .17, .17, .1), mesh(G.sph, glow('#ff2010', 4), x * .9, 2.08, 1.45, .08), y); } g.scale.setScalar(s); return g;
}

// ---------- окружение
const I4 = new T.Matrix4(), Q0 = new T.Quaternion(), P0 = V(), S0 = V(), C0 = new T.Color();
const inst = (B, g, m, n, sh = false) => { const q = new T.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = sh; q.receiveShadow = sh; B.sc.add(q); return q; }, put = (q, i, x, y, z, sx, sy = sx, sz = sx) => { I4.compose(P0.set(x, y, z), Q0, S0.set(sx, sy, sz)); q.setMatrixAt(i, I4); };
// ёлки одним махом: [[x, z, размер, y], ...]
export function forest(B, L) { const g = inst(B, G.cone, std('#0f6b43', { roughness: .85 }), L.length * 3, true), w = inst(B, G.cone, std('#f2f8ff', { roughness: .9 }), L.length * 3), tr = inst(B, G.cyl, std('#5a3a20'), L.length); L.forEach(([x, z, s, y = 0], i) => { for (let k = 0; k < 3; k++) { put(g, i * 3 + k, x, y + (1.15 + k * .85) * s, z, (1.35 - k * .36) * s, 1.5 * s, (1.35 - k * .36) * s); put(w, i * 3 + k, x, y + (1.52 + k * .85) * s, z, (.82 - k * .22) * s, .85 * s, (.82 - k * .22) * s); } put(tr, i, x, y + .25 * s, z, .2 * s, .7 * s, .2 * s); }); }
// гирлянды: строки [[x,y,z],[x,y,z],провис]; лампочки перемигиваются
export function lights(B, L, step = .9, size = .17) {
  const P = []; for (const [a, b, sag = 1.2] of L) { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step)); for (let i = 0; i <= n; i++) { const u = i / n; P.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, lerp(a[2], b[2], u)]); } }
  const COL = ['#ff3048', '#ffc030', '#35d070', '#3aa0ff', '#ff5ad0'], q = inst(B, G.sph, new T.MeshBasicMaterial({ toneMapped: false }), P.length); P.forEach((p, i) => { put(q, i, ...p, size); q.setColorAt(i, C0.set(COL[i % 5])); }); let last = -1;
  return t => { const n = Math.floor(t * 4); if (n === last) return; last = n; for (let i = 0; i < P.length; i++) q.setColorAt(i, C0.set(COL[i % 5]).multiplyScalar((i + n) % 3 ? 1.5 : .35)); q.instanceColor.needsUpdate = true; };
}
// трибуна: слева болеют синие, справа красные. step(t, [азарт синих, азарт красных])
export function crowd(B, { x = 18, z = -11, rows = 4, gap = 1.35, y = 1.2, rise = 1.25, deep = 1.5 } = {}) {
  const P = []; for (let r = 0; r < rows; r++) { B.sc.add(mesh(G.box, std(r % 2 ? '#5d6fae' : '#50619c', { roughness: .9 }), 0, y + r * rise - 1, z - r * deep, x * 2 + 2, 1, deep)); for (let a = -x + (r % 2) * gap / 2; a <= x; a += gap) P.push([a + rnd(-.15, .15), y + r * rise - .5, z - r * deep, rnd(0, 6), rnd(5, 8), a < 0 ? 0 : 1]); }
  const b = inst(B, G.sph, std('#fff', { roughness: .7 }), P.length), h = inst(B, G.sph, std('#ffcfa8'), P.length), c = inst(B, G.cone, std('#fff', { roughness: .7 }), P.length), f = inst(B, G.sph, std('#fff'), P.length); P.forEach((p, i) => { const k = C0.set(TC[p[5]]); k.offsetHSL(rnd(-.02, .02), 0, rnd(-.1, .06)); b.setColorAt(i, k); c.setColorAt(i, k); });
  return (t, hype = [1, 1]) => { P.forEach((p, i) => { const k = hype[p[5]], j = Math.abs(Math.sin(t * p[4] + p[3])) * .45 * k; put(b, i, p[0], p[1] + .45 + j, p[2], .46, .6, .4); put(h, i, p[0], p[1] + 1.2 + j, p[2], .34); put(c, i, p[0], p[1] + 1.68 + j, p[2], .32, .55, .32); put(f, i, p[0], p[1] + 1.98 + j, p[2], .1); }); for (const q of [b, h, c, f]) q.instanceMatrix.needsUpdate = true; };
}
export const drift = (s = 1, c = '#ffffff') => { const w = std(c, { roughness: .95 }), g = group(mesh(G.sph, w, 0, .1, 0, 1.15, .75, .95), mesh(G.sph, w, -.75, .05, .15, .7, .5, .7), mesh(G.sph, w, .8, .05, .1, .75, .45, .65)); g.scale.setScalar(s); return g; };
export function samovar(s = 1) { const m = metal('#ffc23a', { roughness: .2 }), d = metal('#b8801e'), g = group(mesh(G.cyl, d, 0, .2, 0, .8, .4, .8), mesh(G.cyl, m, 0, .7, 0, .4, .7, .4), mesh(G.sph, m, 0, 1.9, 0, 1.05, 1.15, 1.05), mesh(G.cyl, d, 0, 2.55, 0, .95, .14, .95), mesh(G.cyl, m, 0, 3, 0, .42, .8, .42), mesh(G.sph, std('#fff'), 0, 3.6, 0, .55, .42, .55), mesh(G.cyl, m, 0, 1.4, 1.25, .12, .7, .12).rotateX(Math.PI / 2), mesh(G.box, d, 0, 1.62, 1.45, .4, .1, .1)); for (const x of [-1.15, 1.15]) g.add(mesh(G.tor, d, x, 2.1, 0, .34, .34, .8)); g.scale.setScalar(s); return g; }
export function valenok(c = '#8a8f9c', s = 1) { const m = std(c, { roughness: .98 }), g = group(mesh(G.cyl, m, 0, 1.2, 0, .46, 1.9, .46), mesh(G.sph, m, 0, .38, .42, .48, .42, .85), mesh(G.cyl, std('#fff', { roughness: .95 }), 0, 2.1, 0, .54, .28, .54), mesh(G.box, std('#222'), 0, .06, .35, .84, .12, 1.6)); g.scale.setScalar(s); return g; }
export function fireplace(s = 1) { const br = std('#a5402c', { roughness: .9 }), w = std('#fff', { roughness: .9 }), g = group(mesh(G.box, br, -1.5, 1.4, 0, 1, 2.8, 1.2), mesh(G.box, br, 1.5, 1.4, 0, 1, 2.8, 1.2), mesh(G.box, br, 0, 2.6, 0, 4, .9, 1.2), mesh(G.box, w, 0, 3.15, .05, 4.5, .28, 1.5), mesh(G.cube, std('#1a0a08'), 0, 1.1, -.35, 2, 2.2, .3), mesh(G.box, br, 0, 4.4, -.1, 2.2, 2.4, 1)); g.fire = [0, 1, 2].map(i => { const f = mesh(G.cone, glow(['#ff7a18', '#ffc030', '#ff5010'][i], 2.4), (i - 1) * .5, .55, .1, .36, 1.1, .36); f.castShadow = false; g.add(f); return f; }); [-1.5, -.5, .5, 1.5].forEach((x, i) => { const c = std(['#e01830', '#1f9a50', '#e01830', '#ffb020'][i]), q = group(mesh(G.cyl, c, 0, -.4, 0, .18, .8, .18), mesh(G.sph, c, .12, -.82, .08, .3, .2, .2), mesh(G.cyl, w, 0, 0, 0, .23, .2, .23)); q.position.set(x, 2.95, .85); g.add(q); }); g.scale.setScalar(s); g.step = t => g.fire.forEach((f, i) => { f.scale.y = 1.1 + Math.sin(t * 13 + i * 2) * .3; }); return g; }
export function stall(c, sign, s = 1) { const wd = std('#8a5a34', { roughness: .8 }), g = group(mesh(G.box, wd, 0, .7, 0, 4, 1.4, 1.6), mesh(G.cyl, wd, -1.9, 1.8, .7, .09, 3.6, .09), mesh(G.cyl, wd, 1.9, 1.8, .7, .09, 3.6, .09), mesh(G.box, std('#f4f8ff', { roughness: .95 }), 0, 1.45, 0, 4.1, .14, 1.7)); for (let i = 0; i < 6; i++) { const q = mesh(G.box, std(i % 2 ? '#fff' : c), -1.75 + i * .7, 3.6, .2, .7, .16, 2.4); q.rotation.x = .28; g.add(q); } if (sign) { const e = emo(sign, 1.5); e.position.set(0, 2.5, .4); g.add(e); } g.scale.setScalar(s); return g; }
export function sack(c, s = 1) { const m = std(c, { roughness: .9 }), g = group(mesh(G.sph, m, 0, .95, 0, 1.15, 1.05, 1.05), mesh(G.cone, m, 0, 2.15, 0, .7, .9, .7), mesh(G.tor, std('#ffd34d'), 0, 2.15, 0, .42, .42, .6).rotateX(Math.PI / 2), mesh(G.cyl, m, 0, 2.5, 0, .62, .4, .62)); g.scale.setScalar(s); return g; }
// зимний стадион: слева самовар и валенки, справа камин с носками, сзади трибуны
export function stadium(B, { z = -10.5, wide = 17, tint = ['#8fb4f2', '#f2a8b4'], mid = 1 } = {}) {
  B.ground(160, 120, '#b9c8ee'); for (const s of [0, 1]) { const m = mesh(G.plane, std(tint[s], { roughness: .95 }), (s ? 1 : -1) * 15, .02, 0, 30, 20, 1); m.rotation.x = -Math.PI / 2; m.castShadow = false; B.sc.add(m); } if (mid) { const l = mesh(G.cube, std('#fff', { roughness: .9 }), 0, .04, 0, .28, .06, 20); B.sc.add(l); }
  const cr = crowd(B, { x: wide, z }), lt = lights(B, [[[-22, 11.5, z - 2], [-7, 12.5, z], 1.6], [[-7, 12.5, z], [7, 12.5, z], 1.6], [[7, 12.5, z], [22, 11.5, z - 2], 1.6]], .8, .2), fp = fireplace(1.05), sm = samovar(1.15); sm.position.set(-wide + 1.2, 0, z + 3.4); fp.position.set(wide - 1.4, 0, z + 2.8); fp.rotation.y = -.35; B.sc.add(sm, fp);
  [[-wide + 3.6, '#8a8f9c'], [-wide + 4.9, '#6c7180']].forEach(([x, c], i) => { const v = valenok(c, .95); v.position.set(x, 0, z + 4 + i * .3); v.rotation.y = .5; B.sc.add(v); }); for (const [x, e, c] of [[-7, '🫖', TC[0]], [7, '🍪', TC[1]]]) for (const k of [0]) { const q = mesh(G.cyl, std('#3a4a7a'), x, 6.2, z - .2, .14, 12.4, .14); B.sc.add(q); }
  forest(B, Array.from({ length: 26 }, (_, i) => [-36 + i * 2.9 + rnd(-.6, .6), z - 10 - rnd(0, 6), rnd(2.2, 3.6)])); return (t, hype) => { cr(t, hype); lt(t); fp.step(t); };
}
export const sceneArena = { sky: ['#0b1450', '#3a4aa8'], fog: [45, 120], sun: ['#ffe6c4', 1.7], amb: .75, rim: ['#7a9bff', 1.3], air: 'snow', bloom: .36 };
