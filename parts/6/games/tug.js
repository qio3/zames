// «Перетяни мешок»: две команды жмут кнопку, канат едет к тем, кто жмёт чаще. Проигравшие летят в таз с оливье. До двух побед.
import { T, G, V, TAU, std, glow, mesh, group, rnd, pick, clamp, lerp, bi } from '/engine.js';
import { teams, pointers, result, crown, stadium, ded, sack, TC, TN, bad } from '/part/kit.js';

export function tug(o, B, ps) {
  const L = teams(o, ps, 1.28), env = stadium(B, { mid: 0 }), ptr = pointers(B, ps, 4.5), N = ps.length, LIM = 4.4, MAX = 15, Z = 2.2, Y = 1.75; let st = 'go', tm = MAX, rd = 1, rope = 0, rv = 0, rt = 0, wins = [0, 0], lose = -1, snd = 0;
  // таз с оливье: майонез, горошек, колбаса кубиками
  const bowl = group(mesh(new T.CylinderGeometry(3.05, 2.1, 1.1, 40), std('#e8f0ff', { roughness: .2 }), 0, .55, 0), mesh(G.tor, std(TC[0]), 0, 1.1, 0, 3.05, 3.05, .7).rotateX(Math.PI / 2), mesh(G.sph, std('#fff3cf', { roughness: .8 }), 0, .85, 0, 2.95, .55, 2.95)); const CC = ['#58b53c', '#ff8a2a', '#ff9fa8', '#ffe070']; for (let i = 0; i < 70; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 2.6, k = i % 4, q = mesh(k ? G.box : G.sph, std(CC[k]), Math.cos(a) * r, 1.38 - r * r * .055, Math.sin(a) * r, k ? .3 : .17); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); bowl.add(q); } bowl.position.set(0, 0, Z); B.sc.add(bowl);
  const segs = Array.from({ length: 44 }, (_, i) => { const m = mesh(G.cyl, std(i % 2 ? '#d8a860' : '#a87434', { roughness: .9 }), 0, Y, Z, .15, .72, .15); m.rotation.z = Math.PI / 2; B.sc.add(m); return m; }), bag = sack('#e9b13a', 1.05); B.sc.add(bag);
  const deds = [ded(0, 1.08), ded(1, 1.08)]; deds.forEach((d, s) => { d.position.set(s ? 8 : -8, 0, -3.6); B.sc.add(d); });
  ps.forEach(p => { const q = L[p.tm], i = q.indexOf(p), s = p.tm ? 1 : -1; Object.assign(p, { s, hx: s * (4.5 + i * Math.min(2.5, 6.1 / Math.max(1, q.length - 1))), z: Z + (i % 2 ? .9 : -.5), e: 0, n: 0, fly: 0, kick: 0 }); });
  const end = s => { lose = 1 - s; wins[s]++; st = 'fly'; tm = 3.4; rt = 0; o.big(bi(`${wins[0]} : ${wins[1]}`)); o.sfx('slide', .6); o.beep(900, .5, 'sawtooth', .1, 120); L[lose].forEach((p, i) => { p.fly = .001 + i * .16; p.sp = 0; o.buzz(p.id, 300, '#f33'); }); L[s].forEach(p => o.buzz(p.id, 120, '#2ed573')); };
  return {
    w: { get rope() { return rope; } }, hudv: p => p.n, dbg() { if (st === 'go') rope = LIM * (Math.random() < .5 ? 1 : -1); },
    step(dt, t) {
      if (dt) {
        for (const p of ps) { const n = p.in.taps.length; p.in.taps.length = 0; p.in.hit = 0; p.e *= Math.pow(.33, dt); p.kick = Math.max(0, p.kick - dt * 5); if (n && st === 'go') { p.n += n; p.e += n * .17; p.kick = 1; } }
        if (st === 'go') {
          rt += dt; tm -= dt; const f = L.map(q => q.reduce((a, p) => a + p.e, 0) / (q.length || 1)); rv = lerp(rv, clamp((f[1] - f[0]) / (f[0] + f[1] + .2), -.6, .6) * (4.4 + rt * .5), 1 - Math.pow(.05, dt)); rope = clamp(rope + rv * dt, -LIM, LIM);
          snd -= dt; if (snd < 0 && Math.abs(rv) > .6) { snd = rnd(1.2, 2.4); o.sfx(pick(['scratch', 'boing', 'scream']), .25); }
          if (Math.abs(rope) >= LIM || tm <= 0) { const q = L.map(l => l.reduce((a, p) => a + p.n, 0) / (l.length || 1)); end(Math.abs(rope) > .05 ? (rope > 0 ? 1 : 0) : q[1] > q[0] ? 1 : 0); }
        } else if (st === 'fly') {
          tm -= dt; rt += dt; rope = lerp(rope, (lose ? -1 : 1) * LIM * 1.15, dt * 3); if (tm <= 0) { if (Math.max(...wins) >= 2) { const w = wins[0] > wins[1] ? 0 : 1; crown(o, B, w); return result(ps, w, p => p.n, p => bi(`${p.n} рывков`, `${p.n} pulls`)); } st = 'go'; tm = MAX; rt = 0; rd++; rope = 0; rv = 0; ps.forEach(p => { p.fly = 0; p.e = 0; }); o.big(null); o.beep(1000, .3, 'square', .1); }
        }
      }
      const H = [1, 1].map((_, s) => st === 'fly' ? (s === lose ? .2 : 2.2) : clamp(1 + (s ? rope : -rope) * .3, .4, 2)); env(t, H); deds.forEach((d, s) => d.pose(t, st === 'fly' ? (s === lose ? 'sad' : 'cheer') : 'yell')); bag.position.set(rope, Y - .95 + Math.sin(t * 8) * .06, Z); bag.rotation.z = -rv * .12; segs.forEach((m, i) => { const x = (i - 21.5) * .7 + rope % 1.4; m.position.set(x, Y + Math.sin(i * .6 + t * 11) * .03, Z); m.visible = Math.abs(x) < 15; });
      for (const p of ps) { const u = p.m.u, k = p.kick, pull = st === 'go' ? .22 + clamp(p.e, 0, 1.1) * .42 : .1; let x = p.hx + rope * .55, y = 0, rz = -p.s * -pull, ry = -p.s * .75; u.a1.rotation.x = u.a2.rotation.x = -1.35 - k * .3; u.b.position.y = k * .16; u.l1.position.z = .04 + Math.sin(t * 15 + p.hx) * .25 * Math.min(1, p.e * 2); u.l2.position.z = .04 - Math.sin(t * 15 + p.hx) * .25 * Math.min(1, p.e * 2); u.a1.rotation.z = u.a2.rotation.z = 0;
        if (st === 'fly') { if (p.tm === lose) { const q = clamp((rt - p.fly) / .95, 0, 1), i = L[lose].indexOf(p), ex = (i - (L[lose].length - 1) / 2) * 1.35; x = lerp(x, ex, q); y = Math.sin(q * Math.PI) * 3.4 + q * .25; rz = q < 1 ? q * 7 * p.s : Math.sin(t * 6 + i) * .15; p.m.position.z = lerp(p.z, Z + .9, q); if (q >= 1 && !p.sp) { p.sp = 1; B.puff(x, 1.4, Z + .6, '#fff3cf', 14, 1.3); B.puff(x, 1.4, Z + .6, '#58b53c', 12, 1.2); B.shake(.6); i ? o.sfx(pick(['fart', 'slap', 'oof', 'boing', 'pop']), .5) : bad(o, .6); } } else { p.m.cheer(t + p.hx); rz = 0; ry = 0; u.a1.rotation.x = u.a2.rotation.x = 0; } }
        p.m.position.set(x, y, st === 'fly' && p.tm === lose ? p.m.position.z : p.z); p.m.rotation.set(0, ry, -rz * .8); p.disc.visible = y < .1; if (k > .9 && dt) B.puff(x + p.s * .2, .2, p.z + .5, '#fff', 2, .7); }
      ptr(t); B.look(rope * .12 + Math.sin(t * .3) * .4, 6.8, 20, rope * .1, 3.1, 0); o.msg(bi(`ЖМИ!   🔵 ${wins[0]} : ${wins[1]} 🔴`, `TAP!   🔵 ${wins[0]} : ${wins[1]} 🔴`));
    },
  };
}
