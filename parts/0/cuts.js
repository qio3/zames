import { V, goat, santa, tree, rnd } from '/engine.js';
export const scene = { default: { sky: ['#1a1040', '#5a3a90'], air: 'snow' } };
export const SC = {
  async intro(C) { const { B, ps, o } = C; B.ground(); for (let i = 0; i < 14; i++) B.sc.add(tree(rnd(-26, 26), rnd(-24, -8), rnd(1.2, 2.4))); const g = goat(1); g.position.set(-7, 0, 2); g.rotation.y = .6; B.sc.add(g); C.row(3, 2); C.f = (dt, t) => { ps.forEach((p, i) => p.m.walk(t + i, .4)); g.walk(t * .3); }; C.cam(V(0, 9, 22), V(0, 2, 0)); C.to(V(0, 4, 13), V(0, 2, 2), 5); await C.say('intro_1', g); o.title(); await C.at(3.5); },
  async final(C) { const { B, ps, o } = C; B.ground(); C.row(3, 2); C.f = (dt, t) => ps.forEach((p, i) => p.m.cheer(t + i * .2)); C.cam(V(0, 5, 16), V(0, 2, 2)); o.party(8); await C.say(o.won ? 'final_win' : 'final_lose'); await C.at(2); },
  // сцена для раунда «Дубляж»: реплики придумали игроки
  async dub_talk(C) { const { B } = C; B.ground(); const g = goat(1.3), s = santa(.9); g.position.set(-3, 0, 0); g.rotation.y = 1; s.position.set(3, 0, 0); s.rotation.y = -.7; B.sc.add(g, s); C.ps.forEach(p => { p.m.visible = false; }); C.cam(V(0, 4, 13), V(0, 2.4, 0)); C.to(V(-3, 3.4, 9), V(-1, 2.4, 0), 3); await C.line(0, g); C.to(V(3, 3.6, 9), V(1, 2.6, 0), 1); await C.line(1, s); C.to(V(0, 3, 8), V(0, 2.4, 0), 1); await C.line(2, g); await C.at(1); },
};
