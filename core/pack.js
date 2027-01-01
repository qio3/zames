// Личный архив игры: песни, звуки, озвучка, снимки игроков, сохранения. В открытый репозиторий это не входит.
//   node core/pack.js            собрать live/zames-archive.tar
//   node core/pack.js --share    собрать и отдать по домашней сети: напечатает команду для второго компьютера.
//                                Ссылка одноразовая, со случайным ключом; после скачивания или через 30 минут раздача закрывается
const fs = require('fs'), http = require('http'), crypto = require('crypto'), { spawnSync } = require('child_process'), E = require('./env.js'), { at, WIN } = E;
const NAME = 'zames-archive.tar', FILE = at('live', NAME), mb = n => (n / 1e6).toFixed(0) + ' МБ';
// на Windows берём системный tar: тот, что из Git, принимает «C:» за имя сервера
const TAR = WIN ? process.env.SystemRoot + '\\System32\\tar.exe' : 'tar';

// что входит; пути от корня проекта. Ключ DeepSeek и config.json сюда не попадают: они у каждого компьютера свои
function contents() {
  const L = [], ls = d => { try { return fs.readdirSync(at(d), { withFileTypes: true }); } catch { return []; } };
  const all = d => { for (const e of ls(d)) { if (e.isDirectory()) all(d + '/' + e.name); else if (e.isFile() && !/^\.|\.(part|t|new)$/.test(e.name)) L.push(d + '/' + e.name); } };
  for (const e of ls('parts')) for (const d of ['music', 'voice', 'sfx']) all(`parts/${e.name}/${d}`);
  for (const d of ['core/sfx', 'live/faces', 'live/toys', 'live/art']) all(d);
  for (const e of ls('live')) if (/^(people|save-).*\.json$|^saga\.json$/.test(e.name)) L.push('live/' + e.name);
  return L;
}
function pack() {
  const all = contents(), L = all.filter(f => /^[\x20-\x7e]+$/.test(f)), odd = all.length - L.length; if (!L.length) { console.log('Собирать нечего: нет ни песен, ни озвучки, ни сохранений.'); process.exit(1); }
  const list = FILE + '.txt'; fs.writeFileSync(list, L.join('\n') + '\n');
  const r = spawnSync(TAR, ['-cf', `live/${NAME}`, '-T', `live/${NAME}.txt`], { cwd: E.ROOT, encoding: 'utf8', windowsHide: true, env: { ...process.env, COPYFILE_DISABLE: '1' } }); fs.rmSync(list, { force: true });
  if (r.error || r.status) { console.log('tar не справился:', (r.error?.message || r.stderr || 'код ' + r.status).slice(0, 400)); process.exit(1); }
  const n = {}; for (const f of L) { const k = f.startsWith('live/') && f.split('/').length === 2 ? 'сохранения' : f.split('/').slice(0, f.startsWith('parts') ? 3 : 2).join('/'); n[k] = (n[k] || 0) + 1; }
  console.log(`Вошло файлов: ${Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', ')}`); if (odd) console.log(`Не вошло ${odd}: имена не латиницей, игра такие файлы не использует.`); // системный tar Windows на них падает
  console.log(`Готово: live/${NAME}, ${mb(fs.statSync(FILE).size)}. Внутри снимки и имена игроков, в открытый доступ не выкладывайте.`);
}
async function share() {
  const ip = await E.gameIp(); if (!ip) { console.log('Компьютер не в домашней сети, отдать архив некому. Перенесите файл на флешке.'); process.exit(1); }
  const key = crypto.randomBytes(16).toString('hex'), size = fs.statSync(FILE).size, path = `/${key}/${NAME}`; let busy = false;
  const srv = http.createServer((q, r) => {
    if (q.method !== 'GET' || q.url !== path || busy) { r.writeHead(404); return r.end(); }
    busy = true; console.log('Скачивают…'); r.writeHead(200, { 'Content-Type': 'application/x-tar', 'Content-Length': size }); fs.createReadStream(FILE).pipe(r);
    r.on('finish', () => { console.log('Архив передан, раздача закрыта.'); srv.close(); setTimeout(() => process.exit(), 1500); });
    r.on('close', () => { if (!r.writableFinished) { busy = false; console.log('Скачивание оборвалось, ссылка ещё действует.'); } });
  });
  srv.listen(+process.env.SHARE_PORT || 0, '0.0.0.0', () => { console.log(`\nНа втором компьютере, в папке игры:\n\n  node core/unpack.js http://${ip}:${srv.address().port}${path}\n\nСсылка на один раз, живёт 30 минут. Отменить: Ctrl+C`); });
  setTimeout(() => { console.log('Время вышло, раздача закрыта.'); process.exit(); }, 30 * 60000).unref();
}
if (require.main === module) { pack(); if (process.argv.includes('--share')) share(); }
module.exports = { TAR, NAME, mb };
