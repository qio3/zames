import { T, std, glow, G, mesh, coin, goat, rnd, clamp, pick, bi, rankBy, note, collide, ring, row } from '/engine.js';
export const scene = { default: { sky: ['#1a1040', '#5a3a90'], air: 'stars' } };
export const style = {}; // внешность героев: {hat: () => Group, suit: (p, body) => {}}
export const GAMES = {
  coins(o, B, ps) {
    B.ground(60, 40, '#6a58b0'); B.look(0, 20, 14, 0, 0, .5); ring(ps, 6, 4); const C = [], W = 12, H = 6.5; let nx = 0, sum = 0, tm = 30; ps.forEach(p => { p.sc = 0; });
    return { hudv: p => p.sc, dbg() { tm = Math.min(tm, 4); },
      sab(k, p) { if (k === 'bomb' && p) { B.puff(p.x, .5, p.z, '#ff7020', 40, 2); B.shake(1.2); p.sc = Math.max(0, p.sc - 3); p.vx += rnd(-14, 14); p.vz += rnd(-14, 14); } },
      step(dt, t) {
        tm -= t > 0 ? dt : 0; o.msg(bi(`${sum} из 100. Осталось ${Math.max(0, Math.ceil(tm))}`, `${sum} of 100. ${Math.max(0, Math.ceil(tm))} left`)); nx -= dt; if (t > 0 && nx < 0) { nx = .16; const m = coin(.42); m.position.set(rnd(-W, W), 9, rnd(-H, H)); B.sc.add(m); C.push(m); }
        for (const m of C) { m.position.y = Math.max(.5, m.position.y - dt * 9); m.rotation.y += dt * 5; }
        for (const p of ps) { const i = p.in, l = Math.hypot(i.x, i.y); if (l > .1) p.dir = Math.atan2(i.x, i.y); p.cd -= dt; if (i.hit && p.cd < 0) { p.cd = 1; p.vx += Math.sin(p.dir) * 15; p.vz += Math.cos(p.dir) * 15; } i.hit = 0; p.vx += i.x * 34 * dt; p.vz += i.y * 34 * dt; const f = Math.pow(.015, dt); p.vx *= f; p.vz *= f; p.x = clamp(p.x + p.vx * dt, -W, W); p.z = clamp(p.z + p.vz * dt, -H, H); for (let k = C.length; k--;) if (Math.hypot(C[k].position.x - p.x, C[k].position.z - p.z) < 1 && C[k].position.y < 2.5) { B.sc.remove(C[k]); C.splice(k, 1); p.sc++; sum++; o.beep(900, .06, 'triangle', .06); } p.m.position.set(p.x, 0, p.z); p.m.rotation.y = p.dir; p.m.walk(t, l); }
        collide(ps, 1); if (tm <= 0) return { ranks: rankBy(ps, p => p.sc), note: note(ps, p => bi(p.sc + ' монет', p.sc + ' coins')), team: sum / 100 };
      } };
  },
  blob(o, B, ps) {
    B.ground(80, 60, '#4a3a80'); B.look(0, 9, 26, 0, 4.5, -3); row(ps, 2.6, 7); ps.forEach(p => { p.hp = 0; p.cd = 0; p.st = 0; p.vx = 0; p.m.rotation.y = Math.PI; }); const b = goat(4, { evil: 1 }); b.position.z = -8; B.sc.add(b); const MH = 90 * ps.length, Z = [], balls = []; let hp = MH, hearts = 6, over = 0, ai = 2, win = false;
    const drop = x => { const m = mesh(G.cyl, new T.MeshBasicMaterial({ color: '#ff2020', transparent: true, opacity: .45 }), x, .06, 7, 1.5, .06, 1.5); B.sc.add(m); Z.push({ m, x, u: 1.4 }); };
    return { hudv: p => p.hp, dbg() { hp = Math.min(hp, 30); }, evil(k, x) { if (k === 'drop') drop(x * 12); else for (let i = -4; i <= 4; i++) if (Math.abs(i * 3 - x * 12) > 2) drop(i * 3); },
      step(dt, t) {
        o.bar({ hp: hp / MH, hearts }); o.msg(o.evil.length ? bi('Боссом управляет предатель!', 'A traitor controls the boss!') : bi('Уворачивайся и стреляй', 'Dodge and fire')); b.position.x = Math.sin(t * .6) * 6; b.walk(t * .3); if (over) { if (win) b.rotation.z = Math.min(1.5, b.rotation.z + dt * 2); if (t - over > 3) return { ranks: rankBy(ps, p => p.hp), win, note: note(ps, p => bi('урон ' + p.hp, p.hp + ' damage')) }; return; }
        ai -= dt; if (t > 0 && ai < 0 && !o.evil.length) { ai = 1.8; drop(pick(ps).x); drop(rnd(-12, 12)); }
        for (const p of ps) { p.cd -= dt; p.st -= dt; if (p.st <= 0) p.vx += p.in.x * 62 * dt; p.vx *= Math.pow(.004, dt); p.x = clamp(p.x + p.vx * dt, -12.5, 12.5); if (p.in.b && p.cd < 0 && p.st <= 0 && t > 0) { p.cd = .28; const m = mesh(G.sph, glow(p.color, 2), p.x, 2, 6, .25); B.sc.add(m); balls.push({ m, p, u: 0, x: p.x }); } p.in.hit = 0; p.m.position.set(p.x, 0, 7); p.m.walk(t, Math.abs(p.vx) / 8); p.m.fall(p.st > 0); }
        for (let i = balls.length; i--;) { const q = balls[i]; q.u += dt * 2.2; q.m.position.set(q.x, 2 + q.u * 4, 6 - 14 * q.u); if (q.u >= 1) { if (Math.abs(q.x - b.position.x) < 3.2) { hp--; q.p.hp++; B.puff(q.x, 6, -7, q.p.color, 3); } B.sc.remove(q.m); balls.splice(i, 1); } }
        for (let i = Z.length; i--;) { const z = Z[i]; z.u -= dt; if (z.u < 0) { B.puff(z.x, .4, 7, '#ff7020', 16); let h = 0; for (const p of ps) if (Math.abs(p.x - z.x) < 1.5 && p.st <= 0) { p.st = 1.2; h = 1; o.buzz(p.id, 300, '#f00'); } if (h) hearts--; B.sc.remove(z.m); Z.splice(i, 1); } }
        if (hp <= 0 || hearts <= 0 || t > 120) { over = t; win = hp <= 0; o.big(win ? bi('ПОБЕДА!', 'VICTORY!') : bi('ПОРАЖЕНИЕ', 'DEFEAT')); }
      } };
  },
};
