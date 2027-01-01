// Нарежь оливье: овощ прилетает на доску – руби. Кость и ложку не трогай.
import { T, V, rnd, pick, clamp, bi, std, metal, G, mesh, group, rankBy, note, row, shuffle } from '/engine.js';
import * as F from '/part/office.js';

const C = (c, r = .6) => std(c, { roughness: r }), K = { // овощи и то, что резать нельзя
  carrot: () => group(mesh(G.cone, C('#ff7a1a'), 0, 0, 0, .3, 1.5, .3).rotateZ(-Math.PI / 2), mesh(G.cone, C('#3fa040'), -.9, 0, 0, .16, .5, .16).rotateZ(Math.PI / 2)),
  pickle: () => { const g = group(mesh(G.cap, C('#4f9a2a', .35), 0, 0, 0, .55, .75, .55).rotateZ(Math.PI / 2)); for (let i = 0; i < 9; i++) g.add(mesh(G.sph, C('#3a7a1c'), rnd(-.5, .5), Math.sin(i * 2.4) * .26, Math.cos(i * 2.4) * .26, .05)); return g; },
  potato: () => group(mesh(G.sph, C('#c99a5a', .9), 0, 0, 0, .6, .42, .44), mesh(G.sph, C('#9a6f3a'), .25, .25, .25, .07), mesh(G.sph, C('#9a6f3a'), -.3, .1, .38, .06)),
  egg: () => group(mesh(G.sph, C('#fff6ea', .3), 0, 0, 0, .55, .4, .34), mesh(G.sph, C('#ffb81c', .35), 0, .03, .16, .28, .26, .22)),
  sausage: () => group(mesh(G.cap, C('#e87a7a', .35), 0, 0, 0, .62, .85, .62).rotateZ(Math.PI / 2), mesh(G.cyl, C('#fff'), .72, 0, 0, .1, .12, .1).rotateZ(Math.PI / 2), mesh(G.cyl, C('#fff'), -.72, 0, 0, .1, .12, .1).rotateZ(Math.PI / 2)),
  bone: () => { const w = C('#fffaf0', .5), g = group(mesh(G.cyl, w, 0, 0, 0, .17, 1.2, .17).rotateZ(Math.PI / 2)); for (const x of [-.65, .65]) for (const y of [-.18, .18]) g.add(mesh(G.sph, w, x, y, 0, .24)); return g; },
  spoon: () => { const s = metal('#dfe6f2', { roughness: .15 }); return group(mesh(G.cyl, s, .3, 0, 0, .07, 1.3, .07).rotateZ(Math.PI / 2), mesh(G.sph, s, -.6, 0, 0, .42, .12, .3)); },
}, GOOD = ['carrot', 'pickle', 'potato', 'egg', 'sausage'], DOT = { carrot: '#ff7a1a', pickle: '#4f9a2a', potato: '#e0b87a', egg: '#fff3c0', sausage: '#e87a7a' };
export default function olivie(o, B, ps) {
  const N = ps.length, gap = row(ps, 3.5, 0, 26.4), FLY = 1.15, TM = 47, mk = F.mark(B, ps, .9, 3.5); B.look(0, 9.6, 19.9, 0, 4.1, -.3); F.room(B, { z: -8, a: '#5a4a3a', b: '#66543f', wall: '#2f6a72', by: 8.9, bw: 11, txt: F.dot('СТОЛОВАЯ № 1', 'CANTEEN No. 1') }); F.lamp(B, '#ffd9a0', 30, 0, 9, 8, 40); for (const s of [-1, 1]) { const t = F.folderTree(1.1); t.position.set(s * 17.6, 0, -6); B.sc.add(t); const b = F.buffet(7); b.position.set(s * 7, 0, -6.6); B.sc.add(b); }
  const tb = F.table(Math.max(12, N * gap + 1), 2.7, '#8fb4b0'); tb.position.set(0, 0, 1.3); B.sc.add(tb, F.tinsel(Array.from({ length: 17 }, (_, i) => [(i / 16 - .5) * (N * gap + 1), i % 2 ? .6 : 1.1, 2.75]), '#ff3b5c', .16));
  // общая очередь овощей: у всех одинаковая, поэтому честно
  const Q = []; { let t = 2.2, bad = 0; while (t < TM - 1.6) { const k = Q.length > 2 && !bad && Math.random() < .42 ? pick(['bone', 'spoon']) : pick(GOOD); bad = k === 'bone' || k === 'spoon' ? 1 : 0; Q.push({ t, k, bad }); const u = t / TM; t += (1.65 - .8 * u) * rnd(.85, 1.15); } }
  const MAX = Q.filter(q => !q.bad).length;
  ps.forEach(p => { const g = group(mesh(G.box, F.M.wd(), 0, 1.34, 0, 2.1, .14, 1.35), mesh(G.box, std(p.color), 0, 1.34, .7, 2.1, .16, .1)); g.position.set(p.x, 0, 1.15); p.bw = F.bowl(1.1, .12); p.bw.position.set(p.x + gap * .32, 1.25, 1.9); p.kn = group(mesh(G.box, metal('#eef2f8', { roughness: .1 }), 0, .1, 0, .1, .6, 1.5), mesh(G.box, F.M.bk(), 0, .28, -1.1, .16, .24, .75)); B.sc.add(g, p.bw, p.kn); Object.assign(p, { sc: 0, bad: 0, cut: -9, st: 0, it: [], nx: 0, z: -1.15 }); p.m.scale.setScalar(1.3); p.m.position.set(p.x, .35, -1.15); });
  const HF = []; const clone = {}; for (const k in K) { const g = K[k](); g.scale.setScalar(1.25); clone[k] = g; }
  return {
    hudv: p => '🥗' + p.sc, Q, FLY, dbg() { },
    step(dt, t) {
      F.blink(t); const T0 = Math.max(0, t);
      for (const p of ps) {
        while (p.nx < Q.length && T0 > Q[p.nx].t - FLY) { const q = Q[p.nx++], m = clone[q.k].clone(); B.sc.add(m); p.it.push({ q, m, s: p.nx % 2 ? 1 : -1 }); } p.st -= dt; let tap = p.in.taps.length > 0; p.in.taps.length = 0; p.in.hit = 0;
        if (tap && p.st <= 0 && t > 0) { p.cut = t; const x = p.it.find(i => !i.done && t > i.q.t - .16 && t < i.q.t + .62); // запас на задержку телевизора
          if (!x) { o.beep(180, .05, 'square', .05); p.st = .22; } else if (x.q.bad) { x.done = 2; x.v = V(rnd(-3, 3), 11, rnd(1, 4)); p.bad++; p.sc = Math.max(0, p.sc - 2); p.st = 1.1; o.sfx(pick(['vineboom', 'bruh', 'scream', 'oof']), .5); o.beep(2400, .25, 'square', .08, 1700); B.puff(p.x, 1.8, 1.2, '#ffe060', 16, 1); B.pop(x.q.k === 'bone' ? 'КОСТЬ! −2' : 'ЛОЖКА! −2', p.x, 5.4, 1.5, '#ff7a70', 1.2); o.buzz(p.id, 300, '#ff3030'); B.shake(.25); }
          else { x.done = 1; B.sc.remove(x.m); p.sc++; p.st = .12; for (const s of [-1, 1]) { const h = clone[x.q.k].clone(); h.scale.set(.6, 1.25, 1.25); h.position.set(p.x + s * .4, 1.75, 1.15); B.sc.add(h); HF.push({ h, v: V(s * 1.5 + gap * .31 * 1.7, 5, 1.6), u: 0 }); } B.puff(p.x, 1.7, 1.2, DOT[x.q.k], 8, .7); o.beep(330 + rnd(0, 80), .05, 'triangle', .12); if (p.sc % 10 === 0) { B.pop(pick(['ШЕФ!', 'ШИНКОВКА 100/100', '+1000 АУРЫ', 'БАЗА']), p.x, 5.6, 1.5, '#9dffb0', 1.15); o.sfx(pick(['yay', 'wow', 'krasava']), .45); } else B.pop('+1', p.x, 4.9, 1.5, '#9dffb0', 1); } }
        for (let i = p.it.length; i--;) { const x = p.it[i], u = (T0 - x.q.t) / FLY + 1, m = x.m; if (x.done === 1) { p.it.splice(i, 1); continue; } if (x.done === 2) { x.v.y -= 22 * dt; m.position.addScaledVector(x.v, dt); m.rotation.z += dt * 14; if (m.position.y < -1) { B.sc.remove(m); p.it.splice(i, 1); } continue; }
          if (u < 1) { m.position.set(p.x + x.s * (1 - u) * 1.2, 1.85 + (1 - u) * 6.4 + Math.sin(u * Math.PI) * 1.4, 1.15 - (1 - u) * 2.2); m.rotation.set((1 - u) * 5, 0, (1 - u) * 9 * x.s); } else { const w = (T0 - x.q.t); if (w < .6) { m.position.set(p.x, 1.78 + Math.abs(Math.sin(w * 11)) * .22 * (1 - w), 1.15); m.rotation.set(0, .2, 0); } else { const e = w - .6; m.position.set(p.x - e * 1.4, 1.8 + e * 5 - e * e * 12, 1.15 + e * 6); m.rotation.x += dt * 9; if (!x.ms) { x.ms = 1; if (!x.q.bad) o.beep(240, .1, 'sine', .03, 140); } if (e > 1) { B.sc.remove(m); p.it.splice(i, 1); } } } }
        const c = t - p.cut, k = c < .1 ? c / .1 : Math.max(0, 1 - (c - .1) / .16); p.kn.position.set(p.x + 1.15 - k * .9, 3 - k * 1.2, 1); p.kn.rotation.set(-.15 + k * .15, .5 - k * .5, p.st > .5 ? Math.sin(t * 60) * .3 : 0); p.m.u.a2.rotation.x = -1.5 - (1 - k) * .9; p.m.u.a1.rotation.x = -1.1; p.m.u.b.position.y = -k * .12 + Math.abs(Math.sin(t * 5 + p.x)) * .06; p.m.u.b.rotation.z = p.st > .4 ? Math.sin(t * 40) * .1 : 0; const f = .12 + Math.min(1.6, p.sc / MAX * 1.9); p.bw.q.scale.lerp(V(Math.min(1.25, .5 + f), f * 1.5, Math.min(1.25, .5 + f)), .1);
      }
      for (let i = HF.length; i--;) { const q = HF[i]; q.u += dt; q.v.y -= 17 * dt; q.h.position.addScaledVector(q.v, dt); q.h.rotation.x += dt * 9; if (q.u > .6) { B.sc.remove(q.h); HF.splice(i, 1); } }
      mk.tick(t); o.msg(t < 0 ? bi('Овощ руби, кость не трогай!', 'Chop veggies, not bones!') : bi(`Руби овощи! ${Math.max(0, Math.ceil(TM - t))} с`, `Chop! ${Math.max(0, Math.ceil(TM - t))} s`));
      if (t >= TM) { ps.forEach(p => B.puff(p.bw.position.x, 2.2, 2.1, '#6fc93e', 12)); return { ranks: rankBy(ps, p => p.sc * 100 - p.bad), note: note(ps, p => p.bad ? bi(`нарезано ${p.sc}, зубов об кость: ${p.bad}`, `${p.sc} chopped, bones hit: ${p.bad}`) : bi(`нарезано ${p.sc}, ни одной кости`, `${p.sc} chopped, not a single bone`)) }; }
    },
  };
}
