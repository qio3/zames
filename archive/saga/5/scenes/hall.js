// Общее для сцен отеля: холл с камином и ёлкой, отель снаружи, расстановка гостей, хвостик с тринадцатым ударом.
import { T, V, TAU, rnd, clamp, ease, std, glow, metal, G, mesh, group, emo, label, tree } from '/engine.js';
import * as H from '../hotel.js';

export const MEM = { ch: {} }; // решения партии: сцена разговора их не получает, поэтому запоминаем из предыдущих сцен
export const ch = C => { if (C.o.ch) MEM.ch = C.o.ch; return C.o.ch || MEM.ch || {}; };
export const flag = (C, k) => ((C.o.saga || window.__st?.D?.saga || {}).flags || {})[k];

// ---------- холл. tick(dt, t) каждый кадр, L.k – яркость света
export function hall(C, { xmas = true } = {}) {
  const { B } = C, g = group(), w = H.wall(40, 13, { win: 4 }); w.position.z = -8; g.add(w);
  const P = H.past(C.o, C.ps); if (P.length) [-11.5, -8.5, 8.5, 11.5].forEach((x, i) => { const q = P[i] ? H.named(P[i], 1.02) : H.portrait(C.ps[i], 1.02); q.position.set(x, 4.75, -7.8); g.add(q); }); else [-10, 10].forEach((x, i) => { const q = H.portrait(C.ps[i], 1.2); q.position.set(x, 4.4, -7.8); g.add(q); });
  for (const s of [-1, 1]) { const q = H.wall(26, 13, { win: 2 }); q.position.set(s * 18, 0, 5); q.rotation.y = -s * Math.PI / 2; g.add(q); } const fl = H.floor(B, 60, 40, H.parquet(), 10, 7); B.sc.remove(fl); const rug = mesh(G.plane, std('#fff', { map: H.tile(H.fans('#6a1430', '#c8964a'), 4, 2.4), roughness: .95 }), 0, .02, 1.5, 22, 11, 1); rug.rotation.x = -Math.PI / 2; rug.castShadow = false; g.add(fl, rug);
  const fp = group(mesh(G.box, std(H.C.marble, { roughness: .4 }), 0, 2.1, 0, 6, 4.2, 1.2), mesh(G.cube, std('#120a08'), 0, 1.5, .5, 3.6, 2.8, .5), mesh(G.box, H.mats.wd(), 0, 4.3, .2, 6.8, .4, 1.9)), fire = []; for (let i = 0; i < 9; i++) { const f = mesh(G.cone, glow(i % 2 ? '#ff7a18' : '#ffc040', 3), (i - 4) * .32, .9, .8, .32, 1.4, .3); f.castShadow = false; fire.push(f); fp.add(f); } for (const s of [-1, 1]) { const c = H.candle(.8, .13); c.position.set(s * 2.7, 4.5, .4); fp.add(c); } fp.position.z = -7.4; g.add(fp);
  const mo = H.moose(.95); mo.position.set(0, 6.9, -7); g.add(mo); const cd = H.chandelier(1.3, 10); cd.position.set(0, 9.2, 1); g.add(cd); for (const s of [-1, 1]) { const c = H.candelabra(1.15); c.position.set(s * 11.5, 0, -3); g.add(c); const k = H.column(13, .8); k.position.set(s * 14, 0, -4); g.add(k); }
  // праздник: ёлка у камина, гирлянды по карнизу, носки над огнём
  const fir = H.xmas(1.15, 6); fir.position.set(-6.3, 0, -5.4); fir.visible = xmas; g.add(fir); for (const [a, b, n, h] of [[V(-14, 9.6, -7.4), V(-3.2, 9.6, -7.4), 18, 1.5], [V(3.2, 9.6, -7.4), V(14, 9.6, -7.4), 18, 1.5], [V(-3.2, 9.6, -7.4), V(3.2, 9.6, -7.4), 10, .5], [V(-3.3, 4.25, -6.3), V(3.3, 4.25, -6.3), 12, .45]]) g.add(H.lights(a, b, n, h)); [-1.9, -1.1, 1.1, 1.9].forEach((x, i) => { const c = std(['#c8203a', '#1c7a55'][i % 2], { roughness: .9 }); g.add(mesh(G.cap, c, x, 3.55, -6.35, .34, .42, .28), mesh(G.cap, c, x + .14, 3.15, -6.3, .3, .2, .26).rotateZ(1.4), mesh(G.cyl, H.mats.wht(), x, 3.95, -6.35, .21, .16, .19)); });
  B.sc.add(g); const pl = H.lamp(B, '#ff9a40', 26, 0, 1.6, -4.2), L = { k: 1, tw: 1 }, st = H.storm(B, C.o); B.light(1);
  return { g, mo, cd, fir, fire, L, st, tick(dt, t) { st.tick(dt); B.light(L.k); B.sc.environmentIntensity = .32 * L.k; B.hemi.intensity += st.f * 1.8 * Math.max(.2, L.k); pl.intensity = L.k * (26 + Math.sin(t * 13) * 7); fire.forEach((f, i) => { f.scale.y = L.k > .3 ? 1.2 + Math.sin(t * 12 + i * 2) * .5 : .1; f.position.y = f.scale.y / 2 + .2; }); H.flicker(B.sc, t); H.twinkle(t, L.tw); } };
}

// ---------- отель снаружи: горы, ёлки, метель, светящиеся окна
export function exterior(C) {
  const { B } = C, ext = group(), snow = mesh(G.plane, std('#c9d6f2', { roughness: .95 }), 0, 0, -20, 220, 160, 1); snow.rotation.x = -Math.PI / 2; snow.castShadow = false; ext.add(snow);
  for (let i = 0; i < 9; i++) { const s = rnd(18, 34), x = (i - 4) * 17 + rnd(-4, 4), m = mesh(G.pyr, std('#39456e', { roughness: 1 }), x, s * .42, -62 + rnd(-8, 4), s * .8, s, s * .7), c = mesh(G.pyr, std('#e8efff', { roughness: .9 }), x, s * .76, m.position.z, s * .29, s * .36, s * .26); m.rotation.y = c.rotation.y = rnd(0, 1); ext.add(m, c); } for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; ext.add(tree(s * rnd(13, 40), rnd(-34, 8), rnd(1.5, 3.2), i % 5 === 0)); }
  const hw = std('#4a2030', { roughness: .8 }), hot = group(), lit = glow('#ffbe58', 2.2), dim = std('#1a2038'), block = (x, w, hh, d) => { hot.add(mesh(G.box, hw, x, hh / 2, 0, w, hh, d)); const r = mesh(G.pyr, std('#e8efff', { roughness: .9 }), x, hh + w * .22, 0, w * .76, w * .5, d * .74); r.rotation.y = Math.PI / 4; hot.add(r); for (let a = 0; a < Math.floor(w / 1.9); a++) for (let b = 0; b < Math.floor(hh / 2.4); b++) hot.add(mesh(G.cube, Math.random() < .62 ? lit : dim, x - w / 2 + 1.2 + a * 1.9, 1.7 + b * 2.4, d / 2 + .02, .95, 1.4, .1)); }; block(0, 9, 15, 9); block(-9.5, 10, 9.5, 7); block(9.5, 10, 9.5, 7); hot.add(mesh(G.cube, H.mats.br(), 0, 10.4, 4.7, 9.4, .2, .2)); const door = mesh(G.box, H.mats.wd(), 0, 1.6, 4.6, 2.6, 3.2, .3), porch = mesh(G.cube, glow('#ffd88a', 1.8), 0, 1.6, 4.5, 2.5, 3.1, .2); porch.visible = false; hot.add(door, porch);
  const nm = label(H.two('ПОСЛЕДНИЙ\nОЛИВЬЕ', 'THE LAST OLIVIER'), '#ffdf8a', H.isEn() ? .95 : 1.35, '#2b0d14'); nm.position.set(0, 12.9, 6); nm.material.depthTest = true; hot.add(nm); for (const [a, b, n] of [[V(-14.4, 9.4, 3.9), V(-4.6, 9.4, 3.9), 16], [V(4.6, 9.4, 3.9), V(14.4, 9.4, 3.9), 16], [V(-4.5, 15, 4.9), V(4.5, 15, 4.9), 14]]) hot.add(H.lights(a, b, n, .7, .2)); hot.position.z = -18; ext.add(hot); B.sc.add(ext);
  return { g: ext, hot, door, porch, nm, tick(t) { nm.material.opacity = Math.sin(t * 9) > -.85 ? 1 : .35; H.twinkle(t); } };
}

// ---------- гости
// двумя крыльями вокруг стола, лицом к центру
export const wings = (ps, z = 1, x0 = 3.7) => ps.forEach((p, i) => { const s = i % 2 ? 1 : -1, k = i >> 1; p.x = s * (x0 + k * 1.75); p.z = z + k * .75; p.m.position.set(p.x, 0, p.z); p.m.rotation.y = -s * .7; });
// граф вниз головой в тазу: сверху торчат ноги
export const dive = g => { g.position.set(0, 3.75, -.75); g.rotation.x = 2.98; g.long(true); };
export const idle = (ps, t, v = .12) => ps.forEach((p, i) => { p.m.rest(); p.m.u.b.position.y = Math.abs(Math.sin(t * 2.4 + i)) * v; });
export const gasp = (ps, t) => ps.forEach((p, i) => { p.m.cheer(t * 1.5 + i * .3); });
// лидер и последний по очкам этой партии: им достаются роли в сценах
export const byScore = ps => [...ps].sort((a, b) => (b.score || 0) - (a.score || 0));

// ---------- хвостик Саги: двенадцать ударов, потом тринадцатый, в окне на миг видна фигура с карманными часами, компанию уносит в циферблат
// at – где открываются часы, who – где стоит силуэт, st – гроза, cam – [откуда, куда]
export async function tail(C, { at = V(0, 5.6, -4.4), who = V(5, 0, -6.6), st = null, cam = [V(0, 4.7, 16), V(0, 4.1, -2)], size = .95, dim = null, face = 0, flash = 1 } = {}) {
  const { B, ps, o } = C, ck = H.timeClock(size), sh = H.shade(1.2), f0 = C.f, t0 = C.t; let go = 0, seen = 0; ck.position.copy(at); ck.rotation.y = face; ck.scale.setScalar(.01); ck.visible = true; sh.position.copy(who); sh.visible = false; B.sc.add(ck, sh);
  C.f = (dt, t) => { if (f0) f0(dt, t); const u = t - t0; ck.scale.setScalar(size * Math.max(.01, ease(u / 1.2))); if (!go) ck.set(11 + Math.min(1, u / 3.4), Math.min(60, 30 + u * 9)); else ck.run(t, 2.4); ck.rotation.z = go ? Math.sin(t * 20) * .03 : 0; sh.tick(t); sh.visible = seen > 0 && t - seen < 1.15; if (dim) dim(1 - ease(u / 1.5) * .55);
    if (go) ps.forEach((p, i) => { const k = ease((t - go - i * .09) / 1.35), a = k * 7 + i; if (k <= 0) { p.m.cheer(t * 1.4 + i); return; } p.m.visible = k < .985; p.m.rest(); p.m.position.set(p.x + (at.x - p.x) * k + Math.cos(a) * 2.6 * k * (1 - k) * 2, (at.y - .6) * k + Math.sin(a) * 1.6 * k * (1 - k) * 2, p.z + (at.z + .6 - p.z) * k); p.m.rotation.set(0, 0, k * 9); p.m.scale.setScalar(Math.max(.02, 1 - k * .93)); }); };
  C.cam(...cam); C.to(cam[0].clone().lerp(cam[1], .2), cam[1], 7); ps.forEach(p => { p.x = p.m.position.x; p.z = p.m.position.z; p.m.position.y = 0; p.m.rotation.x = p.m.rotation.z = 0; }); o.say('tail_1');
  for (let i = 1; i <= 12; i++) { o.beep(196, .9, 'triangle', .2, 188); o.beep(392, .5, 'sine', .08); o.big(String(i)); o.tree && o.tree({ k: 'bar', v: i / 12, c: '#ffd060' }); await C.at(.27); } await C.at(.45);
  o.big('13'); o.beep(98, 2.2, 'triangle', .34, 90); o.beep(147, 1.8, 'sawtooth', .07, 92); B.shake(1.2); o.sfx('boom', .9); o.tree && o.tree({ k: 'alarm' }); seen = C.t; if (st) st.flash(); const fl = new T.PointLight('#dfe8ff', 420 * flash, 60, 1.4); fl.position.set(who.x, 5, who.z - 1.4); B.sc.add(fl); await C.at(.5); fl.intensity = 60 * flash; await C.at(.25); fl.intensity = 300 * flash; await C.at(.2); fl.intensity = 0; o.big(null);
  go = C.t; o.tree && o.tree({ k: 'spin', a: '#ffd060', b: '#7a2bff' }); o.beep(160, 1.9, 'sawtooth', .1, 1500); o.sfx('wow', .6); for (let i = 0; i < 9; i++) setTimeout(() => B.puff(at.x + rnd(-2, 2), at.y + rnd(-2, 2), at.z + .6, '#ffd060', 8, 1.3), i * 180); await C.at(2.05); B.puff(at.x, at.y, at.z + 1, '#fff2cf', 70, 2.4); o.sfx('xp', .6); ck.visible = false; o.tree && o.tree(null); await C.at(.5);
}
