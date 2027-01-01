// Стулья: играет музыка – бегай вокруг, стихла – садись. Стульев меньше, чем людей.
import { TAU, rnd, pick, clamp, bi, glow, G, mesh, rankBy, note, collide } from '/engine.js';
import * as F from '/part/office.js';

export default function chairs(o, B, ps) {
  const N = ps.length, RX = 12.2, RZ = 6.3, IX = 7, IZ = 3.5, LIFE = N < 5 ? 2 : 1, mk = F.mark(B, ps), sn = F.snowers(o, B, 13.5, 7.6), C = [], COL = ['#e0213c', '#1f6fe0', '#1f8a4c', '#ff8a1a', '#8a3ad8', '#d8308a', '#0f8a9a'];
  B.look(0, 17.6, 14.4, 0, 0, .2); F.room(B, { z: -10.5 });
  for (const [f, x, z, s, r] of [[F.folderTree, -13.6, -8.6, 1.05, 0], [F.folderTree, 13.6, -8.6, 1.05, 0], [() => F.desk(0), -7.6, -9.2, 1, .1], [() => F.desk(1), 7.6, -9.2, 1, -.1], [F.printer, 3.6, -9.3, 1, 0], [F.cooler, -3.8, -9.4, 1, 0]]) { const g = f(); g.position.set(x, 0, z); g.rotation.y = r; g.scale.multiplyScalar(s); B.sc.add(g); }
  const rope = F.tinsel(F.loop(IX - .5, IZ - .3, .75, 24, .12), '#ff3b8a', .24), L = [F.lamp(B, '#ff4a9a', 90, -8, 7, 3), F.lamp(B, '#4aa0ff', 90, 8, 7, 3)]; B.sc.add(rope); const ball = F.ball(.9); ball.position.set(0, 6.2, -6.4); B.sc.add(ball);
  const notes = Array.from({ length: 6 }, (_, i) => { const e = mesh(G.sph, glow(COL[i], 2), 0, .3, 0, .16); e.castShadow = false; B.sc.add(e); return e; });
  let ph = 'wait', tl = 0, rd = 0, rot = 0, w = 0, n0 = 0, win = null; const al = () => ps.filter(p => !p.out);
  ps.forEach((p, i) => { const a = i / N * TAU; Object.assign(p, { x: Math.sin(a) * 9.4, z: Math.cos(a) * 5, vx: 0, vz: 0, dir: a + Math.PI / 2, lf: LIFE, out: 0, last: 0, seat: null, st: 0 }); p.m.scale.setScalar(1.28); });
  const build = n => { C.forEach(c => B.sc.remove(c.m)); C.length = 0; for (let i = 0; i < n; i++) { const m = F.chair(COL[i % 7]); m.scale.setScalar(1.3); B.sc.add(m); C.push({ m, a: i / n * TAU, r: n === 1 ? 0 : n < 4 ? .55 : 1, by: null, x: 0, z: 0 }); } };
  const round = () => { rd++; ps.forEach(p => { if (p.seat) { const k = Math.hypot(p.x / IX, p.z / IZ) || 1; p.vx = p.x / k * 2.2; p.vz = p.z / k * 3; p.seat = null; } }); const a = al().length, trial = rd === 1 && LIFE === 1; build(Math.max(1, a - (!trial && a > 5 ? 2 : 1))); n0 = C.length; ph = 'spin'; tl = trial ? 5.2 : rnd(3.2, 5.6); o.music('chairs', .55); };
  const sit = (p, c) => { c.by = p; p.seat = c; p.vx = p.vz = 0; c.m.top.rotation.y = 0; B.puff(c.x, 1, c.z, p.color, 14); o.sfx(pick(['fart', 'boing', 'pop']), .5); o.buzz(p.id, 90, '#6dff9d'); B.pop(pick(['ПЛЮХ!', 'МОЁ!', '+АУРА']), c.x, 4.2, c.z, '#9dffb0', 1.1); };
  const judge = () => {
    const fr = C.filter(c => !c.by), near = p => Math.min(...fr.map(c => Math.hypot(c.x - p.x, c.z - p.z))); while (fr.length) { const p = al().filter(p => !p.seat).sort((a, b) => near(a) - near(b))[0]; if (!p) break; const c = fr.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).shift(); sit(p, c); } const S = al().filter(p => !p.seat); ph = 'after'; tl = 2.2; if (!S.length) return; o.sfx(pick(['bruh', 'sad', 'trombone', 'ohno', 'vineboom']), .7); S.forEach(p => { p.st = 1.8; B.puff(p.x, .4, p.z, '#ffe060', 10); });
    if (rd === 1 && LIFE === 1) { F.big(o, bi('РАЗМИНКА!', 'WARM-UP!'), 1500); return; }
    S.forEach(p => { if (--p.lf > 0) { B.pop('💔', p.x, 4.4, p.z, '#fff', 2); return; } p.last = rd; p.gone = 1; B.pop(pick(['ПОТРАЧЕНО', 'УВОЛЕН. ШУТКА', 'МИНУС АУРА', 'ФИАСКО']), p.x, 4.6, p.z, '#ff8a80', 1.15); o.buzz(p.id, 300, '#ff3030'); });
  };
  return {
    hudv: p => p.out ? '❄️' : LIFE > 1 ? '❤️'.repeat(p.lf) : p.seat ? '🪑' : '', out: () => ps.filter(p => p.out).map(p => p.id), dbg() { if (ph === 'spin') tl = Math.min(tl, .2); },
    step(dt, t) {
      F.blink(t); if (ph === 'wait') { if (t > 0) round(); else if (!C.length) build(Math.max(1, N - 1)); } tl -= dt;
      if (ph === 'spin' && tl <= 0) { ph = 'rush'; tl = t > 48 ? 4 : 6; o.music(null); o.sfx('scratch', .8); o.beep(1400, .16, 'sawtooth', .12, 180); F.big(o, bi('САДИСЬ!', 'SIT!'), 1100); al().forEach(p => o.buzz(p.id, 130, '#ffe060')); }
      else if (ph === 'rush' && (tl <= 0 || C.every(c => c.by))) judge();
      else if (ph === 'after' && tl <= 0) { ps.forEach(p => { if (p.gone && !p.out) { p.seat = null; sn.add(p); } }); if (al().length <= 1 || t > 58) { win = al()[0]; return { ranks: rankBy(ps, p => p.out ? p.last : 100 + p.lf * 10 + (p.seat ? 1 : 0)), note: note(ps, p => p.out ? bi(`стоя с ${p.last}-го круга`, `standing since lap ${p.last}`) : bi('сидит как начальник', 'sits like the boss')) }; } round(); }
      w += ((ph === 'spin' ? (rd % 2 ? 1 : -1) * (1.1 + rd * .12) : 0) - w) * Math.min(1, dt * (ph === 'spin' ? 2 : 12)); rot += w * dt; rope.position.y += ((ph === 'rush' || ph === 'after' ? -1.3 : 0) - rope.position.y) * Math.min(1, dt * 12); ball.b.rotation.y = t; L[0].intensity = 60 + (ph === 'spin' ? Math.abs(Math.sin(t * 6)) * 90 : 0); L[1].intensity = 60 + (ph === 'spin' ? Math.abs(Math.cos(t * 6)) * 90 : 0);
      notes.forEach((e, i) => { const a = rot * 1.6 + i / 6 * TAU; e.visible = ph === 'spin'; e.position.set(Math.sin(a) * IX, 1.1 + Math.sin(t * 9 + i) * .3, Math.cos(a) * IZ); });
      for (const c of C) { const a = c.a + rot; if (ph !== 'rush' && ph !== 'after' || !c.fix) { c.x = Math.sin(a) * 4.9 * c.r; c.z = Math.cos(a) * 2.3 * c.r; } c.m.position.set(c.x, 0, c.z); if (Math.abs(w) > .1) c.m.top.rotation.y += w * dt * 7; if (c.by) { c.m.rotation.y *= .9; c.m.top.rotation.y *= .9; } }
      for (const p of ps) { if (p.out) continue; p.st -= dt; p.im2 = (p.im2 || 0) - dt; p.in.taps.length = 0; if (p.seat) p.in.hit = 0; else F.dash(o, B, p, dt, t > 0 && p.st <= 0);
        if (p.seat) { const c = p.seat; p.x = c.x; p.z = c.z; p.m.position.set(c.x, .62 + (ph === 'after' ? Math.abs(Math.sin(t * 9 + c.a)) * .35 : 0), c.z + .12); p.m.rotation.y = p.dir = 0; p.m.walk(0, 0); p.m.fall(false); F.hatFix(p.m); continue; }
        let l = 0; if (p.st <= 0) l = F.run(p, dt, 46); else { p.vx *= .9; p.vz *= .9; } F.oval(p, RX, RZ);
        if (ph !== 'rush' && ph !== 'after') { if (F.oval(p, IX, IZ, false)) { p.vx += p.x * .25; p.vz += p.z * .5; } } else if (ph === 'rush' && p.st <= 0) { const c = C.find(c => !c.by && Math.hypot(c.x - p.x, c.z - p.z) < 1.35); if (c) { sit(p, c); continue; } }
        p.m.position.set(p.x, 0, p.z); p.m.rotation.y = p.dir; p.m.walk(t, l); p.m.fall(p.st > 0); F.hatFix(p.m); }
      collide(al().filter(p => !p.seat), 1.5, F.bump(o, B, b => { b.st = .55; })); sn.step(dt, t, ps.filter(p => !p.gone && !p.seat), p => { p.st = .7; p.vx *= .2; p.vz *= .2; }); mk.tick(t);
      const a = al().length; o.msg(t < 0 ? bi('Музыка стихла – на стул!', 'Music stops: grab a chair!') : ph === 'rush' ? bi('Садись!', 'Sit!') : bi(`Людей ${a}, стульев ${n0}`, `${a} people, ${n0} chairs`));
    },
  };
}
