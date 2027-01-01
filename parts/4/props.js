// Мелкий реквизит и приёмы для сцен «Орбиты»: лампы, табуретка, холодильник, часы, провал во времени с тринадцатым ударом.
import { T, std, metal, glass, glow, G, mesh, group, emo, rnd, clamp, lerp, ease, pick, bi, V, TAU } from '/engine.js';
import { ded, mandarin, rift, stranger, board, tint, hull } from '/part/kit.js';
export { clock, stool, crown } from '/part/kit.js';
export const PI = Math.PI;
// ---------- мелкий реквизит сцен
export const lamp = (C, c, k, x, y, z, d = 34) => { const l = new T.PointLight(c, k, d); l.position.set(x, y, z); C.B.sc.add(l); return l; };
export const hide = (C, v = false) => C.ps.forEach(p => { p.m.visible = v; }), put = (p, x, y, z, r = 0) => { p.m.visible = true; p.m.position.set(x, y, z); p.m.rotation.set(0, r, 0); p.m.scale.setScalar(1); p.m.fall(false); p.m.rest(); };
export const who = (C, id, i = 0) => C.P(id) || C.ps[i % C.ps.length], boo = (C, v, ms = 1500) => { C.o.big(v); setTimeout(() => C.o.big(null), ms); };
export const fridge = () => { const w = std('#e8f0ff', { roughness: .25 }), g = group(mesh(G.box, w, 0, 3.2, -1.1, 6.6, 6.4, .3), mesh(G.box, w, -3.2, 3.2, 0, .3, 6.4, 2.4), mesh(G.box, w, 3.2, 3.2, 0, .3, 6.4, 2.4), mesh(G.box, w, 0, 6.3, 0, 6.6, .3, 2.4), mesh(G.box, w, 0, .15, 0, 6.6, .3, 2.4), mesh(G.box, glass('#bfe8ff', .35), 0, 3.3, -.1, 6, .12, 2)), d = group(mesh(G.box, w, 3.3, 3.2, 0, 6.6, 6.4, .35), mesh(G.cyl, metal(), 6, 3.4, .35, .12, 2.2, .12)), m = ['🍓', '⭐', '🐐'].map((e, i) => { const q = emo(e, .9); q.position.set(2 + i * 1.5, 4.6 - i * .9, .4); return q; }); d.add(...m); d.position.set(-3.3, 0, 1.3); g.add(d); g.door = d; return g; };
export const slate = async C => { C.o.sfx('xp', .5); boo(C, bi('МОТОР!', 'ACTION!'), 1300); await C.at(1.7); }, credits = async (C, s = 7.5) => { C.o.big(bi('КОНЕЦ', 'THE END')); C.o.sfx('applause', .5); await C.at(s); C.o.big(null); };
// телевизор с Дедом на стене
export const dedIn = (C, x, y, z, s = .9) => { const d = ded(s); d.position.set(x, y, z); C.B.sc.add(d); return d; };


// мандарины на столе: полный ящик – пирамида, пустой – три штуки и кожура
export const pile = (full, s = 1) => { const g = group(); if (full) { for (let y = 0; y < 4; y++) for (let i = 0; i < 4 - y; i++) for (let j = 0; j < 4 - y; j++) { const m = mandarin(.24); m.position.set((i - (3 - y) / 2) * .46, .2 + y * .37, (j - (3 - y) / 2) * .46); g.add(m); } } else { for (const x of [-.5, .1, .6]) { const m = mandarin(.22); m.position.set(x, .2, 0); g.add(m); } for (let i = 0; i < 7; i++) g.add(mesh(G.sph, std('#ff8a14'), rnd(-1, 1), .04, rnd(-.4, .4), .17, .03, .11)); } g.scale.setScalar(s); return g; };
// удар колокола: звук, вздрагивание, число ударов на экране
export const bong = (C, n, v = .22) => { C.o.beep(196, 1.8, 'sine', v); C.o.beep(392, 1.3, 'sine', v * .5); C.o.beep(588, .7, 'triangle', v * .25); C.B.shake(.35); if (n) C.o.big(String(n)); C.o.tree({ k: 'solid', c: n % 2 ? '#ffe9a0' : '#ff3050' }); };
// затянуть актёров в провал: вызывать каждый кадр, u от 0 до 1
export const suck = (L, to, u) => L.forEach((a, i) => { if (!a._p) { a._p = a.position.clone(); a._s = a.scale.x; a._r = [rnd(-5, 5), rnd(-5, 5)]; } const k = clamp(u * 1.5 - i / Math.max(1, L.length) * .5, 0, 1), e = k * k, q = k * 7 + i; a.position.lerpVectors(a._p, to, e); a.position.x += Math.cos(q) * 2.2 * e * (1 - e) * 2; a.position.y += Math.sin(q) * 1.8 * e * (1 - e) * 2; a.rotation.x = a._r[0] * e; a.rotation.z = a._r[1] * e; a.scale.setScalar(Math.max(.001, a._s * (1 - e))); });
// хвостик финала: тринадцатый удар, силуэт с карманными часами, компанию уносит. x – где в сцене открыть провал, L – кого уносит, off – что спрятать в темноте
export async function tail(C, L, { x = 0, z = -2.5, off = [], big = 5 } = {}) {
  const { B, o } = C, f0 = C.f, rf = rift(big), st = stranger(.92), to = V(x, 4.9, z + .4), li = lamp(C, '#ffc23a', 0, x, 9, z + 5, 40); rf.position.set(x, 4.9, z); st.position.set(x, .9, z + .7); st.visible = false; B.sc.add(rf, st); o.big(null); bong(C, 0, .3); const t0 = C.t; let go = 0; off.forEach(q => { q.visible = false; }); B.light(.28);
  C.f = (dt, t) => { f0 && f0(dt, t); const u = t - t0; rf.tick(dt); rf.open(ease(clamp(u / .9, 0, 1)) * (go ? 1 - ease(clamp((t - go - 2) / .5, 0, 1)) : 1)); li.intensity = 130 * clamp(u / .9, 0, 1) * (go ? clamp(2.6 - (t - go), 0, 1) : 1); st.visible = u > .6 && !(go && t - go > 2.1); st.w.rotation.z = Math.sin(t * 3) * .4; if (go) suck(L, to, clamp((t - go) / 1.9, 0, 1)); };
  C.cam(V(x - 2.5, 3.4, z + 17), V(x, 4.3, z)); C.to(V(x + .6, 3.9, z + 13.5), V(x, 4.6, z), 5.4); o.tree({ k: 'spin', a: '#ffb020', b: '#3a0a6a' }); await C.say('tail'); go = C.t; o.sfx('ohno', .5); B.shake(1.6); for (let i = 0; i < 5; i++) { o.beep(900 - i * 90, .07, 'square', .07); await C.at(.38); } await C.at(.9); o.tree({ k: 'dark' }); await C.at(.4); o.tree(null);
}
