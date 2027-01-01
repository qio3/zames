// Разложить личный архив, собранный core/pack.js: node core/unpack.js <файл|ссылка> [--force]
// Своё не портит: файл, который здесь новее, чем в архиве, остаётся (--force – всё равно заменить).
// Берёт только песни, звуки, озвучку, снимки и сохранения; всё, что ведёт мимо этих папок, – отказ.
const fs = require('fs'), path = require('path'), http = require('http'), https = require('https'), { spawnSync } = require('child_process'), E = require('./env.js'), { at, exists } = E, { TAR, NAME, mb } = require('./pack.js');
const args = process.argv.slice(2), FORCE = args.includes('--force'), from = args.find(a => !a.startsWith('--')); let tmp = null;
const clean = () => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }, die = m => { console.log(m); clean(); process.exit(1); };
const GOOD = /^(parts\/\d+\/(music|voice|sfx)(\/|$)|core\/sfx(\/|$)|live\/(faces|toys|art)(\/|$)|live\/(people|save-)[^/]*\.json$|live\/saga\.json$)/;
const inside = n => GOOD.test(n) && !n.split('/').includes('..') && !/[\\:\0]/.test(n);

const download = (url, f) => new Promise((done, bad) => {
  const q = (url.startsWith('https:') ? https : http).get(url, { timeout: 20000 }, r => {
    if (r.statusCode !== 200) { r.resume(); return bad(Error(r.statusCode === 404 ? 'ссылка уже не действует, запустите node core/pack.js --share ещё раз' : 'ответ ' + r.statusCode)); }
    const all = +r.headers['content-length'] || 0, w = fs.createWriteStream(f); let got = 0, said = 0;
    r.on('data', d => { got += d.length; if (got - said > 5e7) { said = got; console.log(`  ${mb(got)}${all ? ' из ' + mb(all) : ''}`); } }); r.on('error', bad); w.on('error', bad); r.pipe(w);
    w.on('finish', () => !r.complete || (all && got !== all) ? bad(Error('скачалось не всё')) : done());
  });
  q.on('error', bad); q.on('timeout', () => q.destroy(Error('нет ответа')));
});
const tar = a => { const r = spawnSync(TAR, a, { cwd: tmp, encoding: 'utf8', windowsHide: true, maxBuffer: 1e8 }); if (r.error || r.status) die(`Архив не читается: ${(r.error?.message || r.stderr).slice(0, 300)}`); return r.stdout.split(/\r?\n/).filter(Boolean); };
function* walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) yield* walk(f); else if (e.isFile()) yield f; } }

async function main() {
  if (!from) die('Что распаковать? node core/unpack.js <файл|ссылка>');
  fs.mkdirSync(at('live'), { recursive: true }); tmp = fs.mkdtempSync(at('live', 'unpack-')); const file = path.join(tmp, NAME), box = path.join(tmp, 'box'); fs.mkdirSync(box);
  if (/^https?:\/\//.test(from)) { console.log('Скачиваю…'); try { await download(from, file); } catch (e) { const no = e.code === 'EHOSTUNREACH' && E.MAC; die(`Не скачалось: ${e.message}${no ? '\n' + E.LAN_HINT : e.code === 'ECONNREFUSED' || e.code === 'ETIMEDOUT' ? '. Проверьте, что оба компьютера в одной сети, а раздача ещё запущена.' : ''}`); } }
  else if (exists(from)) fs.copyFileSync(from, file); else die(`Нет файла ${from}`);
  // сначала смотрим, что внутри, и только потом распаковываем
  const names = tar(['-tf', NAME]), kinds = tar(['-tvf', NAME]).map(l => l[0]), odd = names.find(n => !inside(n)); if (!names.length) die('Архив пуст.');
  if (odd) die(`В архиве чужой путь: ${JSON.stringify(odd.slice(0, 120))}. Ничего не распаковано.`); if (kinds.some(k => k !== '-' && k !== 'd')) die('В архиве есть ссылки или особые файлы. Ничего не распаковано.');
  tar(['-xf', NAME, '-C', 'box']);
  let put = 0, same = 0; const kept = [];
  for (const f of walk(box)) {
    const name = path.relative(box, f).split(path.sep).join('/'); if (!inside(name)) die(`Чужой путь: ${name}`); const to = at(name), a = fs.statSync(f);
    if (exists(to)) { const b = fs.statSync(to); if (b.size === a.size && Math.abs(b.mtimeMs - a.mtimeMs) < 2000) { same++; continue; } if (!FORCE && b.mtimeMs > a.mtimeMs + 1000) { kept.push(name); continue; } }
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(f, to); fs.utimesSync(to, a.atime, a.mtime); put++;
  }
  clean(); console.log(`Разложено файлов: ${put}${same ? `, уже были: ${same}` : ''}.`);
  if (kept.length) console.log(`Здесь новее, оставлены: ${kept.slice(0, 8).join(', ')}${kept.length > 8 ? ` и ещё ${kept.length - 8}` : ''}. Заменить и их: --force`);
  console.log('Проверка: node core/doctor.js');
}
main().catch(e => die('Не вышло: ' + e.message));
