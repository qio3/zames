// Необязательная живая ёлка: гирлянда с прошивкой, которая принимает кадры по wss://<host>/ws (байт 0x01, затем RGB всех ламп).
// Включается в config.json: {"tree": {"host": "...", "ca": "путь к сертификату", "lamps": 300}}. Без неё игра работает так же.
const fs = require('fs'), https = require('https'), WS = require('ws');
module.exports = (cfg, at) => {
  const HOST = cfg.host, N = cfg.lamps || 300; let ca; try { if (cfg.ca) ca = fs.readFileSync(cfg.ca); } catch { }
  let ws = null, ok = false, map = null, flashes = [], mus = null, env = {}, tr = null, get = null, rx = 0, said = 0; const buf = new Float32Array(N * 3), out = new Uint8Array(3 + N * 3); out[0] = 1;
  const hexC = {}, hex = c => hexC[c] || (hexC[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))), hsv = (h, s, v) => { h = ((h % 1) + 1) % 1 * 6; const i = h | 0, f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f)); return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i].map(x => x * 255); };
  // карта ламп: координаты x, y и высота 0..1. Если гирлянда её не отдаёт, считаем витки спиралью
  const spiral = () => Array.from({ length: N }, (_, i) => { const h = i / N, a = i * .55, r = (1 - h) * .5; return [Math.cos(a) * r, Math.sin(a) * r, h]; });
  function loadMap() { const q = https.get({ host: HOST, path: '/api/map', ca, timeout: 6000 }, r => { const d = []; r.on('data', x => d.push(x)); r.on('end', () => { try { const b = Buffer.concat(d), n = b.readUInt16LE(6), P = []; for (let i = 0; i < n; i++) P.push([b.readInt16LE(8 + i * 8), b.readInt16LE(12 + i * 8), b.readInt16LE(10 + i * 8)]); const c = [0, 1, 2].map(k => { const v = P.map(p => p[k]).sort((a, b) => a - b); return [v[n * .01 | 0], v[n * .99 | 0]]; }), zs = c[2][1] - c[2][0] || 1, cx = (c[0][0] + c[0][1]) / 2, cy = (c[1][0] + c[1][1]) / 2, w = Math.max(c[0][1] - c[0][0], c[1][1] - c[1][0]) || 1; map = P.map(p => [(p[0] - cx) / w, (p[1] - cy) / w, Math.max(0, Math.min(1, (p[2] - c[2][0]) / zs))]); } catch { } }); }); q.on('error', () => { }); q.on('timeout', () => q.destroy()); }
  function conn() { let w; try { w = new WS(`wss://${HOST}/ws`, { ca, handshakeTimeout: 6000 }); } catch { return setTimeout(conn, 4000); } w.onopen = () => { ok = true; rx = Date.now(); console.log('Ёлка: на связи'); if (!map) loadMap(); }; w.onmessage = () => { rx = Date.now(); }; const gone = () => { if (ws !== w) return; ws = null; ok = false; setTimeout(conn, 3000); }; w.onclose = gone; w.onerror = e => { if (!said) { said = 1; console.log('Ёлка: ошибка', e.message); } gone(); }; ws = w; }
  const band = (e, k, i) => e && e[k] && i >= 0 && i < e[k].length ? (e[k].charCodeAt(i) - 48) / 70 : 0; let low = 0, mid = 0, high = 0;
  function frame() {
    if (!ok || !get || !ws || ws.readyState !== 1 || ws.bufferedAmount > 2048) return; const { S, players, paused, stars } = get(), M = map || (map = spiral()), n = Date.now(), t = n / 1000, live = players.filter(p => p.on), cols = (live.length ? live : [{ color: '#ff4757' }, { color: '#2ed573' }, { color: '#ffa502' }]).map(p => hex(p.color)), K = cols.length, ph = S.phase, col = id => hex(players.find(p => p.id === id)?.color || '#ffffff');
    const e = mus && env[mus.id], i0 = mus ? (mus.pos + (n - mus.at) / 1000) * 25 | 0 : 0; low = Math.max(e ? band(e, 'b', i0) : .3 + .3 * Math.sin(t * 5), low * .82); mid = Math.max(e ? band(e, 'm', i0) : .3, mid * .8); high = Math.max(band(e, 'h', i0), high * .7);
    const left = S.end && S.dur ? Math.max(0, Math.min(1, (S.end - n) / S.dur)) : 0, rank = ph === 'scores' ? [...live].sort((a, b) => b.score - a.score) : null, tot = rank ? rank.reduce((s, p) => s + p.score, 0) || 1 : 1, win = ph === 'podium' ? [...players].sort((a, b) => b.score - a.score)[0] : null, sec = tr ? (n - (tr.t0 || n)) / 1000 : 0;
    for (let i = 0; i < N; i++) {
      const z = M[i][2], a = Math.atan2(M[i][1], M[i][0]) / 6.2832 + .5, r = Math.random(); let c = [0, 0, 0], k = 1;
      if (paused) { c = [40, 90, 255]; k = .25 + .2 * Math.sin(t * 1.4 + z * 3); }
      else if (tr) switch (tr.k) { // команды из игр и сцен: o.tree({k:...})
        case 'solid': c = hex(tr.c); if (tr.bl) k = Math.sin(t * tr.bl * 6.28) > 0 ? 1 : .15; break;
        case 'bar': c = z < tr.v ? hex(tr.c || '#ffc020') : [10, 6, 20]; if (z < tr.v && z > tr.v - .05) c = [255, 255, 255]; break;
        case 'alarm': c = Math.floor(t * 2.5) % 2 ? [255, 0, 0] : [60, 0, 0]; if (r > .97) c = [255, 255, 255]; break;
        case 'dark': c = [255, 0, 0]; k = r > .985 ? .7 : 0; break; case 'snow': c = [200, 220, 255]; k = r > .9 ? 1 : .08; break;
        case 'party': c = hsv(a + z * .8 - t * .7, 1, 1); k = .45 + .55 * Math.abs(Math.sin(t * 5 + z * 6)); if (r > .93) c = [255, 255, 255]; break;
        case 'spin': c = (Math.floor((a * 2 + z - t) * 2) & 1) ? hex(tr.a || '#ff0030') : hex(tr.b || '#ffe0a0'); break;
        default: c = hsv(.08 + a * .1, .8, 1); k = .35 + .3 * Math.sin(sec * 2 + z * 5 + a * 6); if (r > .97) { c = [255, 255, 255]; k = 1; }
      }
      else if (ph === 'mini' && S.boss) { c = (Math.floor(z * 6 - t * 4) & 1) ? [255, 0, 20] : [90, 0, 0]; k = .3 + .7 * low; }
      else if (ph === 'mini' || ph === 'lobby') { const q = Math.floor(((a + z * 1.2 - t * .2) % 1 + 1) % 1 * K) % K; c = cols[q]; k = .2 + .8 * Math.max(low, z < mid ? .8 : 0); if (r < high * .06) { c = [255, 255, 255]; k = 1; } }
      else if (ph === 'podium') { c = z > .55 && win ? hex(win.color) : hsv(a + t * .4, 1, 1); k = .4 + .6 * Math.max(low, Math.sin(t * 4 + z * 9)); if (r > .94) c = [255, 255, 255]; }
      else if (ph === 'scores') { const v = stars.max ? stars.got / stars.max : 0; if (Math.abs(z - v) < .02) c = [255, 255, 255]; else { let y = 0; for (const p of rank) { y += p.score / tot; if (z <= y) { c = hex(p.color); break; } } } }
      else if (ph === 'meet') { c = S.st === 'res' && S.who ? (Math.floor(t * 4) % 2 ? col(S.who) : S.real ? [255, 255, 255] : [255, 0, 0]) : [255, 0, 0]; k = S.st === 'vote' || S.st === 'talk' ? (z < left ? .7 : .05) : .2 + .5 * Math.max(0, Math.sin(t * 4)); }
      else if (ph === 'roles') { c = [120, 0, 255]; k = .15 + .4 * Math.max(0, Math.sin(t * 2 + z * 7)); }
      else if (S.acc) { c = z < left ? hsv(left * .33, 1, 1) : [8, 8, 30]; if (z < left && z > left - .06) c = [255, 255, 255]; if (left < .25) k = .5 + .5 * Math.sin(t * 16); } // пока отвечают, свет стекает вниз как таймер
      else if (S.gains) { const w = Object.keys(S.gains).filter(x => S.gains[x] > 0); if (w.length) { c = col(w[Math.floor((a + t * .5 + z * .6) % 1 * w.length) % w.length]); k = .3 + .7 * Math.abs(Math.sin(t * 3 + z * 6)); } else c = [255, 0, 0]; }
      else { c = hsv(.1 + z * .06, .75, 1); k = .12 + Math.max(0, 1 - Math.abs(z - (t * .8) % 1.3) * 5); }
      for (let j = 0; j < 3; j++) buf[i * 3 + j] = c[j] * Math.max(0, Math.min(1, k));
    }
    flashes = flashes.filter(f => n - f.t < f.ms); for (const f of flashes) { const q = (n - f.t) / f.ms; for (let i = 0; i < N; i++) { const k = f.kind === 'up' ? Math.max(0, 1 - Math.abs(M[i][2] - q * 1.25) * 7) : 1 - q; for (let j = 0; j < 3; j++) buf[i * 3 + j] = buf[i * 3 + j] * (1 - k) + f.c[j] * k; } }
    for (let i = 0; i < N * 3; i++) out[3 + i] = Math.max(0, Math.min(255, 255 * Math.pow(buf[i] / 255, 1.55))) | 0; try { ws.send(out); } catch { }
  }
  setInterval(() => { if (ok && Date.now() - rx > 15000) try { ws.close(); } catch { } else if (ok && Date.now() - rx > 5000) try { ws.send('{"id":1}'); } catch { } }, 4000);
  return { flash: (c, ms = 450, kind = 'all') => { flashes.push({ c: hex(c || '#ffffff'), t: Date.now(), ms, kind }); if (flashes.length > 12) flashes.shift(); }, fx: (_, v) => { tr = v; }, music: m => { mus = m && { id: m.id, pos: +m.pos || 0, at: Date.now() }; }, start(g, envFile) { get = g; const rd = () => { try { env = JSON.parse(fs.readFileSync(envFile, 'utf8')); } catch { } }; rd(); setInterval(rd, 30000); conn(); setInterval(frame, 40); }, get ok() { return ok; } };
};
