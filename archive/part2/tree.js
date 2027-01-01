// Живая ёлка: 300 лампочек через wss://garland.local/ws (кадры LIVE 0x01). Через 2,5 с тишины ёлка сама возвращается к своему эффекту.
const fs = require('fs'), path = require('path'), HOST = process.env.GARLAND || 'garland.local'; const N = 300, https = require('https'), WS = require('ws'); let ca; try { ca = fs.readFileSync(process.env.GARLAND_CA || 'ca.pem'); } catch { }
const getBuf = p => new Promise((res, rej) => { const q = https.get({ host: HOST, path: p, ca, timeout: 6000 }, r => { const b = []; r.on('data', d => b.push(d)); r.on('end', () => r.statusCode === 200 ? res(Buffer.concat(b)) : rej(new Error('код ' + r.statusCode))); }); q.on('error', rej); q.on('timeout', () => q.destroy(new Error('таймаут'))); });
let ws = null, ok = false, map = null, flashes = [], mus = null, env = {}, fx = {}, rx = 0; const buf = new Float32Array(N * 3), out = new Uint8Array(3 + N * 3); out[0] = 1;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hsv = (h, s, v) => { h = ((h % 1) + 1) % 1 * 6; const i = h | 0, f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f)); return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i].map(x => x * 255); };
let env2 = {}; const loadEnv = () => { try { env2 = JSON.parse(fs.readFileSync(path.join(__dirname, 'music/env.json'))); } catch { } }; loadEnv(); setInterval(loadEnv, 30000);

const fallback = () => Array.from({ length: N }, (_, i) => { const h = i / N, a = i * .55, r = (1 - h) * .5; return [Math.cos(a) * r, Math.sin(a) * r, h]; });
async function loadMap() { try { const b = await getBuf('/api/map'); const n = b.readUInt16LE(6), P = []; for (let i = 0; i < n; i++) P.push([b.readInt16LE(8 + i * 8), b.readInt16LE(12 + i * 8), b.readInt16LE(10 + i * 8)]); const c = [0, 1, 2].map(k => { const v = P.map(p => p[k]).sort((a, b) => a - b); return [v[n * .01 | 0], v[n * .99 | 0]]; }); const zs = c[2][1] - c[2][0] || 1, cx = (c[0][0] + c[0][1]) / 2, cy = (c[1][0] + c[1][1]) / 2, w = Math.max(c[0][1] - c[0][0], c[1][1] - c[1][0]) || 1; map = P.map(p => [(p[0] - cx) / w, (p[1] - cy) / w, Math.max(0, Math.min(1, (p[2] - c[2][0]) / zs))]); console.log('Ёлка: карта', n, JSON.stringify(c)); } catch (e) { console.log('Ёлка: карта не пришла', e.message); setTimeout(loadMap, 15000); } }
function conn() { if (process.env.NOTREE) return; let w; try { w = new WS(`wss://${HOST}/ws`, { ca, handshakeTimeout: 6000 }); } catch { return setTimeout(conn, 4000); } w.binaryType = 'arraybuffer'; w.onopen = () => { ok = true; rx = Date.now(); console.log('Ёлка: на связи'); if (!map) loadMap(); }; w.onmessage = () => rx = Date.now(); const gone = () => { if (ws !== w) return; ws = null; if (ok) console.log('Ёлка: отвалилась'); ok = false; setTimeout(conn, 3000); }; w.onclose = gone; w.onerror = e => { if (!conn.e) { conn.e = 1; console.log('Ёлка: ошибка', e.message); } gone(); }; ws = w; }
setInterval(() => { if (ok && Date.now() - rx > 15000) try { ws.close(); } catch { } else if (ok && Date.now() - rx > 5000) try { ws.send('{"id":1}'); } catch { } }, 4000);
const beat = () => { if (!mus) return 0; const e = env[mus.id]; if (!e) return .3 + .3 * Math.sin(Date.now() / 250); const i = (mus.pos + (Date.now() - mus.at) / 1000) * 20 | 0; return i < e.length ? (e.charCodeAt(i) - 48) / 70 : 0; };
const flash = (c, ms = 450, kind = 'all') => { flashes.push({ c: typeof c === 'string' && c[0] === '#' && c.length === 7 ? hex(c) : c && c.length === 3 && Array.isArray(c) ? c : [255, 255, 255], t: Date.now(), ms, kind }); if (flashes.length > 12) flashes.shift(); };
const band = (e, k, i) => i >= 0 && i < e[k].length ? (e[k].charCodeAt(i) - 48) / 70 : 0; let sm = [0, 0, 0], pk = 0, hit = 0, spin = 0, fxN = 0, lastHit = 0, sparks = new Float32Array(N);
const hexC = {}, e0 = n => n / 1000; let get = null, bt = 0, last = 0;
function cmd(o) { if (ok && ws && ws.readyState === 1) try { ws.send(JSON.stringify(o)); return true; } catch { } return false; }
let showing = false;
function show(id, pos, play) { if (!showing) cmd({ live: false }); showing = true; cmd({ show: { id, pos: Math.round(pos), play: !!play } }); }
function showStop() { if (showing) cmd({ show: { stop: true } }); showing = false; }
function frame() {
  if (showing) return;
  if (!ok || !get || ws.readyState !== 1 || ws.bufferedAmount > 2048) return; const g = get(); if (!g) return; const { S, players, paused, nyOn, NY } = g, M = map || (map = fallback()), t = Date.now() / 1000, n = Date.now(); bt = Math.max(beat(), bt * .8); const live = players.filter(p => p.on), cols = (live.length ? live : [{ color: '#ff4757' }, { color: '#2ed573' }, { color: '#ffa502' }]).map(p => p.rgb || (p.rgb = hex(p.color))), K = cols.length;
  const rad = !nyOn && !paused && (S.phase === 'lobby' || S.phase === 'podium' || S.phase === 'scores' || (S.phase === 'q' && S.kind === 'melody') || (S.phase === 'mini' && !fx.tr)) && !fx.tr && mus && env2[mus.id] && n - mus.at < 6000 ? env2[mus.id] : null;
  if (rad) { const p = mus.pos + (n - mus.at) / 1000, i = p * 25 | 0, b = band(rad, 'b', i), m = band(rad, 'm', i), h = band(rad, 'h', i); if (b > .55 && b > sm[0] + .12 && n - lastHit > 260) { hit = 1; lastHit = n; pk++; if (pk % 16 === 0) fxN = (fxN + 1) % 6; } sm = [Math.max(b, sm[0] * .82), Math.max(m, sm[1] * .8), Math.max(h, sm[2] * .7)]; hit *= .86; spin += .004 + sm[1] * .02 + hit * .02; const hue = p * .025;
    for (let i = 0; i < N; i++) { const z = M[i][2], a = Math.atan2(M[i][1], M[i][0]) / 6.2832 + .5; let c, k; if (Math.random() < sm[2] * .07) sparks[i] = 1; sparks[i] *= .8;
      if (fxN === 0) { const v = .08 + sm[0] * .95; c = hsv(hue + z * .35, 1, 1); k = z < v ? 1 : .04; if (Math.abs(z - v) < .045) c = [255, 255, 255], k = 1; }
      else if (fxN === 1) { const s = ((a * 2 + z * 2.2 - spin * 3) % 1 + 1) % 1; c = s < .5 ? [255, 20, 30] : [255, 235, 200]; k = .2 + .8 * sm[0]; }
      else if (fxN === 2) { const q = Math.floor(((a + spin) % 1) * 4); c = hsv(hue + q * .25, 1, 1); k = (q + pk) % 2 ? .12 + sm[1] * .4 : .35 + .65 * sm[0]; }
      else if (fxN === 3) { const w = Math.abs(z - ((n - lastHit) / 600)); c = hsv(hue + pk * .13, 1, 1); k = Math.max(.1 + sm[1] * .25, 1 - w * 5); }
      else if (fxN === 4) { c = pk % 2 ? [0, 255, 60] : [255, 0, 40]; k = (Math.floor(z * 6) + pk) % 2 ? .2 + .8 * sm[0] : .06; }
      else { c = hsv(a + z * .7 - spin * 2, 1, 1); k = .25 + .75 * Math.max(sm[0], sm[1] * .8); }
      if (hit > .5 && i % 5 === pk % 5) c = [255, 255, 255], k = 1; if (sparks[i] > .25) { c = [255, 255, 255]; k = Math.max(k, sparks[i]); } for (let j = 0; j < 3; j++) buf[i * 3 + j] = c[j] * Math.min(1, k); }
    flashes = []; for (let i = 0; i < N * 3; i++) out[3 + i] = Math.max(0, Math.min(255, 255 * Math.pow(buf[i] / 255, 1.5))) | 0; try { ws.send(out); } catch { } return; }
  if (fx.tr && !paused) { const q = fx.tr, e = (n - (q.t0 || n)) / 1000, u = q.dur ? Math.min(1, (n - q.t0) / q.dur) : 0, C = c => (hexC[c] = hexC[c] || hex(c)); let sum = 0; if (q.k === 'share') sum = q.a.reduce((s, x) => s + x[1], 0) || 1;
    for (let i = 0; i < N; i++) { const z = M[i][2], a = Math.atan2(M[i][1], M[i][0]) / 6.2832 + .5, rr = Math.random(); let c = [0, 0, 0], k = 1;
      if (q.k === 'solid') { c = C(q.c); if (q.bl) k = Math.sin(n / 1000 * q.bl * 6.28) > 0 ? 1 : .15; } else if (q.k === 'bar') { const v = q.dur ? 1 - u : q.v; c = z < v ? C(q.c) : [10, 6, 20]; if (z < v && z > v - .05) c = [255, 255, 255]; if (q.v !== undefined && q.v < .25) k = .5 + .5 * Math.sin(n / 60); }
      else if (q.k === 'spin') { const K = q.cs.length, turns = 5, ease = 1 - Math.pow(1 - u, 3), pos = ease * (turns * K + q.to), id = Math.floor(pos + .5) % K, fr = u >= 1 ? 1 : 1; c = C(q.cs[id]); const s = ((a + pos / K) % 1 + 1) % 1; k = u >= 1 ? 1 : (s < 1 / 2 ? 1 : .1) * fr; }
      else if (q.k === 'share') { let y = 0; for (const [col, v] of q.a) { y += v / sum; if (z <= y + .0001) { c = C(col); break; } } if (rr > .98) c = [255, 255, 255]; }
      else if (q.k === 'alarm') { c = Math.floor(e0(n) * 2.5) % 2 ? [255, 0, 0] : [60, 0, 0]; if (rr > .97) c = [255, 255, 255]; } else if (q.k === 'fade') { c = [255, 150, 60]; k = z < 1 - u ? .6 : 0; } else if (q.k === 'rain') { c = hsv(a + z - e0(n) * .3, 1, 1); k = .35; }
      else if (q.k === 'intro') { if (e < 14) { c = [255, 140, 50]; k = .25 + .2 * Math.sin(e * 2 + z * 4); } else if (e < 21) { c = [255, 0, 0]; k = z < (e - 14) / 7 ? .8 : .03; } else if (e < 27) { c = [255, 0, 0]; k = rr > .5 ? 1 : .1; } else { c = hsv(a + z - e * .6, 1, 1); k = .4 + .6 * Math.abs(Math.sin(e * 5)); } }
      for (let j = 0; j < 3; j++) buf[i * 3 + j] = c[j] * k; }
    for (const f of flashes) { const w = (n - f.t) / f.ms; if (w < 1) for (let i = 0; i < N * 3; i++) buf[i] = buf[i] * w + f.c[i % 3] * (1 - w); } flashes = flashes.filter(f => n - f.t < f.ms);
    for (let i = 0; i < N * 3; i++) out[3 + i] = Math.max(0, Math.min(255, 255 * Math.pow(buf[i] / 255, 1.5))) | 0; try { ws.send(out); } catch { } return; }
  const set = (i, c, k = 1) => { buf[i * 3] = c[0] * k; buf[i * 3 + 1] = c[1] * k; buf[i * 3 + 2] = c[2] * k; }; const left = S.end && S.dur ? Math.max(0, Math.min(1, (S.end - n) / S.dur)) : 0, ph = S.phase, ang = i => Math.atan2(M[i][1], M[i][0]) / 6.2832 + .5, col = id => { const p = players.find(p => p.id === id); return p ? hex(p.color) : [255, 255, 255]; };
  const by = ph === 'reveal' || ph === 'minires' ? Object.keys(S.gains || {}).sort((a, b) => S.gains[b] - S.gains[a]).map(col) : null, rank = ph === 'scores' || ph === 'podium' ? [...players].sort((a, b) => b.score - a.score) : null, tot = rank ? rank.reduce((s, p) => s + p.score, 0) || 1 : 1;
  for (let i = 0; i < N; i++) {
    const z = M[i][2], a = ang(i), sp = Math.sin(i * 12.9898 + Math.floor(t * 9) * 78.233) * 43758.5453, r = sp - Math.floor(sp); let c = [0, 0, 0], k = 1;
    if (nyOn) { const l = (NY - n) / 1000; if (l > 10) { c = z < 1 - l / 60 ? hsv(.12, .85, 1) : [20, 10, 50]; if (r > .97) c = [255, 255, 255]; } else if (l > 0) { const f = 1 - l % 1; c = hsv(l / 10, .8, 1); k = f < .5 ? 1 : .15; } else { c = hsv(a + z * .8 - t * .9, 1, 1); k = .35 + .65 * Math.abs(Math.sin(t * 5 + z * 8)); if (r > .9) { c = [255, 255, 255]; k = 1; } } }
    else if (paused) { c = [40, 90, 255]; k = .25 + .2 * Math.sin(t * 1.4 + z * 3); }
    else if (ph === 'mini' && S.g === 'tree' && S.own) { const o = S.own[i]; c = o >= 0 ? col(S.ids[o]) : [6, 6, 10]; }
    else if (ph === 'mini' && S.g === 'red') { c = fx.look ? [255, 0, 0] : [0, 255, 60]; k = fx.look ? 1 : .45 + .4 * Math.sin(z * 14 - t * 9); }
    else if (ph === 'mini') { c = cols[Math.floor((a + t * .12) % 1 * K) % K]; k = .25 + .75 * Math.max(bt, .5 + .5 * Math.sin(z * 10 - t * 6)) * .9; }
    else if (ph === 'bomb') { const f = 2 + 9 * (1 - (S.heat ?? 1)); c = S.boom ? [255, 90 * r, 0] : col(S.holder); k = S.boom ? r : .15 + .85 * (Math.sin(t * f * 6.28) > 0 ? 1 : 0); }
    else if (ph === 'call') { c = S.st === 'ring' ? [0, 255, 80] : [255, 0, 40]; k = S.st === 'ring' ? (Math.sin(t * 22) > 0 && t % 1.6 < .9 ? 1 : .08) : .4 + .5 * Math.sin(z * 9 + t * 3); }
    else if (ph === 'show') { const q = S.st === 'intro' ? left : 0; c = [255, 150, 50]; k = z < q ? .5 + .3 * Math.sin(t * 2 + z * 5) : 0; }
    else if (ph === 'hack') { if (S.st === 'nosignal') { c = [255, 255, 255]; k = r > .985 ? .8 : 0; } else { c = r > .8 ? [0, 255, 40] : [255, 0, 0]; k = Math.sin(t * 15) > 0 || r > .9 ? 1 : .12; } }
    else if (ph === 'title') { c = hsv(.1 + z * .06, .75, 1); k = .12 + Math.max(0, 1 - Math.abs(z - (t * .8) % 1.3) * 5); }
    else if (ph === 'q' && S.kind === 'melody') { c = hsv(a + t * .15, 1, 1); k = z < .12 + bt * 1.0 ? 1 : .05; }
    else if (['q', 'text', 'vote'].includes(ph)) { c = z < left ? hsv(left * .33, 1, 1) : [8, 8, 30]; k = z < left && left < .25 ? .5 + .5 * Math.sin(t * 16) : 1; if (z < left && z > left - .06) c = [255, 255, 255]; }
    else if (by) { if (by.length) { c = by[Math.floor((a + t * .5 + z * .6) % 1 * by.length) % by.length]; k = r > .93 ? 1.4 : .3 + .7 * Math.abs(Math.sin(t * 3 + z * 6)); } else { c = [255, 0, 0]; k = r > .6 ? 1 : .1; } }
    else if (rank) { if (ph === 'podium') { c = r > .85 ? [255, 255, 255] : z > .55 ? hex(rank[0]?.color || '#ffd34d') : hsv(a + t * .4, 1, 1); k = .5 + .5 * Math.sin(t * 4 + z * 9); } else { let y = 0; c = [10, 10, 30]; for (const p of rank) { y += p.score / tot; if (z <= y) { c = hex(p.color); break; } } if (r > .96) c = [255, 255, 255]; } }
    else { c = cols[Math.floor(((a + z * 1.5 - t * .16) % 1 + 1) % 1 * K) % K]; k = .6 + .4 * bt; if (r > .97) { c = [255, 255, 255]; k = 1; } }
    set(i, c, Math.min(1, k));
  }
  flashes = flashes.filter(f => n - f.t < f.ms); for (const f of flashes) { const q = (n - f.t) / f.ms; for (let i = 0; i < N; i++) { const z = M[i][2], k = f.kind === 'up' ? Math.max(0, 1 - Math.abs(z - q * 1.25) * 7) : 1 - q; for (let j = 0; j < 3; j++) buf[i * 3 + j] = buf[i * 3 + j] * (1 - k) + f.c[j] * k; } }
  for (let i = 0; i < N * 3; i++) out[3 + i] = Math.max(0, Math.min(255, 255 * Math.pow(buf[i] / 255, 1.6))) | 0; try { ws.send(out); } catch { }
}
module.exports = { show, showStop, start(g) { get = g; conn(); setInterval(frame, 40); }, flash, music(m) { mus = m && { id: m.id, pos: +m.pos || 0, at: Date.now() }; }, fx(k, v) { fx[k] = v; }, map: () => map || fallback(), get ok() { return ok; } };
