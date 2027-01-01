// «Ровно полдень»: дуэль на реакцию. Слова-обманки, раунды вслепую на гудок паровоза, финальный скорострел.
import { G, mesh, group, V, bi, rnd, pick, clamp, lerp, TAU, rankBy, note, shuffle, emo } from '/engine.js';
import { west, shop, clockTower, cactus, bottle, pie, splat, unsplat, weed, wood, board, loco, rails, steam, of } from '/part/props.js';

const FAKE = [['ОГУРЕЦ!', 'FERRET!'], ['ОГО!', 'FINE!'], ['ОГОНЁК!', 'FIREFLY!'], ['ОГОРОД!', 'FIREWOOD!'], ['ОГЛОБЛЯ!', 'FIDDLE!'], ['АГОНЬ!', 'FIVE!'], ['ОКОНЬ!', 'FIERY!'], ['ОЛИВЬЕ!', 'FISH!']], FIRE = bi('ОГОНЬ!', 'FIRE!');
const PLAN = [['word', 0], ['word', 1], ['word', 2], ['word', 2], ['ear', 1], ['ear', 2], ['word', 3], ['fast', 0]];

export default function noon(o, B, ps) {
  const n = ps.length; west(B, { sx: -30, sy: 15 }); B.look(0, 8.6, 20, 0, 3.7, 0);
  // город вокруг площади
  B.sc.add(shop(-10.5, -11, 7.5, 5.2, '#b06a3a', 'САЛУН'), shop(10.5, -11, 7.5, 5.6, '#8a5a6a', 'БАНК', { bg: '#1f3a2a' }), shop(-20, -9, 7, 4.6, '#6a7a5a', 'БАНЯ', { ry: .5 }), shop(20, -9, 7, 4.8, '#a0603a', 'ШЕРИФ', { ry: -.5, bg: '#7a1f14' })); const T = clockTower(0, -15, .92); B.sc.add(T);
  for (const [x, z, s] of [[-16, 1, 1.5], [16.5, 2, 1.4], [-5.6, -8, 1], [5.8, -8, .9]]) B.sc.add(cactus(x, z, s)); B.sc.add(mesh(G.cyl, wood('#d9a07a'), 0, .02, 1.4, 10.4, .05, 6.2));
  // стойки с бутылками дона: каждое честное попадание бьёт одну
  const sig = PLAN.length - 1 + 5, goal = Math.round(n * sig * .95), M = Math.min(48, goal), shelf = []; for (const k of [-1, 1]) { const g = group(); for (let y = 0; y < 4; y++) g.add(mesh(G.cube, wood('#5a3018'), 0, 1 + y * 1.25, 0, 5, .14, .7)); for (const x of [-2.5, 2.5]) g.add(mesh(G.cube, wood('#4a2614'), x, 2.6, 0, .18, 5.2, .3)); const b = board(k < 0 ? 'КОЛЛЕКЦИЯ' : 'ДОНА', 4.4, .9); b.position.set(0, 5.9, .1); g.add(b); g.position.set(k * 12.6, 0, -4); g.rotation.y = k * -.25; B.sc.add(g); g.updateMatrixWorld(); for (let i = 0; i < M / 2; i++) { const c = bottle(pick(['#3fae6a', '#c2742a', '#4a8ad8', '#a84ac0']), 1.05), y = i / 6 | 0; c.position.set(-2 + (i % 6) * .8, 1.07 + y * 1.25, 0); g.add(c); shelf.push(c); } }
  const bot = shuffle(shelf); let hits = 0, broke = 0;
  // проходящий паровоз для раундов на слух, перекати-поле и ворона – для обмана глаз
  const rl = rails(90, -19); B.sc.add(rl); const L = loco(1); L.position.set(-70, 0, -19); B.sc.add(L); const st = steam(B, 14); let lx = 99; const tw = weed(1.2); tw.position.set(99, 1, 3); B.sc.add(tw); let tx = 99; const crow = emo('🐦‍⬛', 2); crow.position.y = -9; B.sc.add(crow); let cx = 99;
  ps.forEach((p, i) => { const a = (i + .5) / n * TAU + .2; Object.assign(p, { sc: 0, hit: 0, out: 0, rt: null, jam: 0, arm: 0, kick: 0, hx: null, ax: Math.cos(a) * (n > 5 ? 8.6 : 7), az: Math.sin(a) * 3.9 + 1.3, bx: Math.cos(a) * 3.4, bz: Math.sin(a) * 1.5 + 1.6, x: 0, z: 0 }); p.x = p.ax; p.z = p.az; p.m.scale.setScalar(1.12); });
  let lb; const big = x => { const k = JSON.stringify(x); if (k !== lb) { lb = k; o.big(x); } }; // одинаковую надпись не перезапускаем каждый кадр
  let ri = -1, S = 'next', u = .6, q = [], goT = 0, kind = 'word', ear = 0, dbg = 0, pies = [], shown = '', fast = 0, real = 0, beat = 0, first = 1, dec = 0;
  const horn = () => { for (const f of [311, 370, 466]) o.beep(f, .85, 'sawtooth', .13, f * .97); o.tree({ k: 'flash', c: '#ffffff' }); }, caw = () => { o.beep(760, .15, 'sawtooth', .12, 420); setTimeout(() => o.beep(700, .18, 'sawtooth', .12, 380), 210); };
  const NOISE = [() => caw(), () => o.sfx('goat', .8), () => o.beep(1500, .7, 'sine', .2), () => o.beep(523, .22, 'square', .12), () => { for (let i = 0; i < 4; i++) setTimeout(() => o.beep(190, .05, 'square', .2), i * 90); }]; // ворона, коза, звонок, дудка, стук копыт
  const shoot = p => { p.arm = .45; p.kick = .25; hits++; p.hit++; const want = Math.min(M, Math.floor(hits / goal * M)), c = bot[broke] || pick(shelf), v = V(); c.getWorldPosition(v); v.y += .4; B.beam(V(p.x + .7, 1.5, p.z), v, '#ffe9a0', .06, .22); B.puff(p.x + .9, 1.6, p.z, '#ffc040', 4, .5); o.beep(rnd(170, 230), .16, 'sawtooth', .22, 50); while (broke < want) { const w = bot[broke++], a = V(); w.getWorldPosition(a); B.puff(a.x, a.y + .5, a.z, '#9dffc0', 7, .7); w.visible = false; o.beep(rnd(2200, 3100), .1, 'triangle', .08); } };
  const early = (p, t) => { p.out = 1; p.sc = Math.max(0, p.sc - 2); p.arm = .3; if (!p.hx && p.m.u.hat) p.hx = { u: 0, vx: rnd(-2, 2) }; B.pop('РАНО!', p.x, 4.4, p.z, '#ff5a3c', 1.5); B.puff(p.x, 3.2, p.z, '#ffb060', 8); o.beep(150, .3, 'sawtooth', .2, 60); o.buzz(p.id, 250, '#ff2000'); };
  const word = w => { shown = w; big(w); o.beep(w === FIRE ? 880 : 520, .12, 'square', .1); };
  const round = t => { // расписание раунда: обманки, потом настоящий сигнал
    ri++; if (ri >= PLAN.length) { S = 'end'; u = 1.4; return; } kind = PLAN[ri][0]; q = []; ps.forEach(p => { p.out = 0; p.rt = null; if (p.hx) { p.hx = null; p.m.u.hat.position.y = 2.72; p.m.u.hat.position.x = 0; p.m.u.hat.rotation.z = -.1; } }); big(null);
    if (kind === 'fast') { o.say('n_fast'); u = 2.6; S = 'fast'; const s = shuffle([1, 1, 1, 1, 1, 0, 0, 0]); let at = 0; s.forEach(r => { q.push({ at, r }); at += rnd(1.25, 1.6); }); fast = 0; return; }
    let a = rnd(1.5, 2.5); for (let i = 0; i < PLAN[ri][1]; i++) { q.push({ at: a, r: 0 }); a += rnd(1.15, 2.1); } q.push({ at: a, r: 1 }); S = 'wait'; u = 0;
    if (kind === 'ear' && !ear) { ear = 1; S = 'demo'; u = 5.2; o.say('n_blind'); B.light(.55); B.sky('#170c2c', '#7a3050'); setTimeout(() => S === 'demo' && horn(), 3600); } if (kind === 'word' && ear === 1) { ear = 2; B.light(1); B.sky('#472060', '#ff9346'); }
  };
  const verdict = () => { // кто быстрее: разница до 30 мс не считается
    const L = ps.filter(p => p.rt !== null).sort((a, b) => a.rt - b.rt); let pl = 0; L.forEach((p, i) => { if (i && p.rt - L[i - 1].rt > .03) pl = i; const g = Math.max(1, [6, 4, 3, 2][pl] || 1); p.sc += g; B.pop('+' + g, p.x, 4.3, p.z, pl ? '#ffe9a0' : '#6dff9d', pl ? 1.2 : 1.9); }); const late = ps.filter(p => !p.out && p.rt === null), z = late.length ? pick(late) : L.length > 2 ? L[L.length - 1] : null; if (z) { const m = pie(.9); m.position.set(z.x > 0 ? -16 : 16, 5, 6); B.sc.add(m); pies.push({ m, p: z, u: 0, a: m.position.clone() }); }
  };
  const fire = (p, t, win) => { const r = t - goT; if (p.jam > t) { if (p.jn > 0) { p.jn--; B.pop('ОСЕЧКА', p.x, 4.2, p.z, '#c0c0c0', 1.2); B.puff(p.x + .8, 1.6, p.z, '#888888', 5, .5); o.beep(90, .08, 'square', .2); return; } } if (r > win) return; p.rt = r; shoot(p); };
  return {
    // peek – взгляд внутрь для прогона баланса без картинки
    peek: () => ({ S, kind, fast, goT, dec }), hudv: p => p.sc, out: () => ps.filter(p => p.out).map(p => p.id), dbg() { if (!dbg) { dbg = 1; ri = 3; S = 'next'; u = .2; } },
    sab(k, p) { if (!p) return; if (k === 'fake') setTimeout(() => { o.buzz(p.id, 320, '#ffe000'); o.phone(p.id, { k: 'msg', m: FIRE, icon: '🔥', ms: 900 }); }, rnd(700, 1900)); if (k === 'saw') { p.jam = 1e9; p.jn = 2; B.puff(p.x + .8, 1.6, p.z, '#c0c0c0', 12, .6); } },
    step(dt, t) {
      T.set(t < 0 ? 55 : Math.min(60, 55 + t / 13)); u -= dt; beat -= dt; o.msg(bi(`🍾 Бутылки дона: ${of(hits, goal)}`, `🍾 The don’s bottles: ${of(hits, goal, 1)}`));
      if (S === 'wait' && beat < 0) { beat = .5; o.beep(kind === 'ear' ? 70 : 95, .05, 'triangle', .12); }
      if (S === 'next' && u < 0) round(t); else if (S === 'demo') { big(u > 1.9 ? bi('🙈 СПИНОЙ К СПИНЕ', '🙈 BACK TO BACK') : bi('👂 ВОТ ТАКОЙ ГУДОК', '👂 THAT IS THE WHISTLE')); if (u < 1.8 && lx > 60) lx = -46; if (u < 0) { S = 'wait'; u = 0; big(null); } }
      else if (S === 'wait') { // ждём: звучат обманки, ранний выстрел сбивает шляпу
        const e = -u; if (kind === 'ear') big('👂'); if (q.length && e > q[0].at) { const s = q.shift(); if (s.r) { S = 'go'; goT = t; real = kind === 'ear' ? 1.5 : 1.25; u = real; if (kind === 'ear') { shown = 'ear'; horn(); lx = -46; } else word(FIRE); } else if (kind === 'ear') { dec++; shown = 'ear'; pick(NOISE)(); } else { dec++; const z = Math.random(); if (z < .16) { tx = -20; shown = ''; o.beep(240, .5, 'triangle', .1, 480); } else if (z < .3) { cx = 20; caw(); } else { const f = pick(FAKE); word(bi(...f)); q.hide = e + .95; } } } if (q.hide && e > q.hide) { q.hide = 0; if (S === 'wait') big(null); }
        if (S === 'wait') ps.forEach(p => { if (p.in.taps.length && !p.out) early(p, t); });
      } else if (S === 'go') { ps.forEach(p => { if (p.in.taps.length && !p.out && p.rt === null) fire(p, t, real); }); if (u < 0 || ps.every(p => p.out || p.rt !== null)) { verdict(); S = 'next'; u = 2.3; setTimeout(() => big(null), 350); } }
      else if (S === 'fast') { // скорострел: каждое слово живёт меньше секунды
        if (u > 0) big(bi('⚡ СКОРОСТРЕЛ', '⚡ RAPID FIRE')); else { const e = -u; if (q.length && e > q[0].at) { const s = q.shift(); fast = s.r ? 1 : 2; goT = t; ps.forEach(p => { p.rt = null; p.out = 0; }); word(s.r ? FIRE : bi(...pick(FAKE))); first = 1; } if (fast && t - goT > .98) { if (!q.length) { S = 'next'; u = .6; } fast = 0; big(null); } ps.forEach(p => { if (!p.in.taps.length || p.rt !== null || !fast) return; if (fast === 1) { fire(p, t, .98); if (p.rt !== null) { const g = first ? 3 : 1; first = 0; p.sc += g; B.pop('+' + g, p.x, 4.3, p.z, '#6dff9d', 1.3); } } else { p.rt = 9; p.sc = Math.max(0, p.sc - 1); B.pop('−1', p.x, 4.3, p.z, '#ff5a3c', 1.4); o.buzz(p.id, 120, '#f00'); } }); } }
      else if (S === 'end' && u < 0) return { ranks: rankBy(ps, p => p.sc), note: note(ps, p => bi(`бутылок: ${p.hit}`, `${p.hit} bottles`)), team: clamp(hits / goal, 0, 1) };
      // ---------- движение: ряды, шляпы, пироги, декорации
      const back = ear === 1 && S !== 'end'; ps.forEach((p, i) => { p.in.taps.length = 0; p.in.hit = 0; const k = 1 - Math.pow(.02, dt); p.x = lerp(p.x, back ? p.bx : p.ax, k); p.z = lerp(p.z, back ? p.bz : p.az, k); p.arm -= dt; p.kick = Math.max(0, p.kick - dt); p.m.position.set(p.x, 0, p.z); p.m.rotation.y = back ? Math.atan2(p.bx, p.bz - 1.6) : Math.atan2(-p.x, 1.3 - p.z + 3); p.m.u.a2.rotation.x = p.arm > 0 ? -1.7 - p.kick * 2 : Math.sin(t * 3 + i) * .1 - .2; p.m.u.b.rotation.x = -p.kick * .7; p.m.u.b.position.y = S === 'wait' ? Math.abs(Math.sin(t * 4 + i)) * .05 : 0; const h = p.hx; if (h) { h.u += dt; const H = p.m.u.hat; H.position.y = Math.max(.1, 2.72 + h.u * 7 - h.u * h.u * 9); H.position.x = h.vx * Math.min(h.u, 1); H.rotation.z += dt * (h.u < 1 ? 12 : 0); } if (p.spl && t > p.spt) unsplat(p); });
      for (let i = pies.length; i--;) { const c = pies[i]; c.u += dt * 1.7; const v = V(c.p.x, 2.3, c.p.z + .3); c.m.position.lerpVectors(c.a, v, c.u); c.m.position.y += Math.sin(Math.min(1, c.u) * Math.PI) * 3; c.m.rotation.x += dt * 9; if (c.u >= 1) { B.sc.remove(c.m); pies.splice(i, 1); splat(c.p); c.p.spt = t + 7; B.puff(c.p.x, 2.4, c.p.z + .4, '#fff', 20, .9); B.shake(.5); o.sfx('bruh', .7); o.buzz(c.p.id, 350, '#fff'); } }
      if (lx < 70) { lx += dt * 34; L.position.x = lx; L.run(t * 14); const s = L.smoke(); st.step(dt, ...s, [-12, 4, 0], .06, .9); } else st.step(dt, 0, -50, 0, [0, 0, 0], 9); if (tx < 30) { tx += dt * 17; tw.position.set(tx, 1 + Math.abs(Math.sin(tx)) * 1.2, 6.4); tw.rotation.z -= dt * 9; } if (cx > -24) { cx -= dt * 17; crow.position.set(cx, 7 + Math.sin(cx) * .5, 2); }
      if (S !== 'go') B.cp.x = Math.sin(t * .18) * 2.4;
    },
  };
}
