// История прохождений: итоги частей лежат в репозитории (history/saga.json), чтобы на любом компьютере Сага продолжалась.
// Забрать – обычный запрос по https, вход в GitHub не нужен. Новые партии всегда сохраняются у себя, в live/saga.json.
// Отправляет только тот компьютер, где в config.json есть {"historyPush": "https://github.com/<кто>/<репозиторий>.git"} и выполнен вход в git.
// В репозиторий уходят имена, очки, роли, решения и концовки. Снимки, рисунки и фразы игроков остаются дома.
const fs = require('fs'), path = require('path'), { execFile } = require('child_process'), SRC = 'https://raw.githubusercontent.com/qio3/zames/main/history/saga.json';
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
// у каждой части остаётся самая свежая партия, остальные уходят в hist; игрушки и открытые концовки складываются. Своё дополняет чужое: дома есть то, чего нет в репозитории
function merge(a, b) {
  const o = { v: 1, parts: {}, toys: {}, seen: {}, hist: [] }, H = {}; for (const s of [a, b]) if (s) { for (const r of [...Object.values(s.parts || {}), ...(s.hist || [])]) { const k = r.n + ':' + r.at, q = H[k]; H[k] = { ...q, ...r, quotes: r.quotes || q?.quotes, scores: (r.scores || []).map(x => ({ ...(q?.scores || []).find(y => y.name === x.name), ...x })) }; } for (const k in s.toys || {}) if (!o.toys[k] || (s.toys[k].art || '') > (o.toys[k].art || '')) o.toys[k] = s.toys[k]; for (const n in s.seen || {}) o.seen[n] = [...new Set([...(o.seen[n] || []), ...s.seen[n]])]; }
  for (const r of Object.values(H).sort((x, y) => x.at - y.at)) { if (o.parts[r.n]) o.hist.push(o.parts[r.n]); o.parts[r.n] = r; } o.hist = o.hist.slice(-200); return o;
}
// то, что можно показывать всем
const open = s => { const R = ({ n, at, won, end, good, endN, spirit, stars, champ, last, traitors, jailed, caught, scores, ch, flags }) => ({ n, at, won, end, good, endN, spirit, stars, champ, last, traitors, jailed, caught, scores: (scores || []).map(({ id, name, emoji, color, score, role, jail }) => ({ id, name, emoji, color, score, role, jail })), ch, flags }); return { v: 1, parts: Object.fromEntries(Object.entries(s.parts).map(([k, r]) => [k, R(r)])), seen: s.seen, hist: s.hist.map(R) }; };
const table = s => '# История прохождений\n\n| Когда | Часть | Концовка | Первое место | Последнее | Предатели |\n|---|---|---|---|---|---|\n' + [...s.hist, ...Object.values(s.parts)].sort((a, b) => a.at - b.at).map(r => `| ${new Date(r.at).toISOString().slice(0, 10)} | ${r.n} | ${r.endN?.ru || r.end} | ${r.champ || ''} | ${r.last || ''} | ${(r.traitors || []).join(', ')} |`).join('\n') + '\n';

module.exports = (at, o = {}, log = console.log) => {
  const src = o.src || SRC, url = o.push, D = at('live/history'), F = at('live/saga.json');
  const git = (...a) => new Promise((res, rej) => execFile('git', ['-c', 'core.autocrlf=false', ...a], { cwd: fs.existsSync(path.join(D, '.git')) ? D : at('live'), timeout: 60000, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } }, (e, out, err) => e ? rej(new Error((err || e.message).replace(/\/\/[^@/\s]*@/g, '//').trim().split('\n').pop())) : res(out.trim())));
  async function pull() { // сеть может молчать: берём копию из папки проекта
    let s = null; try { const r = await fetch(src, { signal: AbortSignal.timeout(6000), cache: 'no-store' }); if (r.ok) s = await r.json(); } catch { } s = merge(readJ(at('history/saga.json'), null), s); const m = merge(s, readJ(F, null)); if (Object.keys(m.parts).length) { fs.mkdirSync(at('live'), { recursive: true }); fs.writeFileSync(F, JSON.stringify(m)); } return `частей ${Object.keys(m.parts).length}, партий ${Object.keys(m.parts).length + m.hist.length}`;
  }
  async function push(msg = 'История прохождений') {
    if (!url) return 'отправка выключена'; for (let i = 0; i < 3; i++) {
      if (!fs.existsSync(path.join(D, '.git'))) await git('clone', '-q', '--depth', '1', '--branch', 'main', url, 'history'); await git('fetch', '-q', '--depth', '1', 'origin', '+refs/heads/main:refs/remotes/origin/main'); await git('reset', '-q', '--hard', 'origin/main');
      const P = path.join(D, 'history'), s = open(merge(readJ(path.join(P, 'saga.json'), null), readJ(F, null))); fs.mkdirSync(P, { recursive: true }); fs.writeFileSync(path.join(P, 'saga.json'), JSON.stringify(s, null, 1) + '\n'); fs.writeFileSync(path.join(P, 'README.md'), table(s));
      await git('add', 'history'); if (!await git('status', '--porcelain')) return 'без изменений'; if (!await git('config', 'user.email').catch(() => '')) { await git('config', 'user.name', 'zames'); await git('config', 'user.email', 'zames@users.noreply.github.com'); } await git('commit', '-q', '-m', msg); try { await git('push', '-q', 'origin', 'HEAD:main'); return 'отправлено'; } catch (e) { if (i === 2) throw e; } // кто-то успел раньше – повторяем поверх его версии
    }
  }
  let q = Promise.resolve(), t = null; const run = (n, f) => q = q.then(f).then(x => { log(`История: ${n}, ${x}`); return x; }, e => { log(`История: ${n} не вышло (${e.message}). Игра работает, всё сохранено на этом компьютере`); return null; });
  return { pull: () => run('забираю', pull), push: m => run('отправляю', () => push(m)), later: m => { if (!url) return; clearTimeout(t); t = setTimeout(() => run('отправляю', () => push(m)), 15000); }, merge };
};
module.exports.merge = merge; module.exports.open = open;
// node core/history.js – забрать и, если включено, отправить
if (require.main === module) { const at = (...p) => path.join(__dirname, '..', ...p), c = readJ(at('config.json'), {}), h = module.exports(at, { push: c.historyPush }); h.pull().then(() => c.historyPush ? h.push() : 0); }
