// Горячая хлопушка: у кого она в руках, тот догоняет и отдаёт касанием. Рванёт у последнего.
import { T, V, TAU, rnd, pick, clamp, bi, std, glow, G, mesh, group, rankBy, note, collide, shuffle } from '/engine.js';
import * as F from '/part/office.js';

const cracker = () => { const g = group(mesh(G.cyl, F.M.rd(), 0, 0, 0, .5, 1.5, .5), mesh(G.cone, F.M.gd(), 0, .95, 0, .62, .5, .62).rotateX(Math.PI), mesh(G.cyl, F.M.gd(), 0, -.75, 0, .54, .14, .54), mesh(G.cyl, F.M.wh(), 0, 1.35, 0, .05, .6, .05)), s = mesh(G.sph, glow('#ffb030', 2.4), 0, 1.7, 0, .2); for (let i = 0; i < 3; i++) g.add(mesh(G.cyl, F.M.gd(), 0, -.35 + i * .4, 0, .515, .1, .515)); s.castShadow = false; g.add(s); g.s = s; return g; };
export default function bomb(o, B, ps) {
  const N = ps.length, W = 12.2, H = 6, LIFE = N < 4 ? 2 : 1, mk = F.mark(B, ps), sn = F.snowers(o, B, 13.5, 7.6), DK = [[-6.6, -2.5], [6.6, -2.5], [-6.6, 2.6], [6.6, 2.6]], BM = [];
  B.look(0, 17.6, 14.4, 0, 0, .2); F.room(B, { z: -10.5, a: '#3d5a52', b: '#466a5f', wall: '#3f6a8a' });
  DK.forEach(([x, z], i) => { const d = F.desk(i, 3.4); d.position.set(x, 0, z); B.sc.add(d); }); const pr = F.printer(1.15); pr.position.set(0, 0, 0); B.sc.add(pr); for (const s of [-1, 1]) { const t = F.folderTree(1.05); t.position.set(s * 13.4, 0, -8.6); B.sc.add(t); const b = F.buffet(6); b.position.set(s * 6.5, 0, -9); B.sc.add(b); }
  F.lamp(B, '#ffb060', 110, 0, 8, 2, 40); const BOX = [...DK.map(d => [...d, 1.95, 1.05]), [0, 0, 1.3, 1]];
  let wait = 0, rd = 0, last = 0, done = 0; const al = () => ps.filter(p => !p.out && !p.gone);
  ps.forEach((p, i) => { const a = i / N * TAU + .3; Object.assign(p, { x: Math.sin(a) * 9.8, z: Math.cos(a) * 4.9, vx: 0, vz: 0, dir: a + Math.PI, out: 0, gone: 0, lf: LIFE, at: 0, im: 0, hv: 0, b: null, sl: 0, fl: null, y: 0, vy: 0 }); p.m.scale.setScalar(1.28); });
  const give = (b, p) => { if (b.p) { b.p.b = null; b.p.im = 1.3; } b.p = p; p.b = b; p.hv = .55; o.buzz(p.id, 260, '#ff3020'); };
  const deal = () => { rd++; const L = shuffle(al()), n = L.length > 5 ? 2 : 1, T0 = [14.6, 9.5, 9, 8, 7][Math.min(4, rd - 1)]; for (let i = 0; i < n; i++) { const m = cracker(); m.scale.setScalar(1.25); B.sc.add(m); const b = { m, p: null, tl: T0 + i * 1.1, tk: 0 }; BM.push(b); give(b, L[i]); } o.sfx('fbi', .5); F.big(o, n > 1 ? bi('ДВЕ!', 'TWO!') : bi('БЕГИ!', 'RUN!'), 900); };
  const blow = b => { const p = b.p; B.sc.remove(b.m); BM.splice(BM.indexOf(b), 1); p.b = null; for (const c of ['#ff3b5c', '#ffd040', '#4ac0ff', '#5fe08a', '#ffffff']) B.puff(p.x, 2.2, p.z, c, 16, 1.7); B.shake(1.3); o.sfx('boom', .9); setTimeout(() => o.sfx(pick(['fart', 'goat', 'bruh', 'scream', 'ohno', 'potracheno']), .7), 420); o.buzz(p.id, 600, '#ff2020'); B.pop(pick(['ПОТРАЧЕНО', 'БА-БАХ!', 'МИНУС АУРА', 'ВОТ ЭТО ПЕРФОРМАНС']), p.x, 5, p.z, '#ffd040', 1.5); for (const q of al()) if (q !== p) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < 5) { q.vx += dx / d * 16; q.vz += dz / d * 16; } } p.fl = { u: 0, x: p.x, z: p.z }; if (--p.lf <= 0) { p.gone = 1; p.at = last; } };
  return {
    hudv: p => p.out || p.gone ? '❄️' : (p.b ? '🧨' : '') + (LIFE > 1 ? '❤️'.repeat(p.lf) : ''), out: () => ps.filter(p => p.out).map(p => p.id), dbg() { BM.forEach(b => { b.tl = Math.min(b.tl, .3); }); },
    step(dt, t) {
      last = t; F.blink(t); wait -= dt; const A = al(); if (t > 0 && !BM.length && wait <= 0) { if (A.length <= 1 || t > 62) { if (done ||= t, t > done + .6) return { ranks: rankBy(ps, p => p.gone ? p.at : 999), note: note(ps, p => p.gone ? bi(`бабах на ${Math.round(p.at)}-й секунде`, `boom at second ${Math.round(p.at)}`) : bi('брови на месте', 'eyebrows intact')) }; } else deal(); }
      for (let i = BM.length; i--;) { const b = BM[i], p = b.p, k = clamp(b.tl / 9, 0, 1); b.tl -= dt; b.tk -= dt; if (b.tk <= 0) { b.tk = .1 + k * .62; o.beep(b.tl < 3 ? 1500 : 900, .05, 'square', .07); b.pu = 1; } b.pu = (b.pu || 0) * Math.pow(.004, dt); b.m.position.set(p.x * .95, p.y + 4.7 + Math.sin(t * 9) * .15, p.z - .9); b.m.rotation.set(.5, t * 3, Math.sin(t * 20) * (1 - k) * .25); b.m.scale.setScalar(.95 + b.pu * .22 + (1 - k) * .3); b.m.s.scale.setScalar(.2 + Math.random() * .2); if (Math.random() < .4) B.puff(p.x, p.y + 6.6, p.z - 1.3, '#ffb030', 1, .5); if (b.tl <= 0) { blow(b); if (!BM.length) wait = 1.5; } }
      for (const p of ps) {
        if (p.fl) { p.fl.u += dt / 1.2; const u = p.fl.u; p.m.position.set(p.x, Math.sin(Math.min(1, u) * Math.PI) * 6, p.z); p.m.rotation.y += dt * 18; p.in.hit = 0; if (u >= 1) { p.fl = null; p.m.position.y = 0; B.puff(p.x, .3, p.z, '#fff', 14); o.sfx('boing', .5); if (p.gone) sn.add(p); } continue; } if (p.out) continue;
        p.in.taps.length = 0; p.jc = (p.jc || 0) - dt; if (p.in.hit && p.y <= 0 && p.jc <= 0 && t > 0) { p.vy = 11.5; p.jc = 1.25; o.beep(300, .16, 'triangle', .08, 760); B.puff(p.x, .2, p.z, '#fff', 5, .5); } p.in.hit = 0; p.y += p.vy * dt; p.vy -= 32 * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } p.im -= dt; p.hv -= dt; p.sl -= dt; const l = p.hv > 0 && p.b ? (F.run(p, 0), 0) : F.run(p, dt, (p.b ? 53 : 45) * (p.sl > 0 ? .35 : 1)); p.z = clamp(p.z, -H, H); { const w = Math.min(W, 12.9 - p.z * .42); p.x = clamp(p.x, -w, w); }
        if (p.y < .7) for (const [x, z, a, b] of BOX) { const dx = p.x - x, dz = p.z - z, px = a + .55 - Math.abs(dx), pz = b + .55 - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) p.x += Math.sign(dx || 1) * px; else p.z += Math.sign(dz || 1) * pz; } }
        if (p.b && p.hv <= 0) { const q = A.find(q => q !== p && !q.b && !q.fl && q.im <= 0 && q.y < 1 && Math.hypot(q.x - p.x, q.z - p.z) < 1.75); if (q) { give(p.b, q); o.sfx(pick(['pop', 'boing', 'whoosh']), .6); o.beep(300, .12, 'square', .1, 900); B.puff(q.x, 2, q.z, '#ffd040', 14); B.pop(pick(['ДЕРЖИ!', 'ТЕБЕ НУЖНЕЕ', 'ПОДАРОЧЕК', 'НА, БРАТ']), q.x, 4.9, q.z, '#ffe080', 1.1); } }
        p.m.position.set(p.x, p.y, p.z); p.m.rotation.y = p.dir; p.m.walk(t * (p.b ? 1.3 : 1), l); if (p.b) { p.m.u.a1.rotation.z = -2.7; p.m.u.a2.rotation.z = 2.7; } else { p.m.u.a1.rotation.z = p.m.u.a2.rotation.z = 0; } F.hatFix(p.m);
      }
      collide(al().filter(p => !p.fl), 1.5); sn.step(dt, t, al(), p => { p.sl = .8; p.vx *= .3; p.vz *= .3; }); mk.tick(t);
      o.msg(t < 0 || !BM.length ? bi('Отдай хлопушку другому!', 'Pass the cracker on!') : bi('Касанием – отдай!', 'Touch to pass it!'));
    },
  };
}
