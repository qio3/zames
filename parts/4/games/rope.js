// «Гирлянда-скакалка»: две козы крутят гирлянду, жми «прыг». Три жизни, последний на ногах побеждает.
import { T, G, V, std, glow, mesh, group, goat, row, rankBy, note, bi, clamp, lerp, pick, rnd, TAU } from '/engine.js';
import { yard, marks, gallery, wire, yell, drift, lamp, PI, sec } from '/part/kit.js';

export default function rope(o, B, ps) {
  const Y = yard(B, { tree: { x: 0, z: -12.5, s: .78 }, kiosk: [-11.5, -10, .4], lamps: [[-6.5, -8], [7, -8]], add: [drift(-9, 5.5, 4, .8, 1.6), drift(10, 5.5, 4, .7, 1.6)] }), mk = marks(B, ps, 1.12), n = ps.length, W = 8.5, HY = 3.35, R = 3.25;
  B.look(0, 5.6, 17.6, 0, 3, 0); row(ps, 2.2, 0, 14.6); ps.forEach(p => Object.assign(p, { y: 0, vy: 0, lf: 3, st: 0, pend: 0, dt: 0, buf: 0, sc: 0 }));
  const gs = [-1, 1].map(k => { const g = goat(1.75, { c: k < 0 ? '#f6f1e8' : '#6a5548' }); g.position.set(k * (W + 2.35), 0, 0); g.rotation.y = -k * PI / 2; B.sc.add(g); return g; });
  let f = 0, k = 0, turn = 2.6, alive = ps, over = 0, idle = 0; const pt = u => { const e = 1 - Math.pow(Math.abs(u * 2 - 1), 9); return V(lerp(-W, W, u), HY + Math.cos(f) * R * e, Math.sin(f) * R * .8 * e); }, w = wire(B, 62, pt, .2, .07), sh = mesh(G.cube, glow('#ffb030', 1.3), 0, .03, 0, W * 1.9, .02, .16); sh.material.transparent = true; sh.castShadow = false; B.sc.add(sh);
  const gal = gallery(B, o, i => V((i % 2 ? 1 : -1) * (7.4 - (i >> 1) * 2), -.2, 7.6), (v, by) => { if (!v.dead) { v.slow = .25; v.m.u.b.rotation.z = .5; } }, 2.5), TRAIN = 2;
  const trip = p => { p.st = 1; p.pend = 0; if (gal.t < 15 && p.lf === 1) { /* до 15-й секунды никто не вылетает */ } else p.lf--; p.dt = k; p.m.fall(true); B.puff(p.x, .5, .5, '#fff', 18); B.puff(p.x, 1, .5, p.color, 8); B.shake(.5); o.buzz(p.id, 320, '#ff3050'); o.sfx(pick(['bruh', 'oof', 'boing', 'goat', 'fart']), .7); yell(o, B, p, 'ko'); if (p.lf <= 0) { p.dead = 1; p.bye = .9; } };
  return { hudv: p => p.lf > 0 ? '❤️'.repeat(p.lf) : '❄️', out: () => ps.filter(p => p.dead).map(p => p.id), dbg() { ps.slice(1).forEach(p => { p.lf = 1; }); }, step(dt, t) {
    gal.t = t; Y.step(dt, t); const now = performance.now() / 1000; if (!dt) idle += .016; turn = k < TRAIN ? 2.6 : Math.max(t > 45 ? .72 : .86, 2.5 * Math.pow(.948, k - TRAIN)); const f0 = f; f += (dt || 0) * TAU / turn; if (!dt) f = Math.sin(idle * 1.5) * .5; const ph = a => ((a % TAU) + TAU) % TAU, pass = dt && ph(f0) < PI && ph(f) >= PI;
    alive = ps.filter(p => !p.dead); o.msg(k < TRAIN ? bi('Прыгай через гирлянду!', 'Jump over the lights!') : bi('Последний на ногах побеждает', 'Last one standing wins'));
    if (pass) { k++; o.beep(k % 2 ? 250 : 210, .13, 'sawtooth', .07, 90); for (let i = -3; i < 4; i++) B.puff(i * 2.2, .1, 0, '#fff', 1, .5); if (k <= TRAIN) { o.big(bi('ПРЫГ!', 'JUMP!')); setTimeout(() => o.big(null), 550); } else if ((k - TRAIN) % 8 === 0) { o.sfx('goat', .5); B.pop(o.en ? 'FASTER!' : pick(['БЫСТРЕЕ!', 'ШЕВЕЛИ ВАЛЕНКАМИ!', 'ПРЫГАЕМ, НЕ НОЕМ!']), 0, 7.2, 0, '#ffd34d', 1.6); } }
    for (const p of ps) {
      if (p.dead) { if (p.bye > 0) { p.bye -= dt; if (p.bye <= 0) { gal.add(p, .64); o.sfx('sad', .4); } } continue; }
      p.st -= dt; p.slow = (p.slow || 0) - dt; const tap = p.in.taps.length > 0 || p.in.hit; p.in.taps.length = 0; p.in.hit = 0; if (tap) p.buf = .13; else p.buf -= dt;
      if (p.st > 0) { if (p.st < .25) p.m.rest(); } else { if (p.buf > 0 && p.y <= 0 && p.slow <= 0 && dt) { p.vy = 8.9; p.y = .01; p.buf = 0; p.pend = 0; o.beep(380 + ps.indexOf(p) * 45, .1, 'sine', .07, 800); B.puff(p.x, .1, .3, '#fff', 4, .6); } p.m.u.b.rotation.z *= .85; }
      p.vy -= 27 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (!p.y && p.vy < -3) { p.vy = 0; p.sq = .16; } p.sq = Math.max(0, (p.sq || 0) - dt);
      if (pass && k > TRAIN && p.st <= 0) { if (p.y > .32) { p.sc++; } else p.pend = .2; } if (p.pend > 0) { p.pend -= dt; if (p.y > .01) { p.pend = 0; p.sc++; } else if (p.pend <= 0) trip(p); }
      const sq = p.sq ? 1 - Math.sin(p.sq / .16 * PI) * .18 : p.y ? 1.06 : 1; p.m.scale.set(p.k / sq, p.k * sq, p.k); p.m.position.set(p.x, p.y, 0); p.m.rotation.y = 0; if (p.y > .1) { p.m.u.a1.rotation.z = -2; p.m.u.a2.rotation.z = 2; } else if (p.st <= 0) p.m.u.a1.rotation.z = p.m.u.a2.rotation.z = 0;
    }
    w.set(pt); w.step(now); const low = clamp(-Math.cos(f), 0, 1); sh.position.z = Math.sin(f) * R * .8; sh.material.opacity = low * .85; sh.visible = low > .05;
    gs.forEach((g, i) => { g.b.rotation.x = Math.sin(f) * .1; g.b.position.y = Math.cos(f) * .16; g.l.forEach((l, j) => { l.rotation.x = Math.sin(now * 9 + j) * .15; }); }); mk.step(t); gal.step(dt, t, alive);
    if ((alive.length <= (n > 1 ? 1 : 0) && t > 5) || t > 64) { over += dt; if (alive.length === 1) alive[0].m.cheer(now); if (over > 1.3 || t > 65) return { ranks: rankBy(ps, p => p.dead ? p.dt : 1e6 + p.lf * 1000), note: note(ps, p => p.dead ? bi(`${p.sc} прыжков`, `${p.sc} jumps`) : bi('на ногах!', 'still standing!')) }; }
  } };
}
