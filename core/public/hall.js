// Доска почёта во дворе: лицо чемпиона натянуто на звезду, второго – на голову снеговика, третьего – на козу, последний крутится на вертеле.
// Данные шлёт сервер (D.hall) по последней сыгранной части. Лица намеренно растянуты: чем нелепее, тем лучше.
import { T, G, V, std, metal, mesh, group, label, santaHat, rnd, pick, clamp, lerp, once, TAU } from '/engine.js';
const cache = {}; // квадратная картинка без рамки: фото целиком или эмодзи на цвете игрока
function tex(p) {
  const k = p.id + '|' + (p.face || p.emoji); if (cache[k]) return cache[k]; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; x.fillStyle = p.color || '#ffd34d'; x.fillRect(0, 0, 512, 512); x.font = '400px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.emoji || '🙂', 256, 288);
  if (p.face) { const i = new Image(); i.onload = () => { const s = Math.max(512 / i.width, 512 / i.height); x.drawImage(i, 256 - i.width * s / 2, 256 - i.height * s / 2, i.width * s, i.height * s); t.needsUpdate = true; }; i.src = `/face/${p.id}.jpg?${p.face}`; } return cache[k] = t;
}
const skin = (p, e = .55) => { const m = tex(p); return new T.MeshStandardMaterial({ map: m, emissiveMap: m, emissive: '#fff', emissiveIntensity: e, roughness: .55, envMapIntensity: .3 }); };
// пухлая звезда: лицо разъезжается по лучам
const starGeo = () => once('hl_star', () => {
  const R1 = 1.1, R2 = .56, B5 = Math.PI / 5, N = 16, S = 100, P = [], U = [], I = [], edge = a => { a = ((a % (2 * B5)) + 2 * B5) % (2 * B5); if (a > B5) a = 2 * B5 - a; return R1 * R2 * Math.sin(B5) / (R1 * Math.sin(a) + R2 * Math.sin(B5 - a)); };
  for (const z of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const r = i / N, a = j / S * TAU, q = edge(a) * r; P.push(Math.sin(a) * q, Math.cos(a) * q, z * .5 * Math.pow(Math.max(0, 1 - r * r), .62)); U.push(.5 + .47 * r * Math.sin(a) * z, .5 + .47 * r * Math.cos(a)); } for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = o + i * (S + 1) + j, b = a + S + 1; z > 0 ? I.push(a, b + 1, b, a, a + 1, b + 1) : I.push(a, b, b + 1, a, b + 1, a + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
});
const remap = (k, f) => once(k, () => { const g = new T.SphereGeometry(1, 48, 32), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, ...f(p.getX(i), p.getY(i), p.getZ(i)).map(v => clamp(v, .01, .99))); return g; });
const headGeo = () => remap('hl_head', (x, y, z) => [.5 + Math.atan2(x, z) / TAU * 1.5, .5 + Math.asin(clamp(y, -1, 1)) / Math.PI * 1.15]), goatGeo = () => remap('hl_goat', (x, y, z) => [.5 + .49 * z * (x > 0 ? -1 : 1), .5 + .5 * y]); // голова: лицо обёрнуто почти вокруг; коза: размазано по обоим бокам

const YELL = [['ПЕРЕВЕРНИ!', 'FLIP ME!'], ['СОЛИ МАЛО!', 'MORE SALT!'], ['Я ПОЧТИ ГОТОВ', 'ALMOST DONE'], ['ЖОПА ГОРИТ!', 'MY ASS IS ON FIRE!'], ['С ЛУЧКОМ?', 'WITH ONIONS?'], ['ЭТО НЕЧЕСТНО!', 'NOT FAIR!'], ['МЕДЛЕННЕЕ, СУКА!', 'SLOWER, DAMN IT!'], ['КТО ЗАКАЗЫВАЛ?', 'WHO ORDERED THIS?'], ['СЛЕВА НЕ ПРОЖАРИЛИСЬ', 'THE LEFT SIDE IS RAW']];
export function hall(B, { tree, fire, goat, en }) {
  let cur = null, H = null, sp = null, t = 0, v = 3, boost = 0, next = 3, brown = 0; const own = [], sm = group(), yell = (txt, c = '#ffb060', s = 1.35) => B.pop(txt, fire.x + rnd(-.6, .6), 4.5, fire.z + .6, c, s);
  sm.position.set(-16.6, 0, 3.6); sm.rotation.y = .5; sm.scale.setScalar(.86); B.sc.add(sm); // там же, где снеговик двора
  const clear = () => { tree.crown(null); own.splice(0).forEach(([p, m]) => { p.remove(m); m.traverse && m.traverse(x => x.material && x.material.dispose && x.material.map && x.material.dispose()); }); sp = null; }, put = (p, m) => { p.add(m); own.push([p, m]); return m; };
  function roast(p) { // стойки, вертел и тушка в цвете игрока; вертел идёт вдоль всего туловища, как у шашлыка
    const wd = std('#5a3820'), ir = metal('#aab2c2'), g = group(); for (const x of [-2.5, 2.5]) { g.add(mesh(G.cyl, wd, x, 1.15, 0, .1, 2.5, .1)); for (const d of [-1, 1]) { const f = mesh(G.cyl, wd, x, 2.5, d * .17, .07, .7, .07); f.rotation.x = d * .5; g.add(f); } }
    const s = group(), b = group(), c = std(p.color || '#e8324f', { roughness: .5 }), c0 = c.color.clone(), fm = skin(p, .35), bt = std('#2a1c14'); s.position.y = 2.42; s.add(mesh(G.cyl, ir, 0, 0, 0, .075, 6, .075).rotateZ(Math.PI / 2), mesh(G.cyl, ir, 3, .35, 0, .06, .8, .06), mesh(G.cyl, wd, 3.25, .72, 0, .09, .55, .09).rotateZ(Math.PI / 2), mesh(G.cone, ir, -3.15, 0, 0, .1, .4, .1).rotateZ(Math.PI / 2));
    b.add(mesh(G.sph, c, 0, 0, 0, .68, .92, .64), mesh(G.cyl, std('#fff', { roughness: .9 }), 0, -.3, 0, .69, .16, .65)); const limb = []; for (const d of [-1, 1]) { const a = mesh(G.sph, c, d * .78, .25, 0, .2, .44, .2), l = mesh(G.box, bt, d * .28, -1.05, .05, .3, .5, .42); a.rotation.z = d * .5; b.add(a, l); limb.push([a, d, 1], [l, d, 0]); }
    const hd = new T.Mesh(headGeo(), fm); hd.castShadow = true; hd.scale.set(.74, .78, .74); hd.position.y = 1.45; b.add(hd, mesh(G.sph, std('#e01030', { roughness: .25 }), 0, 1.16, .76, .17), mesh(G.cyl, std('#2f7a2a'), .02, 1.35, .8, .02, .14, .02)); const h = santaHat(); h.position.set(0, 2.14, 0); b.add(h); b.rotation.z = -Math.PI / 2; b.position.x = -.3; s.add(b); g.add(s); g.position.set(fire.x, 0, fire.z); put(B.sc, g); return { s, limb, c, c0, fm, p };
  }
  return {
    get last() { return cur && cur.last ? cur.last.id : null; }, get has() { return !!cur; },
    set(d) {
      const k = d ? JSON.stringify(d) : ''; if (k === H) return; H = k; clear(); cur = d; brown = 0; if (!d) return; if (d[1]) tree.crown(skin(d[1], .8), starGeo());
      if (d[2]) { const m = new T.Mesh(headGeo(), skin(d[2], .5)); m.position.y = 3.08; m.scale.set(.66, .64, .66); m.castShadow = true; put(sm, m); } if (d[3]) { const m = new T.Mesh(goatGeo(), skin(d[3], .5)); m.position.y = 1.17; m.scale.set(.74, .74, 1.2); m.castShadow = true; put(goat.b, m); } if (d.last) sp = roast(d.last);
    },
    // реакции с телефонов: 🔥 – подкинуть дров, остальное летит в сторону костра
    emo(e) { if (!sp) return; if (e === '🔥') { boost = 1; yell(en() ? 'AAAAA!' : pick(['АААААА!', 'КТО ПОДКИНУЛ?!', 'ГОРЯЧО, БЛЯДЬ!']), '#ff7040', 1.6); } else if (e === '🍅') { B.puff(fire.x, 2.6, fire.z + .7, '#ff3020', 22, .9); yell(en() ? 'SPLAT' : 'ШЛЁП', '#ff5040'); } },
    headPos: () => sm.localToWorld(V(0, 3.05, 0)), headDir: V(Math.sin(.5), 0, Math.cos(.5)),
    step(dt) {
      t += dt; if (!sp || !dt) return; boost = Math.max(0, boost - dt * .22); const burst = Math.sin(t * .55) > .82 ? 1 : 0; v += ((3.1 + burst * 7 + boost * 15) - v) * Math.min(1, dt * 2.5); sp.s.rotation.x += v * dt; sp.s.position.y = 2.42 + Math.sin(t * 23) * .012 * v / 3; brown = Math.min(1, brown + dt / 70); const q = .18 + brown * .5; sp.c.color.copy(sp.c0).lerp(new T.Color('#5a2a0c'), q); sp.fm.color.set('#fff').lerp(new T.Color('#c07a48'), q); sp.fm.emissiveIntensity = lerp(.35, .16, brown);
      const a = Math.cos(sp.s.rotation.x); sp.limb.forEach(([m, d, arm]) => { if (arm) m.rotation.z = d * (.5 + Math.min(1.5, v * .11)) + Math.sin(t * 9 + d) * .12; else m.rotation.x = Math.sin(t * 7 + d) * .3 - a * .15; });
      if (Math.random() < dt * (3 + boost * 20)) B.puff(fire.x + rnd(-1, 1), 2.7, fire.z, pick(['#ff9030', '#ffcf60']), 1, .5); if (t > next) { next = t + rnd(4.5, 8); const w = pick(YELL); yell(w[en() ? 1 : 0]); }
    },
    stop() { clear(); },
  };
}
