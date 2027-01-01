// Мелочи, общие для игр части.
import { clamp } from '/engine.js';
export const sec = v => Math.max(0, Math.ceil(v));
// бег по джойстику с инерцией: разгон a, трение f (доля скорости, которая остаётся за секунду)
export function run(p, dt, a = 40, f = .012) { const i = p.in, l = Math.hypot(i.x, i.y); if (l > .15) p.dir = Math.atan2(i.x, i.y); p.vx += i.x * a * dt; p.vz += i.y * a * dt; const k = Math.pow(f, dt); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.z += p.vz * dt; return Math.min(1, l); }
export const oval = (p, rx, rz, x0 = 0, z0 = 0) => { const k = Math.hypot((p.x - x0) / rx, (p.z - z0) / rz); if (k > 1) { p.x = x0 + (p.x - x0) / k; p.z = z0 + (p.z - z0) / k; } return k; };
export const pct = v => Math.round(clamp(v, 0, 1) * 100);
export const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m > 1 && m < 5 && (h < 12 || h > 14) ? b : c; };
export const songs = fetch('/part/songs.json').then(r => r.json()).then(j => j.lists || {}).catch(() => ({}));
// своя музыка игры: её можно оборвать на полуслове. Нет файла – играет вальс на осцилляторах
export function jukebox(o, B, list, api) {
  let a = null, on = false, dead = false, n = 0, tm = 0, last = performance.now(), rate = 1; songs.then(L => { const l = L[list] || []; if (!l.length || dead) return; a = new Audio(`/music/${l[Math.random() * l.length | 0]}.mp3`); a.loop = true; a.volume = .5; a.onerror = () => { a = null; }; if (on) a.play().catch(() => { }); });
  const W = [0, 7, 7, 5, 9, 9, 7, 11, 11, 0, 12, 12], M = [12, 16, 19, 24, 23, 21, 19, 17, 16, 14, 12, 11], w = setInterval(() => { if (api) api.setBg(0); if (a && performance.now() - last > 400 && !a.paused) a.pause(); }, 200), d = B.dispose; B.dispose = () => { dead = true; clearInterval(w); if (a) a.pause(); d(); };
  return { play(r = 1) { on = true; rate = r; if (a) { a.playbackRate = r; a.play().catch(() => { }); } }, cut() { on = false; if (a) a.pause(); o.beep(1400, .16, 'sawtooth', .12, 180); setTimeout(() => o.beep(240, .1, 'sawtooth', .1, 900), 90); }, tick(dt) { last = performance.now(); if (a) { if (on && a.paused && !dead) a.play().catch(() => { }); return; } if (!on) return; tm -= dt * rate; if (tm > 0) return; tm = .21; const f = s => 130.8 * Math.pow(2, s / 12); if (n % 3 === 0) o.beep(f(W[n % 12]), .24, 'triangle', .16); else o.beep(f(W[n % 12] + 12), .09, 'triangle', .07); if (n % 2 === 0) o.beep(f(M[(n >> 1) % 12] + 12), .2, 'square', .045); n++; } };
}
